"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { BarChart3, Copy, Printer, Save } from "lucide-react";
import { PLATFORMS } from "../../lib/constants";
import { currentMonthKey, formatMonthLabel } from "../../lib/validation";

export function SocialMetricsTab({ notify }) {
  const [month, setMonth] = useState(currentMonthKey());
  const [drafts, setDrafts] = useState({});
  const [loading, setLoading] = useState(true);
  const [savingPlatform, setSavingPlatform] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/metrics?month=${encodeURIComponent(month)}`);
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || "Failed to load metrics.");
      const byPlatform = new Map((d.metrics || []).map((m) => [m.platform, m]));
      const init = {};
      for (const p of PLATFORMS) {
        const row = byPlatform.get(p);
        init[p] = {
          followers: row?.followers ?? 0,
          net_new_followers: row?.net_new_followers ?? 0,
          posts_count: row?.posts_count ?? 0,
          total_views: row?.total_views ?? 0,
          total_engagements: row?.total_engagements ?? 0,
          top_post_title: row?.top_post_title || "",
          top_post_url: row?.top_post_url || "",
        };
      }
      setDrafts(init);
    } catch (err) {
      notify(err.message, "error");
    } finally {
      setLoading(false);
    }
  }, [month, notify]);

  useEffect(() => {
    load();
  }, [load]);

  const updateField = (platform, key, val) => {
    setDrafts((prev) => ({
      ...prev,
      [platform]: { ...prev[platform], [key]: val },
    }));
  };

  const savePlatform = async (platform) => {
    setSavingPlatform(platform);
    try {
      const res = await fetch("/api/metrics", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ metric_month: month, platform, ...drafts[platform] }),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || "Save failed.");
      notify(d.message);
    } catch (err) {
      notify(err.message, "error");
    } finally {
      setSavingPlatform(null);
    }
  };

  const totals = PLATFORMS.reduce(
    (acc, p) => {
      const r = drafts[p] || {};
      acc.followers += Number(r.followers || 0);
      acc.netNew += Number(r.net_new_followers || 0);
      acc.posts += Number(r.posts_count || 0);
      acc.views += Number(r.total_views || 0);
      acc.engagements += Number(r.total_engagements || 0);
      return acc;
    },
    { followers: 0, netNew: 0, posts: 0, views: 0, engagements: 0 }
  );

  const copyWhatsAppHq = async () => {
    const lines = [
      `*IBS Hyderabad — DAP Monthly Social Update (${formatMonthLabel(month)})*`,
      `• Total Followers (across platforms): ${totals.followers.toLocaleString("en-IN")} (+${totals.netNew.toLocaleString("en-IN")} net new)`,
      `• Total Posts Published: ${totals.posts}`,
      `• Total Views/Reach: ${totals.views.toLocaleString("en-IN")}`,
      `• Total Engagements: ${totals.engagements.toLocaleString("en-IN")}`,
      "",
      "*Platform Snapshot:*",
      ...PLATFORMS.filter((p) => Number(drafts[p]?.followers || 0) > 0 || Number(drafts[p]?.posts_count || 0) > 0).map(
        (p) =>
          `- ${p}: ${Number(drafts[p].followers).toLocaleString("en-IN")} followers (+${drafts[p].net_new_followers}), ${drafts[p].posts_count} posts, ${Number(drafts[p].total_views).toLocaleString("en-IN")} views${
            drafts[p].top_post_title ? ` | Top: ${drafts[p].top_post_title}` : ""
          }`
      ),
    ];
    try {
      await navigator.clipboard.writeText(lines.join("\n"));
      notify("HQ WhatsApp status message copied!");
    } catch {
      notify("Copy failed.", "error");
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <BarChart3 className="h-5 w-5 text-ibs-navy" />
          <label className="text-xs font-semibold text-slate-600">Reporting Month:</label>
          <input
            type="month"
            className="input-field w-auto py-1.5 text-xs"
            value={month}
            onChange={(e) => setMonth(e.target.value)}
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={copyWhatsAppHq} className="btn-secondary text-xs py-1.5">
            <Copy className="h-3.5 w-3.5" /> Copy HQ WhatsApp Update
          </button>
          <Link href={`/print/hq-report?month=${encodeURIComponent(month)}`} className="btn-gold text-xs py-1.5">
            <Printer className="h-3.5 w-3.5" /> Printable HQ Report
          </Link>
        </div>
      </div>

      <div className="grid gap-3 grid-cols-2 lg:grid-cols-4">
        <div className="card p-4">
          <p className="text-[11px] font-semibold uppercase text-slate-500">Total Followers</p>
          <p className="text-xl font-bold text-ibs-navy mt-1">{totals.followers.toLocaleString("en-IN")}</p>
        </div>
        <div className="card p-4">
          <p className="text-[11px] font-semibold uppercase text-slate-500">Net New Growth</p>
          <p className="text-xl font-bold text-emerald-700 mt-1">+{totals.netNew.toLocaleString("en-IN")}</p>
        </div>
        <div className="card p-4">
          <p className="text-[11px] font-semibold uppercase text-slate-500">Total Views</p>
          <p className="text-xl font-bold text-ibs-navy mt-1">{totals.views.toLocaleString("en-IN")}</p>
        </div>
        <div className="card p-4">
          <p className="text-[11px] font-semibold uppercase text-slate-500">Total Posts</p>
          <p className="text-xl font-bold text-ibs-navy mt-1">{totals.posts}</p>
        </div>
      </div>

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-[10px] uppercase text-slate-600">
              <tr>
                <th className="px-3 py-3 text-left">Platform</th>
                <th className="px-2 py-3 text-right">Followers</th>
                <th className="px-2 py-3 text-right">Net New</th>
                <th className="px-2 py-3 text-right">Posts</th>
                <th className="px-2 py-3 text-right">Views</th>
                <th className="px-2 py-3 text-right">Engagements</th>
                <th className="px-3 py-3 text-left">Top Post Title</th>
                <th className="px-3 py-3 text-right">Save</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={8} className="px-4 py-8 text-center text-slate-500">
                    Loading platform metrics...
                  </td>
                </tr>
              ) : (
                PLATFORMS.map((p) => {
                  const row = drafts[p] || {};
                  return (
                    <tr key={p} className="hover:bg-slate-50">
                      <td className="px-3 py-2 font-bold text-ibs-navy">{p}</td>
                      <td className="px-1.5 py-2">
                        <input
                          type="number"
                          className="w-24 rounded border border-slate-300 px-2 py-1 text-right ml-auto block"
                          value={row.followers ?? 0}
                          onChange={(e) => updateField(p, "followers", e.target.value)}
                        />
                      </td>
                      <td className="px-1.5 py-2">
                        <input
                          type="number"
                          className="w-20 rounded border border-slate-300 px-2 py-1 text-right ml-auto block"
                          value={row.net_new_followers ?? 0}
                          onChange={(e) => updateField(p, "net_new_followers", e.target.value)}
                        />
                      </td>
                      <td className="px-1.5 py-2">
                        <input
                          type="number"
                          className="w-16 rounded border border-slate-300 px-2 py-1 text-right ml-auto block"
                          value={row.posts_count ?? 0}
                          onChange={(e) => updateField(p, "posts_count", e.target.value)}
                        />
                      </td>
                      <td className="px-1.5 py-2">
                        <input
                          type="number"
                          className="w-24 rounded border border-slate-300 px-2 py-1 text-right ml-auto block"
                          value={row.total_views ?? 0}
                          onChange={(e) => updateField(p, "total_views", e.target.value)}
                        />
                      </td>
                      <td className="px-1.5 py-2">
                        <input
                          type="number"
                          className="w-24 rounded border border-slate-300 px-2 py-1 text-right ml-auto block"
                          value={row.total_engagements ?? 0}
                          onChange={(e) => updateField(p, "total_engagements", e.target.value)}
                        />
                      </td>
                      <td className="px-2 py-2">
                        <input
                          className="w-44 rounded border border-slate-300 px-2 py-1 text-[11px]"
                          placeholder="Viral Reel / Post..."
                          value={row.top_post_title || ""}
                          onChange={(e) => updateField(p, "top_post_title", e.target.value)}
                        />
                      </td>
                      <td className="px-3 py-2 text-right">
                        <button
                          type="button"
                          disabled={savingPlatform === p}
                          onClick={() => savePlatform(p)}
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
