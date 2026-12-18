import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "../../../../lib/supabase";
import { normalizeEnrollment, safeText } from "../../../../lib/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request) {
  try {
    const body = await request.json();
    const enrollmentNo = normalizeEnrollment(body.enrollment_no);
    const note = safeText(body.note, 300);

    if (!enrollmentNo) {
      return NextResponse.json(
        { error: "Please enter your Enrollment Number." },
        { status: 400 }
      );
    }

    const genericMessage =
      "If this Enrollment Number is active in the DAP roster, your reset request has been sent to the Coordinator. Please message the Coordinator on WhatsApp to verify your identity and receive your 6-digit One-Time Reset Code.";

    const db = getSupabaseAdmin();
    const { data: member } = await db
      .from("members")
      .select("id, enrollment_no, status")
      .eq("enrollment_no", enrollmentNo)
      .maybeSingle();

    if (member && member.status === "active") {
      await db
        .from("pin_reset_requests")
        .update({ status: "expired" })
        .eq("member_id", member.id)
        .in("status", ["pending", "code_issued"]);

      await db.from("pin_reset_requests").insert({
        member_id: member.id,
        enrollment_no: member.enrollment_no,
        status: "pending",
        student_note: note || null,
      });
    }

    return NextResponse.json({ message: genericMessage });
  } catch (err) {
    return NextResponse.json(
      { error: err.message || "Unable to submit reset request." },
      { status: 500 }
    );
  }
}
