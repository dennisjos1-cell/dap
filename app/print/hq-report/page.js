"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Printer, ArrowLeft } from "lucide-react";
import { formatMonthLabel } from "../../../lib/validation";

export default function PrintHqReportPage() {
  const [month, setMonth] = useState("");
  const [metrics, setMetrics] = useState([]);
  const [eventsCount, setEventsCount] = useState(0);
  const [publishedCount, setPublishedCount] = useState(0);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const targetMonth = params.get("month") || new Date().toISOString().slice(0, 7);
    setMonth(targetMonth);

    Promise.all([
      fetch(`/api/metrics?month=${encodeURIComponent(targetMonth)}`).then(async (r) => {
        const d = await r.json();
        if (!r.ok) throw new Error(d.error || "Sign in required.");
        return d;
      }),
      fetch("/api/events").then((r) => r.json()),
      fetch("/api/content").then((r) => r.json()),
    ])
      .then(([mData, eData, cData]) => {
        setMetrics(mData.metrics || []);
        const evs = (eData.events || []).filter((e) =>
          String(e.event_date || "").startsWith(targetMonth)
        );
        setEventsCount(evs.length);
        const pubs = (cData.items || []).filter(
          (c) => c.status === "published" && String(c.published_at || c.created_at || "").startsWith(targetMonth)
        );
        setPublishedCount(pubs.length);
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <div className="p-10 text-center text-sm text-slate-500">Generating HQ report...</div>;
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

  const totalFollowers = metrics.reduce((s, m) => s + Number(m.followers || 0), 0);
  const netNew = metrics.reduce((s, m) => s + Number(m.net_new_followers || 0), 0);
  const totalViews = metrics.reduce((s, m) => s + Number(m.total_views || 0), 0);
  const totalPosts = metrics.reduce((s, m) => s + Number(m.posts_count || 0), 0);

  return (
    <div className="min-h-screen bg-slate-100 p-4 sm:p-8">
      <div className="no-print mx-auto max-w-4xl mb-4 flex items-center justify-between gap-3">
        <Link href="/dashboard" className="btn-secondary text-xs">
          <ArrowLeft className="h-4 w-4" /> Back to Dashboard
        </Link>
        <button type="button" onClick={() => window.print()} className="btn-primary text-xs">
          <Printer className="h-4 w-4" /> Print / Save PDF for VP Marketing
        </button>
      </div>

      <div className="print-sheet mx-auto max-w-4xl bg-white border border-slate-300 shadow-sm p-8 sm:p-12">
        <div className="border-b-4 border-ibs-gold pb-4 mb-6">
          <p className="text-xs font-semibold uppercase tracking-widest text-ibs-goldDark">
            Monthly HQ Executive Update
          </p>
          <h1 className="text-2xl font-bold text-ibs-navy mt-1">
            IBS Hyderabad — Digital Assistantship Program (DAP)
          </h1>
          <p className="text-sm text-slate-600">Performance Summary: {formatMonthLabel(month)}</p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-8">
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5">
            <p className="text-[11px] uppercase text-slate-500 font-semibold">Total Followers</p>
            <p className="text-xl font-bold text-ibs-navy mt-1">{totalFollowers.toLocaleString("en-IN")}</p>
          </div>
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5">
            <p className="text-[11px] uppercase text-slate-500 font-semibold">Net New Growth</p>
            <p className="text-xl font-bold text-emerald-700 mt-1">+{netNew.toLocaleString("en-IN")}</p>
          </div>
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5">
            <p className="text-[11px] uppercase text-slate-500 font-semibold">Total Views</p>
            <p className="text-xl font-bold text-ibs-navy mt-1">{totalViews.toLocaleString("en-IN")}</p>
          </div>
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5">
            <p className="text-[11px] uppercase text-slate-500 font-semibold">Events / Posts</p>
            <p className="text-xl font-bold text-ibs-navy mt-1">
              {eventsCount} / {Math.max(totalPosts, publishedCount)}
            </p>
          </div>
        </div>

        <h2 className="text-sm font-bold text-ibs-navy uppercase tracking-wide mb-3">
          Platform-Wise Breakdown
        </h2>
        <table className="w-full border-collapse text-xs mb-8">
          <thead>
            <tr className="bg-ibs-navy text-white">
              <th className="border border-slate-300 px-3 py-2 text-left">Platform</th>
              <th className="border border-slate-300 px-3 py-2 text-right">Followers</th>
              <th className="border border-slate-300 px-3 py-2 text-right">Net New</th>
              <th className="border border-slate-300 px-3 py-2 text-right">Posts</th>
              <th className="border border-slate-300 px-3 py-2 text-right">Views</th>
              <th className="border border-slate-300 px-3 py-2 text-right">Engagements</th>
              <th className="border border-slate-300 px-3 py-2 text-left">Top Post</th>
            </tr>
          </thead>
          <tbody>
            {metrics.length === 0 ? (
              <tr>
                <td colSpan={7} className="border border-slate-300 px-3 py-6 text-center text-slate-500">
                  No metrics recorded for {month} yet.
                </td>
              </tr>
            ) : (
              metrics.map((m) => (
                <tr key={m.id}>
                  <td className="border border-slate-300 px-3 py-2 font-semibold">{m.platform}</td>
                  <td className="border border-slate-300 px-3 py-2 text-right font-mono">
                    {Number(m.followers || 0).toLocaleString("en-IN")}
                  </td>
                  <td className="border border-slate-300 px-3 py-2 text-right font-mono text-emerald-700">
                    +{Number(m.net_new_followers || 0).toLocaleString("en-IN")}
                  </td>
                  <td className="border border-slate-300 px-3 py-2 text-right font-mono">{m.posts_count}</td>
                  <td className="border border-slate-300 px-3 py-2 text-right font-mono">
                    {Number(m.total_views || 0).toLocaleString("en-IN")}
                  </td>
                  <td className="border border-slate-300 px-3 py-2 text-right font-mono">
                    {Number(m.total_engagements || 0).toLocaleString("en-IN")}
                  </td>
                  <td className="border border-slate-300 px-3 py-2">{m.top_post_title || "—"}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
