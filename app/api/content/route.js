import { NextResponse } from "next/server";
import { isStaff, requireAuth } from "../../../lib/session";
import { getSupabaseAdmin } from "../../../lib/supabase";
import { fetchMembersMap, pickMemberSummary } from "../../../lib/members-map";
import { extractDriveFileId, isSafeHttpUrl } from "../../../lib/drive";
import { PLATFORMS } from "../../../lib/constants";
import { safeStringArray, safeText } from "../../../lib/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request) {
  const { session, errorResponse } = await requireAuth(request);
  if (errorResponse) return errorResponse;

  try {
    const db = getSupabaseAdmin();
    const [contentRes, membersMap, eventsRes] = await Promise.all([
      db.from("content_submissions").select("*").order("created_at", { ascending: false }).limit(250),
      fetchMembersMap(db),
      db.from("events").select("id, tracking_code, event_name, event_date"),
    ]);

    if (contentRes.error) throw contentRes.error;
    const eventsMap = new Map();
    for (const ev of eventsRes.data || []) eventsMap.set(ev.id, ev);

    let items = (contentRes.data || []).map((c) => ({
      ...c,
      submitter: pickMemberSummary(membersMap, c.submitted_by),
      head_reviewer: pickMemberSummary(membersMap, c.head_reviewer_id),
      event: c.event_id ? eventsMap.get(c.event_id) || null : null,
    }));

    if (!isStaff(session)) {
      items = items.filter((c) => c.submitted_by === session.memberId);
    }

    return NextResponse.json({ items });
  } catch (err) {
    return NextResponse.json({ error: err.message || "Unable to fetch submissions." }, { status: 500 });
  }
}

export async function POST(request) {
  const { session, errorResponse } = await requireAuth(request);
  if (errorResponse) return errorResponse;

  try {
    const body = await request.json();
    const title = safeText(body.title, 180);
    const contentType = [
      "reel",
      "youtube_video",
      "photo_set",
      "interview",
      "meme_fun",
      "ibsat_promo",
      "placement_story",
      "campus_feature",
      "other",
    ].includes(body.content_type)
      ? body.content_type
      : "reel";
    const category = [
      "general",
      "ibsat",
      "event",
      "placement",
      "guest_speaker",
      "alumni",
      "campus_canteen",
      "fun_viral",
      "evergreen",
    ].includes(body.category)
      ? body.category
      : "general";
    const platforms = safeStringArray(body.platforms, PLATFORMS, 7);
    const driveUrl = safeText(body.drive_url, 600);
    const proposedCaption = safeText(body.proposed_caption, 3000);
    const targetDate = safeText(body.target_date, 20);
    const eventId = body.event_id || null;
    const isEvergreen = Boolean(body.is_evergreen_backup) || category === "evergreen";
    const isSensitive = Boolean(body.is_sensitive);

    if (!title || !driveUrl) {
      return NextResponse.json(
        { error: "Title and Google Drive / YouTube video link are required." },
        { status: 400 }
      );
    }
    if (!isSafeHttpUrl(driveUrl)) {
      return NextResponse.json(
        { error: "Please paste a valid https:// Google Drive or YouTube link." },
        { status: 400 }
      );
    }

    const db = getSupabaseAdmin();
    const initialStatus =
      session.role === "coordinator" && body.auto_approve === true
        ? "coordinator_approved"
        : session.role === "head"
        ? "head_approved"
        : "submitted";

    const { data, error } = await db
      .from("content_submissions")
      .insert({
        title,
        content_type: contentType,
        category,
        platforms: platforms.length ? platforms : ["Instagram"],
        event_id: eventId,
        submitted_by: session.memberId || null,
        submitted_by_label: session.fullName,
        drive_url: driveUrl,
        drive_file_id: extractDriveFileId(driveUrl),
        proposed_caption: proposedCaption || null,
        target_date: targetDate && /^\d{4}-\d{2}-\d{2}$/.test(targetDate) ? targetDate : null,
        is_evergreen_backup: isEvergreen,
        is_sensitive: isSensitive,
        status: initialStatus,
      })
      .select("*")
      .single();

    if (error) throw error;
    return NextResponse.json(
      { item: data, message: "Content submitted for review!" },
      { status: 201 }
    );
  } catch (err) {
    return NextResponse.json({ error: err.message || "Unable to submit content." }, { status: 500 });
  }
}
