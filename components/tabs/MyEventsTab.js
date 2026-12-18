"use client";
import { useCallback, useEffect, useState } from "react";
import { Calendar, CheckCircle2, MapPin, Phone, Save } from "lucide-react";
import { StatusBadge } from "../StatusBadge";
import { ATTENDANCE_LABELS, EVENT_STATUS_LABELS } from "../../lib/constants";
import { formatDateShort } from "../../lib/validation";

export function MyEventsTab({ user, notify, onChanged }) {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [mediaLinks, setMediaLinks] = useState({});
  const [notes, setNotes] = useState({});
  const [savingId, setSavingId] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/events");
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to load events.");
      const mine = (data.events || []).filter((ev) =>
        (ev.assignments || []).some((a) => a.member_id === user.memberId)
      );
      setEvents(mine);
      const linksInit = {};
      const notesInit = {};
      for (const ev of mine) {
        const myAssign = ev.assignments.find((a) => a.member_id === user.memberId);
        if (myAssign) {
          linksInit[ev.id] = myAssign.media_drive_url || "";
          notesInit[ev.id] = myAssign.student_notes || "";
        }
      }
      setMediaLinks(linksInit);
      setNotes(notesInit);
    } catch (err) {
      notify(err.message, "error");
    } finally {
      setLoading(false);
    }
  }, [user.memberId, notify]);

  useEffect(() => {
    load();
  }, [load]);

  const updateAssignment = async (eventId, payload) => {
    setSavingId(eventId);
    try {
      const res = await fetch(`/api/events/${eventId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "student_update", ...payload }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Update failed.");
      notify(data.message);
      await load();
      if (onChanged) onChanged();
    } catch (err) {
      notify(err.message, "error");
    } finally {
      setSavingId(null);
    }
  };

  if (loading) {
    return <div className="py-12 text-center text-sm text-slate-500">Loading your assigned events...</div>;
  }

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-ibs-gold/40 bg-ibs-goldSoft p-4 text-xs text-slate-800 leading-relaxed">
        <strong>Event Code of Conduct:</strong> Arrive <strong>15 minutes early</strong>, dress neatly,
        and introduce yourself to the Faculty Coordinator immediately upon arrival. Upload raw/edited
        files to the shared DAP Google Drive folder and paste the link below.
      </div>

      {events.length === 0 ? (
        <div className="card p-10 text-center text-sm text-slate-500">
          No events are currently assigned to you.
        </div>
      ) : (
        events.map((ev) => {
          const myAssign = ev.assignments.find((a) => a.member_id === user.memberId);
          return (
            <div key={ev.id} className="card p-5 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <span className="font-mono text-[11px] font-semibold text-slate-500">
                    {ev.tracking_code} • {ev.event_type}
                  </span>
                  <h3 className="text-base font-bold text-ibs-navy">{ev.event_name}</h3>
                </div>
                <div className="flex items-center gap-2">
                  <StatusBadge
                    value={ev.status}
                    label={EVENT_STATUS_LABELS[ev.status] || ev.status}
                  />
                  {myAssign && (
                    <StatusBadge
                      value={myAssign.attendance_status}
                      label={ATTENDANCE_LABELS[myAssign.attendance_status]}
                    />
                  )}
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-3 text-xs text-slate-700 bg-slate-50 rounded-lg p-3 border border-slate-200">
                <div className="flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-ibs-navy shrink-0" />
                  <span>
                    {formatDateShort(ev.event_date)} • {ev.start_time}
                    {ev.end_time ? `–${ev.end_time}` : ""}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <MapPin className="h-4 w-4 text-ibs-navy shrink-0" />
                  <span>{ev.venue}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Phone className="h-4 w-4 text-ibs-navy shrink-0" />
                  <span>
                    {ev.faculty_name} ({ev.faculty_phone})
                  </span>
                </div>
              </div>

              {ev.deliverables?.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {ev.deliverables.map((d) => (
                    <span key={d} className="rounded-full bg-slate-100 border border-slate-200 px-2.5 py-0.5 text-[11px] text-slate-700">
                      {d}
                    </span>
                  ))}
                </div>
              )}

              {ev.instructions && (
                <p className="text-xs text-slate-600">
                  <strong>Instructions:</strong> {ev.instructions}
                </p>
              )}

              <div className="border-t border-slate-200 pt-3 grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="label-text">Google Drive Folder / Media Link</label>
                  <input
                    className="input-field text-xs"
                    placeholder="https://drive.google.com/..."
                    value={mediaLinks[ev.id] || ""}
                    onChange={(e) => setMediaLinks({ ...mediaLinks, [ev.id]: e.target.value })}
                  />
                </div>
                <div>
                  <label className="label-text">Short Update / Notes</label>
                  <input
                    className="input-field text-xs"
                    placeholder="e.g., 45 photos + 2 Reels uploaded"
                    value={notes[ev.id] || ""}
                    onChange={(e) => setNotes({ ...notes, [ev.id]: e.target.value })}
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={savingId === ev.id}
                  onClick={() =>
                    updateAssignment(ev.id, {
                      attendance_status: "checked_in",
                    })
                  }
                  className="btn-secondary text-xs py-1.5"
                >
                  Check In at Venue
                </button>
                <button
                  type="button"
                  disabled={savingId === ev.id}
                  onClick={() =>
                    updateAssignment(ev.id, {
                      attendance_status: "completed",
                      media_drive_url: mediaLinks[ev.id] || "",
                      student_notes: notes[ev.id] || "",
                    })
                  }
                  className="btn-primary text-xs py-1.5"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" /> Save &amp; Mark Completed
                </button>
                <button
                  type="button"
                  disabled={savingId === ev.id}
                  onClick={() =>
                    updateAssignment(ev.id, {
                      media_drive_url: mediaLinks[ev.id] || "",
                      student_notes: notes[ev.id] || "",
                    })
                  }
                  className="btn-secondary text-xs py-1.5"
                >
                  <Save className="h-3.5 w-3.5" /> Save Link Only
                </button>
              </div>
            </div>
          );
        })
      )}
    </div>
  );
}
