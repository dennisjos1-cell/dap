"use client";
import { useCallback, useEffect, useState } from "react";
import { ExternalLink, UserCheck, UserPlus, ToggleLeft, ToggleRight } from "lucide-react";
import { StatusBadge } from "../StatusBadge";
import { RECRUITMENT_STATUS_LABELS } from "../../lib/constants";
import { formatDateShort } from "../../lib/validation";

export function RecruitmentTab({ user, notify, onChanged }) {
  const [applications, setApplications] = useState([]);
  const [settings, setSettings] = useState({ is_open: false, cohort_label: "June Recruitment", instructions: "" });
  const [loading, setLoading] = useState(true);
  const [scores, setScores] = useState({});
  const [notes, setNotes] = useState({});

  const isCoord = user.role === "coordinator";

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/recruitment");
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || "Failed to load recruitment.");
      setApplications(d.applications || []);
      if (d.settings) setSettings(d.settings);
      const sInit = {};
      const nInit = {};
      for (const a of d.applications || []) {
        sInit[a.id] = a.interview_score ?? "";
        nInit[a.id] = a.interview_notes || "";
      }
      setScores(sInit);
      setNotes(nInit);
    } catch (err) {
      notify(err.message, "error");
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    load();
  }, [load]);

  const toggleOpen = async () => {
    const next = { ...settings, is_open: !settings.is_open };
    try {
      const res = await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ key: "recruitment", value: next }),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || "Could not update toggle.");
      setSettings(next);
      notify(next.is_open ? "Recruitment portal (/apply) is now OPEN." : "Recruitment portal (/apply) is now CLOSED.");
    } catch (err) {
      notify(err.message, "error");
    }
  };

  const updateApp = async (id, patch) => {
    try {
      const res = await fetch(`/api/recruitment/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || "Update failed.");
      notify(d.message);
      await load();
    } catch (err) {
      notify(err.message, "error");
    }
  };

  const convertToRoster = async (id, targetStatus) => {
    try {
      const res = await fetch(`/api/recruitment/${id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ target_status: targetStatus }),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || "Conversion failed.");
      notify(d.message);
      await load();
      if (onChanged) onChanged();
    } catch (err) {
      notify(err.message, "error");
    }
  };

  return (
    <div className="space-y-5">
      <div className="card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-bold text-ibs-navy flex items-center gap-2">
            <UserPlus className="h-5 w-5 text-ibs-goldDark" />
            {settings.cohort_label || "June Recruitment"}
          </h2>
          <p className="text-xs text-slate-600 mt-0.5">
            Share <span className="font-mono bg-slate-100 px-1.5 py-0.5 rounded">/apply</span> with 1st-year MBA
            students. Seniors can shortlist, score interviews, and recommend Selected vs. Bench candidates.
          </p>
        </div>
        {isCoord && (
          <button
            type="button"
            onClick={toggleOpen}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold border transition shrink-0 ${
              settings.is_open
                ? "bg-emerald-50 border-emerald-300 text-emerald-800 hover:bg-emerald-100"
                : "bg-slate-100 border-slate-300 text-slate-700 hover:bg-slate-200"
            }`}
          >
            {settings.is_open ? (
              <>
                <ToggleRight className="h-5 w-5 text-emerald-600" /> Applications OPEN
              </>
            ) : (
              <>
                <ToggleLeft className="h-5 w-5 text-slate-500" /> Applications CLOSED
              </>
            )}
          </button>
        )}
      </div>

      {loading ? (
        <div className="card p-10 text-center text-sm text-slate-500">Loading applications...</div>
      ) : applications.length === 0 ? (
        <div className="card p-10 text-center text-sm text-slate-500">
          No applications received yet.
        </div>
      ) : (
        <div className="space-y-4">
          {applications.map((app) => (
            <div key={app.id} className="card p-5 space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-sm font-bold text-ibs-navy">{app.full_name}</h3>
                    <span className="font-mono text-xs text-slate-500">{app.enrollment_no}</span>
                    <StatusBadge
                      value={app.status}
                      label={RECRUITMENT_STATUS_LABELS[app.status] || app.status}
                    />
                    {app.has_iphone && (
                      <span className="rounded-full bg-ibs-goldSoft border border-ibs-gold/40 px-2 py-0.5 text-[10px] font-semibold text-ibs-navy">
                        iPhone
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-600 mt-0.5">
                    {app.email} • {app.phone} • Applied {formatDateShort(app.created_at)}
                    {app.device_model ? ` • ${app.device_model}` : ""}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <a
                    href={app.resume_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-secondary py-1 px-2.5 text-[11px]"
                  >
                    <ExternalLink className="h-3 w-3" /> Resume
                  </a>
                  {app.portfolio_url && (
                    <a
                      href={app.portfolio_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-secondary py-1 px-2.5 text-[11px]"
                    >
                      <ExternalLink className="h-3 w-3" /> Portfolio
                    </a>
                  )}
                </div>
              </div>

              {app.skills?.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {app.skills.map((s) => (
                    <span key={s} className="rounded-full bg-slate-100 border border-slate-200 px-2.5 py-0.5 text-[10px] text-slate-700">
                      {s}
                    </span>
                  ))}
                </div>
              )}

              {app.pitch && (
                <p className="text-xs text-slate-700 bg-slate-50 border border-slate-200 rounded-lg p-2.5">
                  {app.pitch}
                </p>
              )}

              <div className="grid gap-3 sm:grid-cols-4 border-t border-slate-100 pt-3">
                <div>
                  <label className="label-text">Stage</label>
                  <select
                    className="input-field text-xs py-1.5"
                    value={app.status}
                    onChange={(e) => updateApp(app.id, { status: e.target.value })}
                  >
                    {Object.entries(RECRUITMENT_STATUS_LABELS).map(([k, lbl]) => (
                      <option key={k} value={k}>
                        {lbl}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="label-text">Interview Score (0–10)</label>
                  <input
                    type="number"
                    min={0}
                    max={10}
                    className="input-field text-xs py-1.5"
                    value={scores[app.id] ?? ""}
                    onChange={(e) => setScores({ ...scores, [app.id]: e.target.value })}
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="label-text">Interviewer Notes</label>
                  <div className="flex gap-2">
                    <input
                      className="input-field text-xs py-1.5"
                      placeholder="Short evaluation note..."
                      value={notes[app.id] || ""}
                      onChange={(e) => setNotes({ ...notes, [app.id]: e.target.value })}
                    />
                    <button
                      type="button"
                      onClick={() =>
                        updateApp(app.id, {
                          interview_score: scores[app.id],
                          interview_notes: notes[app.id],
                        })
                      }
                      className="btn-secondary text-xs py-1.5 px-3 shrink-0"
                    >
                      Save
                    </button>
                  </div>
                </div>
              </div>

              {isCoord && !app.converted_member_id && (
                <div className="flex flex-wrap gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => convertToRoster(app.id, "active")}
                    className="btn-primary text-xs py-1.5"
                  >
                    <UserCheck className="h-3.5 w-3.5" /> Add to Active Roster (Year 1)
                  </button>
                  <button
                    type="button"
                    onClick={() => convertToRoster(app.id, "bench")}
                    className="btn-secondary text-xs py-1.5"
                  >
                    Add to Bench
                  </button>
                </div>
              )}
              {app.converted_member_id && (
                <p className="text-[11px] font-semibold text-emerald-700">
                  Already added to the DAP Roster.
                </p>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
