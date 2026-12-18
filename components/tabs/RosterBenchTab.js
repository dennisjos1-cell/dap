"use client";
import { useCallback, useEffect, useState } from "react";
import { Plus, Upload, ArrowLeftRight, Unlock, Download, Smartphone } from "lucide-react";
import { Modal } from "../Modal";
import { StatusBadge } from "../StatusBadge";
import { HEAD_PORTFOLIOS, SKILL_OPTIONS } from "../../lib/constants";
import { downloadCsv } from "../../lib/csv";

const EMPTY_MEMBER = {
  enrollment_no: "",
  full_name: "",
  email: "",
  phone: "",
  year: 2,
  role: "student",
  head_portfolio: HEAD_PORTFOLIOS[0],
  status: "active",
  has_iphone: false,
  device_model: "",
  skills: [],
};

export function RosterBenchTab({ user, notify, onChanged }) {
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("active");
  const [iphoneOnly, setIphoneOnly] = useState(false);

  const [addOpen, setAddOpen] = useState(false);
  const [bulkOpen, setBulkOpen] = useState(false);
  const [bulkText, setBulkText] = useState("");
  const [form, setForm] = useState(EMPTY_MEMBER);

  const [swapTarget, setSwapTarget] = useState(null);
  const [replacementId, setReplacementId] = useState("");

  const isCoord = user.role === "coordinator";

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/members");
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || "Failed to load roster.");
      setMembers(d.members || []);
    } catch (err) {
      notify(err.message, "error");
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    load();
  }, [load]);

  const handleAddSingle = async (e) => {
    e.preventDefault();
    try {
      const res = await fetch("/api/members", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || "Could not add member.");
      notify(d.message);
      setAddOpen(false);
      setForm(EMPTY_MEMBER);
      await load();
      if (onChanged) onChanged();
    } catch (err) {
      notify(err.message, "error");
    }
  };

  const handleBulkAdd = async (e) => {
    e.preventDefault();
    const lines = bulkText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    const parsed = lines.map((line) => {
      const cols = line.split(",").map((c) => c.trim());
      return {
        enrollment_no: cols[0] || "",
        full_name: cols[1] || "",
        year: Number(cols[2]) === 1 ? 1 : 2,
        role: (cols[3] || "").toLowerCase() === "head" ? "head" : "student",
        phone: cols[4] || "",
        has_iphone: ["yes", "true", "1", "iphone"].includes((cols[5] || "").toLowerCase()),
        device_model: cols[6] || "",
        status: ["bench", "active"].includes((cols[7] || "").toLowerCase())
          ? cols[7].toLowerCase()
          : "active",
      };
    });
    try {
      const res = await fetch("/api/members", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ members: parsed }),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || "Bulk import failed.");
      notify(d.message);
      setBulkOpen(false);
      setBulkText("");
      await load();
      if (onChanged) onChanged();
    } catch (err) {
      notify(err.message, "error");
    }
  };

  const patchMember = async (id, patch, msg) => {
    try {
      const res = await fetch(`/api/members/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || "Update failed.");
      notify(msg || d.message);
      await load();
      if (onChanged) onChanged();
    } catch (err) {
      notify(err.message, "error");
    }
  };

  const handleSwap = async () => {
    if (!swapTarget || !replacementId) return;
    try {
      const res = await fetch(`/api/members/${swapTarget.id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ replacement_member_id: replacementId }),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || "Swap failed.");
      notify(d.message);
      setSwapTarget(null);
      setReplacementId("");
      await load();
      if (onChanged) onChanged();
    } catch (err) {
      notify(err.message, "error");
    }
  };

  const exportRoster = () => {
    downloadCsv(
      "dap_roster.csv",
      ["Enrollment No", "Name", "Year", "Role", "Portfolio", "Status", "Phone", "Email", "iPhone", "Device", "PIN Set"],
      members.map((m) => [
        m.enrollment_no,
        m.full_name,
        m.year,
        m.role,
        m.head_portfolio || "",
        m.status,
        m.phone || "",
        m.email || "",
        m.has_iphone ? "Yes" : "No",
        m.device_model || "",
        m.has_pin ? "Yes" : "No",
      ])
    );
  };

  const benchList = members.filter((m) => m.status === "bench");
  const filtered = members.filter((m) => {
    if (statusFilter !== "all" && m.status !== statusFilter) return false;
    if (iphoneOnly && !m.has_iphone) return false;
    return true;
  });

  const activeYear1 = members.filter((m) => m.status === "active" && m.year === 1).length;
  const activeYear2 = members.filter((m) => m.status === "active" && m.year === 2).length;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {["active", "bench", "resigned", "graduated", "all"].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`rounded-full px-3 py-1 text-xs font-medium border capitalize transition ${
                statusFilter === st
                  ? "bg-ibs-navy text-white border-ibs-navy"
                  : "bg-white text-slate-600 border-slate-300"
              }`}
            >
              {st} ({st === "all" ? members.length : members.filter((m) => m.status === st).length})
            </button>
          ))}
          <button
            type="button"
            onClick={() => setIphoneOnly((v) => !v)}
            className={`rounded-full px-3 py-1 text-xs font-medium border inline-flex items-center gap-1 ${
              iphoneOnly ? "bg-ibs-goldSoft border-ibs-gold text-ibs-navy" : "bg-white border-slate-300 text-slate-600"
            }`}
          >
            <Smartphone className="h-3.5 w-3.5" /> iPhone Only
          </button>
        </div>

        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={exportRoster} className="btn-secondary text-xs py-1.5">
            <Download className="h-3.5 w-3.5" /> CSV
          </button>
          {isCoord && (
            <>
              <button type="button" onClick={() => setBulkOpen(true)} className="btn-secondary text-xs py-1.5">
                <Upload className="h-3.5 w-3.5" /> Bulk Add
              </button>
              <button type="button" onClick={() => setAddOpen(true)} className="btn-primary text-xs py-1.5">
                <Plus className="h-3.5 w-3.5" /> Add Student
              </button>
            </>
          )}
        </div>
      </div>

      <p className="text-xs text-slate-600">
        Active Cohort Balance: <strong>{activeYear2}</strong> 2nd-Year Seniors /{" "}
        <strong>{activeYear1}</strong> 1st-Year Juniors • <strong>{benchList.length}</strong> on Bench
      </p>

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase text-slate-600">
              <tr>
                <th className="px-4 py-3 text-left">Student</th>
                <th className="px-4 py-3 text-left">Year / Role</th>
                <th className="px-4 py-3 text-left">Gear &amp; Contact</th>
                <th className="px-4 py-3 text-left">Login / Status</th>
                {isCoord && <th className="px-4 py-3 text-right">Actions</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-slate-500">
                    Loading roster...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-slate-500">
                    No members here yet. Use &ldquo;Add Student&rdquo; or &ldquo;Bulk Add&rdquo; to load your 30 students.
                  </td>
                </tr>
              ) : (
                filtered.map((m) => (
                  <tr key={m.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-slate-900">{m.full_name}</p>
                      <p className="font-mono text-slate-500">{m.enrollment_no}</p>
                    </td>
                    <td className="px-4 py-3 space-y-1">
                      <div className="flex items-center gap-1.5">
                        <span className="text-slate-700">Year {m.year}</span>
                        <StatusBadge value={m.role} label={m.role === "head" ? "DAP Head" : "Member"} />
                      </div>
                      {m.head_portfolio && (
                        <p className="text-[11px] text-slate-500">{m.head_portfolio}</p>
                      )}
                    </td>
                    <td className="px-4 py-3 text-slate-600">
                      <p>{m.phone || "—"}</p>
                      <p className="text-[11px]">
                        {m.has_iphone ? "iPhone" : "Other"}{m.device_model ? ` • ${m.device_model}` : ""}
                      </p>
                    </td>
                    <td className="px-4 py-3 space-y-1">
                      <StatusBadge value={m.status} />
                      <p className="text-[11px] text-slate-500">
                        {m.has_pin ? "PIN Set" : "PIN Not Set Yet"}
                        {m.is_locked ? " • LOCKED" : ""}
                      </p>
                    </td>
                    {isCoord && (
                      <td className="px-4 py-3 text-right whitespace-nowrap space-x-1.5">
                        {m.is_locked && (
                          <button
                            type="button"
                            onClick={() => patchMember(m.id, { unlock_account: true }, "Account unlocked.")}
                            className="btn-secondary py-1 px-2 text-[11px]"
                            title="Unlock 15-min failed PIN lock"
                          >
                            <Unlock className="h-3 w-3" /> Unlock
                          </button>
                        )}
                        {m.status === "active" && (
                          <>
                            <button
                              type="button"
                              onClick={() =>
                                patchMember(
                                  m.id,
                                  {
                                    role: m.role === "head" ? "student" : "head",
                                    head_portfolio: m.role === "head" ? null : HEAD_PORTFOLIOS[0],
                                  },
                                  m.role === "head" ? "Changed to Member." : "Promoted to DAP Head!"
                                )
                              }
                              className="btn-secondary py-1 px-2 text-[11px]"
                            >
                              {m.role === "head" ? "Make Member" : "Make Head"}
                            </button>
                            <button
                              type="button"
                              onClick={() => setSwapTarget(m)}
                              className="btn-secondary py-1 px-2 text-[11px] text-amber-800 border-amber-200"
                            >
                              <ArrowLeftRight className="h-3 w-3" /> Replace
                            </button>
                          </>
                        )}
                        {m.status === "bench" && (
                          <button
                            type="button"
                            onClick={() => patchMember(m.id, { status: "active" }, "Moved to Active Team!")}
                            className="btn-primary py-1 px-2 text-[11px]"
                          >
                            Activate
                          </button>
                        )}
                      </td>
                    )}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Single Member Modal */}
      <Modal open={addOpen} onClose={() => setAddOpen(false)} title="Add DAP Student">
        <form onSubmit={handleAddSingle} className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="label-text">Enrollment Number *</label>
              <input
                required
                className="input-field uppercase font-mono"
                value={form.enrollment_no}
                onChange={(e) => setForm({ ...form, enrollment_no: e.target.value })}
              />
            </div>
            <div>
              <label className="label-text">Full Name *</label>
              <input
                required
                className="input-field"
                value={form.full_name}
                onChange={(e) => setForm({ ...form, full_name: e.target.value })}
              />
            </div>
            <div>
              <label className="label-text">Phone</label>
              <input
                className="input-field"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
              />
            </div>
            <div>
              <label className="label-text">Email</label>
              <input
                type="email"
                className="input-field"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
              />
            </div>
            <div>
              <label className="label-text">Year</label>
              <select
                className="input-field"
                value={form.year}
                onChange={(e) => setForm({ ...form, year: Number(e.target.value) })}
              >
                <option value={1}>1st Year (Junior)</option>
                <option value={2}>2nd Year (Senior)</option>
              </select>
            </div>
            <div>
              <label className="label-text">Status</label>
              <select
                className="input-field"
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
              >
                <option value="active">Active</option>
                <option value="bench">Bench</option>
              </select>
            </div>
            <div>
              <label className="label-text">Role</label>
              <select
                className="input-field"
                value={form.role}
                onChange={(e) => setForm({ ...form, role: e.target.value })}
              >
                <option value="student">DAP Member</option>
                <option value="head">DAP Head</option>
              </select>
            </div>
            {form.role === "head" && (
              <div>
                <label className="label-text">Head Portfolio</label>
                <select
                  className="input-field"
                  value={form.head_portfolio}
                  onChange={(e) => setForm({ ...form, head_portfolio: e.target.value })}
                >
                  {HEAD_PORTFOLIOS.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </div>
            )}
            <div className="sm:col-span-2">
              <label className="label-text">Device Model</label>
              <input
                className="input-field"
                placeholder="e.g., iPhone 15 Pro / Canon M50"
                value={form.device_model}
                onChange={(e) => setForm({ ...form, device_model: e.target.value })}
              />
            </div>
          </div>
          <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={form.has_iphone}
              onChange={(e) => setForm({ ...form, has_iphone: e.target.checked })}
            />
            Has iPhone
          </label>
          <div className="flex flex-wrap gap-1.5">
            {SKILL_OPTIONS.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() =>
                  setForm((prev) => ({
                    ...prev,
                    skills: prev.skills.includes(s)
                      ? prev.skills.filter((x) => x !== s)
                      : [...prev.skills, s],
                  }))
                }
                className={`rounded-full border px-2.5 py-0.5 text-[11px] ${
                  form.skills.includes(s)
                    ? "bg-ibs-navy text-white border-ibs-navy"
                    : "bg-white text-slate-600 border-slate-300"
                }`}
              >
                {s}
              </button>
            ))}
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setAddOpen(false)} className="btn-secondary text-xs">
              Cancel
            </button>
            <button type="submit" className="btn-primary text-xs">
              Add Student
            </button>
          </div>
        </form>
      </Modal>

      {/* Bulk Add Modal */}
      <Modal
        open={bulkOpen}
        onClose={() => setBulkOpen(false)}
        title="Bulk Add Students (Paste CSV Lines)"
        subtitle="Format: EnrollmentNo, Name, Year(1/2), Role(student/head), Phone, iPhone(yes/no), Device, Status(active/bench)"
      >
        <form onSubmit={handleBulkAdd} className="space-y-3">
          <textarea
            rows={8}
            className="input-field font-mono text-xs"
            placeholder={"24BSP0101, Student Name One, 2, head, 9876543210, yes, iPhone 15 Pro, active\n25BSP0205, Student Name Two, 1, student, 9123456780, no, Pixel 8, active"}
            value={bulkText}
            onChange={(e) => setBulkText(e.target.value)}
          />
          <p className="text-[11px] text-slate-500">
            Duplicate Enrollment Numbers already in Supabase are safely skipped. Once added, students
            can immediately click &ldquo;First-Time Set PIN&rdquo; on the Login page.
          </p>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setBulkOpen(false)} className="btn-secondary text-xs">
              Cancel
            </button>
            <button type="submit" className="btn-primary text-xs">
              Import Roster
            </button>
          </div>
        </form>
      </Modal>

      {/* Replace with Bench Modal */}
      <Modal
        open={Boolean(swapTarget)}
        onClose={() => setSwapTarget(null)}
        title="Replace Resigned Student from Bench"
        subtitle={swapTarget ? `Outgoing: ${swapTarget.full_name} (${swapTarget.enrollment_no})` : ""}
      >
        <div className="space-y-4">
          {benchList.length === 0 ? (
            <div className="space-y-3">
              <p className="text-xs text-slate-600">
                No students are currently on the Bench. You can still mark this student as Resigned now.
              </p>
              <button
                type="button"
                onClick={() => {
                  patchMember(swapTarget.id, { status: "resigned" }, "Marked as Resigned.");
                  setSwapTarget(null);
                }}
                className="btn-danger text-xs"
              >
                Mark Resigned Only
              </button>
            </div>
          ) : (
            <>
              <div>
                <label className="label-text">Select Replacement from Bench</label>
                <select
                  className="input-field"
                  value={replacementId}
                  onChange={(e) => setReplacementId(e.target.value)}
                >
                  <option value="">— Choose bench candidate —</option>
                  {benchList.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.full_name} ({b.enrollment_no}) • Year {b.year} {b.has_iphone ? "• iPhone" : ""}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    patchMember(swapTarget.id, { status: "resigned" }, "Marked as Resigned.");
                    setSwapTarget(null);
                  }}
                  className="btn-secondary text-xs text-rose-700"
                >
                  Mark Resigned Only
                </button>
                <button
                  type="button"
                  disabled={!replacementId}
                  onClick={handleSwap}
                  className="btn-primary text-xs"
                >
                  Confirm Swap
                </button>
              </div>
            </>
          )}
        </div>
      </Modal>
    </div>
  );
}
