import { NextResponse } from "next/server";
import { requireAuth } from "../../../../lib/session";
import { getSupabaseAdmin } from "../../../../lib/supabase";
import { safeInt, safeText } from "../../../../lib/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function PATCH(request, { params }) {
  const { errorResponse } = await requireAuth(request, ["coordinator"]);
  if (errorResponse) return errorResponse;

  try {
    const batchId = params?.id;
    const body = await request.json();
    const db = getSupabaseAdmin();

    if (body.action === "update_entry") {
      const entryId = body.entry_id;
      const valid = ["eligible", "held", "excluded", "paid"];
      if (!entryId || !valid.includes(body.status)) {
        return NextResponse.json({ error: "Invalid entry status." }, { status: 400 });
      }
      const { error } = await db
        .from("stipend_entries")
        .update({
          status: body.status,
          amount: safeInt(body.amount, 6000, 0, 100000),
          remarks: safeText(body.remarks, 300) || null,
        })
        .eq("id", entryId)
        .eq("batch_id", batchId);
      if (error) throw error;
    } else {
      const patch = {};
      const validStages = ["draft", "note_prepared", "director_signed", "sent_to_hq", "paid"];
      if (body.status && validStages.includes(body.status)) {
        patch.status = body.status;
        const today = new Date().toISOString().slice(0, 10);
        if (body.status === "note_prepared" && !body.note_prepared_date) patch.note_prepared_date = today;
        if (body.status === "director_signed" && !body.director_signed_date) patch.director_signed_date = today;
        if (body.status === "sent_to_hq" && !body.dispatched_to_hq_date) patch.dispatched_to_hq_date = today;
        if (body.status === "paid" && !body.paid_date) patch.paid_date = today;
      }
      if (body.note_prepared_date !== undefined) patch.note_prepared_date = body.note_prepared_date || null;
      if (body.director_signed_date !== undefined) patch.director_signed_date = body.director_signed_date || null;
      if (body.dispatched_to_hq_date !== undefined) patch.dispatched_to_hq_date = body.dispatched_to_hq_date || null;
      if (body.paid_date !== undefined) patch.paid_date = body.paid_date || null;
      if (body.envelope_ref !== undefined) patch.envelope_ref = safeText(body.envelope_ref, 120) || null;
      if (body.coordinator_note !== undefined) patch.coordinator_note = safeText(body.coordinator_note, 600) || null;

      const { error } = await db.from("stipend_batches").update(patch).eq("id", batchId);
      if (error) throw error;

      if (body.status === "paid") {
        await db
          .from("stipend_entries")
          .update({ status: "paid" })
          .eq("batch_id", batchId)
          .eq("status", "eligible");
      }
    }

    const { data: allEntries } = await db
      .from("stipend_entries")
      .select("status, amount")
      .eq("batch_id", batchId);
    const payable = (allEntries || []).filter((e) => e.status === "eligible" || e.status === "paid");
    const totalAmount = payable.reduce((sum, e) => sum + Number(e.amount || 0), 0);

    await db
      .from("stipend_batches")
      .update({ total_students: payable.length, total_amount: totalAmount })
      .eq("id", batchId);

    return NextResponse.json({ message: "Stipend tracker updated." });
  } catch (err) {
    return NextResponse.json({ error: err.message || "Unable to update stipend batch." }, { status: 500 });
  }
}
