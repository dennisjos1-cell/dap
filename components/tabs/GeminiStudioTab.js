"use client";
import { useCallback, useEffect, useState } from "react";
import { Sparkles, Copy, ExternalLink, ShieldCheck } from "lucide-react";
import { PLATFORMS } from "../../lib/constants";
import { formatDateTime } from "../../lib/validation";

const CATEGORIES = [
  "IBSAT Promo (Oct–Dec)",
  "Campus & Canteen Fun",
  "Placement Success Story",
  "Guest Speaker / Conference",
  "MDP Program Recap",
  "Alumni Interaction",
  "Evergreen Backup Content",
];

export function GeminiStudioTab({ user, settings, notify }) {
  const isStaff = user.role === "coordinator" || user.role === "head";
  const [toolType, setToolType] = useState("video_ideas");
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [platform, setPlatform] = useState("Instagram");
  const [topic, setTopic] = useState("");
  const [loading, setLoading] = useState(false);
  const [output, setOutput] = useState("");
  const [configured, setConfigured] = useState(Boolean(settings?.gemini_configured));
  const [history, setHistory] = useState([]);

  const loadHistory = useCallback(async () => {
    try {
      const res = await fetch("/api/gemini");
      const d = await res.json();
      if (res.ok) {
        setConfigured(Boolean(d.gemini_configured));
        setHistory(d.history || []);
      }
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  const buildExternalPrompt = () => {
    if (toolType === "video_ideas") {
      return `Brainstorm 5 positive, brand-safe, viral short-form video ideas for IBS Hyderabad (MBA campus). Category: ${category}. Platform: ${platform}. Brief: ${topic || "[describe your event or idea]"}. Keep everything respectful, non-vulgar, and inclusive.`;
    }
    if (toolType === "captions") {
      return `Write tailored captions and hashtags for IBS Hyderabad across Instagram, YouTube Shorts, LinkedIn, X, Threads, and Reddit. Category: ${category}. Context: ${topic || "[describe your post]"}.`;
    }
    if (toolType === "safety_check") {
      return `Check this IBS Hyderabad social media script/caption for brand safety (no negativity, no vulgarity, respectful of all belief systems) and suggest a safer polished rewrite:\n\n${topic || "[paste draft here]"}`;
    }
    return `Draft a concise executive WhatsApp update for the VP of Marketing + 6-slide PPT outline based on these monthly IBS Hyderabad DAP metrics:\n\n${topic || "[paste metrics]"}`;
  };

  const handleGenerate = async (e) => {
    e.preventDefault();
    if (!topic.trim()) return;
    setLoading(true);
    setOutput("");
    try {
      const res = await fetch("/api/gemini", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tool_type: toolType, category, platform, topic }),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || "Generation failed.");
      setOutput(d.output);
      await loadHistory();
      notify("Generated brand-safe content ideas!");
    } catch (err) {
      notify(err.message, "error");
    } finally {
      setLoading(false);
    }
  };

  const copyAndOpenGemini = async () => {
    const promptText = buildExternalPrompt();
    try {
      await navigator.clipboard.writeText(promptText);
      notify("Prompt copied! Paste it into Gemini in the new tab.");
    } catch {
      notify("Opening Gemini — copy your prompt manually.");
    }
    window.open("https://gemini.google.com/app", "_blank", "noopener,noreferrer");
  };

  const copyOutput = async () => {
    try {
      await navigator.clipboard.writeText(output);
      notify("Output copied!");
    } catch {
      notify("Copy failed.", "error");
    }
  };

  const tools = [
    { id: "video_ideas", label: "Reel / Video Ideator" },
    { id: "captions", label: "Multi-Platform Captions" },
    { id: "safety_check", label: "Pre-Shoot Safety Check" },
    ...(isStaff ? [{ id: "hq_summary", label: "HQ Update Drafter" }] : []),
  ];

  return (
    <div className="space-y-6">
      <div className="card p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-ibs-navy flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-ibs-goldDark" />
              Gemini Idea Studio
            </h2>
            <p className="text-xs text-slate-600 mt-0.5 flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
              IBS Hyderabad brand-safety guardrails are built into every prompt automatically.
            </p>
          </div>
          <span
            className={`rounded-full px-2.5 py-1 text-[11px] font-semibold border ${
              configured
                ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                : "bg-amber-50 text-amber-800 border-amber-200"
            }`}
          >
            {configured ? "Built-in Gemini API Ready" : "API Key Optional — Use Open in Gemini"}
          </span>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {tools.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                setToolType(t.id);
                setOutput("");
              }}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold border transition ${
                toolType === t.id
                  ? "bg-ibs-navy text-white border-ibs-navy"
                  : "bg-white text-slate-600 border-slate-300 hover:bg-slate-50"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <form onSubmit={handleGenerate} className="space-y-3">
          {(toolType === "video_ideas" || toolType === "captions") && (
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="label-text">Category</label>
                <select
                  className="input-field text-xs"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              {toolType === "video_ideas" && (
                <div>
                  <label className="label-text">Primary Platform</label>
                  <select
                    className="input-field text-xs"
                    value={platform}
                    onChange={(e) => setPlatform(e.target.value)}
                  >
                    {PLATFORMS.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>
          )}

          <div>
            <label className="label-text">
              {toolType === "safety_check"
                ? "Paste Draft Script or Caption to Check"
                : toolType === "hq_summary"
                ? "Paste Raw Monthly Numbers & Highlights"
                : "Event / Idea Brief"}
            </label>
            <textarea
              rows={4}
              className="input-field text-xs"
              required
              placeholder={
                toolType === "safety_check"
                  ? "Paste your funny script or caption here before shooting..."
                  : toolType === "hq_summary"
                  ? "e.g., 14 events covered, +1,200 Instagram followers, viral canteen Reel hit 45K views..."
                  : "e.g., Quick funny Reel introducing IBSAT prep hacks filmed in the campus canteen with 2nd-year seniors..."
              }
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
            />
          </div>

          <div className="flex flex-wrap gap-2">
            <button type="submit" disabled={loading} className="btn-primary text-xs">
              <Sparkles className="h-3.5 w-3.5" />
              {loading ? "Thinking..." : "Generate Inside Portal"}
            </button>
            <button
              type="button"
              onClick={copyAndOpenGemini}
              className="btn-secondary text-xs"
            >
              <ExternalLink className="h-3.5 w-3.5" /> Copy Prompt &amp; Open Gemini
            </button>
          </div>
        </form>

        {output && (
          <div className="rounded-xl border border-ibs-navy/20 bg-slate-50 p-4 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-ibs-navy">Generated Output</span>
              <button type="button" onClick={copyOutput} className="btn-secondary py-1 px-2.5 text-[11px]">
                <Copy className="h-3 w-3" /> Copy
              </button>
            </div>
            <div className="text-xs text-slate-800 whitespace-pre-wrap leading-relaxed">
              {output}
            </div>
          </div>
        )}
      </div>

      {/* Saved History */}
      <div className="card p-5 space-y-3">
        <h3 className="text-sm font-bold text-ibs-navy">Recent Saved Ideas</h3>
        {history.length === 0 ? (
          <p className="text-xs text-slate-500">Generated ideas will appear here automatically.</p>
        ) : (
          <div className="space-y-2.5 max-h-96 overflow-y-auto pr-1">
            {history.map((h) => (
              <details key={h.id} className="rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5">
                <summary className="cursor-pointer text-xs font-semibold text-slate-800 flex items-center justify-between gap-2">
                  <span className="truncate">
                    [{h.tool_type.replace("_", " ")}] {h.prompt_summary}
                  </span>
                  <span className="text-[10px] font-normal text-slate-500 shrink-0">
                    {formatDateTime(h.created_at)}
                  </span>
                </summary>
                <div className="mt-2 pt-2 border-t border-slate-200 text-xs text-slate-700 whitespace-pre-wrap leading-relaxed">
                  {h.output_text}
                </div>
              </details>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
