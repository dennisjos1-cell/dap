import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "../../../../lib/supabase";
import { timingSafeStringEqual, verifySecret } from "../../../../lib/crypto";
import { createSessionToken, setSessionCookie } from "../../../../lib/session";
import { isValidPin, normalizeEnrollment, safeText } from "../../../../lib/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request) {
  try {
    const body = await request.json();
    const mode = body.mode === "coordinator" ? "coordinator" : "member";

    if (mode === "coordinator") {
      const email = safeText(body.email, 160).toLowerCase();
      const password = String(body.password || "");
      const expectedEmail = (process.env.COORDINATOR_EMAIL || "").trim().toLowerCase();
      const expectedPassword = String(process.env.COORDINATOR_PASSWORD || "");

      if (!expectedEmail || !expectedPassword) {
        return NextResponse.json(
          {
            error:
              "Coordinator credentials are not set yet. Configure COORDINATOR_EMAIL and COORDINATOR_PASSWORD in Vercel environment variables.",
          },
          { status: 500 }
        );
      }

      const emailOk = timingSafeStringEqual(email, expectedEmail);
      const passOk = timingSafeStringEqual(password, expectedPassword);
      if (!emailOk || !passOk) {
        return NextResponse.json({ error: "Invalid coordinator email or password." }, { status: 401 });
      }

      const token = createSessionToken({
        role: "coordinator",
        email: expectedEmail,
      });
      const res = NextResponse.json({
        user: {
          role: "coordinator",
          fullName: "DAP Coordinator",
          enrollmentNo: "COORDINATOR",
          email: expectedEmail,
        },
      });
      setSessionCookie(res, token);
      return res;
    }

    // Student / DAP Head Enrollment Number + PIN login
    const enrollmentNo = normalizeEnrollment(body.enrollment_no);
    const pin = String(body.pin || "").trim();

    if (!enrollmentNo || !isValidPin(pin)) {
      return NextResponse.json(
        { error: "Enter your Enrollment Number and your 4–6 digit PIN." },
        { status: 400 }
      );
    }

    const db = getSupabaseAdmin();
    const { data: member, error } = await db
      .from("members")
      .select("id, enrollment_no, full_name, year, role, head_portfolio, status, pin_hash, failed_pin_attempts, locked_until")
      .eq("enrollment_no", enrollmentNo)
      .maybeSingle();

    if (error) throw error;
    if (!member) {
      return NextResponse.json({ error: "Invalid Enrollment Number or PIN." }, { status: 401 });
    }
    if (member.status !== "active") {
      return NextResponse.json(
        { error: "Your DAP account is not currently active. Please contact the DAP Coordinator." },
        { status: 403 }
      );
    }
    if (!member.pin_hash) {
      return NextResponse.json(
        {
          error:
            "You haven't set your PIN yet. Switch to the 'First-Time Set PIN' tab to create one.",
        },
        { status: 400 }
      );
    }

    if (member.locked_until) {
      const lockTime = new Date(member.locked_until).getTime();
      if (lockTime > Date.now()) {
        const mins = Math.ceil((lockTime - Date.now()) / 60000);
        return NextResponse.json(
          {
            error: `Account temporarily locked after repeated wrong attempts. Try again in ${mins} minute${mins === 1 ? "" : "s"}, or request a PIN reset from the Coordinator.`,
          },
          { status: 429 }
        );
      }
    }

    const valid = verifySecret(pin, member.pin_hash);
    if (!valid) {
      const nextAttempts = (member.failed_pin_attempts || 0) + 1;
      const updatePayload = { failed_pin_attempts: nextAttempts };
      if (nextAttempts >= 5) {
        updatePayload.locked_until = new Date(Date.now() + 15 * 60 * 1000).toISOString();
      }
      await db.from("members").update(updatePayload).eq("id", member.id);

      const remaining = Math.max(0, 5 - nextAttempts);
      return NextResponse.json(
        {
          error:
            remaining > 0
              ? `Invalid Enrollment Number or PIN. (${remaining} attempt${remaining === 1 ? "" : "s"} left before 15-min lock)`
              : "Too many wrong attempts. Account locked for 15 minutes. Use 'Forgot PIN?' if needed.",
        },
        { status: 401 }
      );
    }

    // Success: reset failure counters
    await db
      .from("members")
      .update({ failed_pin_attempts: 0, locked_until: null })
      .eq("id", member.id);

    const token = createSessionToken({
      role: member.role,
      memberId: member.id,
      enrollmentNo: member.enrollment_no,
    });

    const res = NextResponse.json({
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
      { error: err.message || "Unable to sign in." },
      { status: 500 }
    );
  }
}
