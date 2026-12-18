"use client";
import { useCallback, useEffect, useState } from "react";
import { Upload, ExternalLink, RefreshCw, Edit3 } from "lucide-react";
import { StatusBadge } from "../StatusBadge";
import { Modal } from "../Modal";
import {
  CONTENT_CATEGORIES,
  CONTENT_STATUS_LABELS,
  CONTENT_TYPES,
  PLATFORMS,
} from "../../lib/constants";
import { formatDateShort } from "../../lib/validation";

const EMPTY_FORM = {
  title: "",
  content_type: "reel",
  category: "general",
  platforms: ["Instagram"],
  drive_url: "",
  proposed_caption: "",
  target_date: "",
  event_id: "",
  is_evergreen_backup: false,
  is_sensitive: false,
  auto_approve: false,
};

export function SubmitContentTab({ user, settings, notify, onChanged }) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [submissions, setSubmissions] = useState([]);
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [editing, setEditing] = useState(null);
  const [editUrl, setEditUrl] = useState("");
  const [editCaption, setEditCaption] = useState("");

  const isCoord = user.role === "coordinator";

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [cRes, eRes] = await Promise.all([fetch("/api/content"), fetch("/api/events")]);
      const cData = await cRes.json();
      const eData = await eRes.json();
      if (cRes.ok) setSubmissions(cData.items || []);
      if (eRes.ok) setEvents(eData.events || []);
    } catch {
      notify("Unable to load submissions.", "error");
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    load();
  }, [load]);

  const togglePlatform = (p) => {
    setForm((prev) => ({
      ...prev,
      platforms: prev.platforms.includes(p)
        ? prev.platforms.filter((x) => x !== p)
        : [...prev.platforms, p],
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch("/api/content", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          event_id: form.event_id || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not submit content.");
      notify(data.message);
      setForm(EMPTY_FORM);
      await load();
      if (onChanged) onChanged();
    } catch (err) {
      notify(err.message, "error");
    } finally {
      setSubmitting(false);
    }
  };

  const handleResubmit = async (e) => {
    e.preventDefault();
    if (!editing) return;
    try {
      const res = await fetch(`/api/content/${editing.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ drive_url: editUrl, proposed_caption: editCaption }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not update submission.");
      notify(data.message);
      setEditing(null);
      await load();
      if (onChanged) onChanged();
    } catch (err) {
      notify(err.message, "error");
    }
  };

  return (
    <div className="space-y-6">
      <div className="card p-6">
        <h2 className="text-base font-bold text-ibs-navy flex items-center gap-2 mb-1">
          <Upload className="h-4 w-4 text-ibs-goldDark" />
          Submit Video / Post for Approval
        </h2>
        <p className="text-xs text-slate-600 mb-4">
          {settings?.portal_info?.drive_upload_guide ||
            "Upload your edited video/photos to Google Drive, set sharing to 'Anyone with the link can view', and paste the link below. Do not send final videos on WhatsApp."}
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="label-text">Post / Video Title *</label>
              <input
                className="input-field"
                required
                placeholder="e.g., Campus Placement Reel — Day 1 Celebrations"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
              />
            </div>
            <div>
              <label className="label-text">Content Type</label>
              <select
                className="input-field"
                value={form.content_type}
                onChange={(e) => setForm({ ...form, content_type: e.target.value })}
              >
                {CONTENT_TYPES.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label-text">Category</label>
              <select
                className="input-field"
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
              >
                {CONTENT_CATEGORIES.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label-text">Related Event (Optional)</label>
              <select
                className="input-field"
                value={form.event_id}
                onChange={(e) => setForm({ ...form, event_id: e.target.value })}
              >
                <option value="">— Not linked to an event —</option>
                {events.map((ev) => (
                  <option key={ev.id} value={ev.id}>
                    {ev.tracking_code} — {ev.event_name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label-text">Suggested Post Date</label>
              <input
                type="date"
                className="input-field"
                value={form.target_date}
                onChange={(e) => setForm({ ...form, target_date: e.target.value })}
              />
            </div>
            <div className="sm:col-span-2">
              <label className="label-text">Google Drive / YouTube Link *</label>
              <input
                type="url"
                className="input-field"
                required
                placeholder="https://drive.google.com/file/d/.../view"
                value={form.drive_url}
                onChange={(e) => setForm({ ...form, drive_url: e.target.value })}
              />
            </div>
          </div>

          <div>
            <label className="label-text">Target Platforms</label>
            <div className="flex flex-wrap gap-2 mt-1">
              {PLATFORMS.map((p) => {
                const active = form.platforms.includes(p);
                return (
                  <button
                    key={p}
                    type="button"
                    onClick={() => togglePlatform(p)}
                    className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
                      active
                        ? "bg-ibs-navy text-white border-ibs-navy"
                        : "bg-white text-slate-600 border-slate-300 hover:bg-slate-50"
                    }`}
                  >
                    {p}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="label-text">Proposed Caption &amp; Hashtags</label>
            <textarea
              rows={3}
              className="input-field"
              placeholder="Write your caption here (or generate one in the Gemini Idea Studio first!)"
              value={form.proposed_caption}
              onChange={(e) => setForm({ ...form, proposed_caption: e.target.value })}
            />
          </div>

          <div className="flex flex-wrap gap-5 text-xs text-slate-700">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={form.is_evergreen_backup}
                onChange={(e) => setForm({ ...form, is_evergreen_backup: e.target.checked })}
                className="h-4 w-4 rounded border-slate-300"
              />
              Tag for Off-Campus Evergreen Backup Bank
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={form.is_sensitive}
                onChange={(e) => setForm({ ...form, is_sensitive: e.target.checked })}
                className="h-4 w-4 rounded border-slate-300"
              />
              Flag for extra humor / sensitivity check
            </label>
            {isCoord && (
              <label className="flex items-center gap-2 cursor-pointer font-semibold text-ibs-navy">
                <input
                  type="checkbox"
                  checked={form.auto_approve}
                  onChange={(e) => setForm({ ...form, auto_approve: e.target.checked })}
                  className="h-4 w-4 rounded border-slate-300"
                />
                Approve immediately (Coordinator upload)
              </label>
            )}
          </div>

          <button type="submit" disabled={submitting} className="btn-primary px-6">
            {submitting ? "Submitting..." : "Submit for Review"}
          </button>
        </form>
      </div>

      {/* Submission History */}
      <div className="card overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-200">
          <h3 className="text-sm font-bold text-ibs-navy">
            {user.role === "student" ? "My Submissions" : "Recent Submissions"}
          </h3>
          <button type="button" onClick={load} className="btn-secondary py-1 text-xs">
            <RefreshCw className="h-3.5 w-3.5" /> Refresh
          </button>
        </div>
        <div className="divide-y divide-slate-100">
          {loading ? (
            <p className="p-6 text-center text-xs text-slate-500">Loading...</p>
          ) : submissions.length === 0 ? (
            <p className="p-6 text-center text-xs text-slate-500">No submissions yet.</p>
          ) : (
            submissions.slice(0, 20).map((item) => (
              <div key={item.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-semibold text-slate-900">{item.title}</p>
                    <StatusBadge
                      value={item.status}
                      label={CONTENT_STATUS_LABELS[item.status] || item.status}
                    />
                    {item.is_evergreen_backup && (
                      <span className="rounded-full bg-teal-50 border border-teal-200 px-2 py-0.5 text-[10px] font-semibold text-teal-800">
                        Backup Bank
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500">
                    {item.platforms?.join(", ")} • Submitted {formatDateShort(item.created_at)}
                    {item.submitter?.full_name ? ` by ${item.submitter.full_name}` : ""}
                  </p>
                  {(item.head_notes || item.coordinator_notes) && (
                    <div className="rounded-lg bg-amber-50 border border-amber-200 px-3 py-1.5 text-xs text-amber-900">
                      {item.head_notes && <p><strong>Head Note:</strong> {item.head_notes}</p>}
                      {item.coordinator_notes && <p><strong>Coordinator Note:</strong> {item.coordinator_notes}</p>}
                    </div>
                  )}
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <a
                    href={item.drive_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-secondary py-1 text-xs"
                  >
                    <ExternalLink className="h-3.5 w-3.5" /> Link
                  </a>
                  {user.role === "student" && ["submitted", "edits_requested"].includes(item.status) && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditing(item);
                        setEditUrl(item.drive_url || "");
                        setEditCaption(item.proposed_caption || "");
                      }}
                      className="btn-primary py-1 text-xs"
                    >
                      <Edit3 className="h-3.5 w-3.5" /> Update &amp; Resubmit
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      <Modal
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        title="Revise & Resubmit"
        subtitle={editing?.title}
      >
        <form onSubmit={handleResubmit} className="space-y-4">
          <div>
            <label className="label-text">Updated Google Drive / YouTube Link</label>
            <input
              type="url"
              required
              className="input-field"
              value={editUrl}
              onChange={(e) => setEditUrl(e.target.value)}
            />
          </div>
          <div>
            <label className="label-text">Updated Caption</label>
            <textarea
              rows={4}
              className="input-field"
              value={editCaption}
              onChange={(e) => setEditCaption(e.target.value)}
            />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setEditing(null)} className="btn-secondary text-xs">
              Cancel
            </button>
            <button type="submit" className="btn-primary text-xs">
              Resubmit for Review
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
