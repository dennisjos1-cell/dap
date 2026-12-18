"use client";
import { useCallback, useEffect, useState } from "react";
import { Award, Download, Save, AlertTriangle } from "lucide-react";
import { downloadCsv } from "../../lib/csv";
import { currentMonthKey, formatMonthLabel } from "../../lib/validation";

export function PerformanceTab({ user, notify }) {
  const [month, setMonth] = useState(currentMonthKey());
  const [rows, setRows] = useState([]);
  const [myReviews, setMyReviews] = useState([]);
  const [drafts, setDrafts] = useState({});
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState(null);

  const isStaff = user.role === "coordinator" || user.role === "head";

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/performance?month=${encodeURIComponent(month)}`);
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || "Failed to load performance data.");
      if (!isStaff) {
        setMyReviews(d.reviews || []);
      } else {
        const list = d.rows || [];
        setRows(list);
        const init = {};
        for (const row of list) {
          const r = row.review;
          init[row.member.id] = {
            events_covered: r ? r.events_covered : row.auto_events_covered,
            content_delivered: r ? r.content_delivered : row.auto_content_delivered,
            punctuality_score: r ? r.punctuality_score : 3,
            quality_score: r ? r.quality_score : 3,
            conduct_score: r ? r.conduct_score : 2,
            initiative_score: r ? r.initiative_score : 2,
            stipend_recommended: r ? r.stipend_recommended : true,
            warning_issued: r ? r.warning_issued : false,
            reviewer_note: r?.reviewer_note || "",
          };
        }
        setDrafts(init);
      }
    } catch (err) {
      notify(err.message, "error");
    } finally {
      setLoading(false);
    }
  }, [month, isStaff, notify]);

  useEffect(() => {
    load();
  }, [load]);

  const saveRow = async (memberId) => {
    const draft = drafts[memberId];
    if (!draft) return;
    setSavingId(memberId);
    try {
      const res = await fetch("/api/performance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ member_id: memberId, review_month: month, ...draft }),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || "Save failed.");
      notify("Scorecard saved.");
      await load();
    } catch (err) {
      notify(err.message, "error");
    } finally {
      setSavingId(null);
    }
  };

  const updateField = (memberId, key, value) => {
    setDrafts((prev) => ({
      ...prev,
      [memberId]: { ...prev[memberId], [key]: value },
    }));
  };

  const exportCsv = () => {
    downloadCsv(
      `dap_performance_${month}.csv`,
      ["Enrollment", "Student", "Year", "Events", "Content", "Punctuality/3", "Quality/3", "Conduct/2", "Initiative/2", "Total/10", "Stipend OK", "Warning", "Note"],
      rows.map((row) => {
        const d = drafts[row.member.id] || {};
        const tot =
          Number(d.punctuality_score || 0) +
          Number(d.quality_score || 0) +
          Number(d.conduct_score || 0) +
          Number(d.initiative_score || 0);
        return [
          row.member.enrollment_no,
          row.member.full_name,
          row.member.year,
          d.events_covered,
          d.content_delivered,
          d.punctuality_score,
          d.quality_score,
          d.conduct_score,
          d.initiative_score,
          tot,
          d.stipend_recommended ? "Yes" : "Hold",
          d.warning_issued ? "Yes" : "No",
          d.reviewer_note || "",
        ];
      })
    );
  };

  if (!isStaff) {
    return (
      <div className="space-y-4">
        <div className="card p-5">
          <h2 className="text-base font-bold text-ibs-navy flex items-center gap-2">
            <Award className="h-5 w-5 text-ibs-goldDark" /> My Monthly Performance Scorecards
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Scores are out of 10 (Punctuality 3 + Quality 3 + Conduct 2 + Initiative 2).
          </p>
        </div>
        {loading ? (
          <p className="text-center text-sm text-slate-500 py-8">Loading...</p>
        ) : myReviews.length === 0 ? (
          <div className="card p-10 text-center text-sm text-slate-500">
            No monthly reviews recorded for you yet.
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {myReviews.map((r) => (
              <div key={r.id} className="card p-5 space-y-2">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-ibs-navy">{formatMonthLabel(r.review_month)}</h3>
                  <span className="text-lg font-bold text-ibs-navy">{r.total_score}/10</span>
                </div>
                <p className="text-xs text-slate-600">
                  Events: <strong>{r.events_covered}</strong> • Content: <strong>{r.content_delivered}</strong>
                </p>
                <div className="grid grid-cols-2 gap-1 text-[11px] text-slate-600">
                  <span>Punctuality: {r.punctuality_score}/3</span>
                  <span>Quality: {r.quality_score}/3</span>
                  <span>Conduct: {r.conduct_score}/2</span>
                  <span>Initiative: {r.initiative_score}/2</span>
                </div>
                {r.reviewer_note && (
                  <p className="text-xs bg-slate-50 border border-slate-200 rounded p-2 text-slate-700">
                    {r.reviewer_note}
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <label className="text-xs font-semibold text-slate-600">Review Month:</label>
          <input
            type="month"
            className="input-field w-auto py-1.5 text-xs"
            value={month}
            onChange={(e) => setMonth(e.target.value)}
          />
        </div>
        <button type="button" onClick={exportCsv} className="btn-secondary text-xs py-1.5">
          <Download className="h-3.5 w-3.5" /> Export CSV
        </button>
      </div>

      <p className="text-xs text-slate-600">
        Scoring Rubric (10 pts): <strong>Punctuality (0–3)</strong> + <strong>Quality (0–3)</strong> +{" "}
        <strong>Conduct (0–2)</strong> + <strong>Initiative (0–2)</strong>. Unchecking &ldquo;Stipend OK&rdquo;
        auto-flags the student as <em>Held</em> when generating the monthly stipend batch.
      </p>

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-[10px] uppercase text-slate-600">
              <tr>
                <th className="px-3 py-3 text-left">Student</th>
                <th className="px-2 py-3 text-center">Events</th>
                <th className="px-2 py-3 text-center">Content</th>
                <th className="px-2 py-3 text-center">Punct./3</th>
                <th className="px-2 py-3 text-center">Qual./3</th>
                <th className="px-2 py-3 text-center">Cond./2</th>
                <th className="px-2 py-3 text-center">Init./2</th>
                <th className="px-2 py-3 text-center">Total</th>
                <th className="px-2 py-3 text-center">Stipend</th>
                <th className="px-2 py-3 text-center">Warn</th>
                <th className="px-3 py-3 text-left">Note</th>
                <th className="px-3 py-3 text-right">Save</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={12} className="px-4 py-8 text-center text-slate-500">
                    Loading scorecards...
                  </td>
                </tr>
              ) : rows.length === 0 ? (
                <tr>
                  <td colSpan={12} className="px-4 py-8 text-center text-slate-500">
                    No active students yet.
                  </td>
                </tr>
              ) : (
                rows.map((row) => {
                  const d = drafts[row.member.id] || {};
                  const total =
                    Number(d.punctuality_score || 0) +
                    Number(d.quality_score || 0) +
                    Number(d.conduct_score || 0) +
                    Number(d.initiative_score || 0);
                  return (
                    <tr key={row.member.id} className="hover:bg-slate-50">
                      <td className="px-3 py-2.5 whitespace-nowrap">
                        <p className="font-semibold text-slate-900">{row.member.full_name}</p>
                        <p className="font-mono text-[10px] text-slate-500">
                          {row.member.enrollment_no} • Y{row.member.year}
                        </p>
                        {row.previous_month_warning && (
                          <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-rose-700">
                            <AlertTriangle className="h-3 w-3" /> Prev month warning
                          </span>
                        )}
                      </td>
                      <td className="px-1.5 py-2 text-center">
                        <input
                          type="number"
                          min={0}
                          className="w-12 rounded border border-slate-300 px-1 py-1 text-center"
                          value={d.events_covered ?? 0}
                          onChange={(e) => updateField(row.member.id, "events_covered", e.target.value)}
                        />
                      </td>
                      <td className="px-1.5 py-2 text-center">
                        <input
                          type="number"
                          min={0}
                          className="w-12 rounded border border-slate-300 px-1 py-1 text-center"
                          value={d.content_delivered ?? 0}
                          onChange={(e) => updateField(row.member.id, "content_delivered", e.target.value)}
                        />
                      </td>
                      <td className="px-1.5 py-2 text-center">
                        <input
                          type="number"
                          min={0}
                          max={3}
                          className="w-11 rounded border border-slate-300 px-1 py-1 text-center"
                          value={d.punctuality_score ?? 3}
                          onChange={(e) => updateField(row.member.id, "punctuality_score", e.target.value)}
                        />
                      </td>
                      <td className="px-1.5 py-2 text-center">
                        <input
                          type="number"
                          min={0}
                          max={3}
                          className="w-11 rounded border border-slate-300 px-1 py-1 text-center"
                          value={d.quality_score ?? 3}
                          onChange={(e) => updateField(row.member.id, "quality_score", e.target.value)}
                        />
                      </td>
                      <td className="px-1.5 py-2 text-center">
                        <input
                          type="number"
                          min={0}
                          max={2}
                          className="w-11 rounded border border-slate-300 px-1 py-1 text-center"
                          value={d.conduct_score ?? 2}
                          onChange={(e) => updateField(row.member.id, "conduct_score", e.target.value)}
                        />
                      </td>
                      <td className="px-1.5 py-2 text-center">
                        <input
                          type="number"
                          min={0}
                          max={2}
                          className="w-11 rounded border border-slate-300 px-1 py-1 text-center"
                          value={d.initiative_score ?? 2}
                          onChange={(e) => updateField(row.member.id, "initiative_score", e.target.value)}
                        />
                      </td>
                      <td className={`px-2 py-2 text-center font-bold ${total < 5 ? "text-rose-600" : "text-ibs-navy"}`}>
                        {total}/10
                      </td>
                      <td className="px-2 py-2 text-center">
                        <input
                          type="checkbox"
                          checked={Boolean(d.stipend_recommended)}
                          onChange={(e) => updateField(row.member.id, "stipend_recommended", e.target.checked)}
                        />
                      </td>
                      <td className="px-2 py-2 text-center">
                        <input
                          type="checkbox"
                          checked={Boolean(d.warning_issued)}
                          onChange={(e) => updateField(row.member.id, "warning_issued", e.target.checked)}
                        />
                      </td>
                      <td className="px-2 py-2">
                        <input
                          className="w-36 rounded border border-slate-300 px-2 py-1 text-[11px]"
                          placeholder="Remark..."
                          value={d.reviewer_note || ""}
                          onChange={(e) => updateField(row.member.id, "reviewer_note", e.target.value)}
                        />
                      </td>
                      <td className="px-3 py-2 text-right">
                        <button
                          type="button"
                          disabled={savingId === row.member.id}
                          onClick={() => saveRow(row.member.id)}
                          className="btn-primary py-1 px-2 text-[11px]"
                        >
                          <Save className="h-3 w-3" />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
