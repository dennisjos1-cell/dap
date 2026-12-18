"use client";
import {
  AlertCircle,
  Calendar,
  KeyRound,
  Megaphone,
  ShieldCheck,
  Sparkles,
  Users,
  Video,
  Wallet,
} from "lucide-react";
import { StatusBadge } from "../StatusBadge";
import { DEFAULT_BRAND_SAFETY_RULES, STIPEND_STAGES } from "../../lib/constants";
import { formatDateShort, formatMonthLabel } from "../../lib/validation";

export function OverviewTab({ user, summary, settings, onNavigate }) {
  const kpis = summary?.kpis || {};
  const batch = summary?.latest_stipend_batch;
  const announcements = summary?.announcements || [];
  const rules = Array.isArray(settings?.brand_safety_rules)
    ? settings.brand_safety_rules
    : DEFAULT_BRAND_SAFETY_RULES;

  const isCoord = user.role === "coordinator";
  const isStaff = isCoord || user.role === "head";

  const now = new Date();
  const monthIdx = now.getMonth() + 1; // 1..12
  const dayOfMonth = now.getDate();
  const isIbsatSeason = monthIdx >= 10 && monthIdx <= 12;
  const isStipendWeek = dayOfMonth >= 22;
  const isJune = monthIdx === 6;

  const stageLabel =
    STIPEND_STAGES.find((s) => s.value === batch?.status)?.label || batch?.status || "Not started";

  return (
    <div className="space-y-6">
      {/* Contextual Seasonal / Action Banners */}
      {isCoord && kpis.pending_pin_resets > 0 && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <KeyRound className="h-5 w-5 text-rose-600 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-bold text-rose-900">
                {kpis.pending_pin_resets} pending PIN reset request{kpis.pending_pin_resets === 1 ? "" : "s"}
              </p>
              <p className="text-xs text-rose-800">
                Verify the student on WhatsApp before issuing a 6-digit One-Time Reset Code.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigate("pin_resets")}
            className="btn-danger text-xs shrink-0"
          >
            Review Requests
          </button>
        </div>
      )}

      {isStaff && isIbsatSeason && (
        <div className="rounded-xl border border-ibs-gold/50 bg-ibs-goldSoft p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <Sparkles className="h-5 w-5 text-ibs-goldDark shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-bold text-ibs-navy">IBSAT Campaign Sprint Active (Oct–Dec)</p>
              <p className="text-xs text-slate-700">
                Prioritize IBSAT tips, campus life Reels, placement highlights, and Reddit/X Q&amp;As.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigate("gemini")}
            className="btn-gold text-xs shrink-0"
          >
            Generate IBSAT Ideas
          </button>
        </div>
      )}

      {isCoord && isStipendWeek && (
        <div className="rounded-xl border border-blue-200 bg-blue-50 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <Wallet className="h-5 w-5 text-blue-700 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-bold text-blue-900">End-of-Month Stipend Reminder</p>
              <p className="text-xs text-blue-800">
                Verify monthly performance scores, prepare the payment note, collect the Director&apos;s
                signature, and dispatch the envelope to HQ.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigate("stipends")}
            className="btn-primary text-xs shrink-0"
          >
            Open Stipend Tracker
          </button>
        </div>
      )}

      {isCoord && isJune && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <AlertCircle className="h-5 w-5 text-emerald-700 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-bold text-emerald-900">Mid-June Recruitment Season</p>
              <p className="text-xs text-emerald-800">
                Toggle the public 1st-year application portal open so seniors can review resumes and interview applicants.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigate("recruitment")}
            className="btn-secondary text-xs shrink-0"
          >
            Manage Recruitment
          </button>
        </div>
      )}

      {/* KPI Cards */}
      {isStaff ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <button
            type="button"
            onClick={() => onNavigate("roster")}
            className="card p-4 text-left hover:border-ibs-navy transition"
          >
            <div className="flex items-center justify-between text-slate-500">
              <span className="text-xs font-semibold uppercase">Active Team</span>
              <Users className="h-4 w-4 text-ibs-navy" />
            </div>
            <p className="text-2xl font-bold text-ibs-navy mt-2">
              {kpis.active_members || 0} <span className="text-sm font-normal text-slate-400">/ 30</span>
            </p>
            <p className="text-[11px] text-slate-500 mt-1">
              {kpis.heads_count || 0} Heads • {kpis.bench_count || 0} on Bench
            </p>
          </button>

          <button
            type="button"
            onClick={() => onNavigate("events_console")}
            className="card p-4 text-left hover:border-ibs-navy transition"
          >
            <div className="flex items-center justify-between text-slate-500">
              <span className="text-xs font-semibold uppercase">Pending Events</span>
              <Calendar className="h-4 w-4 text-amber-600" />
            </div>
            <p className="text-2xl font-bold text-ibs-navy mt-2">{kpis.pending_events || 0}</p>
            <p className="text-[11px] text-slate-500 mt-1">
              {kpis.upcoming_events || 0} upcoming scheduled
            </p>
          </button>

          <button
            type="button"
            onClick={() => onNavigate("content_review")}
            className="card p-4 text-left hover:border-ibs-navy transition"
          >
            <div className="flex items-center justify-between text-slate-500">
              <span className="text-xs font-semibold uppercase">
                {isCoord ? "Awaiting Your Sign-Off" : "Pending Head Review"}
              </span>
              <Video className="h-4 w-4 text-blue-600" />
            </div>
            <p className="text-2xl font-bold text-ibs-navy mt-2">
              {isCoord ? kpis.pending_coord_review || 0 : kpis.pending_head_review || 0}
            </p>
            <p className="text-[11px] text-slate-500 mt-1">
              {kpis.ready_to_post || 0} ready • {kpis.evergreen_backup_count || 0} in Backup Bank
            </p>
          </button>

          <button
            type="button"
            onClick={() => onNavigate("stipends")}
            className="card p-4 text-left hover:border-ibs-navy transition"
          >
            <div className="flex items-center justify-between text-slate-500">
              <span className="text-xs font-semibold uppercase">Latest Stipend</span>
              <Wallet className="h-4 w-4 text-emerald-600" />
            </div>
            <p className="text-sm font-bold text-ibs-navy mt-2">
              {batch ? formatMonthLabel(batch.stipend_month) : "No batch yet"}
            </p>
            <p className="text-[11px] text-slate-500 mt-1">{stageLabel}</p>
          </button>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-3">
          <button
            type="button"
            onClick={() => onNavigate("my_events")}
            className="card p-4 text-left hover:border-ibs-navy transition"
          >
            <span className="text-xs font-semibold uppercase text-slate-500">My Active Events</span>
            <p className="text-2xl font-bold text-ibs-navy mt-1">{kpis.my_assignments || 0}</p>
            <p className="text-[11px] text-slate-500 mt-1">Tap to view reporting times &amp; faculty POC</p>
          </button>
          <button
            type="button"
            onClick={() => onNavigate("submit_content")}
            className="card p-4 text-left hover:border-ibs-navy transition"
          >
            <span className="text-xs font-semibold uppercase text-slate-500">My Submissions</span>
            <p className="text-2xl font-bold text-ibs-navy mt-1">{kpis.my_submissions || 0}</p>
            <p className="text-[11px] text-slate-500 mt-1">Paste Google Drive links for review</p>
          </button>
          <button
            type="button"
            onClick={() => onNavigate("stipends")}
            className="card p-4 text-left hover:border-ibs-navy transition"
          >
            <span className="text-xs font-semibold uppercase text-slate-500">Latest Stipend Status</span>
            <p className="text-sm font-bold text-ibs-navy mt-2">
              {batch ? formatMonthLabel(batch.stipend_month) : "Pending"}
            </p>
            <p className="text-[11px] text-slate-500 mt-1">{stageLabel}</p>
          </button>
        </div>
      )}

      {/* Lower Two-Column Grid */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Notices */}
        <div className="card p-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-bold text-ibs-navy flex items-center gap-2">
              <Megaphone className="h-4 w-4 text-ibs-goldDark" />
              Latest Notices
            </h2>
            <button
              type="button"
              onClick={() => onNavigate("notices")}
              className="text-xs font-medium text-ibs-navy hover:underline"
            >
              View All
            </button>
          </div>
          {announcements.length === 0 ? (
            <p className="text-xs text-slate-500 py-6 text-center">No notices posted yet.</p>
          ) : (
            <div className="space-y-3">
              {announcements.slice(0, 4).map((a) => (
                <div key={a.id} className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-bold text-slate-900">{a.title}</p>
                    {a.audience === "heads_only" && <StatusBadge value="head" label="Heads Only" />}
                  </div>
                  <p className="text-xs text-slate-600 mt-1 whitespace-pre-line">{a.body}</p>
                  <p className="text-[10px] text-slate-400 mt-1.5">
                    {a.created_by || "DAP"} • {formatDateShort(a.created_at)}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Brand Safety Quick Reference */}
        <div className="card p-5">
          <h2 className="text-sm font-bold text-ibs-navy flex items-center gap-2 mb-3">
            <ShieldCheck className="h-4 w-4 text-emerald-600" />
            Mandatory Brand Safety Checklist
          </h2>
          <ul className="space-y-2">
            {rules.map((rule, idx) => (
              <li key={idx} className="flex items-start gap-2 text-xs text-slate-700 leading-relaxed">
                <span className="h-5 w-5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center justify-center text-[10px] font-bold shrink-0 mt-0.5">
                  {idx + 1}
                </span>
                <span>{rule}</span>
              </li>
            ))}
          </ul>
          <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600">
            <strong>Stipend Reminder:</strong>{" "}
            {settings?.stipend_defaults?.disbursement_note ||
              "Stipend notes are processed in the last week of every month and take 20–25 days for HQ approval."}
          </div>
        </div>
      </div>
    </div>
  );
}
