"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Printer, ArrowLeft } from "lucide-react";
import { formatDateShort, formatMonthLabel } from "../../../lib/validation";

export default function PrintStipendPage() {
  const [batch, setBatch] = useState(null);
  const [defaults, setDefaults] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const targetMonth = params.get("month") || "";
    fetch("/api/stipends")
      .then(async (r) => {
        const d = await r.json();
        if (!r.ok) throw new Error(d.error || "Sign in as Coordinator to view stipend note.");
        return d;
      })
      .then((d) => {
        setDefaults(d.defaults || {});
        const found = (d.batches || []).find((b) => b.stipend_month === targetMonth) || (d.batches || [])[0];
        if (!found) throw new Error("No stipend batch found. Create one in the Stipend Tracker first.");
        setBatch(found);
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <div className="p-10 text-center text-sm text-slate-500">Preparing printable stipend note...</div>;
  }
  if (error) {
    return (
      <div className="p-10 max-w-xl mx-auto space-y-4">
        <div className="rounded-lg border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">{error}</div>
        <Link href="/dashboard" className="btn-secondary text-xs">
          <ArrowLeft className="h-4 w-4" /> Back to Portal
        </Link>
      </div>
    );
  }

  const eligibleEntries = (batch.entries || []).filter(
    (e) => e.status === "eligible" || e.status === "paid"
  );
  const totalAmount = eligibleEntries.reduce((s, e) => s + Number(e.amount || 0), 0);

  return (
    <div className="min-h-screen bg-slate-100 p-4 sm:p-8">
      <div className="no-print mx-auto max-w-4xl mb-4 flex items-center justify-between gap-3">
        <Link href="/dashboard" className="btn-secondary text-xs">
          <ArrowLeft className="h-4 w-4" /> Back to Dashboard
        </Link>
        <div className="flex items-center gap-2">
          <span className="text-[11px] bg-amber-100 text-amber-900 border border-amber-200 rounded-md px-2.5 py-1">
            Placeholder Layout — replace with official college template once uploaded
          </span>
          <button type="button" onClick={() => window.print()} className="btn-primary text-xs">
            <Printer className="h-4 w-4" /> Print / Save PDF
          </button>
        </div>
      </div>

      <div className="print-sheet mx-auto max-w-4xl bg-white border border-slate-300 shadow-sm p-8 sm:p-12 text-slate-900">
        <div className="border-b-2 border-ibs-navy pb-4 mb-6 flex items-start justify-between">
          <div>
            <h1 className="text-xl font-bold text-ibs-navy">
              {defaults?.payment_note_header || "IBS Hyderabad — Digital Assistantship Program (DAP)"}
            </h1>
            <p className="text-sm text-slate-600 mt-0.5">
              Monthly Stipend Payment Note — {formatMonthLabel(batch.stipend_month)}
            </p>
          </div>
          <div className="text-right text-xs text-slate-600">
            <p>Date: {formatDateShort(batch.note_prepared_date || new Date().toISOString())}</p>
            {batch.envelope_ref && <p>Envelope Ref: {batch.envelope_ref}</p>}
          </div>
        </div>

        <p className="text-sm leading-relaxed mb-6">
          <strong>Subject:</strong> Approval for disbursement of monthly stipend under the Digital
          Assistantship Program (DAP) for the month of{" "}
          <strong>{formatMonthLabel(batch.stipend_month)}</strong>.
        </p>

        <p className="text-sm leading-relaxed mb-6">
          The following <strong>{eligibleEntries.length}</strong> MBA student(s) actively supported
          official campus digital marketing, event coverage, and social media initiatives during the
          month and are recommended for monthly stipend payment.
        </p>

        <table className="w-full border-collapse text-xs mb-8">
          <thead>
            <tr className="bg-slate-100">
              <th className="border border-slate-300 px-2.5 py-2 text-left w-10">S.No</th>
              <th className="border border-slate-300 px-2.5 py-2 text-left">Enrollment No.</th>
              <th className="border border-slate-300 px-2.5 py-2 text-left">Student Name</th>
              <th className="border border-slate-300 px-2.5 py-2 text-center w-16">Year</th>
              <th className="border border-slate-300 px-2.5 py-2 text-left">Role</th>
              <th className="border border-slate-300 px-2.5 py-2 text-right w-28">Amount (INR)</th>
              <th className="border border-slate-300 px-2.5 py-2 text-left">Remarks</th>
            </tr>
          </thead>
          <tbody>
            {eligibleEntries.map((entry, idx) => (
              <tr key={entry.id}>
                <td className="border border-slate-300 px-2.5 py-1.5">{idx + 1}</td>
                <td className="border border-slate-300 px-2.5 py-1.5 font-mono">
                  {entry.member?.enrollment_no || "—"}
                </td>
                <td className="border border-slate-300 px-2.5 py-1.5 font-medium">
                  {entry.member?.full_name || "—"}
                </td>
                <td className="border border-slate-300 px-2.5 py-1.5 text-center">
                  {entry.member?.year ? `Year ${entry.member.year}` : "—"}
                </td>
                <td className="border border-slate-300 px-2.5 py-1.5 capitalize">
                  {entry.member?.role === "head" ? "DAP Head" : "DAP Member"}
                </td>
                <td className="border border-slate-300 px-2.5 py-1.5 text-right font-mono">
                  {Number(entry.amount || 0).toLocaleString("en-IN")}
                </td>
                <td className="border border-slate-300 px-2.5 py-1.5">{entry.remarks || ""}</td>
              </tr>
            ))}
            <tr className="bg-slate-50 font-bold">
              <td colSpan={5} className="border border-slate-300 px-2.5 py-2 text-right">
                Total Recommended Stipend
              </td>
              <td className="border border-slate-300 px-2.5 py-2 text-right font-mono">
                Rs. {totalAmount.toLocaleString("en-IN")}
              </td>
              <td className="border border-slate-300 px-2.5 py-2" />
            </tr>
          </tbody>
        </table>

        <div className="grid grid-cols-2 gap-12 pt-12 text-xs">
          <div>
            <div className="border-t border-slate-400 pt-2">
              <p className="font-bold">DAP Coordinator</p>
              <p className="text-slate-600">IBS Hyderabad</p>
            </div>
          </div>
          <div>
            <div className="border-t border-slate-400 pt-2">
              <p className="font-bold">{defaults?.director_title || "Director, IBS Hyderabad"}</p>
              <p className="text-slate-600">Approved &amp; Signed for HQ Dispatch</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
