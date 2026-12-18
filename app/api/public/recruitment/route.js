import { NextResponse } from "next/server";
import { getSetting, getSupabaseAdmin } from "../../../../lib/supabase";
import { SKILL_OPTIONS } from "../../../../lib/constants";
import { isSafeHttpUrl } from "../../../../lib/drive";
import {
  isValidEmail,
  normalizeEnrollment,
  safeStringArray,
  safeText,
} from "../../../../lib/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const recruitment = await getSetting("recruitment", {
      is_open: false,
      cohort_label: "June Recruitment",
      instructions: "Recruitment opens in mid-June. Please check back soon.",
    });
    return NextResponse.json({ recruitment });
  } catch (err) {
    return NextResponse.json(
      { error: err.message || "Unable to load recruitment settings." },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  try {
    const recruitment = await getSetting("recruitment", {
      is_open: false,
      cohort_label: "June Recruitment",
    });
    if (!recruitment.is_open) {
      return NextResponse.json(
        { error: "Recruitment applications are currently closed." },
        { status: 403 }
      );
    }

    const body = await request.json();
    const enrollmentNo = normalizeEnrollment(body.enrollment_no);
    const fullName = safeText(body.full_name, 120);
    const email = safeText(body.email, 160).toLowerCase();
    const phone = safeText(body.phone, 30);
    const batchSection = safeText(body.batch_section, 60);
    const hasIphone = Boolean(body.has_iphone);
    const deviceModel = safeText(body.device_model, 100);
    const skills = safeStringArray(body.skills, SKILL_OPTIONS, 10);
    const resumeUrl = safeText(body.resume_url, 500);
    const portfolioUrl = safeText(body.portfolio_url, 500);
    const pitch = safeText(body.pitch, 1200);
    const cohortLabel = safeText(recruitment.cohort_label || "June Recruitment", 80);

    if (!enrollmentNo || !fullName || !email || !phone || !resumeUrl) {
      return NextResponse.json(
        { error: "Enrollment Number, Name, Email, Phone, and Resume Drive Link are required." },
        { status: 400 }
      );
    }
    if (!isValidEmail(email)) {
      return NextResponse.json({ error: "Please enter a valid email address." }, { status: 400 });
    }
    if (!isSafeHttpUrl(resumeUrl)) {
      return NextResponse.json(
        { error: "Please paste a valid https:// Google Drive link for your resume." },
        { status: 400 }
      );
    }
    if (portfolioUrl && !isSafeHttpUrl(portfolioUrl)) {
      return NextResponse.json(
        { error: "Portfolio link must start with https:// or http://." },
        { status: 400 }
      );
    }

    const db = getSupabaseAdmin();
    const { data: existing } = await db
      .from("recruitment_applications")
      .select("id")
      .eq("enrollment_no", enrollmentNo)
      .eq("cohort_label", cohortLabel)
      .maybeSingle();

    if (existing) {
      return NextResponse.json(
        { error: "An application with this Enrollment Number has already been submitted for this cohort." },
        { status: 409 }
      );
    }

    const { data, error } = await db
      .from("recruitment_applications")
      .insert({
        enrollment_no: enrollmentNo,
        full_name: fullName,
        email,
        phone,
        cohort_label: cohortLabel,
        batch_section: batchSection || null,
        has_iphone: hasIphone,
        device_model: deviceModel || null,
        skills,
        resume_url: resumeUrl,
        portfolio_url: portfolioUrl || null,
        pitch: pitch || null,
        status: "submitted",
      })
      .select("id, enrollment_no, full_name, cohort_label")
      .single();

    if (error) throw error;

    return NextResponse.json(
      {
        message: "Application submitted! Senior DAP members will contact shortlisted candidates for interviews.",
        application: data,
      },
      { status: 201 }
    );
  } catch (err) {
    return NextResponse.json(
      { error: err.message || "Unable to submit application." },
      { status: 500 }
    );
  }
}
