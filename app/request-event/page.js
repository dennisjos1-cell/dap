"use client";
import { useState } from "react";
import { CheckCircle2, Search, CalendarCheck } from "lucide-react";
import { PublicNavbar } from "../../components/BrandMark";
import { StatusBadge } from "../../components/StatusBadge";
import { DELIVERABLE_OPTIONS, EVENT_STATUS_LABELS, EVENT_TYPES } from "../../lib/constants";
import { formatDateShort } from "../../lib/validation";

const INITIAL = {
  event_name: "",
  event_type: EVENT_TYPES[0],
  event_date: "",
  start_time: "",
  end_time: "",
  venue: "",
  faculty_name: "",
  faculty_department: "",
  faculty_email: "",
  faculty_phone: "",
  deliverables: ["Photos", "Instagram Reel"],
  instructions: "",
};

export default function RequestEventPage() {
  const [form, setForm] = useState(INITIAL);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [submittedEvent, setSubmittedEvent] = useState(null);

  const [trackCode, setTrackCode] = useState("");
  const [trackResult, setTrackResult] = useState(null);
  const [trackError, setTrackError] = useState("");
  const [trackingLoading, setTrackingLoading] = useState(false);

  const toggleDeliverable = (opt) => {
    setForm((prev) => ({
      ...prev,
      deliverables: prev.deliverables.includes(opt)
        ? prev.deliverables.filter((x) => x !== opt)
        : [...prev.deliverables, opt],
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const res = await fetch("/api/public/events", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not submit request.");
      setSubmittedEvent(data.event);
      setForm(INITIAL);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleTrack = async (e) => {
    e.preventDefault();
    setTrackError("");
    setTrackResult(null);
    if (!trackCode.trim()) return;
    setTrackingLoading(true);
    try {
      const res = await fetch(`/api/public/events?code=${encodeURIComponent(trackCode.trim())}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Tracking ID not found.");
      setTrackResult(data.event);
    } catch (err) {
      setTrackError(err.message);
    } finally {
      setTrackingLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      <PublicNavbar />
      <main className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <div className="card p-6 sm:p-8">
            <div className="flex items-center gap-2.5 mb-1">
              <CalendarCheck className="h-5 w-5 text-ibs-navy" />
              <h1 className="text-xl font-bold text-ibs-navy">Request DAP Event Coverage</h1>
            </div>
            <p className="text-sm text-slate-600 mb-6">
              Please submit requests at least 24–48 hours before the event whenever possible so our
              student photographers and editors can be briefed and arrive 15 minutes early.
            </p>

            {submittedEvent ? (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-6 space-y-3">
                <div className="flex items-center gap-2 text-emerald-800 font-bold">
                  <CheckCircle2 className="h-6 w-6" />
                  Request Received!
                </div>
                <p className="text-sm text-emerald-900">
                  Your event <strong>{submittedEvent.event_name}</strong> ({formatDateShort(submittedEvent.event_date)}) has been logged with the DAP Coordinator.
                </p>
                <div className="rounded-lg bg-white border border-emerald-200 px-4 py-3 inline-block">
                  <span className="text-[11px] font-semibold uppercase text-slate-500 block">
                    Save Your Tracking ID
                  </span>
                  <span className="text-lg font-mono font-bold text-ibs-navy">
                    {submittedEvent.tracking_code}
                  </span>
                </div>
                <div className="pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setTrackCode(submittedEvent.tracking_code);
                      setSubmittedEvent(null);
                    }}
                    className="btn-secondary text-xs"
                  >
                    Submit Another Event
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                {error && (
                  <div className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-800">
                    {error}
                  </div>
                )}

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <label className="label-text">Event Name *</label>
                    <input
                      className="input-field"
                      required
                      placeholder="e.g., National Conference on Supply Chain Analytics"
                      value={form.event_name}
                      onChange={(e) => setForm({ ...form, event_name: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="label-text">Event Type *</label>
                    <select
                      className="input-field"
                      value={form.event_type}
                      onChange={(e) => setForm({ ...form, event_type: e.target.value })}
                    >
                      {EVENT_TYPES.map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="label-text">Venue / Auditorium *</label>
                    <input
                      className="input-field"
                      required
                      placeholder="e.g., Auditorium / C-102"
                      value={form.venue}
                      onChange={(e) => setForm({ ...form, venue: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="label-text">Event Date *</label>
                    <input
                      type="date"
                      className="input-field"
                      required
                      value={form.event_date}
                      onChange={(e) => setForm({ ...form, event_date: e.target.value })}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="label-text">Start Time *</label>
                      <input
                        type="time"
                        className="input-field"
                        required
                        value={form.start_time}
                        onChange={(e) => setForm({ ...form, start_time: e.target.value })}
                      />
                    </div>
                    <div>
                      <label className="label-text">End Time</label>
                      <input
                        type="time"
                        className="input-field"
                        value={form.end_time}
                        onChange={(e) => setForm({ ...form, end_time: e.target.value })}
                      />
                    </div>
                  </div>
                </div>

                <div className="border-t border-slate-200 pt-4 grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="label-text">Faculty Coordinator Name *</label>
                    <input
                      className="input-field"
                      required
                      placeholder="Prof. / Dr. Name"
                      value={form.faculty_name}
                      onChange={(e) => setForm({ ...form, faculty_name: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="label-text">Department</label>
                    <input
                      className="input-field"
                      placeholder="e.g., Operations & IT / Marketing"
                      value={form.faculty_department}
                      onChange={(e) => setForm({ ...form, faculty_department: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="label-text">Faculty Email *</label>
                    <input
                      type="email"
                      className="input-field"
                      required
                      placeholder="name@ibsindia.org"
                      value={form.faculty_email}
                      onChange={(e) => setForm({ ...form, faculty_email: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="label-text">Phone / WhatsApp *</label>
                    <input
                      className="input-field"
                      required
                      placeholder="10-digit mobile number"
                      value={form.faculty_phone}
                      onChange={(e) => setForm({ ...form, faculty_phone: e.target.value })}
                    />
                  </div>
                </div>

                <div className="border-t border-slate-200 pt-4">
                  <label className="label-text">Expected Deliverables</label>
                  <div className="flex flex-wrap gap-2 mt-1.5">
                    {DELIVERABLE_OPTIONS.map((opt) => {
                      const active = form.deliverables.includes(opt);
                      return (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => toggleDeliverable(opt)}
                          className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
                            active
                              ? "bg-ibs-navy text-white border-ibs-navy"
                              : "bg-white text-slate-600 border-slate-300 hover:bg-slate-50"
                          }`}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label className="label-text">Guest Speaker Details / Special Instructions</label>
                  <textarea
                    rows={3}
                    className="input-field"
                    placeholder="Mention VIP/keynote names, dress code, consent restrictions, or key moments to capture..."
                    value={form.instructions}
                    onChange={(e) => setForm({ ...form, instructions: e.target.value })}
                  />
                </div>

                <button type="submit" disabled={submitting} className="btn-primary w-full sm:w-auto px-6">
                  {submitting ? "Submitting..." : "Submit Coverage Request"}
                </button>
              </form>
            )}
          </div>
        </div>

        {/* Track Status Sidebar */}
        <div className="space-y-4">
          <div className="card p-5">
            <h2 className="text-sm font-bold text-ibs-navy flex items-center gap-2">
              <Search className="h-4 w-4" />
              Track Existing Request
            </h2>
            <p className="text-xs text-slate-500 mt-1 mb-3">
              Enter your Tracking ID (e.g., DAP-EVT-2026-1234) to check assignment status.
            </p>
            <form onSubmit={handleTrack} className="space-y-2">
              <input
                className="input-field font-mono uppercase"
                placeholder="DAP-EVT-2026-XXXX"
                value={trackCode}
                onChange={(e) => setTrackCode(e.target.value)}
              />
              <button type="submit" disabled={trackingLoading} className="btn-secondary w-full text-xs">
                {trackingLoading ? "Checking..." : "Check Status"}
              </button>
            </form>

            {trackError && (
              <p className="mt-3 text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-lg p-2.5">
                {trackError}
              </p>
            )}

            {trackResult && (
              <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-3.5 space-y-2 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono font-bold text-ibs-navy">{trackResult.tracking_code}</span>
                  <StatusBadge
                    value={trackResult.status}
                    label={EVENT_STATUS_LABELS[trackResult.status] || trackResult.status}
                  />
                </div>
                <p className="font-semibold text-slate-800">{trackResult.event_name}</p>
                <p className="text-slate-600">
                  {formatDateShort(trackResult.event_date)} • {trackResult.start_time}
                  {trackResult.end_time ? `–${trackResult.end_time}` : ""}
                </p>
                <p className="text-slate-600">Venue: {trackResult.venue}</p>
                <p className="text-slate-600">
                  Students Assigned: <strong>{trackResult.assigned_count}</strong>
                </p>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
