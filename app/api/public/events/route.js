import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "../../../../lib/supabase";
import { generateTrackingCode } from "../../../../lib/crypto";
import { DELIVERABLE_OPTIONS, EVENT_TYPES } from "../../../../lib/constants";
import { isValidEmail, safeStringArray, safeText } from "../../../../lib/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const code = safeText(searchParams.get("code"), 40).toUpperCase();
    if (!code) {
      return NextResponse.json({ error: "Please enter a tracking ID." }, { status: 400 });
    }

    const db = getSupabaseAdmin();
    const { data: ev, error } = await db
      .from("events")
      .select("id, tracking_code, event_name, event_type, event_date, start_time, end_time, venue, deliverables, status, created_at, updated_at")
      .eq("tracking_code", code)
      .maybeSingle();

    if (error) throw error;
    if (!ev) {
      return NextResponse.json(
        { error: "No event request found with that Tracking ID. Please check and try again." },
        { status: 404 }
      );
    }

    const { count } = await db
      .from("event_assignments")
      .select("id", { count: "exact", head: true })
      .eq("event_id", ev.id);

    return NextResponse.json({
      event: {
        tracking_code: ev.tracking_code,
        event_name: ev.event_name,
        event_type: ev.event_type,
        event_date: ev.event_date,
        start_time: ev.start_time,
        end_time: ev.end_time,
        venue: ev.venue,
        deliverables: ev.deliverables || [],
        status: ev.status,
        assigned_count: count || 0,
        created_at: ev.created_at,
        updated_at: ev.updated_at,
      },
    });
  } catch (err) {
    return NextResponse.json(
      { error: err.message || "Unable to look up tracking ID." },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  try {
    const body = await request.json();
    const eventName = safeText(body.event_name, 160);
    const eventType = safeText(body.event_type, 80);
    const eventDate = safeText(body.event_date, 20);
    const startTime = safeText(body.start_time, 30);
    const endTime = safeText(body.end_time, 30);
    const venue = safeText(body.venue, 160);
    const facultyName = safeText(body.faculty_name, 120);
    const facultyDepartment = safeText(body.faculty_department, 120);
    const facultyEmail = safeText(body.faculty_email, 160).toLowerCase();
    const facultyPhone = safeText(body.faculty_phone, 30);
    const deliverables = safeStringArray(body.deliverables, DELIVERABLE_OPTIONS, 10);
    const instructions = safeText(body.instructions, 1500);

    if (!eventName || !eventDate || !startTime || !venue || !facultyName || !facultyEmail || !facultyPhone) {
      return NextResponse.json(
        { error: "Please fill in all required fields marked with *." },
        { status: 400 }
      );
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(eventDate)) {
      return NextResponse.json({ error: "Please choose a valid event date." }, { status: 400 });
    }
    if (!isValidEmail(facultyEmail)) {
      return NextResponse.json({ error: "Please enter a valid faculty email address." }, { status: 400 });
    }

    const validType = EVENT_TYPES.includes(eventType) ? eventType : "Other";
    const db = getSupabaseAdmin();

    // Retry rare tracking code collision up to 5 times
    let inserted = null;
    let lastError = null;
    for (let attempt = 0; attempt < 5; attempt++) {
      const trackingCode = generateTrackingCode();
      const { data, error } = await db
        .from("events")
        .insert({
          tracking_code: trackingCode,
          event_name: eventName,
          event_type: validType,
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
        .select("tracking_code, event_name, event_date, status")
        .single();

      if (!error && data) {
        inserted = data;
        break;
      }
      lastError = error;
      if (error && error.code !== "23505") break;
    }

    if (!inserted) {
      throw lastError || new Error("Could not submit event request.");
    }

    return NextResponse.json(
      {
        message: "Event coverage request submitted successfully.",
        event: inserted,
      },
      { status: 201 }
    );
  } catch (err) {
    return NextResponse.json(
      { error: err.message || "Unable to submit event request." },
      { status: 500 }
    );
  }
}
