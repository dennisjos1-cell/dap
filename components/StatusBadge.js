"use client";

const STYLES = {
  // General / Roster
  active: "bg-emerald-50 text-emerald-700 border-emerald-200",
  bench: "bg-slate-100 text-slate-700 border-slate-200",
  resigned: "bg-rose-50 text-rose-700 border-rose-200",
  graduated: "bg-indigo-50 text-indigo-700 border-indigo-200",
  head: "bg-amber-50 text-amber-800 border-amber-300",
  student: "bg-sky-50 text-sky-700 border-sky-200",
  coordinator: "bg-ibs-navy text-white border-ibs-navy",
  // Events
  pending: "bg-amber-50 text-amber-800 border-amber-200",
  assigned: "bg-blue-50 text-blue-700 border-blue-200",
  in_progress: "bg-indigo-50 text-indigo-700 border-indigo-200",
  completed: "bg-emerald-50 text-emerald-700 border-emerald-200",
  cancelled: "bg-slate-100 text-slate-600 border-slate-200",
  checked_in: "bg-sky-50 text-sky-700 border-sky-200",
  late: "bg-amber-100 text-amber-900 border-amber-300",
  no_show: "bg-rose-100 text-rose-800 border-rose-300",
  excused: "bg-slate-100 text-slate-600 border-slate-200",
  // Content
  submitted: "bg-amber-50 text-amber-800 border-amber-200",
  head_approved: "bg-blue-50 text-blue-700 border-blue-200",
  edits_requested: "bg-orange-50 text-orange-800 border-orange-200",
  coordinator_approved: "bg-emerald-50 text-emerald-700 border-emerald-200",
  scheduled: "bg-indigo-50 text-indigo-700 border-indigo-200",
  published: "bg-teal-50 text-teal-800 border-teal-200",
  rejected: "bg-rose-50 text-rose-700 border-rose-200",
  // PIN Reset
  code_issued: "bg-blue-50 text-blue-700 border-blue-200",
  used: "bg-emerald-50 text-emerald-700 border-emerald-200",
  expired: "bg-slate-100 text-slate-600 border-slate-200",
  // Stipend
  draft: "bg-slate-100 text-slate-700 border-slate-200",
  note_prepared: "bg-sky-50 text-sky-700 border-sky-200",
  director_signed: "bg-indigo-50 text-indigo-700 border-indigo-200",
  sent_to_hq: "bg-amber-50 text-amber-800 border-amber-200",
  paid: "bg-emerald-50 text-emerald-700 border-emerald-200",
  eligible: "bg-emerald-50 text-emerald-700 border-emerald-200",
  held: "bg-amber-50 text-amber-800 border-amber-200",
  excluded: "bg-rose-50 text-rose-700 border-rose-200",
  // Recruitment
  shortlisted: "bg-sky-50 text-sky-700 border-sky-200",
  interviewed: "bg-indigo-50 text-indigo-700 border-indigo-200",
  selected: "bg-emerald-50 text-emerald-700 border-emerald-200",
  // Severity / Incident
  low: "bg-slate-100 text-slate-700 border-slate-200",
  medium: "bg-amber-50 text-amber-800 border-amber-200",
  high: "bg-rose-50 text-rose-700 border-rose-200",
  open: "bg-amber-50 text-amber-800 border-amber-200",
  resolved: "bg-emerald-50 text-emerald-700 border-emerald-200",
};

export function StatusBadge({ value, label }) {
  const key = String(value || "").toLowerCase();
  const cls = STYLES[key] || "bg-slate-100 text-slate-700 border-slate-200";
  const text = label || key.replace(/_/g, " ");
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold capitalize whitespace-nowrap ${cls}`}>
      {text}
    </span>
  );
}
