"use client";
import { useCallback, useEffect, useState } from "react";
import { AlertTriangle, CheckCircle2 } from "lucide-react";
import { StatusBadge } from "../StatusBadge";
import { formatDateTime } from "../../lib/validation";

export function IncidentsTab({ notify }) {
  const [incidents, setIncidents] = useState([]);
  const [members, setMembers] = useState([]);
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({
    title: "",
    severity: "low",
    member_id: "",
    event_id: "",
    description: "",
  });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [iRes, mRes, eRes] = await Promise.all([
        fetch("/api/incidents"),
        fetch("/api/members"),
        fetch("/api/events"),
      ]);
      const iData = await iRes.json();
      const mData = await mRes.json();
      const eData = await eRes.json();
      if (iRes.ok) setIncidents(iData.incidents || []);
      if (mRes.ok) setMembers(mData.members || []);
      if (eRes.ok) setEvents(eData.events || []);
    } catch {
      notify("Unable to load incidents log.", "error");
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
      const res = await fetch("/api/incidents", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          member_id: form.member_id || null,
          event_id: form.event_id || null,
        }),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || "Failed to log incident.");
      notify(d.message);
      setForm({ title: "", severity: "low", member_id: "", event_id: "", description: "" });
      await load();
    } catch (err) {
      notify(err.message, "error");
    }
  };

  const resolve = async (id) => {
    const resolution = window.prompt("Short resolution note (optional):") || "Resolved privately.";
    try {
      const res = await fetch(`/api/incidents/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "resolved", resolution }),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || "Update failed.");
      notify("Incident marked resolved.");
      await load();
    } catch (err) {
      notify(err.message, "error");
    }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
        <strong>Private Log:</strong> Visible only to the Coordinator and 3 DAP Heads. Use this to
        document lateness, dress-code reminders, or faculty friction calmly and factually — never
        share these issues in the HQ / VP Marketing WhatsApp group.
      </div>

      <form onSubmit={submit} className="card p-5 space-y-3">
        <h2 className="text-sm font-bold text-ibs-navy flex items-center gap-2">
          <AlertTriangle className="h-4 w-4 text-amber-600" /> Log New Issue
        </h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="label-text">Short Title *</label>
            <input
              required
              className="input-field text-xs"
              placeholder="e.g., Team arrived 10 min late for MDP"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
            />
          </div>
          <div>
            <label className="label-text">Severity</label>
            <select
              className="input-field text-xs"
              value={form.severity}
              onChange={(e) => setForm({ ...form, severity: e.target.value })}
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>
          </div>
          <div>
            <label className="label-text">Student Involved (Optional)</label>
            <select
              className="input-field text-xs"
              value={form.member_id}
              onChange={(e) => setForm({ ...form, member_id: e.target.value })}
            >
              <option value="">— None / General —</option>
              {members.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.full_name} ({m.enrollment_no})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label-text">Related Event (Optional)</label>
            <select
              className="input-field text-xs"
              value={form.event_id}
              onChange={(e) => setForm({ ...form, event_id: e.target.value })}
            >
              <option value="">— None —</option>
              {events.map((ev) => (
                <option key={ev.id} value={ev.id}>
                  {ev.tracking_code} — {ev.event_name}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div>
          <label className="label-text">Factual Description *</label>
          <textarea
            rows={2}
            required
            className="input-field text-xs"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
          />
        </div>
        <button type="submit" className="btn-primary text-xs">Save Private Entry</button>
      </form>

      <div className="space-y-3">
        {loading ? (
          <p className="text-center text-xs text-slate-500 py-6">Loading...</p>
        ) : incidents.length === 0 ? (
          <div className="card p-8 text-center text-xs text-slate-500">No incidents logged.</div>
        ) : (
          incidents.map((inc) => (
            <div key={inc.id} className="card p-4 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <StatusBadge value={inc.severity} />
                  <StatusBadge value={inc.status} />
                  <h3 className="text-sm font-bold text-slate-900">{inc.title}</h3>
                </div>
                {inc.status === "open" && (
                  <button
                    type="button"
                    onClick={() => resolve(inc.id)}
                    className="btn-secondary py-1 px-2.5 text-[11px]"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" /> Mark Resolved
                  </button>
                )}
              </div>
              <p className="text-xs text-slate-700">{inc.description}</p>
              {inc.resolution && (
                <p className="text-xs text-emerald-800 bg-emerald-50 border border-emerald-200 rounded p-2">
                  <strong>Resolution:</strong> {inc.resolution}
                </p>
              )}
              <p className="text-[11px] text-slate-500">
                {inc.member ? `Student: ${inc.member.full_name} • ` : ""}
                {inc.event ? `Event: ${inc.event.tracking_code} • ` : ""}
                Logged by {inc.created_by} on {formatDateTime(inc.created_at)}
              </p>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
