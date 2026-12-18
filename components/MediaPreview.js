"use client";
import { ExternalLink, Film } from "lucide-react";
import { getEmbedInfo } from "../lib/drive";

export function MediaPreview({ url, title = "Submitted media" }) {
  const info = getEmbedInfo(url);

  if (info.type === "invalid") {
    return (
      <div className="rounded-lg border border-rose-200 bg-rose-50 p-4 text-xs text-rose-800">
        Invalid media URL. Please ensure the link starts with https://.
      </div>
    );
  }

  if (info.embedUrl) {
    return (
      <div className="space-y-2">
        <div className="relative w-full overflow-hidden rounded-xl border border-slate-200 bg-slate-900 aspect-video">
          <iframe
            src={info.embedUrl}
            title={title}
            className="h-full w-full"
            allow="autoplay; fullscreen; picture-in-picture"
            allowFullScreen
            loading="lazy"
            referrerPolicy="no-referrer"
          />
        </div>
        <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
          <span>
            {info.type === "drive"
              ? "If preview asks for access, ask the student to set Drive sharing to 'Anyone with the link'."
              : "Embedded YouTube preview"}
          </span>
          <a
            href={info.openUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 font-medium text-ibs-navy hover:underline shrink-0"
          >
            Open in New Tab <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
      <div className="flex items-center gap-3">
        <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-white border border-slate-200 text-ibs-navy">
          <Film className="h-5 w-5" />
        </span>
        <div>
          <p className="text-sm font-medium text-slate-800">External Media Link</p>
          <p className="text-xs text-slate-500 break-all line-clamp-1">{info.openUrl}</p>
        </div>
      </div>
      <a
        href={info.openUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="btn-secondary py-1.5 text-xs shrink-0"
      >
        Open Video <ExternalLink className="h-3.5 w-3.5" />
      </a>
    </div>
  );
}
