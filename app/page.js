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
              <div className="inline-flex items-center gap-2 rounded-full bg-white/10 border border-white/20 px-3 py-1 text-xs font-medium text-ibs-gold mb-5">
                <Sparkles className="h-3.5 w-3.5" />
                Official Campus Digital Ambassador Operations
              </div>
              <h1 className="text-3xl sm:text-5xl font-bold tracking-tight leading-tight">
                IBS Hyderabad — DAP Portal
              </h1>
              <p className="mt-4 text-base sm:text-lg text-slate-200 leading-relaxed max-w-2xl">
                One coordinated hub for faculty event coverage requests, our 30-member MBA digital
                team, in-app video verification &amp; brand safety checks, Gemini-assisted idea
                generation, monthly performance tracking, and stipend status visibility.
              </p>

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
            <Link href="/request-event" className="card p-6 hover:border-ibs-navy transition group">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-ibs-navy/10 text-ibs-navy mb-4">
                <CalendarCheck className="h-5 w-5" />
              </div>
              <h2 className="text-base font-bold text-ibs-navy group-hover:underline">
                For Faculty Coordinators
              </h2>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                Hosting an MDP, conference, guest lecture, or placement session? Submit your brief
                and deliverables in 60 seconds and track assignment status with your Tracking ID.
              </p>
            </Link>

            <Link href="/login" className="card p-6 hover:border-ibs-navy transition group">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-ibs-goldSoft text-ibs-goldDark mb-4">
                <Users className="h-5 w-5" />
              </div>
              <h2 className="text-base font-bold text-ibs-navy group-hover:underline">
                For DAP Members &amp; Heads
              </h2>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                Sign in with your Enrollment Number &amp; PIN to check assigned events, submit
                Google Drive videos, brainstorm with Gemini, view monthly scores, and track stipends.
              </p>
            </Link>

            <Link href="/apply" className="card p-6 hover:border-ibs-navy transition group">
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
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                Passionate about photography, Reels, editing, or campus storytelling? Submit your
                resume &amp; portfolio link here when the mid-June intake opens.
              </p>
            </Link>
          </div>

          {/* Workflow Highlights */}
          <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <Video className="h-5 w-5 text-ibs-navy mb-2" />
              <h3 className="text-sm font-semibold text-slate-900">In-App Video Review</h3>
              <p className="text-xs text-slate-600 mt-1">
                Watch Google Drive &amp; YouTube edits right inside the dashboard — zero WhatsApp compression.
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <ShieldCheck className="h-5 w-5 text-ibs-navy mb-2" />
              <h3 className="text-sm font-semibold text-slate-900">Two-Tier Brand Safety</h3>
              <p className="text-xs text-slate-600 mt-1">
                Heads review first, Coordinator gives final approval with a mandatory brand safety checklist.
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <Sparkles className="h-5 w-5 text-ibs-navy mb-2" />
              <h3 className="text-sm font-semibold text-slate-900">Gemini Idea Studio</h3>
              <p className="text-xs text-slate-600 mt-1">
                Generate IBSAT hooks, shot lists, multi-platform captions, and pre-shoot safety checks.
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <Wallet className="h-5 w-5 text-ibs-navy mb-2" />
              <h3 className="text-sm font-semibold text-slate-900">Live Stipend Tracker</h3>
              <p className="text-xs text-slate-600 mt-1">
                Students see real-time batch progress from Director signature to HQ dispatch &amp; payout.
              </p>
            </div>
          </div>

          {/* Platforms */}
          <div className="mt-10 rounded-xl border border-slate-200 bg-white p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Supported Official Channels
              </p>
              <p className="text-sm text-slate-700 mt-0.5">
                Coordinated publishing across college digital platforms &amp; Oct–Dec IBSAT campaigns.
              </p>
            </div>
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
        <div className="mx-auto max-w-6xl px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <span>IBS Hyderabad — Digital Assistantship Program (DAP)</span>
          <span>Secured Portal • Official Access Only</span>
        </div>
      </footer>
    </div>
  );
}
