import { NextResponse } from "next/server";
import { isCoordinator, isStaff, requireAuth } from "../../../../lib/session";
import { getSupabaseAdmin } from "../../../../lib/supabase";
import { extractDriveFileId, isSafeHttpUrl } from "../../../../lib/drive";
import { safeInt, safeText } from "../../../../lib/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function PATCH(request, { params }) {
  const { session, errorResponse } = await requireAuth(request);
  if (errorResponse) return errorResponse;

  try {
    const id = params?.id;
    const body = await request.json();
    const db = getSupabaseAdmin();

    const { data: existing, error: fetchErr } = await db
      .from("content_submissions")
      .select("*")
      .eq("id", id)
      .single();

    if (fetchErr || !existing) {
      return NextResponse.json({ error: "Submission not found." }, { status: 404 });
    }

    if (!isStaff(session)) {
      if (existing.submitted_by !== session.memberId) {
        return NextResponse.json({ error: "You can only edit your own submissions." }, { status: 403 });
      }
      if (!["submitted", "edits_requested"].includes(existing.status)) {
        return NextResponse.json(
          { error: "This submission can no longer be edited because review has progressed." },
          { status: 400 }
        );
      }
      const patch = { status: "submitted" };
      if (body.drive_url !== undefined) {
        const clean = safeText(body.drive_url, 600);
        if (!isSafeHttpUrl(clean)) {
          return NextResponse.json({ error: "Invalid Drive / YouTube URL." }, { status: 400 });
        }
        patch.drive_url = clean;
        patch.drive_file_id = extractDriveFileId(clean);
      }
      if (body.proposed_caption !== undefined) {
        patch.proposed_caption = safeText(body.proposed_caption, 3000) || null;
      }
      if (body.title !== undefined) {
        patch.title = safeText(body.title, 180) || existing.title;
      }
      const { error } = await db.from("content_submissions").update(patch).eq("id", id);
      if (error) throw error;
      return NextResponse.json({ message: "Updated submission sent back for review." });
    }

    const action = body.action;
    const patch = {};

    if (action === "head_forward") {
      patch.status = "head_approved";
      patch.head_reviewer_id = session.memberId || null;
      patch.head_notes = safeText(body.note, 1000) || null;
      patch.head_reviewed_at = new Date().toISOString();
    } else if (action === "request_edits") {
      patch.status = "edits_requested";
      if (isCoordinator(session)) {
        patch.coordinator_notes = safeText(body.note, 1000) || null;
        patch.coordinator_reviewed_at = new Date().toISOString();
      } else {
        patch.head_reviewer_id = session.memberId || null;
        patch.head_notes = safeText(body.note, 1000) || null;
        patch.head_reviewed_at = new Date().toISOString();
      }
    } else if (action === "reject") {
      patch.status = "rejected";
      if (isCoordinator(session)) {
        patch.coordinator_notes = safeText(body.note, 1000) || null;
        patch.coordinator_reviewed_at = new Date().toISOString();
      } else {
        patch.head_reviewer_id = session.memberId || null;
        patch.head_notes = safeText(body.note, 1000) || null;
        patch.head_reviewed_at = new Date().toISOString();
      }
    } else if (action === "coordinator_approve") {
      if (!isCoordinator(session)) {
        return NextResponse.json(
          { error: "Only the DAP Coordinator can grant final posting approval." },
          { status: 403 }
        );
      }
      patch.status = "coordinator_approved";
      patch.coordinator_notes = safeText(body.note, 1000) || null;
      patch.brand_safety_checks =
        body.brand_safety_checks && typeof body.brand_safety_checks === "object"
          ? body.brand_safety_checks
          : {};
      patch.coordinator_reviewed_at = new Date().toISOString();
    } else if (action === "schedule") {
      if (!["coordinator_approved", "scheduled"].includes(existing.status)) {
        return NextResponse.json(
          { error: "Content must be approved by the Coordinator before scheduling." },
          { status: 400 }
        );
      }
      patch.status = "scheduled";
      patch.target_date =
        body.target_date && /^\d{4}-\d{2}-\d{2}$/.test(body.target_date)
          ? body.target_date
          : existing.target_date;
    } else if (action === "mark_published") {
      if (!["coordinator_approved", "scheduled", "published"].includes(existing.status)) {
        return NextResponse.json(
          { error: "Only Coordinator-approved content can be marked as published." },
          { status: 400 }
        );
      }
      const pubUrl = safeText(body.published_url, 600);
      if (pubUrl && !isSafeHttpUrl(pubUrl)) {
        return NextResponse.json({ error: "Published link must start with https://." }, { status: 400 });
      }
      patch.status = "published";
      patch.published_url = pubUrl || existing.published_url;
      patch.published_at = existing.published_at || new Date().toISOString();
      patch.published_by_label = session.fullName;
    } else if (action === "toggle_evergreen") {
      patch.is_evergreen_backup = Boolean(body.is_evergreen_backup);
    } else if (action === "update_stats") {
      patch.views_count = safeInt(body.views_count, existing.views_count || 0);
      patch.likes_count = safeInt(body.likes_count, existing.likes_count || 0);
      patch.shares_count = safeInt(body.shares_count, existing.shares_count || 0);
      if (body.published_url !== undefined) {
        const clean = safeText(body.published_url, 600);
        if (clean && !isSafeHttpUrl(clean)) {
          return NextResponse.json({ error: "Invalid URL." }, { status: 400 });
        }
        patch.published_url = clean || null;
      }
    } else {
      return NextResponse.json({ error: "Unknown action." }, { status: 400 });
    }

    const { error } = await db.from("content_submissions").update(patch).eq("id", id);
    if (error) throw error;
    return NextResponse.json({ message: "Submission updated." });
  } catch (err) {
    return NextResponse.json({ error: err.message || "Unable to update submission." }, { status: 500 });
  }
}

export async function DELETE(request, { params }) {
  const { errorResponse } = await requireAuth(request, ["coordinator"]);
  if (errorResponse) return errorResponse;

  try {
    const db = getSupabaseAdmin();
    const { error } = await db.from("content_submissions").delete().eq("id", params?.id);
    if (error) throw error;
    return NextResponse.json({ message: "Submission deleted." });
  } catch (err) {
    return NextResponse.json({ error: err.message || "Unable to delete submission." }, { status: 500 });
  }
}
