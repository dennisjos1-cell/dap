import { NextResponse } from "next/server";
import { requireAuth } from "../../../../lib/session";
import { getSupabaseAdmin } from "../../../../lib/supabase";
import { safeInt, safeText } from "../../../../lib/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function PATCH(request, { params }) {
  const { session, errorResponse } = await requireAuth(request, ["coordinator", "head"]);
  if (errorResponse) return errorResponse;

  try {
    const id = params?.id;
    const body = await request.json();
    const patch = {};

    const validStatuses = ["submitted", "shortlisted", "interviewed", "selected", "bench", "rejected"];
    if (body.status && validStatuses.includes(body.status)) patch.status = body.status;
    if (body.interview_score !== undefined && body.interview_score !== "" && body.interview_score !== null) {
      patch.interview_score = safeInt(body.interview_score, 0, 0, 10);
    }
    if (body.interview_notes !== undefined) patch.interview_notes = safeText(body.interview_notes, 800) || null;
    if (body.interviewer_name !== undefined) {
      patch.interviewer_name = safeText(body.interviewer_name, 100) || session.fullName;
    }

    const db = getSupabaseAdmin();
    const { data, error } = await db
      .from("recruitment_applications")
      .update(patch)
      .eq("id", id)
      .select("*")
      .single();

    if (error) throw error;
    return NextResponse.json({ application: data, message: "Application updated." });
  } catch (err) {
    return NextResponse.json({ error: err.message || "Unable to update application." }, { status: 500 });
  }
}

export async function POST(request, { params }) {
  const { errorResponse } = await requireAuth(request, ["coordinator"]);
  if (errorResponse) return errorResponse;

  try {
    const id = params?.id;
    const body = await request.json();
    const targetStatus = body.target_status === "bench" ? "bench" : "active";

    const db = getSupabaseAdmin();
    const { data: appRow, error: fetchErr } = await db
      .from("recruitment_applications")
      .select("*")
      .eq("id", id)
      .single();

    if (fetchErr || !appRow) {
      return NextResponse.json({ error: "Application not found." }, { status: 404 });
    }
    if (appRow.converted_member_id) {
      return NextResponse.json(
        { error: "This applicant has already been added to the roster." },
        { status: 409 }
      );
    }

    const { data: member, error: memErr } = await db
      .from("members")
      .upsert(
        {
          enrollment_no: appRow.enrollment_no,
          full_name: appRow.full_name,
          email: appRow.email,
          phone: appRow.phone,
          year: 1,
          role: "student",
          status: targetStatus,
          has_iphone: Boolean(appRow.has_iphone),
          device_model: appRow.device_model,
          skills: appRow.skills || [],
          joined_at: new Date().toISOString().slice(0, 10),
          notes: `Recruited via ${appRow.cohort_label}`,
        },
        { onConflict: "enrollment_no" }
      )
      .select("id, enrollment_no, full_name, status")
      .single();

    if (memErr) throw memErr;

    await db
      .from("recruitment_applications")
      .update({
        status: targetStatus === "bench" ? "bench" : "selected",
        converted_member_id: member.id,
      })
      .eq("id", id);

    return NextResponse.json({
      member,
      message: `${appRow.full_name} added to roster as ${targetStatus === "bench" ? "Bench" : "Active 1st-Year Member"}.`,
    });
  } catch (err) {
    return NextResponse.json({ error: err.message || "Unable to convert applicant." }, { status: 500 });
  }
}
