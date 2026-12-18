import { NextResponse } from "next/server";
import { isStaff, requireAuth } from "../../../lib/session";
import { getSupabaseAdmin } from "../../../lib/supabase";
import { fetchMembersMap, pickMemberSummary } from "../../../lib/members-map";
import { generateTrackingCode } from "../../../lib/crypto";
import { DELIVERABLE_OPTIONS, EVENT_TYPES } from "../../../lib/constants";
import { safeStringArray, safeText } from "../../../lib/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request) {
  const { session, errorResponse } = await requireAuth(request);
  if (errorResponse) return errorResponse;

  try {
    const db = getSupabaseAdmin();
    const [eventsRes, assignRes, membersMap] = await Promise.all([
      db.from("events").select("*").order("event_date", { ascending: false }).limit(200),
      db.from("event_assignments").select("*"),
      fetchMembersMap(db),
    ]);

    if (eventsRes.error) throw eventsRes.error;
    if (assignRes.error) throw assignRes.error;

    const assignByEvent = new Map();
    for (const a of assignRes.data || []) {
      const enriched = {
        ...a,
        member: pickMemberSummary(membersMap, a.member_id),
      };
      if (!assignByEvent.has(a.event_id)) assignByEvent.set(a.event_id, []);
      assignByEvent.get(a.event_id).push(enriched);
    }

    let events = (eventsRes.data || []).map((ev) => ({
      ...ev,
      assigned_head: pickMemberSummary(membersMap, ev.assigned_head_id),
      assignments: assignByEvent.get(ev.id) || [],
    }));

    if (!isStaff(session)) {
      events = events.filter((ev) =>
        ev.assignments.some((a) => a.member_id === session.memberId)
      );
    }

    return NextResponse.json({ events });
  } catch (err) {
    return NextResponse.json({ error: err.message || "Unable to fetch events." }, { status: 500 });
  }
}

export async function POST(request) {
  const { errorResponse } = await requireAuth(request, ["coordinator", "head"]);
  if (errorResponse) return errorResponse;

  try {
    const body = await request.json();
    const eventName = safeText(body.event_name, 160);
    const eventType = EVENT_TYPES.includes(body.event_type) ? body.event_type : "Other";
    const eventDate = safeText(body.event_date, 20);
    const startTime = safeText(body.start_time, 30) || "10:00";
    const endTime = safeText(body.end_time, 30);
    const venue = safeText(body.venue, 160);
    const facultyName = safeText(body.faculty_name, 120);
    const facultyDepartment = safeText(body.faculty_department, 120);
    const facultyEmail = safeText(body.faculty_email, 160) || "internal@ibsindia.org";
    const facultyPhone = safeText(body.faculty_phone, 30) || "N/A";
    const deliverables = safeStringArray(body.deliverables, DELIVERABLE_OPTIONS, 10);
    const instructions = safeText(body.instructions, 1500);

    if (!eventName || !eventDate || !venue || !facultyName) {
      return NextResponse.json(
        { error: "Event Name, Date, Venue, and Faculty Coordinator are required." },
        { status: 400 }
      );
    }

    const db = getSupabaseAdmin();
    const { data, error } = await db
      .from("events")
      .insert({
        tracking_code: generateTrackingCode(),
        event_name: eventName,
        event_type: eventType,
        event_date: eventDate,
        start_time: startTime,
        end_time: endTime || null,
        venue,
        faculty_name: facultyName,
        faculty_department: facultyDepartment || null,
        faculty_email: facultyEmail,
        faculty_phone: facultyPhone,
        deliverables: deliverables.length ? deliverables : ["Photos"],
        instructions: instructions || null,
        status: "pending",
      })
      .select("*")
      .single();

    if (error) throw error;
    return NextResponse.json({ event: data, message: "Event added." }, { status: 201 });
  } catch (err) {
    return NextResponse.json({ error: err.message || "Unable to create event." }, { status: 500 });
  }
}
