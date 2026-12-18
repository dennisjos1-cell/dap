import { NextResponse } from "next/server";
import { isStaff, requireAuth } from "../../../../lib/session";
import { getSupabaseAdmin } from "../../../../lib/supabase";
import { isSafeHttpUrl } from "../../../../lib/drive";
import { safeText } from "../../../../lib/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function PATCH(request, { params }) {
  const { session, errorResponse } = await requireAuth(request);
  if (errorResponse) return errorResponse;

  try {
    const eventId = params?.id;
    const body = await request.json();
    const db = getSupabaseAdmin();

    if (body.action === "student_update") {
      if (!session.memberId) {
        return NextResponse.json({ error: "No student assignment found." }, { status: 400 });
      }
      const { data: assign } = await db
        .from("event_assignments")
        .select("id")
        .eq("event_id", eventId)
        .eq("member_id", session.memberId)
        .maybeSingle();

      if (!assign) {
        return NextResponse.json({ error: "You are not assigned to this event." }, { status: 403 });
      }

      const patch = {};
      if (body.attendance_status && ["checked_in", "completed"].includes(body.attendance_status)) {
        patch.attendance_status = body.attendance_status;
      }
      if (body.media_drive_url !== undefined) {
        const cleanUrl = safeText(body.media_drive_url, 500);
        if (cleanUrl && !isSafeHttpUrl(cleanUrl)) {
          return NextResponse.json({ error: "Media link must start with https:// or http://." }, { status: 400 });
        }
        patch.media_drive_url = cleanUrl || null;
      }
      if (body.student_notes !== undefined) {
        patch.student_notes = safeText(body.student_notes, 500) || null;
      }

      const { error } = await db.from("event_assignments").update(patch).eq("id", assign.id);
      if (error) throw error;
      return NextResponse.json({ message: "Assignment updated." });
    }

    if (!isStaff(session)) {
      return NextResponse.json({ error: "Only DAP Heads or Coordinator can modify events." }, { status: 403 });
    }

    if (body.action === "assign_members") {
      const memberIds = Array.isArray(body.member_ids) ? body.member_ids : [];
      const headId = body.assigned_head_id || null;

      await db.from("event_assignments").delete().eq("event_id", eventId);
      if (memberIds.length > 0) {
        const rows = Array.from(new Set(memberIds)).map((mid) => ({
          event_id: eventId,
          member_id: mid,
          attendance_status: "assigned",
        }));
        const { error: insErr } = await db.from("event_assignments").insert(rows);
        if (insErr) throw insErr;
      }

      const { error: evErr } = await db
        .from("events")
        .update({
          assigned_head_id: headId,
          status: memberIds.length > 0 ? "assigned" : "pending",
        })
        .eq("id", eventId);
      if (evErr) throw evErr;

      return NextResponse.json({ message: "Team assignment saved." });
    }

    if (body.action === "update_attendance") {
      const assignmentId = body.assignment_id;
      const validStatuses = ["assigned", "checked_in", "completed", "late", "no_show", "excused"];
      if (!assignmentId || !validStatuses.includes(body.attendance_status)) {
        return NextResponse.json({ error: "Invalid attendance update." }, { status: 400 });
      }
      const { error } = await db
        .from("event_assignments")
        .update({
          attendance_status: body.attendance_status,
          feedback_note: safeText(body.feedback_note, 400) || null,
        })
        .eq("id", assignmentId)
        .eq("event_id", eventId);
      if (error) throw error;
      return NextResponse.json({ message: "Attendance updated." });
    }

    const patch = {};
    if (body.status && ["pending", "assigned", "in_progress", "completed", "cancelled"].includes(body.status)) {
      patch.status = body.status;
    }
    if (body.coordinator_notes !== undefined) patch.coordinator_notes = safeText(body.coordinator_notes, 1000) || null;
    if (body.faculty_feedback !== undefined) patch.faculty_feedback = safeText(body.faculty_feedback, 1000) || null;
    if (body.assigned_head_id !== undefined) patch.assigned_head_id = body.assigned_head_id || null;

    const { error } = await db.from("events").update(patch).eq("id", eventId);
    if (error) throw error;
    return NextResponse.json({ message: "Event updated." });
  } catch (err) {
    return NextResponse.json({ error: err.message || "Unable to update event." }, { status: 500 });
  }
}

export async function DELETE(request, { params }) {
  const { errorResponse } = await requireAuth(request, ["coordinator"]);
  if (errorResponse) return errorResponse;

  try {
    const db = getSupabaseAdmin();
    const { error } = await db.from("events").delete().eq("id", params?.id);
    if (error) throw error;
    return NextResponse.json({ message: "Event deleted." });
  } catch (err) {
    return NextResponse.json({ error: err.message || "Unable to delete event." }, { status: 500 });
  }
}
