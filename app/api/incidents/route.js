import { NextResponse } from "next/server";
import { requireAuth } from "../../../lib/session";
import { getSupabaseAdmin } from "../../../lib/supabase";
import { fetchMembersMap, pickMemberSummary } from "../../../lib/members-map";
import { safeText } from "../../../lib/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request) {
  const { errorResponse } = await requireAuth(request, ["coordinator", "head"]);
  if (errorResponse) return errorResponse;

  try {
    const db = getSupabaseAdmin();
    const [incRes, membersMap, eventsRes] = await Promise.all([
      db.from("incidents").select("*").order("created_at", { ascending: false }).limit(100),
      fetchMembersMap(db),
      db.from("events").select("id, tracking_code, event_name"),
    ]);
    if (incRes.error) throw incRes.error;
    const evMap = new Map((eventsRes.data || []).map((e) => [e.id, e]));

    const incidents = (incRes.data || []).map((inc) => ({
      ...inc,
      member: pickMemberSummary(membersMap, inc.member_id),
      event: inc.event_id ? evMap.get(inc.event_id) || null : null,
    }));

    return NextResponse.json({ incidents });
  } catch (err) {
    return NextResponse.json({ error: err.message || "Unable to load incidents." }, { status: 500 });
  }
}

export async function POST(request) {
  const { session, errorResponse } = await requireAuth(request, ["coordinator", "head"]);
  if (errorResponse) return errorResponse;

  try {
    const body = await request.json();
    const title = safeText(body.title, 180);
    const description = safeText(body.description, 1500);
    const severity = ["low", "medium", "high"].includes(body.severity) ? body.severity : "low";

    if (!title || !description) {
      return NextResponse.json({ error: "Title and description are required." }, { status: 400 });
    }

    const db = getSupabaseAdmin();
    const { data, error } = await db
      .from("incidents")
      .insert({
        event_id: body.event_id || null,
        member_id: body.member_id || null,
        severity,
        title,
        description,
        status: "open",
        created_by: session.fullName,
      })
      .select("*")
      .single();

    if (error) throw error;
    return NextResponse.json({ incident: data, message: "Incident logged privately." }, { status: 201 });
  } catch (err) {
    return NextResponse.json({ error: err.message || "Unable to log incident." }, { status: 500 });
  }
}
