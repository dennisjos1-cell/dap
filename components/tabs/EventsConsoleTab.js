"use client";
import { useCallback, useEffect, useState } from "react";
import { Plus, Users, Copy, Trash2, ExternalLink } from "lucide-react";
import { Modal } from "../Modal";
import { StatusBadge } from "../StatusBadge";
import {
  ATTENDANCE_LABELS,
  DELIVERABLE_OPTIONS,
  EVENT_STATUS_LABELS,
  EVENT_TYPES,
} from "../../lib/constants";
import { formatDateShort } from "../../lib/validation";

const NEW_EVENT_INIT = {
  event_name: "",
  event_type: EVENT_TYPES[0],
  event_date: "",
  start_time: "10:00",
  end_time: "",
  venue: "",
  faculty_name: "",
  faculty_department: "",
  faculty_email: "",
  faculty_phone: "",
  deliverables: ["Photos", "Instagram Reel"],
  instructions: "",
};

export function EventsConsoleTab({ user, notify, onChanged }) {
  const [events, setEvents] = useState([]);
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("all");

  const [createOpen, setCreateOpen] = useState(false);
  const [newEvent, setNewEvent] = useState(NEW_EVENT_INIT);

  const [assignModalEvent, setAssignModalEvent] = useState(null);
  const [selectedMemberIds, setSelectedMemberIds] = useState([]);
  const [selectedHeadId, setSelectedHeadId] = useState("");

  const isCoord = user.role === "coordinator";

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [eRes, mRes] = await Promise.all([fetch("/api/events"), fetch("/api/members")]);
      const eData = await eRes.json();
      const mData = await mRes.json();
      if (!eRes.ok) throw new Error(eData.error || "Failed to load events.");
      setEvents(eData.events || []);
      setMembers((mData.members || []).filter((m) => m.status === "active"));
    } catch (err) {
      notify(err.message, "error");
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    load();
  }, [load]);

  const heads = members.filter((m) => m.role === "head");

  const openAssign = (ev) => {
    setAssignModalEvent(ev);
    setSelectedMemberIds((ev.assignments || []).map((a) => a.member_id));
    setSelectedHeadId(ev.assigned_head_id || "");
  };

  const toggleMember = (id) => {
    setSelectedMemberIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const saveAssignment = async () => {
    if (!assignModalEvent) return;
    try {
      const res = await fetch(`/api/events/${assignModalEvent.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "assign_members",
          member_ids: selectedMemberIds,
          assigned_head_id: selectedHeadId || null,
        }),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || "Assignment failed.");
      notify(d.message);
      setAssignModalEvent(null);
      await load();
      if (onChanged) onChanged();
    } catch (err) {
      notify(err.message, "error");
    }
  };

  const updateEventStatus = async (eventId, status) => {
    try {
      const res = await fetch(`/api/events/${eventId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || "Failed to update status.");
      notify(d.message);
      await load();
      if (onChanged) onChanged();
    } catch (err) {
      notify(err.message, "error");
    }
  };

  const updateAttendance = async (eventId, assignmentId, attendanceStatus) => {
    try {
      const res = await fetch(`/api/events/${eventId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "update_attendance",
          assignment_id: assignmentId,
          attendance_status: attendanceStatus,
        }),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || "Failed to update attendance.");
      notify("Attendance saved.");
      await load();
    } catch (err) {
      notify(err.message, "error");
    }
  };

  const createEvent = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch("/api/events", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newEvent),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || "Could not create event.");
      notify(d.message);
      setCreateOpen(false);
      setNewEvent(NEW_EVENT_INIT);
      await load();
      if (onChanged) onChanged();
    } catch (err) {
      notify(err.message, "error");
    }
  };

  const deleteEvent = async (id) => {
    if (!window.confirm("Delete this event request permanently?")) return;
    try {
      const res = await fetch(`/api/events/${id}`, { method: "DELETE" });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || "Delete failed.");
      notify(d.message);
      await load();
      if (onChanged) onChanged();
    } catch (err) {
      notify(err.message, "error");
    }
  };

  const copyFacultyMessage = async (ev) => {
    const names = (ev.assignments || [])
      .map((a) => `${a.member?.full_name || "Student"}${a.member?.phone ? ` (${a.member.phone})` : ""}`)
      .join(", ");
    const msg = `Dear ${ev.faculty_name}, our DAP team is confirmed for "${ev.event_name}" on ${formatDateShort(ev.event_date)} at ${ev.venue} (${ev.start_time}). Assigned student(s): ${names || "To be finalized"}. They will arrive 15 minutes early and report to you. Tracking ID: ${ev.tracking_code}.`;
    try {
      await navigator.clipboard.writeText(msg);
      notify("Faculty confirmation message copied!");
    } catch {
      notify("Copy failed.", "error");
    }
  };

  const filtered = filter === "all" ? events : events.filter((e) => e.status === filter);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {["all", "pending", "assigned", "in_progress", "completed", "cancelled"].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setFilter(st)}
              className={`rounded-full px-3 py-1 text-xs font-medium border transition ${
                filter === st
                  ? "bg-ibs-navy text-white border-ibs-navy"
                  : "bg-white text-slate-600 border-slate-300 hover:bg-slate-50"
              }`}
            >
              {st === "all" ? `All (${events.length})` : EVENT_STATUS_LABELS[st]}
            </button>
          ))}
        </div>
        <button type="button" onClick={() => setCreateOpen(true)} className="btn-primary text-xs">
          <Plus className="h-4 w-4" /> Add Event Manually
        </button>
      </div>

      {loading ? (
        <div className="card p-10 text-center text-sm text-slate-500">Loading events...</div>
      ) : filtered.length === 0 ? (
        <div className="card p-10 text-center text-sm text-slate-500">
          No events found. Share <span className="font-mono">/request-event</span> with faculty to receive requests here!
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((ev) => (
            <div key={ev.id} className="card p-5 space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-[11px] font-semibold text-slate-500">
                      {ev.tracking_code}
                    </span>
                    <StatusBadge
                      value={ev.status}
                      label={EVENT_STATUS_LABELS[ev.status] || ev.status}
                    />
                    <span className="text-[11px] text-slate-500">{ev.event_type}</span>
                  </div>
                  <h3 className="text-base font-bold text-ibs-navy">{ev.event_name}</h3>
                  <p className="text-xs text-slate-600">
                    {formatDateShort(ev.event_date)} • {ev.start_time}
                    {ev.end_time ? `–${ev.end_time}` : ""} • <strong>{ev.venue}</strong>
                  </p>
                  <p className="text-xs text-slate-600">
                    Faculty: <strong>{ev.faculty_name}</strong>
                    {ev.faculty_department ? ` (${ev.faculty_department})` : ""} • {ev.faculty_phone} •{" "}
                    {ev.faculty_email}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => openAssign(ev)}
                    className="btn-primary py-1.5 px-3 text-xs"
                  >
                    <Users className="h-3.5 w-3.5" /> Assign Team ({ev.assignments?.length || 0})
                  </button>
                  <button
                    type="button"
                    onClick={() => copyFacultyMessage(ev)}
                    className="btn-secondary py-1.5 px-2.5 text-xs"
                    title="Copy WhatsApp confirmation for faculty"
                  >
                    <Copy className="h-3.5 w-3.5" /> Copy Faculty Msg
                  </button>
                  <select
                    className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                    value={ev.status}
                    onChange={(e) => updateEventStatus(ev.id, e.target.value)}
                  >
                    {Object.entries(EVENT_STATUS_LABELS).map(([k, lbl]) => (
                      <option key={k} value={k}>
                        {lbl}
                      </option>
                    ))}
                  </select>
                  {isCoord && (
                    <button
                      type="button"
                      onClick={() => deleteEvent(ev.id)}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                      title="Delete event"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>

              {ev.instructions && (
                <p className="text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-lg p-2.5">
                  <strong>Brief:</strong> {ev.instructions}
                </p>
              )}

              {ev.assignments?.length > 0 && (
                <div className="border-t border-slate-100 pt-3">
                  <p className="text-[11px] font-semibold uppercase text-slate-500 mb-2">
                    Assigned Students &amp; Attendance
                    {ev.assigned_head ? ` • Head in Charge: ${ev.assigned_head.full_name}` : ""}
                  </p>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {ev.assignments.map((a) => (
                      <div
                        key={a.id}
                        className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs"
                      >
                        <div className="min-w-0">
                          <p className="font-semibold text-slate-800 truncate">
                            {a.member?.full_name || "Member"}
                            {a.member?.has_iphone ? " (iPhone)" : ""}
                          </p>
                          <p className="text-[11px] text-slate-500 truncate">
                            {a.member?.phone || a.member?.enrollment_no}
                            {a.student_notes ? ` • ${a.student_notes}` : ""}
                          </p>
                          {a.media_drive_url && (
                            <a
                              href={a.media_drive_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-[11px] text-ibs-navy hover:underline"
                            >
                              Uploaded Media <ExternalLink className="h-3 w-3" />
                            </a>
                          )}
                        </div>
                        <select
                          className="rounded border border-slate-300 bg-white px-2 py-1 text-[11px]"
                          value={a.attendance_status}
                          onChange={(e) => updateAttendance(ev.id, a.id, e.target.value)}
                        >
                          {Object.entries(ATTENDANCE_LABELS).map(([k, lbl]) => (
                            <option key={k} value={k}>
                              {lbl}
                            </option>
                          ))}
                        </select>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Assign Modal */}
      <Modal
        open={Boolean(assignModalEvent)}
        onClose={() => setAssignModalEvent(null)}
        title="Assign DAP Team to Event"
        subtitle={assignModalEvent?.event_name}
      >
        <div className="space-y-4">
          <div>
            <label className="label-text">DAP Head in Charge</label>
            <select
              className="input-field"
              value={selectedHeadId}
              onChange={(e) => setSelectedHeadId(e.target.value)}
            >
              <option value="">— Select Head (optional) —</option>
              {heads.map((h) => (
                <option key={h.id} value={h.id}>
                  {h.full_name} {h.head_portfolio ? `(${h.head_portfolio})` : ""}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label-text">
              Select Active Students ({selectedMemberIds.length} selected)
            </label>
            <div className="max-h-72 overflow-y-auto grid gap-1.5 sm:grid-cols-2 border border-slate-200 rounded-lg p-2.5">
              {members.map((m) => {
                const checked = selectedMemberIds.includes(m.id);
                return (
                  <label
                    key={m.id}
                    className={`flex items-center gap-2 rounded-lg border px-2.5 py-2 text-xs cursor-pointer ${
                      checked
                        ? "border-ibs-navy bg-ibs-navy/5 font-semibold"
                        : "border-slate-200 hover:bg-slate-50"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleMember(m.id)}
                      className="h-4 w-4 rounded"
                    />
                    <span className="truncate">
                      {m.full_name}{" "}
                      <span className="text-[10px] text-slate-500 font-normal">
                        Y{m.year} {m.has_iphone ? "• iPhone" : ""}
                      </span>
                    </span>
                  </label>
                );
              })}
              {members.length === 0 && (
                <p className="text-xs text-slate-500 col-span-2 p-3 text-center">
                  Add active students in Roster &amp; Bench first.
                </p>
              )}
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setAssignModalEvent(null)} className="btn-secondary text-xs">
              Cancel
            </button>
            <button type="button" onClick={saveAssignment} className="btn-primary text-xs">
              Save Assignment
            </button>
          </div>
        </div>
      </Modal>

      {/* Manual Create Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Add Event Manually"
        subtitle="Log a coverage request received verbally or on WhatsApp"
      >
        <form onSubmit={createEvent} className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="label-text">Event Name *</label>
              <input
                required
                className="input-field"
                value={newEvent.event_name}
                onChange={(e) => setNewEvent({ ...newEvent, event_name: e.target.value })}
              />
            </div>
            <div>
              <label className="label-text">Type</label>
              <select
                className="input-field"
                value={newEvent.event_type}
                onChange={(e) => setNewEvent({ ...newEvent, event_type: e.target.value })}
              >
                {EVENT_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label-text">Venue *</label>
              <input
                required
                className="input-field"
                value={newEvent.venue}
                onChange={(e) => setNewEvent({ ...newEvent, venue: e.target.value })}
              />
            </div>
            <div>
              <label className="label-text">Date *</label>
              <input
                type="date"
                required
                className="input-field"
                value={newEvent.event_date}
                onChange={(e) => setNewEvent({ ...newEvent, event_date: e.target.value })}
              />
            </div>
            <div>
              <label className="label-text">Start Time</label>
              <input
                type="time"
                className="input-field"
                value={newEvent.start_time}
                onChange={(e) => setNewEvent({ ...newEvent, start_time: e.target.value })}
              />
            </div>
            <div>
              <label className="label-text">Faculty Name *</label>
              <input
                required
                className="input-field"
                value={newEvent.faculty_name}
                onChange={(e) => setNewEvent({ ...newEvent, faculty_name: e.target.value })}
              />
            </div>
            <div>
              <label className="label-text">Faculty Phone</label>
              <input
                className="input-field"
                value={newEvent.faculty_phone}
                onChange={(e) => setNewEvent({ ...newEvent, faculty_phone: e.target.value })}
              />
            </div>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {DELIVERABLE_OPTIONS.map((opt) => {
              const active = newEvent.deliverables.includes(opt);
              return (
                <button
                  key={opt}
                  type="button"
                  onClick={() =>
                    setNewEvent((prev) => ({
                      ...prev,
                      deliverables: prev.deliverables.includes(opt)
                        ? prev.deliverables.filter((x) => x !== opt)
                        : [...prev.deliverables, opt],
                    }))
                  }
                  className={`rounded-full border px-2.5 py-0.5 text-[11px] ${
                    active ? "bg-ibs-navy text-white border-ibs-navy" : "bg-white text-slate-600 border-slate-300"
                  }`}
                >
                  {opt}
                </button>
              );
            })}
          </div>
          <div>
            <label className="label-text">Instructions</label>
            <textarea
              rows={2}
              className="input-field"
              value={newEvent.instructions}
              onChange={(e) => setNewEvent({ ...newEvent, instructions: e.target.value })}
            />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setCreateOpen(false)} className="btn-secondary text-xs">
              Cancel
            </button>
            <button type="submit" className="btn-primary text-xs">
              Create Event
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
