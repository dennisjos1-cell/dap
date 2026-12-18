"use client";
import { CheckCircle2, AlertCircle, X } from "lucide-react";

export function Toast({ toast, onDismiss }) {
  if (!toast) return null;
  const isError = toast.type === "error";
  return (
    <div className="fixed bottom-4 right-4 z-[60] max-w-md no-print">
      <div
        className={`flex items-start gap-2.5 rounded-xl border px-4 py-3 shadow-lg text-sm ${
          isError
            ? "bg-rose-50 border-rose-200 text-rose-900"
            : "bg-emerald-50 border-emerald-200 text-emerald-900"
        }`}
      >
        {isError ? (
          <AlertCircle className="h-5 w-5 text-rose-600 shrink-0 mt-0.5" />
        ) : (
          <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
        )}
        <p className="flex-1 leading-snug">{toast.message}</p>
        <button
          type="button"
          onClick={onDismiss}
          className="text-slate-400 hover:text-slate-700 shrink-0"
          aria-label="Dismiss"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
