"use client";
import { useCallback, useEffect, useState } from "react";
import { KeyRound, Copy, CheckCircle2, XCircle, RefreshCw, ShieldCheck } from "lucide-react";
import { StatusBadge } from "../StatusBadge";
import { formatDateTime } from "../../lib/validation";

export function PinResetsTab({ notify, onChanged }) {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [issuedOtp, setIssuedOtp] = useState(null); // { reset_code, member_name, enrollment_no, expires_at }
  const [busyId, setBusyId] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/pin-resets");
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || "Failed to load reset requests.");
      setRequests(d.requests || []);
    } catch (err) {
      notify(err.message, "error");
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    load();
  }, [load]);

  const handleAction = async (id, action) => {
    setBusyId(id);
    try {
      const res = await fetch(`/api/pin-resets/${id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Action failed.");

      if (action === "issue_code") {
        setIssuedOtp(data);
        notify("6-digit One-Time Reset Code generated! Copy and send after verifying the student.");
      } else {
        notify(data.message);
      }
      await load();
      if (onChanged) onChanged();
    } catch (err) {
      notify(err.message, "error");
    } finally {
      setBusyId(null);
    }
  };

  const copyText = async (text, label) => {
    try {
      await navigator.clipboard.writeText(text);
      notify(`${label} copied to clipboard!`);
    } catch {
      notify("Could not copy automatically — please select and copy manually.", "error");
    }
  };

  return (
    <div className="space-y-5">
      <div className="card p-5 border-l-4 border-l-ibs-navy flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-bold text-ibs-navy flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-emerald-600" />
            Coordinator-Approved One-Time Reset Code Flow
          </h2>
          <p className="text-xs text-slate-600 mt-1 leading-relaxed">
            Student PINs remain encrypted in Supabase. Verify the student&apos;s identity on WhatsApp or
            in person, then generate a single-use 6-digit code valid for <strong>15 minutes</strong>.
          </p>
        </div>
        <button type="button" onClick={load} className="btn-secondary text-xs shrink-0">
          <RefreshCw className="h-3.5 w-3.5" /> Refresh
        </button>
      </div>

      {/* One-time reveal box */}
      {issuedOtp && (
        <div className="rounded-xl border-2 border-emerald-400 bg-emerald-50 p-5 space-y-3 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-xs font-bold uppercase tracking-wide text-emerald-800">
                One-Time Reset Code (Shown Only Once!)
              </p>
              <p className="text-sm text-emerald-900 mt-0.5">
                For <strong>{issuedOtp.member_name}</strong> ({issuedOtp.enrollment_no}) — Expires{" "}
                {formatDateTime(issuedOtp.expires_at)}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setIssuedOtp(null)}
              className="text-xs text-emerald-700 hover:underline"
            >
              Hide
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <div className="rounded-lg bg-white border border-emerald-300 px-5 py-2.5 text-2xl font-mono font-bold tracking-[0.35em] text-ibs-navy">
              {issuedOtp.reset_code}
            </div>
            <button
              type="button"
              onClick={() => copyText(issuedOtp.reset_code, "Reset code")}
              className="btn-primary text-xs"
            >
              <Copy className="h-3.5 w-3.5" /> Copy Code
            </button>
            <button
              type="button"
              onClick={() =>
                copyText(
                  `Hi ${issuedOtp.member_name}, your IBS Hyderabad DAP Portal One-Time PIN Reset Code is: ${issuedOtp.reset_code}. It expires in 15 minutes and can only be used once. Go to Login -> Enter Reset Code.`,
                  "WhatsApp message"
                )
              }
              className="btn-secondary text-xs"
            >
              <Copy className="h-3.5 w-3.5" /> Copy WhatsApp Message
            </button>
          </div>
        </div>
      )}

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase text-[11px]">
              <tr>
                <th className="px-4 py-3 text-left">Student</th>
                <th className="px-4 py-3 text-left">Note</th>
                <th className="px-4 py-3 text-left">Requested</th>
                <th className="px-4 py-3 text-left">Status</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-slate-500">
                    Loading requests...
                  </td>
                </tr>
              ) : requests.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-slate-500">
                    No PIN reset requests yet.
                  </td>
                </tr>
              ) : (
                requests.map((req) => (
                  <tr key={req.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-slate-900">
                        {req.member?.full_name || "Unknown"}
                      </p>
                      <p className="font-mono text-slate-500">{req.enrollment_no}</p>
                      {req.member?.phone && (
                        <p className="text-[11px] text-slate-500">Phone: {req.member.phone}</p>
                      )}
                    </td>
                    <td className="px-4 py-3 text-slate-600 max-w-xs">
                      {req.student_note || "—"}
                    </td>
                    <td className="px-4 py-3 text-slate-600 whitespace-nowrap">
                      {formatDateTime(req.requested_at)}
                      {req.code_expires_at && req.status === "code_issued" && (
                        <span className="block text-[10px] text-blue-700">
                          Exp: {formatDateTime(req.code_expires_at)}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge value={req.status} />
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap space-x-2">
                      {(req.status === "pending" || req.status === "code_issued") && (
                        <>
                          <button
                            type="button"
                            disabled={busyId === req.id}
                            onClick={() => handleAction(req.id, "issue_code")}
                            className="btn-primary py-1 px-2.5 text-[11px]"
                          >
                            <KeyRound className="h-3.5 w-3.5" />
                            {req.status === "code_issued" ? "Re-issue Code" : "Generate Code"}
                          </button>
                          <button
                            type="button"
                            disabled={busyId === req.id}
                            onClick={() => handleAction(req.id, "reject")}
                            className="btn-secondary py-1 px-2.5 text-[11px] text-rose-700 border-rose-200 hover:bg-rose-50"
                          >
                            <XCircle className="h-3.5 w-3.5" /> Reject
                          </button>
                        </>
                      )}
                      {req.status === "used" && (
                        <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
                          <CheckCircle2 className="h-3.5 w-3.5" /> Reset Completed
                        </span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
