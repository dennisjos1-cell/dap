import { NextResponse } from "next/server";
import { requireAuth } from "../../../lib/session";
import { getSupabaseAdmin } from "../../../lib/supabase";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request) {
  const { errorResponse } = await requireAuth(request);
  if (errorResponse) return errorResponse;

  try {
    const db = getSupabaseAdmin();
    const { data, error } = await db.from("portal_settings").select("id, value, updated_at");
    if (error) throw error;

    const settings = {};
    for (const row of data || []) settings[row.id] = row.value;
    return NextResponse.json({ settings });
  } catch (err) {
    return NextResponse.json({ error: err.message || "Unable to load settings." }, { status: 500 });
  }
}

export async function PATCH(request) {
  const { errorResponse } = await requireAuth(request, ["coordinator"]);
  if (errorResponse) return errorResponse;

  try {
    const body = await request.json();
    const key = body.key;
    const allowedKeys = ["recruitment", "stipend_defaults", "brand_safety_rules", "portal_info"];

    if (!allowedKeys.includes(key) || body.value === undefined) {
      return NextResponse.json({ error: "Invalid setting key or value." }, { status: 400 });
    }

    const db = getSupabaseAdmin();
    const { error } = await db
      .from("portal_settings")
      .upsert({ id: key, value: body.value }, { onConflict: "id" });

    if (error) throw error;
    return NextResponse.json({ message: "Settings saved." });
  } catch (err) {
    return NextResponse.json({ error: err.message || "Unable to save settings." }, { status: 500 });
  }
}
