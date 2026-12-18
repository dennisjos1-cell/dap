"use client";
import { useCallback, useEffect, useState } from "react";
import { Megaphone, Trash2, Pin } from "lucide-react";
import { StatusBadge } from "../StatusBadge";
import { formatDateTime } from "../../lib/validation";

export function AnnouncementsTab({ user, notify, onChanged }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({ title: "", body: "", audience: "all", is_pinned: false });

  const isCoord = user.role === "coordinator";
  const isStaff = isCoord || user.role === "head";

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/announcements");
      const d = await res.json();
      if (res.ok) setItems(d.announcements || []);
    } catch {
      notify("Unable to load notices.", "error");
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    load();
  }, [load]);

  const submit = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch("/api/announcements", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || "Could not post notice.");
      notify(d.message);
      setForm({ title: "", body: "", audience: "all", is_pinned: false });
      await load();
      if (onChanged) onChanged();
    } catch (err) {
      notify(err.message, "error");
    }
  };

  const remove = async (id) => {
    try {
      const res = await fetch(`/api/announcements/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Delete failed.");
      notify("Notice deleted.");
      await load();
      if (onChanged) onChanged();
    } catch (err) {
      notify(err.message, "error");
    }
  };

  return (
    <div className="space-y-5">
      {isStaff && (
        <form onSubmit={submit} className="card p-5 space-y-3">
          <h2 className="text-sm font-bold text-ibs-navy flex items-center gap-2">
            <Megaphone className="h-4 w-4 text-ibs-goldDark" /> Post New Notice
          </h2>
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label className="label-text">Title *</label>
              <input
                required
                className="input-field text-xs"
                placeholder="e.g., Stipend Processing Reminder — December"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
              />
            </div>
            <div>
              <label className="label-text">Audience</label>
              <select
                className="input-field text-xs"
                value={form.audience}
                onChange={(e) => setForm({ ...form, audience: e.target.value })}
              >
                <option value="all">All 30 Students &amp; Heads</option>
                <option value="heads_only">DAP Heads Only</option>
              </select>
            </div>
          </div>
          <div>
            <label className="label-text">Message *</label>
            <textarea
              rows={3}
              required
              className="input-field text-xs"
              value={form.body}
              onChange={(e) => setForm({ ...form, body: e.target.value })}
            />
          </div>
          <div className="flex items-center justify-between gap-3">
            <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={form.is_pinned}
                onChange={(e) => setForm({ ...form, is_pinned: e.target.checked })}
              />
              Pin to top
            </label>
            <button type="submit" className="btn-primary text-xs">Post Notice</button>
          </div>
        </form>
      )}

      <div className="space-y-3">
        {loading ? (
          <p className="text-center text-xs text-slate-500 py-8">Loading notices...</p>
        ) : items.length === 0 ? (
          <div className="card p-8 text-center text-xs text-slate-500">No notices yet.</div>
        ) : (
          items.map((a) => (
            <div key={a.id} className="card p-4 space-y-1.5">
              <div className="flex items-start justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  {a.is_pinned && <Pin className="h-3.5 w-3.5 text-ibs-goldDark" />}
                  <h3 className="text-sm font-bold text-ibs-navy">{a.title}</h3>
                  {a.audience === "heads_only" && <StatusBadge value="head" label="Heads Only" />}
                </div>
                {isCoord && (
                  <button
                    type="button"
                    onClick={() => remove(a.id)}
                    className="p-1 text-slate-400 hover:text-rose-600"
                    title="Delete notice"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
              <p className="text-xs text-slate-700 whitespace-pre-line leading-relaxed">{a.body}</p>
              <p className="text-[11px] text-slate-400">
                Posted by {a.created_by || "Coordinator"} • {formatDateTime(a.created_at)}
              </p>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
