import { NextResponse } from "next/server";
import { isStaff, requireAuth } from "../../../lib/session";
import { getSupabaseAdmin } from "../../../lib/supabase";
import { currentMonthKey, isValidMonth, previousMonthKey, safeInt, safeText } from "../../../lib/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request) {
  const { session, errorResponse } = await requireAuth(request);
  if (errorResponse) return errorResponse;

  try {
    const { searchParams } = new URL(request.url);
    const monthParam = searchParams.get("month");
    const month = isValidMonth(monthParam) ? monthParam : currentMonthKey();
    const prevMonth = previousMonthKey(month);

    const db = getSupabaseAdmin();

    if (!isStaff(session)) {
      const { data, error } = await db
        .from("performance_reviews")
        .select("*")
        .eq("member_id", session.memberId)
        .order("review_month", { ascending: false });
      if (error) throw error;
      return NextResponse.json({ month, reviews: data || [] });
    }

    const monthStart = `${month}-01`;
    const [y, m] = month.split("-").map(Number);
    const nextDate = new Date(y, m, 1).toISOString().slice(0, 10);

    const [membersRes, reviewsRes, prevReviewsRes, assignRes, eventsRes, contentRes] = await Promise.all([
      db.from("members").select("id, enrollment_no, full_name, year, role, head_portfolio, status").eq("status", "active").order("full_name"),
      db.from("performance_reviews").select("*").eq("review_month", month),
      db.from("performance_reviews").select("member_id, total_score, warning_issued").eq("review_month", prevMonth),
      db.from("event_assignments").select("member_id, event_id, attendance_status"),
      db.from("events").select("id, event_date").gte("event_date", monthStart).lt("event_date", nextDate),
      db.from("content_submissions").select("submitted_by, created_at").gte("created_at", `${monthStart}T00:00:00Z`).lt("created_at", `${nextDate}T00:00:00Z`),
    ]);

    const monthEventIds = new Set((eventsRes.data || []).map((e) => e.id));
    const eventCountByMember = new Map();
    for (const a of assignRes.data || []) {
      if (monthEventIds.has(a.event_id) && ["checked_in", "completed"].includes(a.attendance_status)) {
        eventCountByMember.set(a.member_id, (eventCountByMember.get(a.member_id) || 0) + 1);
      }
    }

    const contentCountByMember = new Map();
    for (const c of contentRes.data || []) {
      if (c.submitted_by) {
        contentCountByMember.set(c.submitted_by, (contentCountByMember.get(c.submitted_by) || 0) + 1);
      }
    }

    const reviewByMember = new Map((reviewsRes.data || []).map((r) => [r.member_id, r]));
    const prevByMember = new Map((prevReviewsRes.data || []).map((r) => [r.member_id, r]));

    const rows = (membersRes.data || []).map((mem) => {
      const existing = reviewByMember.get(mem.id) || null;
      const prev = prevByMember.get(mem.id) || null;
      return {
        member: mem,
        auto_events_covered: eventCountByMember.get(mem.id) || 0,
        auto_content_delivered: contentCountByMember.get(mem.id) || 0,
        previous_month_warning: Boolean(prev?.warning_issued || (prev && prev.total_score < 5)),
        review: existing,
      };
    });

    return NextResponse.json({ month, prev_month: prevMonth, rows });
  } catch (err) {
    return NextResponse.json({ error: err.message || "Unable to load performance data." }, { status: 500 });
  }
}

export async function POST(request) {
  const { session, errorResponse } = await requireAuth(request, ["coordinator", "head"]);
  if (errorResponse) return errorResponse;

  try {
    const body = await request.json();
    const memberId = body.member_id;
    const reviewMonth = isValidMonth(body.review_month) ? body.review_month : currentMonthKey();

    if (!memberId) {
      return NextResponse.json({ error: "Member is required." }, { status: 400 });
    }

    const payload = {
      member_id: memberId,
      review_month: reviewMonth,
      events_covered: safeInt(body.events_covered, 0, 0, 100),
      content_delivered: safeInt(body.content_delivered, 0, 0, 100),
      punctuality_score: safeInt(body.punctuality_score, 3, 0, 3),
      quality_score: safeInt(body.quality_score, 3, 0, 3),
      conduct_score: safeInt(body.conduct_score, 2, 0, 2),
      initiative_score: safeInt(body.initiative_score, 2, 0, 2),
      stipend_recommended: body.stipend_recommended !== false,
      warning_issued: Boolean(body.warning_issued),
      reviewer_note: safeText(body.reviewer_note, 600) || null,
      reviewed_by: session.fullName,
    };

    const db = getSupabaseAdmin();
    const { data, error } = await db
      .from("performance_reviews")
      .upsert(payload, { onConflict: "member_id,review_month" })
      .select("*")
      .single();

    if (error) throw error;
    return NextResponse.json({ review: data, message: "Monthly scorecard saved." });
  } catch (err) {
    return NextResponse.json({ error: err.message || "Unable to save review." }, { status: 500 });
  }
}
