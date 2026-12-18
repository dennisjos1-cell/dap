"use client";
import { useCallback, useEffect, useState } from "react";
import {
  CheckCircle2,
  Copy,
  ExternalLink,
  Eye,
  Archive,
  Send,
  Trash2,
  AlertTriangle,
} from "lucide-react";
import { Modal } from "../Modal";
import { MediaPreview } from "../MediaPreview";
import { StatusBadge } from "../StatusBadge";
import {
  CONTENT_STATUS_LABELS,
  DEFAULT_BRAND_SAFETY_RULES,
} from "../../lib/constants";
import { formatDateShort } from "../../lib/validation";

export function ContentReviewTab({ user, settings, notify, onChanged }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState("queue"); // queue | ready | backup | published | all

  const [selected, setSelected] = useState(null);
  const [reviewNote, setReviewNote] = useState("");
  const [checks, setChecks] = useState({});
  const [publishedUrl, setPublishedUrl] = useState("");
  const [viewsInput, setViewsInput] = useState(0);
  const [likesInput, setLikesInput] = useState(0);
  const [sharesInput, setSharesInput] = useState(0);
  const [busy, setBusy] = useState(false);

  const isCoord = user.role === "coordinator";
  const rules = Array.isArray(settings?.brand_safety_rules)
    ? settings.brand_safety_rules
    : DEFAULT_BRAND_SAFETY_RULES;

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/content");
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to load submissions.");
      setItems(data.items || []);
    } catch (err) {
      notify(err.message, "error");
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    load();
  }, [load]);

  const openItem = (item) => {
    setSelected(item);
    setReviewNote("");
    const initChecks = {};
    rules.forEach((r, idx) => {
      initChecks[idx] = Boolean(item.brand_safety_checks?.[idx]);
    });
    setChecks(initChecks);
    setPublishedUrl(item.published_url || "");
    setViewsInput(item.views_count || 0);
    setLikesInput(item.likes_count || 0);
    setSharesInput(item.shares_count || 0);
  };

  const allChecked = rules.every((_, idx) => checks[idx] === true);

  const act = async (action, extra = {}) => {
    if (!selected) return;
    if (action === "coordinator_approve" && !allChecked) {
      notify("Please tick every Brand Safety box before granting final posting approval.", "error");
      return;
    }
    setBusy(true);
    try {
      const res = await fetch(`/api/content/${selected.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, note: reviewNote, ...extra }),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || "Action failed.");
      notify(d.message);
      setSelected(null);
      await load();
      if (onChanged) onChanged();
    } catch (err) {
      notify(err.message, "error");
    } finally {
      setBusy(false);
    }
  };

  const deleteItem = async (id) => {
    if (!window.confirm("Delete this content submission?")) return;
    try {
      const res = await fetch(`/api/content/${id}`, { method: "DELETE" });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || "Delete failed.");
      notify(d.message);
      setSelected(null);
      await load();
      if (onChanged) onChanged();
    } catch (err) {
      notify(err.message, "error");
    }
  };

  const copyCaption = async (text) => {
    try {
      await navigator.clipboard.writeText(text || "");
      notify("Caption copied!");
    } catch {
      notify("Could not copy caption.", "error");
    }
  };

  const filtered = items.filter((item) => {
    if (view === "queue") return ["submitted", "head_approved", "edits_requested"].includes(item.status);
    if (view === "ready") return ["coordinator_approved", "scheduled"].includes(item.status);
    if (view === "backup") return item.is_evergreen_backup;
    if (view === "published") return item.status === "published";
    return true;
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-1.5">
        {[
          { id: "queue", label: "Verification Queue" },
          { id: "ready", label: "Ready to Post" },
          { id: "backup", label: "Off-Campus Backup Bank" },
          { id: "published", label: "Published Archive" },
          { id: "all", label: `All (${items.length})` },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setView(t.id)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-medium border transition ${
              view === t.id
                ? "bg-ibs-navy text-white border-ibs-navy"
                : "bg-white text-slate-600 border-slate-300 hover:bg-slate-50"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {view === "backup" && (
        <div className="rounded-xl border border-teal-200 bg-teal-50 p-4 text-xs text-teal-900">
          <strong>Evergreen Backup Bank:</strong> Pre-approved campus reels, canteen clips, alumni quotes,
          and IBSAT tips ready to post in 5 minutes whenever students are away for exams or breaks.
        </div>
      )}

      {loading ? (
        <div className="card p-10 text-center text-sm text-slate-500">Loading content queue...</div>
      ) : filtered.length === 0 ? (
        <div className="card p-10 text-center text-sm text-slate-500">
          Nothing in this view right now.
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {filtered.map((item) => (
            <div key={item.id} className="card p-4 flex flex-col justify-between gap-3">
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <StatusBadge
                    value={item.status}
                    label={CONTENT_STATUS_LABELS[item.status] || item.status}
                  />
                  <div className="flex items-center gap-1.5">
                    {item.is_sensitive && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 border border-rose-200 px-2 py-0.5 text-[10px] font-semibold text-rose-700">
                        <AlertTriangle className="h-3 w-3" /> Extra Check
                      </span>
                    )}
                    {item.is_evergreen_backup && (
                      <span className="rounded-full bg-teal-50 border border-teal-200 px-2 py-0.5 text-[10px] font-semibold text-teal-800">
                        Backup Bank
                      </span>
                    )}
                  </div>
                </div>
                <h3 className="text-sm font-bold text-ibs-navy">{item.title}</h3>
                <p className="text-xs text-slate-500">
                  By <strong>{item.submitter?.full_name || item.submitted_by_label || "Member"}</strong> •{" "}
                  {item.platforms?.join(", ")} • {formatDateShort(item.target_date || item.created_at)}
                </p>
                {item.proposed_caption && (
                  <p className="text-xs text-slate-600 line-clamp-2 bg-slate-50 rounded-lg p-2 border border-slate-100">
                    {item.proposed_caption}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => openItem(item)}
                  className="btn-primary py-1.5 px-3 text-xs"
                >
                  <Eye className="h-3.5 w-3.5" /> Preview &amp; Review
                </button>
                <div className="flex items-center gap-2">
                  {item.proposed_caption && (
                    <button
                      type="button"
                      onClick={() => copyCaption(item.proposed_caption)}
                      className="btn-secondary py-1 px-2.5 text-[11px]"
                    >
                      <Copy className="h-3 w-3" /> Caption
                    </button>
                  )}
                  <a
                    href={item.drive_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-secondary py-1 px-2.5 text-[11px]"
                  >
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Video Review Modal */}
      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected?.title || "Review Video"}
        subtitle={
          selected
            ? `${selected.platforms?.join(", ")} • Submitted by ${
                selected.submitter?.full_name || selected.submitted_by_label || "Member"
              }`
            : ""
        }
        maxWidth="max-w-3xl"
      >
        {selected && (
          <div className="space-y-5">
            <MediaPreview url={selected.drive_url} title={selected.title} />

            {selected.proposed_caption && (
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase text-slate-500">Proposed Caption</span>
                  <button
                    type="button"
                    onClick={() => copyCaption(selected.proposed_caption)}
                    className="text-xs font-medium text-ibs-navy hover:underline inline-flex items-center gap-1"
                  >
                    <Copy className="h-3 w-3" /> Copy
                  </button>
                </div>
                <p className="text-xs text-slate-800 whitespace-pre-line">{selected.proposed_caption}</p>
              </div>
            )}

            {/* Tier-2 Brand Safety Checklist for Coordinator */}
            {isCoord && ["submitted", "head_approved", "edits_requested"].includes(selected.status) && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-4 space-y-2.5">
                <p className="text-xs font-bold text-emerald-900">
                  Brand Safety Sign-Off (Check all before final approval)
                </p>
                {rules.map((rule, idx) => (
                  <label key={idx} className="flex items-start gap-2.5 text-xs text-slate-800 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(checks[idx])}
                      onChange={(e) => setChecks({ ...checks, [idx]: e.target.checked })}
                      className="h-4 w-4 rounded mt-0.5 shrink-0"
                    />
                    <span>{rule}</span>
                  </label>
                ))}
              </div>
            )}

            {/* Review Note Box */}
            {["submitted", "head_approved", "edits_requested"].includes(selected.status) && (
              <div>
                <label className="label-text">Feedback / Edit Instructions (shown to student)</label>
                <textarea
                  rows={2}
                  className="input-field text-xs"
                  placeholder="e.g., Great energy! Just trim the last 3 seconds or double-check speaker spelling."
                  value={reviewNote}
                  onChange={(e) => setReviewNote(e.target.value)}
                />
                <div className="mt-3 flex flex-wrap gap-2">
                  {!isCoord && selected.status === "submitted" && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => act("head_forward")}
                      className="btn-primary text-xs"
                    >
                      <Send className="h-3.5 w-3.5" /> Approve Tier-1 &amp; Forward to Coordinator
                    </button>
                  )}
                  {isCoord && (
                    <button
                      type="button"
                      disabled={busy || !allChecked}
                      onClick={() => act("coordinator_approve", { brand_safety_checks: checks })}
                      className="btn-primary text-xs"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" /> Approve for Official Posting
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => act("request_edits")}
                    className="btn-secondary text-xs text-amber-800 border-amber-300"
                  >
                    Request Edits
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => act("reject")}
                    className="btn-danger text-xs"
                  >
                    Reject
                  </button>
                </div>
              </div>
            )}

            {/* Publish & Stats for Approved/Published */}
            {["coordinator_approved", "scheduled", "published"].includes(selected.status) && (
              <div className="border-t border-slate-200 pt-4 space-y-3">
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <label className="label-text">Live Published Post URL</label>
                    <input
                      type="url"
                      className="input-field text-xs"
                      placeholder="https://instagram.com/reel/..."
                      value={publishedUrl}
                      onChange={(e) => setPublishedUrl(e.target.value)}
                    />
                  </div>
                  {selected.status === "published" && (
                    <>
                      <div>
                        <label className="label-text">Views</label>
                        <input
                          type="number"
                          className="input-field text-xs"
                          value={viewsInput}
                          onChange={(e) => setViewsInput(e.target.value)}
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="label-text">Likes</label>
                          <input
                            type="number"
                            className="input-field text-xs"
                            value={likesInput}
                            onChange={(e) => setLikesInput(e.target.value)}
                          />
                        </div>
                        <div>
                          <label className="label-text">Shares</label>
                          <input
                            type="number"
                            className="input-field text-xs"
                            value={sharesInput}
                            onChange={(e) => setSharesInput(e.target.value)}
                          />
                        </div>
                      </div>
                    </>
                  )}
                </div>
                <div className="flex flex-wrap gap-2">
                  {selected.status !== "published" ? (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => act("mark_published", { published_url: publishedUrl })}
                      className="btn-primary text-xs"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" /> Mark as Published
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() =>
                        act("update_stats", {
                          published_url: publishedUrl,
                          views_count: viewsInput,
                          likes_count: likesInput,
                          shares_count: sharesInput,
                        })
                      }
                      className="btn-primary text-xs"
                    >
                      Update Engagement Stats
                    </button>
                  )}
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-3">
              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  act("toggle_evergreen", { is_evergreen_backup: !selected.is_evergreen_backup })
                }
                className="btn-secondary text-xs py-1.5"
              >
                <Archive className="h-3.5 w-3.5" />
                {selected.is_evergreen_backup ? "Remove from Backup Bank" : "Save to Backup Bank"}
              </button>
              {isCoord && (
                <button
                  type="button"
                  onClick={() => deleteItem(selected.id)}
                  className="btn-secondary text-xs py-1.5 text-rose-700 border-rose-200"
                >
                  <Trash2 className="h-3.5 w-3.5" /> Delete
                </button>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
