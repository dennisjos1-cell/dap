import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "../../../../lib/supabase";
import { hashSecret, verifySecret } from "../../../../lib/crypto";
import { isValidOtp, isValidPin, normalizeEnrollment } from "../../../../lib/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request) {
  try {
    const body = await request.json();
    const enrollmentNo = normalizeEnrollment(body.enrollment_no);
    const resetCode = String(body.reset_code || "").trim();
    const newPin = String(body.new_pin || "").trim();
    const confirmPin = String(body.confirm_pin || "").trim();

    if (!enrollmentNo) {
      return NextResponse.json({ error: "Enter your Enrollment Number." }, { status: 400 });
    }
    if (!isValidOtp(resetCode)) {
      return NextResponse.json(
        { error: "Enter the 6-digit One-Time Reset Code sent by the Coordinator." },
        { status: 400 }
      );
    }
    if (!isValidPin(newPin)) {
      return NextResponse.json(
        { error: "New PIN must be 4 to 6 digits (numbers only)." },
        { status: 400 }
      );
    }
    if (newPin !== confirmPin) {
      return NextResponse.json(
        { error: "New PIN and Confirm PIN do not match." },
        { status: 400 }
      );
    }

    const db = getSupabaseAdmin();
    const { data: member } = await db
      .from("members")
      .select("id, enrollment_no, status")
      .eq("enrollment_no", enrollmentNo)
      .maybeSingle();

    if (!member || member.status !== "active") {
      return NextResponse.json(
        { error: "Invalid Enrollment Number or Reset Code." },
        { status: 400 }
      );
    }

    const { data: reqRow } = await db
      .from("pin_reset_requests")
      .select("id, status, code_hash, code_expires_at, verify_attempts")
      .eq("member_id", member.id)
      .eq("status", "code_issued")
      .order("approved_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (!reqRow || !reqRow.code_hash) {
      return NextResponse.json(
        {
          error:
            "No active Reset Code found for this Enrollment Number. Request a reset and ask the Coordinator to issue a code.",
        },
        { status: 400 }
      );
    }

    if (!reqRow.code_expires_at || new Date(reqRow.code_expires_at).getTime() < Date.now()) {
      await db.from("pin_reset_requests").update({ status: "expired" }).eq("id", reqRow.id);
      return NextResponse.json(
        {
          error:
            "This Reset Code has expired (codes are valid for 15 minutes). Please ask the Coordinator for a new code.",
        },
        { status: 400 }
      );
    }

    if ((reqRow.verify_attempts || 0) >= 5) {
      await db.from("pin_reset_requests").update({ status: "expired" }).eq("id", reqRow.id);
      return NextResponse.json(
        {
          error:
            "Too many incorrect attempts. This code has been cancelled for security. Request a new code from the Coordinator.",
        },
        { status: 429 }
      );
    }

    const codeValid = verifySecret(resetCode, reqRow.code_hash);
    if (!codeValid) {
      const nextAttempts = (reqRow.verify_attempts || 0) + 1;
      const updateObj = { verify_attempts: nextAttempts };
      if (nextAttempts >= 5) updateObj.status = "expired";
      await db.from("pin_reset_requests").update(updateObj).eq("id", reqRow.id);

      const left = Math.max(0, 5 - nextAttempts);
      return NextResponse.json(
        {
          error:
            left > 0
              ? `Incorrect Reset Code. (${left} attempt${left === 1 ? "" : "s"} remaining)`
              : "Incorrect Reset Code. Maximum attempts reached — code cancelled.",
        },
        { status: 400 }
      );
    }

    const newHash = hashSecret(newPin);
    const { error: memErr } = await db
      .from("members")
      .update({
        pin_hash: newHash,
        pin_set_at: new Date().toISOString(),
        failed_pin_attempts: 0,
        locked_until: null,
      })
      .eq("id", member.id);
    if (memErr) throw memErr;

    await db
      .from("pin_reset_requests")
      .update({ status: "used", used_at: new Date().toISOString(), code_hash: null })
      .eq("id", reqRow.id);

    return NextResponse.json({
      message: "Your PIN has been reset successfully! You can now sign in with your new PIN.",
    });
  } catch (err) {
    return NextResponse.json(
      { error: err.message || "Unable to complete PIN reset." },
      { status: 500 }
    );
  }
}
