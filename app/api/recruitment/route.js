import { NextResponse } from "next/server";
import { requireAuth } from "../../../lib/session";
import { getSetting, getSupabaseAdmin } from "../../../lib/supabase";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request) {
  const { errorResponse } = await requireAuth(request, ["coordinator", "head"]);
  if (errorResponse) return errorResponse;

  try {
    const db = getSupabaseAdmin();
    const [appsRes, settings] = await Promise.all([
      db.from("recruitment_applications").select("*").order("created_at", { ascending: false }),
      getSetting("recruitment", {
        is_open: false,
        cohort_label: "June Recruitment",
        instructions: "",
      }),
    ]);

    if (appsRes.error) throw appsRes.error;
    return NextResponse.json({
      applications: appsRes.data || [],
      settings,
    });
  } catch (err) {
    return NextResponse.json({ error: err.message || "Unable to fetch applications." }, { status: 500 });
  }
}
