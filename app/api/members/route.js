import { NextResponse } from "next/server";
import { isStaff, requireAuth } from "../../../lib/session";
import { getSupabaseAdmin } from "../../../lib/supabase";
import { HEAD_PORTFOLIOS, SKILL_OPTIONS } from "../../../lib/constants";
import { normalizeEnrollment, safeStringArray, safeText } from "../../../lib/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request) {
  const { session, errorResponse } = await requireAuth(request, ["coordinator", "head", "student"]);
  if (errorResponse) return errorResponse;

  try {
    const db = getSupabaseAdmin();
    const { data, error } = await db
      .from("members")
      .select("id, enrollment_no, full_name, email, phone, year, role, head_portfolio, status, has_iphone, device_model, skills, pin_set_at, failed_pin_attempts, locked_until, joined_at, notes, created_at")
      .order("status", { ascending: true })
      .order("role", { ascending: false })
      .order("year", { ascending: false })
      .order("full_name", { ascending: true });

    if (error) throw error;

    if (!isStaff(session)) {
      const safeList = (data || [])
        .filter((m) => m.status === "active")
        .map((m) => ({
          id: m.id,
          enrollment_no: m.enrollment_no,
          full_name: m.full_name,
          year: m.year,
          role: m.role,
          head_portfolio: m.head_portfolio,
        }));
      return NextResponse.json({ members: safeList });
    }

    const list = (data || []).map((m) => ({
      ...m,
      has_pin: Boolean(m.pin_set_at),
      is_locked: Boolean(m.locked_until && new Date(m.locked_until).getTime() > Date.now()),
    }));

    return NextResponse.json({ members: list });
  } catch (err) {
    return NextResponse.json({ error: err.message || "Unable to fetch roster." }, { status: 500 });
  }
}

export async function POST(request) {
  const { errorResponse } = await requireAuth(request, ["coordinator"]);
  if (errorResponse) return errorResponse;

  try {
    const body = await request.json();
    const db = getSupabaseAdmin();

    const items = Array.isArray(body.members) ? body.members : [body];
    if (!items.length) {
      return NextResponse.json({ error: "No members provided." }, { status: 400 });
    }

    const rowsToInsert = [];
    const skipped = [];
    for (const item of items.slice(0, 100)) {
      const enrollmentNo = normalizeEnrollment(item.enrollment_no);
      const fullName = safeText(item.full_name, 120);
      if (!enrollmentNo || !fullName) {
        skipped.push(enrollmentNo || fullName || "Invalid row");
        continue;
      }
      const year = Number(item.year) === 1 ? 1 : 2;
      const role = item.role === "head" ? "head" : "student";
      const status = ["active", "bench", "resigned", "graduated"].includes(item.status)
        ? item.status
        : "active";
      const portfolio = role === "head" && HEAD_PORTFOLIOS.includes(item.head_portfolio)
        ? item.head_portfolio
        : role === "head"
        ? safeText(item.head_portfolio, 80) || null
        : null;

      rowsToInsert.push({
        enrollment_no: enrollmentNo,
        full_name: fullName,
        email: safeText(item.email, 160).toLowerCase() || null,
        phone: safeText(item.phone, 30) || null,
        year,
        role,
        head_portfolio: portfolio,
        status,
        has_iphone: Boolean(item.has_iphone),
        device_model: safeText(item.device_model, 100) || null,
        skills: safeStringArray(item.skills, SKILL_OPTIONS, 10),
        notes: safeText(item.notes, 500) || null,
      });
    }

    if (!rowsToInsert.length) {
      return NextResponse.json(
        { error: "No valid rows found. Enrollment Number and Full Name are required." },
        { status: 400 }
      );
    }

    const { data, error } = await db
      .from("members")
      .upsert(rowsToInsert, { onConflict: "enrollment_no", ignoreDuplicates: true })
      .select("id, enrollment_no, full_name, year, role, status");

    if (error) throw error;

    return NextResponse.json(
      {
        message: `Added ${(data || []).length} member(s).${skipped.length ? ` Skipped ${skipped.length} invalid row(s).` : ""}`,
        added: data || [],
        skipped,
      },
      { status: 201 }
    );
  } catch (err) {
    return NextResponse.json({ error: err.message || "Unable to add member(s)." }, { status: 500 });
  }
}
