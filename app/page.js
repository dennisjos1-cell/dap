"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import {
  CalendarCheck,
  ShieldCheck,
  Sparkles,
  Users,
  Video,
  Wallet,
  ArrowRight,
  UserPlus,
} from "lucide-react";
import { PublicNavbar } from "../components/BrandMark";
import { PLATFORMS } from "../lib/constants";

export default function HomePage() {
  const [recruitmentOpen, setRecruitmentOpen] = useState(false);
  const [cohortLabel, setCohortLabel] = useState("June Recruitment");

  useEffect(() => {
    fetch("/api/public/status")
      .then((r) => r.json())
      .then((data) => {
        if (data?.recruitment) {
          setRecruitmentOpen(Boolean(data.recruitment.is_open));
          if (data.recruitment.cohort_label) setCohortLabel(data.recruitment.cohort_label);
        }
      })
      .catch(() => {});
  }, []);

  return (
    <div className="min-h-screen flex flex-col">
      <PublicNavbar />

      <main className="flex-1">
        {/* Hero */}
        <section className="bg-ibs-navy text-white border-b-4 border-ibs-gold">
          <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20">
            <div className="max-w-3xl">
              <h1 className="text-3xl sm:text-5xl font-bold tracking-tight leading-tight">
                IBS Hyderabad — DAP Portal
              </h1>

              <div className="mt-8 flex flex-wrap gap-3">
                <Link href="/request-event" className="btn-gold px-5 py-2.5 text-sm">
                  <CalendarCheck className="h-4 w-4" />
                  Request Event Coverage
                </Link>
                <Link
                  href="/login"
                  className="inline-flex items-center gap-2 rounded-lg bg-white px-5 py-2.5 text-sm font-semibold text-ibs-navy hover:bg-slate-100 transition"
                >
                  DAP Team / Coordinator Login
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/apply"
                  className="inline-flex items-center gap-2 rounded-lg border border-white/30 bg-white/5 px-5 py-2.5 text-sm font-medium text-white hover:bg-white/10 transition"
                >
                  <UserPlus className="h-4 w-4" />
                  {recruitmentOpen ? `Apply Now (${cohortLabel})` : "June Recruitment"}
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* Action Cards */}
        <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
          <div className="grid gap-5 md:grid-cols-3">
            <Link
              href="/request-event"
              className="card p-6 hover:border-ibs-navy transition group flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-ibs-navy/10 text-ibs-navy mb-4">
                  <CalendarCheck className="h-5 w-5" />
                </div>
                <h2 className="text-base font-bold text-ibs-navy group-hover:underline">
                  For Faculty Coordinators
                </h2>
              </div>
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-ibs-navy">
                Submit Request <ArrowRight className="h-3.5 w-3.5" />
              </span>
            </Link>

            <Link
              href="/login"
              className="card p-6 hover:border-ibs-navy transition group flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-ibs-goldSoft text-ibs-goldDark mb-4">
                  <Users className="h-5 w-5" />
                </div>
                <h2 className="text-base font-bold text-ibs-navy group-hover:underline">
                  For DAP Members &amp; Heads
                </h2>
              </div>
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-ibs-navy">
                Sign In <ArrowRight className="h-3.5 w-3.5" />
              </span>
            </Link>

            <Link
              href="/apply"
              className="card p-6 hover:border-ibs-navy transition group flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                    <UserPlus className="h-5 w-5" />
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                      recruitmentOpen
                        ? "bg-emerald-100 text-emerald-800"
                        : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {recruitmentOpen ? "Applications Open" : "Opens in June"}
                  </span>
                </div>
                <h2 className="text-base font-bold text-ibs-navy group-hover:underline">
                  1st-Year Recruitment
                </h2>
              </div>
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-ibs-navy">
                {recruitmentOpen ? "Apply Now" : "View Details"} <ArrowRight className="h-3.5 w-3.5" />
              </span>
            </Link>
          </div>

          {/* Workflow Highlights */}
          <div className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl border border-slate-200 bg-white px-4 py-3.5 flex items-center gap-3">
              <Video className="h-5 w-5 text-ibs-navy shrink-0" />
              <h3 className="text-sm font-semibold text-slate-900">In-App Video Review</h3>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white px-4 py-3.5 flex items-center gap-3">
              <ShieldCheck className="h-5 w-5 text-ibs-navy shrink-0" />
              <h3 className="text-sm font-semibold text-slate-900">Two-Tier Brand Safety</h3>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white px-4 py-3.5 flex items-center gap-3">
              <Sparkles className="h-5 w-5 text-ibs-navy shrink-0" />
              <h3 className="text-sm font-semibold text-slate-900">Gemini Idea Studio</h3>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white px-4 py-3.5 flex items-center gap-3">
              <Wallet className="h-5 w-5 text-ibs-navy shrink-0" />
              <h3 className="text-sm font-semibold text-slate-900">Live Stipend Tracker</h3>
            </div>
          </div>

          {/* Platforms */}
          <div className="mt-8 rounded-xl border border-slate-200 bg-white p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Supported Official Channels
            </p>
            <div className="flex flex-wrap gap-2">
              {PLATFORMS.map((p) => (
                <span
                  key={p}
                  className="rounded-full bg-slate-100 border border-slate-200 px-3 py-1 text-xs font-medium text-slate-700"
                >
                  {p}
                </span>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-white py-5">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 flex items-center justify-center sm:justify-between text-xs text-slate-500">
          <span>IBS Hyderabad — Digital Assistantship Program (DAP)</span>
        </div>
      </footer>
    </div>
  );
}
