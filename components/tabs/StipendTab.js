"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Wallet, Plus, Printer, Download } from "lucide-react";
import { StatusBadge } from "../StatusBadge";
import { STIPEND_STAGES } from "../../lib/constants";
import { downloadCsv } from "../../lib/csv";
import { currentMonthKey, formatDateShort, formatMonthLabel } from "../../lib/validation";

export function StipendTab({ user, settings, notify, onChanged }) {
  const [batches, setBatches] = useState([]);
  const [defaults, setDefaults] = useState(settings?.stipend_defaults || { monthly_amount: 6000 });
  const [newMonth, setNewMonth] = useState(currentMonthKey());
  const [activeBatchId, setActiveBatchId] = useState(null);
  const [envelopeRef, setEnvelopeRef] = useState("");
  const [loading, setLoading] = useState(true);

  const isCoord = user.role === "coordinator";
  const isStaff = isCoord || user.role === "head";

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/stipends");
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || "Failed to load stipends.");
      const list = d.batches || [];
      setBatches(list);
      if (d.defaults) setDefaults(d.defaults);
      if (list.length > 0 && !activeBatchId) {
        setActiveBatchId(list[0].id);
        setEnvelopeRef(list[0].envelope_ref || "");
      }
    } catch (err) {
      notify(err.message, "error");
    } finally {
      setLoading(false);
    }
  }, [notify, activeBatchId]);

  useEffect(() => {
    load();
  }, [load]);

  const activeBatch = batches.find((b) => b.id === activeBatchId) || batches[0] || null;

  const createBatch = async () => {
    try {
      const res = await fetch("/api/stipends", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          stipend_month: newMonth,
          amount_per_student: defaults.monthly_amount || 6000,
        }),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || "Could not create batch.");
      notify(d.message);
      setActiveBatchId(d.batch_id);
      await load();
      if (onChanged) onChanged();
    } catch (err) {
      notify(err.message, "error");
    }
  };

  const updateBatchStage = async (batchId, payload) => {
    try {
      const res = await fetch(`/api/stipends/${batchId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || "Update failed.");
      notify(d.message);
      await load();
      if (onChanged) onChanged();
    } catch (err) {
      notify(err.message, "error");
    }
  };

  const exportBatchCsv = () => {
    if (!activeBatch) return;
    downloadCsv(
      `dap_stipend_${activeBatch.stipend_month}.csv`,
      ["Enrollment", "Student Name", "Year", "Role", "Amount (INR)", "Status", "Remarks"],
      (activeBatch.entries || []).map((e) => [
        e.member?.enrollment_no || "",
        e.member?.full_name || "",
        e.member?.year || "",
        e.member?.role || "",
        e.amount,
        e.status,
        e.remarks || "",
      ])
    );
  };

  return (
    <div className="space-y-5">
      {/* Transparency Notice */}
      <div className="rounded-xl border border-blue-200 bg-blue-50 p-4 text-xs text-blue-900 leading-relaxed">
        <strong>Stipend Processing Timeline:</strong>{" "}
        {defaults?.disbursement_note ||
          "Stipend notes are prepared in the last week of every month, signed by the Director, and sent in an envelope to HQ. Disbursement typically takes 20–25 days after HQ dispatch."}
      </div>

      {!isStaff ? (
        <div className="space-y-3">
          {loading ? (
            <p className="text-center text-sm text-slate-500 py-8">Loading stipend status...</p>
          ) : batches.length === 0 ? (
            <div className="card p-10 text-center text-sm text-slate-500">
              No stipend batches have been published yet.
            </div>
          ) : (
            batches.map((b) => {
              const stageIdx = STIPEND_STAGES.findIndex((s) => s.value === b.status);
              return (
                <div key={b.id} className="card p-5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="text-base font-bold text-ibs-navy">
                        {formatMonthLabel(b.stipend_month)}
                      </h3>
                      <p className="text-xs text-slate-500">
                        Amount: Rs. {Number(b.my_entry?.amount || 0).toLocaleString("en-IN")}
                      </p>
                    </div>
                    <StatusBadge value={b.my_entry?.status || b.status} />
                  </div>
                  <div className="grid grid-cols-5 gap-1 pt-1">
                    {STIPEND_STAGES.map((st, idx) => (
                      <div key={st.value} className="space-y-1">
                        <div className={`h-2 rounded-full ${idx <= stageIdx ? "bg-emerald-500" : "bg-slate-200"}`} />
                        <p className="text-[10px] text-slate-600 leading-tight">{st.label.split(" (")[0]}</p>
                      </div>
                    ))}
                  </div>
                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-slate-500">
                    {b.note_prepared_date && <span>Note Prepared: {formatDateShort(b.note_prepared_date)}</span>}
                    {b.director_signed_date && <span>Director Signed: {formatDateShort(b.director_signed_date)}</span>}
                    {b.dispatched_to_hq_date && <span>Sent to HQ: {formatDateShort(b.dispatched_to_hq_date)}</span>}
                    {b.paid_date && <span>Paid: {formatDateShort(b.paid_date)}</span>}
                  </div>
                  {b.my_entry?.remarks && (
                    <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded p-2">
                      Note: {b.my_entry.remarks}
                    </p>
                  )}
                </div>
              );
            })
          )}
        </div>
      ) : (
        <>
          {isCoord && (
            <div className="card p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <input
                  type="month"
                  className="input-field w-auto py-1.5 text-xs"
                  value={newMonth}
                  onChange={(e) => setNewMonth(e.target.value)}
                />
                <button type="button" onClick={createBatch} className="btn-primary text-xs py-1.5">
                  <Plus className="h-4 w-4" /> Prepare / Sync Monthly Batch
                </button>
              </div>
              <p className="text-[11px] text-slate-500">
                Auto-loads all active students at Rs. {Number(defaults.monthly_amount || 6000).toLocaleString("en-IN")} each.
              </p>
            </div>
          )}

          {loading ? (
            <div className="card p-10 text-center text-sm text-slate-500">Loading stipend batches...</div>
          ) : !activeBatch ? (
            <div className="card p-10 text-center text-sm text-slate-500">
              No stipend batch yet. Select a month above and click &ldquo;Prepare / Sync Monthly Batch&rdquo;.
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex flex-wrap gap-1.5">
                {batches.map((b) => (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => {
                      setActiveBatchId(b.id);
                      setEnvelopeRef(b.envelope_ref || "");
                    }}
                    className={`rounded-full px-3 py-1 text-xs font-medium border ${
                      activeBatch.id === b.id
                        ? "bg-ibs-navy text-white border-ibs-navy"
                        : "bg-white text-slate-600 border-slate-300"
                    }`}
                  >
                    {formatMonthLabel(b.stipend_month)}
                  </button>
                ))}
              </div>

              <div className="card p-5 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h3 className="text-base font-bold text-ibs-navy flex items-center gap-2">
                      <Wallet className="h-4 w-4 text-ibs-goldDark" />
                      {formatMonthLabel(activeBatch.stipend_month)}
                    </h3>
                    <p className="text-xs text-slate-600 mt-0.5">
                      {activeBatch.total_students} eligible/paid student(s) • Total:{" "}
                      <strong>Rs. {Number(activeBatch.total_amount || 0).toLocaleString("en-IN")}</strong>
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button type="button" onClick={exportBatchCsv} className="btn-secondary text-xs py-1.5">
                      <Download className="h-3.5 w-3.5" /> CSV
                    </button>
                    <Link
                      href={`/print/stipend?month=${encodeURIComponent(activeBatch.stipend_month)}`}
                      className="btn-gold text-xs py-1.5"
                    >
                      <Printer className="h-3.5 w-3.5" /> Printable Note (Draft)
                    </Link>
                  </div>
                </div>

                {isCoord && (
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 border-t border-slate-100 pt-3">
                    <div>
                      <label className="label-text">Batch Stage (Live for Students)</label>
                      <select
                        className="input-field text-xs"
                        value={activeBatch.status}
                        onChange={(e) =>
                          updateBatchStage(activeBatch.id, { status: e.target.value })
                        }
                      >
                        {STIPEND_STAGES.map((st) => (
                          <option key={st.value} value={st.value}>
                            {st.label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="label-text">HQ Envelope / Dispatch Ref</label>
                      <div className="flex gap-2">
                        <input
                          className="input-field text-xs"
                          placeholder="e.g., ENV-DEC26-04"
                          value={envelopeRef}
                          onChange={(e) => setEnvelopeRef(e.target.value)}
                        />
                        <button
                          type="button"
                          onClick={() => updateBatchStage(activeBatch.id, { envelope_ref: envelopeRef })}
                          className="btn-secondary text-xs px-3"
                        >
                          Save
                        </button>
                      </div>
                    </div>
                    <div className="text-[11px] text-slate-600 flex flex-col justify-center gap-0.5">
                      <span>Prepared: {formatDateShort(activeBatch.note_prepared_date)}</span>
                      <span>Signed: {formatDateShort(activeBatch.director_signed_date)}</span>
                      <span>Dispatched: {formatDateShort(activeBatch.dispatched_to_hq_date)}</span>
                    </div>
                  </div>
                )}

                <div className="overflow-x-auto border border-slate-200 rounded-lg">
                  <table className="w-full text-xs">
                    <thead className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase text-slate-600">
                      <tr>
                        <th className="px-3 py-2 text-left">Student</th>
                        <th className="px-3 py-2 text-left">Role</th>
                        <th className="px-3 py-2 text-right">Amount</th>
                        <th className="px-3 py-2 text-left">Status</th>
                        <th className="px-3 py-2 text-left">Remarks</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {(activeBatch.entries || []).map((e) => (
                        <tr key={e.id}>
                          <td className="px-3 py-2">
                            <p className="font-semibold text-slate-900">{e.member?.full_name || "—"}</p>
                            <p className="font-mono text-[10px] text-slate-500">{e.member?.enrollment_no}</p>
                          </td>
                          <td className="px-3 py-2 capitalize">{e.member?.role === "head" ? "DAP Head" : "Member"}</td>
                          <td className="px-3 py-2 text-right font-mono">
                            Rs. {Number(e.amount || 0).toLocaleString("en-IN")}
                          </td>
                          <td className="px-3 py-2">
                            {isCoord ? (
                              <select
                                className="rounded border border-slate-300 bg-white px-2 py-1 text-[11px]"
                                value={e.status}
                                onChange={(ev) =>
                                  updateBatchStage(activeBatch.id, {
                                    action: "update_entry",
                                    entry_id: e.id,
                                    status: ev.target.value,
                                    amount: e.amount,
                                    remarks: e.remarks || "",
                                  })
                                }
                              >
                                <option value="eligible">Eligible</option>
                                <option value="held">Held</option>
                                <option value="excluded">Excluded</option>
                                <option value="paid">Paid</option>
                              </select>
                            ) : (
                              <StatusBadge value={e.status} />
                            )}
                          </td>
                          <td className="px-3 py-2 text-slate-600">{e.remarks || "—"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <p className="text-[11px] text-slate-500">
                  Note: Once you share your college&apos;s sample Payment Note format, only{" "}
                  <span className="font-mono">app/print/stipend/page.js</span> needs updating — no database rebuild needed.
                </p>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
