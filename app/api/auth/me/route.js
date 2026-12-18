import { NextResponse } from "next/server";
import { getActiveSession } from "../../../../lib/session";
import { getSetting } from "../../../../lib/supabase";
import { DEFAULT_BRAND_SAFETY_RULES } from "../../../../lib/constants";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request) {
  try {
    const session = await getActiveSession(request);
    if (!session) {
      return NextResponse.json({ authenticated: false, user: null }, { status: 401 });
    }
    const brandSafetyRules = await getSetting("brand_safety_rules", DEFAULT_BRAND_SAFETY_RULES);
    const stipendDefaults = await getSetting("stipend_defaults", {
      monthly_amount: 6000,
      disbursement_note: "Stipend notes are processed in the last week of every month and take 20–25 days for HQ approval.",
    });
    const portalInfo = await getSetting("portal_info", { drive_upload_guide: "" });
    const recruitment = await getSetting("recruitment", {
      is_open: false,
      cohort_label: "June Recruitment",
    });

    return NextResponse.json({
      authenticated: true,
      user: session,
      settings: {
        brand_safety_rules: brandSafetyRules,
        stipend_defaults: stipendDefaults,
        portal_info: portalInfo,
        recruitment,
        gemini_configured: Boolean((process.env.GEMINI_API_KEY || "").trim()),
      },
    });
  } catch (err) {
    return NextResponse.json(
      { error: err.message || "Unable to verify session." },
      { status: 500 }
    );
  }
}
