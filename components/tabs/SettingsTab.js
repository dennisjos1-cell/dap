"use client";
import { useEffect, useState } from "react";
import { Save, Settings } from "lucide-react";
import { DEFAULT_BRAND_SAFETY_RULES } from "../../lib/constants";

export function SettingsTab({ settings, notify, onUpdated }) {
  const [stipend, setStipend] = useState(
    settings?.stipend_defaults || {
      monthly_amount: 6000,
      payment_note_header: "IBS Hyderabad — Digital Assistantship Program (DAP)",
      director_title: "Director, IBS Hyderabad",
      disbursement_note: "",
    }
  );
  const [recruitment, setRecruitment] = useState(
    settings?.recruitment || {
      is_open: false,
      cohort_label: "June Recruitment",
      instructions: "",
    }
  );
  const [rulesText, setRulesText] = useState(
    (Array.isArray(settings?.brand_safety_rules)
      ? settings.brand_safety_rules
      : DEFAULT_BRAND_SAFETY_RULES
    ).join("\n")
  );
  const [driveGuide, setDriveGuide] = useState(settings?.portal_info?.drive_upload_guide || "");

  useEffect(() => {
    if (settings?.stipend_defaults) setStipend(settings.stipend_defaults);
    if (settings?.recruitment) setRecruitment(settings.recruitment);
    if (Array.isArray(settings?.brand_safety_rules)) {
      setRulesText(settings.brand_safety_rules.join("\n"));
    }
    if (settings?.portal_info?.drive_upload_guide !== undefined) {
      setDriveGuide(settings.portal_info.drive_upload_guide);
    }
  }, [settings]);

  const saveKey = async (key, value) => {
    try {
      const res = await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ key, value }),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || "Save failed.");
      notify(d.message);
      if (onUpdated) onUpdated();
    } catch (err) {
      notify(err.message, "error");
    }
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <div className="card p-5 space-y-3">
        <h2 className="text-sm font-bold text-ibs-navy flex items-center gap-2">
          <Settings className="h-4 w-4 text-ibs-goldDark" /> Stipend &amp; Payment Note Defaults
        </h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="label-text">Default Monthly Stipend (INR)</label>
            <input
              type="number"
              className="input-field text-xs"
              value={stipend.monthly_amount ?? 6000}
              onChange={(e) => setStipend({ ...stipend, monthly_amount: Number(e.target.value) })}
            />
          </div>
          <div>
            <label className="label-text">Director Title on Printable Note</label>
            <input
              className="input-field text-xs"
              value={stipend.director_title || ""}
              onChange={(e) => setStipend({ ...stipend, director_title: e.target.value })}
            />
          </div>
          <div className="sm:col-span-2">
            <label className="label-text">Payment Note Header</label>
            <input
              className="input-field text-xs"
              value={stipend.payment_note_header || ""}
              onChange={(e) => setStipend({ ...stipend, payment_note_header: e.target.value })}
            />
          </div>
          <div className="sm:col-span-2">
            <label className="label-text">Disbursement Timeline Notice (Shown to All Students)</label>
            <textarea
              rows={2}
              className="input-field text-xs"
              value={stipend.disbursement_note || ""}
              onChange={(e) => setStipend({ ...stipend, disbursement_note: e.target.value })}
            />
          </div>
        </div>
        <button
          type="button"
          onClick={() => saveKey("stipend_defaults", stipend)}
          className="btn-primary text-xs"
        >
          <Save className="h-3.5 w-3.5" /> Save Stipend Defaults
        </button>
      </div>

      <div className="card p-5 space-y-3">
        <h2 className="text-sm font-bold text-ibs-navy">Brand Safety Checklist (One Rule Per Line)</h2>
        <textarea
          rows={6}
          className="input-field text-xs"
          value={rulesText}
          onChange={(e) => setRulesText(e.target.value)}
        />
        <button
          type="button"
          onClick={() =>
            saveKey(
              "brand_safety_rules",
              rulesText
                .split(/\r?\n/)
                .map((x) => x.trim())
                .filter(Boolean)
            )
          }
          className="btn-primary text-xs"
        >
          <Save className="h-3.5 w-3.5" /> Save Checklist Rules
        </button>
      </div>

      <div className="card p-5 space-y-3">
        <h2 className="text-sm font-bold text-ibs-navy">Recruitment Portal Instructions</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="label-text">Cohort Label</label>
            <input
              className="input-field text-xs"
              value={recruitment.cohort_label || ""}
              onChange={(e) => setRecruitment({ ...recruitment, cohort_label: e.target.value })}
            />
          </div>
          <div className="flex items-end pb-2">
            <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(recruitment.is_open)}
                onChange={(e) => setRecruitment({ ...recruitment, is_open: e.target.checked })}
              />
              Open Public Application Form (/apply)
            </label>
          </div>
          <div className="sm:col-span-2">
            <label className="label-text">Instructions on /apply Page</label>
            <textarea
              rows={2}
              className="input-field text-xs"
              value={recruitment.instructions || ""}
              onChange={(e) => setRecruitment({ ...recruitment, instructions: e.target.value })}
            />
          </div>
        </div>
        <button
          type="button"
          onClick={() => saveKey("recruitment", recruitment)}
          className="btn-primary text-xs"
        >
          <Save className="h-3.5 w-3.5" /> Save Recruitment Settings
        </button>
      </div>

      <div className="card p-5 space-y-3">
        <h2 className="text-sm font-bold text-ibs-navy">Google Drive Video Upload Guide</h2>
        <textarea
          rows={2}
          className="input-field text-xs"
          value={driveGuide}
          onChange={(e) => setDriveGuide(e.target.value)}
        />
        <button
          type="button"
          onClick={() => saveKey("portal_info", { drive_upload_guide: driveGuide })}
          className="btn-primary text-xs"
        >
          <Save className="h-3.5 w-3.5" /> Save Guide
        </button>
      </div>
    </div>
  );
}
