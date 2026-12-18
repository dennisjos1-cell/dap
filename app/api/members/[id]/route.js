import { NextResponse } from "next/server";
import { requireAuth } from "../../../../lib/session";
import { getSupabaseAdmin } from "../../../../lib/supabase";
import { SKILL_OPTIONS } from "../../../../lib/constants";
import { safeStringArray, safeText } from "../../../../lib/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function PATCH(request, { params }) {
  const { errorResponse } = await requireAuth(request, ["coordinator"]);
  if (errorResponse) return errorResponse;

  try {
    const id = params?.id;
    const body = await request.json();
    const db = getSupabaseAdmin();

    const patch = {};
    if (body.full_name !== undefined) patch.full_name = safeText(body.full_name, 120);
    if (body.email !== undefined) patch.email = safeText(body.email, 160).toLowerCase() || null;
    if (body.phone !== undefined) patch.phone = safeText(body.phone, 30) || null;
    if (body.year !== undefined) patch.year = Number(body.year) === 1 ? 1 : 2;
    if (body.role !== undefined && ["student", "head"].includes(body.role)) {
      patch.role = body.role;
      if (body.role === "student") patch.head_portfolio = null;
    }
    if (body.head_portfolio !== undefined) {
      patch.head_portfolio = safeText(body.head_portfolio, 80) || null;
    }
    if (body.status !== undefined && ["active", "bench", "resigned", "graduated"].includes(body.status)) {
      patch.status = body.status;
      if (body.status !== "active") patch.role = "student";
    }
    if (body.has_iphone !== undefined) patch.has_iphone = Boolean(body.has_iphone);
    if (body.device_model !== undefined) patch.device_model = safeText(body.device_model, 100) || null;
    if (body.skills !== undefined) patch.skills = safeStringArray(body.skills, SKILL_OPTIONS, 10);
    if (body.notes !== undefined) patch.notes = safeText(body.notes, 500) || null;
    if (body.unlock_account === true) {
      patch.failed_pin_attempts = 0;
      patch.locked_until = null;
    }
    if (body.clear_pin === true) {
      patch.pin_hash = null;
      patch.pin_set_at = null;
      patch.failed_pin_attempts = 0;
      patch.locked_until = null;
    }

    const { data, error } = await db
      .from("members")
      .update(patch)
      .eq("id", id)
      .select("id, enrollment_no, full_name, year, role, head_portfolio, status, has_iphone, device_model, skills")
      .single();

    if (error) throw error;
    return NextResponse.json({ member: data, message: "Member updated." });
  } catch (err) {
    return NextResponse.json({ error: err.message || "Unable to update member." }, { status: 500 });
  }
}

export async function POST(request, { params }) {
  const { errorResponse } = await requireAuth(request, ["coordinator"]);
  if (errorResponse) return errorResponse;

  try {
    const outgoingId = params?.id;
    const body = await request.json();
    const benchId = body.replacement_member_id;

    if (!benchId || benchId === outgoingId) {
      return NextResponse.json({ error: "Select a valid bench student to swap in." }, { status: 400 });
    }

    const db = getSupabaseAdmin();
    const { data: outgoing } = await db
      .from("members")
      .select("id, full_name, role, head_portfolio, status")
      .eq("id", outgoingId)
      .single();

    const { data: incoming } = await db
      .from("members")
      .select("id, full_name, status")
      .eq("id", benchId)
      .single();

    if (!outgoing || !incoming) {
      return NextResponse.json({ error: "Member record not found." }, { status: 404 });
    }
    if (incoming.status !== "bench") {
      return NextResponse.json({ error: "Selected replacement is not currently on the Bench." }, { status: 400 });
    }

    const noteSuffix = `Replaced by ${incoming.full_name} on ${new Date().toISOString().slice(0, 10)}`;
    const { error: outErr } = await db
      .from("members")
      .update({
        status: "resigned",
        role: "student",
        head_portfolio: null,
        notes: noteSuffix,
      })
      .eq("id", outgoingId);
    if (outErr) throw outErr;

    const { error: inErr } = await db
      .from("members")
      .update({
        status: "active",
        joined_at: new Date().toISOString().slice(0, 10),
        notes: `Activated from bench replacing ${outgoing.full_name}`,
      })
      .eq("id", benchId);
    if (inErr) throw inErr;

    return NextResponse.json({
      message: `${outgoing.full_name} marked Resigned and ${incoming.full_name} activated from Bench.`,
    });
  } catch (err) {
    return NextResponse.json({ error: err.message || "Unable to complete swap." }, { status: 500 });
  }
}

export async function DELETE(request, { params }) {
  const { errorResponse } = await requireAuth(request, ["coordinator"]);
  if (errorResponse) return errorResponse;

  try {
    const id = params?.id;
    const db = getSupabaseAdmin();
    const { error } = await db.from("members").delete().eq("id", id);
    if (error) throw error;
    return NextResponse.json({ message: "Member removed from roster." });
  } catch (err) {
    return NextResponse.json({ error: err.message || "Unable to remove member." }, { status: 500 });
  }
}
