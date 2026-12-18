import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "../../../../lib/supabase";
import { hashSecret } from "../../../../lib/crypto";
import { createSessionToken, setSessionCookie } from "../../../../lib/session";
import { isValidPin, normalizeEnrollment } from "../../../../lib/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request) {
  try {
    const body = await request.json();
    const enrollmentNo = normalizeEnrollment(body.enrollment_no);
    const pin = String(body.pin || "").trim();
    const confirmPin = String(body.confirm_pin || "").trim();

    if (!enrollmentNo) {
      return NextResponse.json({ error: "Enter your Enrollment Number." }, { status: 400 });
    }
    if (!isValidPin(pin)) {
      return NextResponse.json(
        { error: "PIN must be 4 to 6 digits (numbers only)." },
        { status: 400 }
      );
    }
    if (pin !== confirmPin) {
      return NextResponse.json({ error: "PIN and Confirm PIN do not match." }, { status: 400 });
    }

    const db = getSupabaseAdmin();
    const { data: member, error } = await db
      .from("members")
      .select("id, enrollment_no, full_name, year, role, head_portfolio, status, pin_hash")
      .eq("enrollment_no", enrollmentNo)
      .maybeSingle();

    if (error) throw error;
    if (!member) {
      return NextResponse.json(
        {
          error:
            "Enrollment Number not found in the active DAP roster. Ask the Coordinator to add you first.",
        },
        { status: 404 }
      );
    }
    if (member.status !== "active") {
      return NextResponse.json(
        { error: "Only active DAP members can activate a portal login." },
        { status: 403 }
      );
    }
    if (member.pin_hash) {
      return NextResponse.json(
        {
          error:
            "A PIN is already set for this Enrollment Number. Use 'Sign In', or click 'Forgot PIN?' to request a reset code from the Coordinator.",
        },
        { status: 409 }
      );
    }

    const pinHash = hashSecret(pin);
    const { error: updateError } = await db
      .from("members")
      .update({
        pin_hash: pinHash,
        pin_set_at: new Date().toISOString(),
        failed_pin_attempts: 0,
        locked_until: null,
      })
      .eq("id", member.id);

    if (updateError) throw updateError;

    const token = createSessionToken({
      role: member.role,
      memberId: member.id,
      enrollmentNo: member.enrollment_no,
    });

    const res = NextResponse.json({
      message: "PIN created successfully! Logging you in...",
      user: {
        role: member.role,
        memberId: member.id,
        enrollmentNo: member.enrollment_no,
        fullName: member.full_name,
        year: member.year,
        headPortfolio: member.head_portfolio,
      },
    });
    setSessionCookie(res, token);
    return res;
  } catch (err) {
    return NextResponse.json(
      { error: err.message || "Could not set PIN." },
      { status: 500 }
    );
  }
}
