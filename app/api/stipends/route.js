import { NextResponse } from "next/server";
import { isStaff, requireAuth } from "../../../lib/session";
import { getSetting, getSupabaseAdmin } from "../../../lib/supabase";
import { fetchMembersMap, pickMemberSummary } from "../../../lib/members-map";
import { currentMonthKey, isValidMonth, safeInt } from "../../../lib/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request) {
  const { session, errorResponse } = await requireAuth(request);
  if (errorResponse) return errorResponse;

  try {
    const db = getSupabaseAdmin();
    const defaults = await getSetting("stipend_defaults", {
      monthly_amount: 6000,
      payment_note_header: "IBS Hyderabad — Digital Assistantship Program (DAP)",
      director_title: "Director, IBS Hyderabad",
      disbursement_note:
        "Stipend notes are prepared in the last week of every month and take 20–25 days for HQ approval.",
    });

    const [batchesRes, entriesRes, membersMap] = await Promise.all([
      db.from("stipend_batches").select("*").order("stipend_month", { ascending: false }).limit(24),
      db.from("stipend_entries").select("*"),
      isStaff(session) ? fetchMembersMap(db) : Promise.resolve(new Map()),
    ]);

    if (batchesRes.error) throw batchesRes.error;
    if (entriesRes.error) throw entriesRes.error;

    if (!isStaff(session)) {
      const myEntries = new Map(
        (entriesRes.data || [])
          .filter((e) => e.member_id === session.memberId)
          .map((e) => [e.batch_id, e])
      );
      const studentBatches = (batchesRes.data || [])
        .filter((b) => myEntries.has(b.id))
        .map((b) => ({
          id: b.id,
          stipend_month: b.stipend_month,
          status: b.status,
          note_prepared_date: b.note_prepared_date,
          director_signed_date: b.director_signed_date,
          dispatched_to_hq_date: b.dispatched_to_hq_date,
          paid_date: b.paid_date,
          my_entry: myEntries.get(b.id),
        }));
      return NextResponse.json({ defaults, batches: studentBatches });
    }

    const entriesByBatch = new Map();
    for (const e of entriesRes.data || []) {
      const enriched = {
        ...e,
        member: pickMemberSummary(membersMap, e.member_id),
      };
      if (!entriesByBatch.has(e.batch_id)) entriesByBatch.set(e.batch_id, []);
      entriesByBatch.get(e.batch_id).push(enriched);
    }

    const batches = (batchesRes.data || []).map((b) => {
      const list = (entriesByBatch.get(b.id) || []).sort((a, z) =>
        String(a.member?.full_name || "").localeCompare(String(z.member?.full_name || ""))
      );
      return { ...b, entries: list };
    });

    return NextResponse.json({ defaults, batches });
  } catch (err) {
    return NextResponse.json({ error: err.message || "Unable to fetch stipend data." }, { status: 500 });
  }
}

export async function POST(request) {
  const { errorResponse } = await requireAuth(request, ["coordinator"]);
  if (errorResponse) return errorResponse;

  try {
    const body = await request.json();
    const month = isValidMonth(body.stipend_month) ? body.stipend_month : currentMonthKey();
    const defaults = await getSetting("stipend_defaults", { monthly_amount: 6000 });
    const amountPerStudent = safeInt(body.amount_per_student, defaults.monthly_amount || 6000, 0, 100000);

    const db = getSupabaseAdmin();
    const { data: activeMembers, error: mErr } = await db
      .from("members")
      .select("id")
      .eq("status", "active");
    if (mErr) throw mErr;

    const { data: reviews } = await db
      .from("performance_reviews")
      .select("member_id, stipend_recommended")
      .eq("review_month", month);
    const reviewMap = new Map((reviews || []).map((r) => [r.member_id, r]));

    let { data: batch } = await db
      .from("stipend_batches")
      .select("*")
      .eq("stipend_month", month)
      .maybeSingle();

    if (!batch) {
      const { data: created, error: cErr } = await db
        .from("stipend_batches")
        .insert({
          stipend_month: month,
          status: "draft",
          amount_per_student: amountPerStudent,
          total_students: (activeMembers || []).length,
          total_amount: (activeMembers || []).length * amountPerStudent,
        })
        .select("*")
        .single();
      if (cErr) throw cErr;
      batch = created;
    }

    const { data: existingEntries } = await db
      .from("stipend_entries")
      .select("member_id, status, amount")
      .eq("batch_id", batch.id);
    const existingSet = new Set((existingEntries || []).map((e) => e.member_id));

    const newRows = (activeMembers || [])
      .filter((m) => !existingSet.has(m.id))
      .map((m) => {
        const rev = reviewMap.get(m.id);
        const hold = rev && rev.stipend_recommended === false;
        return {
          batch_id: batch.id,
          member_id: m.id,
          amount: amountPerStudent,
          status: hold ? "held" : "eligible",
          remarks: hold ? "Held per monthly performance review" : null,
        };
      });

    if (newRows.length > 0) {
      const { error: iErr } = await db.from("stipend_entries").insert(newRows);
      if (iErr) throw iErr;
    }

    const { data: allEntries } = await db
      .from("stipend_entries")
      .select("status, amount")
      .eq("batch_id", batch.id);
    const payable = (allEntries || []).filter((e) => e.status === "eligible" || e.status === "paid");
    const totalAmount = payable.reduce((sum, e) => sum + Number(e.amount || 0), 0);

    await db
      .from("stipend_batches")
      .update({
        amount_per_student: amountPerStudent,
        total_students: payable.length,
        total_amount: totalAmount,
      })
      .eq("id", batch.id);

    return NextResponse.json({
      batch_id: batch.id,
      message: `Stipend batch for ${month} prepared with ${payable.length} eligible student(s) (Rs. ${totalAmount.toLocaleString("en-IN")}).`,
    });
  } catch (err) {
    return NextResponse.json({ error: err.message || "Unable to create stipend batch." }, { status: 500 });
  }
}
