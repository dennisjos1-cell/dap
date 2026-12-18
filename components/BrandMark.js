"use client";
import Link from "next/link";
import { Camera } from "lucide-react";

export function BrandMark({ light = false }) {
  return (
    <Link href="/" className="inline-flex items-center gap-2.5 group">
      <span
        className={`flex h-9 w-9 items-center justify-center rounded-lg shadow-sm ${
          light ? "bg-white/15 text-ibs-gold border border-white/20" : "bg-ibs-navy text-ibs-gold"
        }`}
      >
        <Camera className="h-5 w-5" />
      </span>
      <span className="leading-tight">
        <span className={`block text-sm font-bold tracking-tight ${light ? "text-white" : "text-ibs-navy"}`}>
          IBS Hyderabad — DAP Portal
        </span>
        <span className={`block text-[11px] ${light ? "text-slate-300" : "text-slate-500"}`}>
          Digital Assistantship Program
        </span>
      </span>
    </Link>
  );
}

export function PublicNavbar() {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
        <BrandMark />
        <nav className="flex items-center gap-2 sm:gap-3">
          <Link
            href="/request-event"
            className="hidden sm:inline-flex rounded-lg px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-100 transition"
          >
            Faculty Request
          </Link>
          <Link
            href="/apply"
            className="hidden sm:inline-flex rounded-lg px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-100 transition"
          >
            June Intake
          </Link>
          <Link href="/login" className="btn-primary py-1.5 px-3.5 text-xs sm:text-sm">
            Team Login
          </Link>
        </nav>
      </div>
    </header>
  );
}
