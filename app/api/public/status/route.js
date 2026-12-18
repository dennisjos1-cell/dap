import { NextResponse } from "next/server";
import { getSetting } from "../../../../lib/supabase";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const recruitment = await getSetting("recruitment", {
      is_open: false,
      cohort_label: "June Recruitment",
      instructions: "Upload your resume to Google Drive and paste the link here.",
    });
    const portalInfo = await getSetting("portal_info", {
      drive_upload_guide: "",
    });
    return NextResponse.json({
      recruitment,
      drive_upload_guide: portalInfo.drive_upload_guide || "",
    });
  } catch (err) {
    return NextResponse.json(
      {
        recruitment: {
          is_open: false,
          cohort_label: "June Recruitment",
          instructions: "Recruitment settings are being configured.",
        },
        warning: err.message || "Database not yet configured.",
      },
      { status: 200 }
    );
  }
}
