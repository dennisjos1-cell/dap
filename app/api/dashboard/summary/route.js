import { NextResponse } from "next/server";
import { isCoordinator, isStaff, requireAuth } from "../../../../lib/session";
import { getSupabaseAdmin } from "../../../../lib/supabase";
import { currentMonthKey } from "../../../../lib/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request) {
  const { session, errorResponse } = await requireAuth(request);
  if (errorResponse) return errorResponse;

  try {
    const db = getSupabaseAdmin();
    const month = currentMonthKey();

    const [
      membersRes,
      eventsRes,
      contentRes,
      resetsRes,
      batchRes,
      announcementsRes,
    ] = await Promise.all([
      db.from("members").select("id, status, role, pin_hash"),
      db.from("events").select("id, status, event_date"),
      db.from("content_submissions").select("id, status, is_evergreen_backup, submitted_by"),
      isCoordinator(session)
        ? db.from("pin_reset_requests").select("id, status").eq("status", "pending")
        : Promise.resolve({ data: [] }),
      db.from("stipend_batches").select("*").order("stipend_month", { ascending: false }).limit(1),
      db.from("announcements").select("*").order("is_pinned", { ascending: false }).order("created_at", { ascending: false }).limit(8),
    ]);

    const members = membersRes.data || [];
    const events = eventsRes.data || [];
    const content = contentRes.data || [];
    const pendingResets = (resetsRes.data || []).length;
    const latestBatch = (batchRes.data || [])[0] || null;
    const allAnnouncements = announcementsRes.data || [];
    const announcements = isStaff(session)
      ? allAnnouncements
      : allAnnouncements.filter((a) => a.audience === "all");

    let myAssignmentsCount = 0;
    let mySubmissionsCount = 0;
    if (session.memberId) {
      const { count } = await db
        .from("event_assignments")
        .select("id", { count: "exact", head: true })
        .eq("member_id", session.memberId)
        .in("attendance_status", ["assigned", "checked_in"]);
      myAssignmentsCount = count || 0;
      mySubmissionsCount = content.filter((c) => c.submitted_by === session.memberId).length;
    }

    const activeMembers = members.filter((m) => m.status === "active");
    const todayStr = new Date().toISOString().slice(0, 10);

    return NextResponse.json({
      current_month: month,
      kpis: {
        active_members: activeMembers.length,
        heads_count: activeMembers.filter((m) => m.role === "head").length,
        bench_count: members.filter((m) => m.status === "bench").length,
        pins_pending_setup: activeMembers.filter((m) => !m.pin_hash).length,
        pending_events: events.filter((e) => e.status === "pending").length,
        upcoming_events: events.filter(
          (e) => e.event_date >= todayStr && e.status !== "cancelled" && e.status !== "completed"
        ).length,
        pending_head_review: content.filter((c) => c.status === "submitted").length,
        pending_coord_review: content.filter((c) => c.status === "head_approved").length,
        ready_to_post: content.filter((c) => c.status === "coordinator_approved" || c.status === "scheduled").length,
        published_total: content.filter((c) => c.status === "published").length,
        evergreen_backup_count: content.filter((c) => c.is_evergreen_backup).length,
        pending_pin_resets: pendingResets,
        my_assignments: myAssignmentsCount,
        my_submissions: mySubmissionsCount,
      },
      latest_stipend_batch: latestBatch,
      announcements,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err.message || "Unable to load summary." },
      { status: 500 }
    );
  }
}
