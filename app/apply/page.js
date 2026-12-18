"use client";
import { useEffect, useState } from "react";
import { CheckCircle2, Lock, UserPlus } from "lucide-react";
import { PublicNavbar } from "../../components/BrandMark";
import { SKILL_OPTIONS } from "../../lib/constants";

const INITIAL = {
  enrollment_no: "",
  full_name: "",
  email: "",
  phone: "",
  batch_section: "",
  has_iphone: false,
  device_model: "",
  skills: [],
  resume_url: "",
  portfolio_url: "",
  pitch: "",
};

export default function ApplyPage() {
  const [loading, setLoading] = useState(true);
  const [settings, setSettings] = useState({ is_open: false, cohort_label: "June Recruitment", instructions: "" });
  const [form, setForm] = useState(INITIAL);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(null);

  useEffect(() => {
    fetch("/api/public/recruitment")
      .then((r) => r.json())
      .then((d) => {
        if (d?.recruitment) setSettings(d.recruitment);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const toggleSkill = (s) => {
    setForm((prev) => ({
      ...prev,
      skills: prev.skills.includes(s) ? prev.skills.filter((x) => x !== s) : [...prev.skills, s],
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const res = await fetch("/api/public/recruitment", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not submit application.");
      setDone(data.message);
      setForm(INITIAL);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      <PublicNavbar />
      <main className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6">
        <div className="card p-6 sm:p-8">
          <div className="flex items-center gap-2.5 mb-1">
            <UserPlus className="h-5 w-5 text-ibs-navy" />
            <h1 className="text-xl font-bold text-ibs-navy">{settings.cohort_label || "DAP Recruitment"}</h1>
          </div>
          <p className="text-sm text-slate-600 mb-6">
            Digital Assistantship Program (DAP) — 1st-Year MBA Ambassador Intake
          </p>

          {loading ? (
            <div className="py-12 text-center text-sm text-slate-500">Checking application window...</div>
          ) : !settings.is_open ? (
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-8 text-center space-y-2">
              <Lock className="h-8 w-8 text-slate-400 mx-auto" />
              <h2 className="text-base font-bold text-slate-800">Applications Are Currently Closed</h2>
              <p className="text-sm text-slate-600 max-w-md mx-auto">
                Recruitment for the incoming 1st-year MBA batch typically opens in mid-June. Senior
                2nd-year DAP members will announce dates on campus groups once applications open.
              </p>
            </div>
          ) : done ? (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-6 space-y-3">
              <div className="flex items-center gap-2 text-emerald-800 font-bold">
                <CheckCircle2 className="h-6 w-6" />
                Application Submitted
              </div>
              <p className="text-sm text-emerald-900">{done}</p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {settings.instructions && (
                <div className="rounded-lg border border-ibs-gold/40 bg-ibs-goldSoft px-4 py-3 text-xs text-slate-700 leading-relaxed">
                  {settings.instructions}
                </div>
              )}
              {error && (
                <div className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-800">
                  {error}
                </div>
              )}

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="label-text">Enrollment Number *</label>
                  <input
                    className="input-field uppercase font-mono"
                    required
                    placeholder="e.g., 26BSP1234"
                    value={form.enrollment_no}
                    onChange={(e) => setForm({ ...form, enrollment_no: e.target.value })}
                  />
                </div>
                <div>
                  <label className="label-text">Full Name *</label>
                  <input
                    className="input-field"
                    required
                    value={form.full_name}
                    onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                  />
                </div>
                <div>
                  <label className="label-text">Email *</label>
                  <input
                    type="email"
                    className="input-field"
                    required
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                  />
                </div>
                <div>
                  <label className="label-text">Phone / WhatsApp *</label>
                  <input
                    className="input-field"
                    required
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  />
                </div>
                <div>
                  <label className="label-text">Section / Batch</label>
                  <input
                    className="input-field"
                    placeholder="e.g., Section A"
                    value={form.batch_section}
                    onChange={(e) => setForm({ ...form, batch_section: e.target.value })}
                  />
                </div>
                <div>
                  <label className="label-text">Camera / Phone Model</label>
                  <input
                    className="input-field"
                    placeholder="e.g., iPhone 15 / Sony ZV-E10"
                    value={form.device_model}
                    onChange={(e) => setForm({ ...form, device_model: e.target.value })}
                  />
                </div>
              </div>

              <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.has_iphone}
                  onChange={(e) => setForm({ ...form, has_iphone: e.target.checked })}
                  className="h-4 w-4 rounded border-slate-300 text-ibs-navy"
                />
                I own an iPhone (helpful for high-quality Reels &amp; AirDrop workflows)
              </label>

              <div>
                <label className="label-text">Your Skills / Interests</label>
                <div className="flex flex-wrap gap-2 mt-1">
                  {SKILL_OPTIONS.map((s) => {
                    const active = form.skills.includes(s);
                    return (
                      <button
                        key={s}
                        type="button"
                        onClick={() => toggleSkill(s)}
                        className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
                          active
                            ? "bg-ibs-navy text-white border-ibs-navy"
                            : "bg-white text-slate-600 border-slate-300 hover:bg-slate-50"
                        }`}
                      >
                        {s}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="label-text">Resume Google Drive Link *</label>
                <input
                  type="url"
                  className="input-field"
                  required
                  placeholder="https://drive.google.com/file/d/..."
                  value={form.resume_url}
                  onChange={(e) => setForm({ ...form, resume_url: e.target.value })}
                />
              </div>

              <div>
                <label className="label-text">Portfolio / Sample Reels / Instagram Link (Optional)</label>
                <input
                  type="url"
                  className="input-field"
                  placeholder="https://drive.google.com/... or https://instagram.com/..."
                  value={form.portfolio_url}
                  onChange={(e) => setForm({ ...form, portfolio_url: e.target.value })}
                />
              </div>

              <div>
                <label className="label-text">Why do you want to join DAP?</label>
                <textarea
                  rows={3}
                  className="input-field"
                  placeholder="Share 1–2 viral content ideas for IBS Hyderabad or tell us about your photography/editing experience..."
                  value={form.pitch}
                  onChange={(e) => setForm({ ...form, pitch: e.target.value })}
                />
              </div>

              <button type="submit" disabled={submitting} className="btn-primary w-full sm:w-auto px-6">
                {submitting ? "Submitting..." : "Submit Application"}
              </button>
            </form>
          )}
        </div>
      </main>
    </div>
  );
}
