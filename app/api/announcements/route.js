import { NextResponse } from "next/server";
import { isStaff, requireAuth } from "../../../lib/session";
import { getSupabaseAdmin } from "../../../lib/supabase";
import { safeText } from "../../../lib/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request) {
  const { session, errorResponse } = await requireAuth(request);
  if (errorResponse) return errorResponse;

  try {
    const db = getSupabaseAdmin();
    let query = db
      .from("announcements")
      .select("*")
      .order("is_pinned", { ascending: false })
      .order("created_at", { ascending: false })
      .limit(50);

    if (!isStaff(session)) {
      query = query.eq("audience", "all");
    }

    const { data, error } = await query;
    if (error) throw error;
    return NextResponse.json({ announcements: data || [] });
  } catch (err) {
    return NextResponse.json({ error: err.message || "Unable to load announcements." }, { status: 500 });
  }
}

export async function POST(request) {
  const { session, errorResponse } = await requireAuth(request, ["coordinator", "head"]);
  if (errorResponse) return errorResponse;

  try {
    const body = await request.json();
    const title = safeText(body.title, 180);
    const content = safeText(body.body, 2000);
    const audience = body.audience === "heads_only" ? "heads_only" : "all";
    const isPinned = Boolean(body.is_pinned);

    if (!title || !content) {
      return NextResponse.json({ error: "Title and message are required." }, { status: 400 });
    }

    const db = getSupabaseAdmin();
    const { data, error } = await db
      .from("announcements")
      .insert({
        title,
        body: content,
        audience,
        is_pinned: isPinned,
        created_by: session.fullName,
      })
      .select("*")
      .single();

    if (error) throw error;
    return NextResponse.json({ announcement: data, message: "Notice posted." }, { status: 201 });
  } catch (err) {
    return NextResponse.json({ error: err.message || "Unable to post notice." }, { status: 500 });
  }
}
