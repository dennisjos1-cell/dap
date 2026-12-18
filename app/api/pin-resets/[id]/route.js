import { NextResponse } from "next/server";
import { requireAuth } from "../../../../lib/session";
import { getSupabaseAdmin } from "../../../../lib/supabase";
import { generateSixDigitOtp, hashSecret } from "../../../../lib/crypto";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request, { params }) {
  const { errorResponse } = await requireAuth(request, ["coordinator"]);
  if (errorResponse) return errorResponse;

  try {
    const id = params?.id;
    const body = await request.json();
    const action = body.action;

    const db = getSupabaseAdmin();
    const { data: reqRow, error: fetchErr } = await db
      .from("pin_reset_requests")
      .select("id, member_id, enrollment_no, status")
      .eq("id", id)
      .single();

    if (fetchErr || !reqRow) {
      return NextResponse.json({ error: "Reset request not found." }, { status: 404 });
    }

    if (action === "reject") {
      const { error } = await db
        .from("pin_reset_requests")
        .update({ status: "rejected", code_hash: null })
        .eq("id", id);
      if (error) throw error;
      return NextResponse.json({ message: "Reset request rejected." });
    }

    if (action === "issue_code") {
      const { data: member } = await db
        .from("members")
        .select("id, full_name, phone, enrollment_no, status")
        .eq("id", reqRow.member_id)
        .single();

      if (!member || member.status !== "active") {
        return NextResponse.json(
          { error: "Cannot issue a reset code for an inactive or resigned student." },
          { status: 400 }
        );
      }

      const plainOtp = generateSixDigitOtp();
      const otpHash = hashSecret(plainOtp);
      const expiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString();

      const { error } = await db
        .from("pin_reset_requests")
        .update({
          status: "code_issued",
          code_hash: otpHash,
          code_expires_at: expiresAt,
          verify_attempts: 0,
          approved_at: new Date().toISOString(),
        })
        .eq("id", id);

      if (error) throw error;

      return NextResponse.json({
        reset_code: plainOtp,
        expires_at: expiresAt,
        member_name: member.full_name,
        enrollment_no: member.enrollment_no,
        message: "One-Time Reset Code generated. It expires in 15 minutes and will only be shown once.",
      });
    }

    return NextResponse.json({ error: "Invalid action." }, { status: 400 });
  } catch (err) {
    return NextResponse.json(
      { error: err.message || "Unable to process reset request." },
      { status: 500 }
    );
  }
}
