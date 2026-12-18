"use client";
import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Calendar,
  CalendarCheck,
  Upload,
  Video,
  Users,
  KeyRound,
  Award,
  Wallet,
  UserPlus,
  BarChart3,
  Sparkles,
  AlertTriangle,
  Megaphone,
  Settings,
  LogOut,
  Menu,
  X,
  Camera,
} from "lucide-react";
import { StatusBadge } from "./StatusBadge";
import { Toast } from "./Toast";
import { OverviewTab } from "./tabs/OverviewTab";
import { MyEventsTab } from "./tabs/MyEventsTab";
import { SubmitContentTab } from "./tabs/SubmitContentTab";
import { EventsConsoleTab } from "./tabs/EventsConsoleTab";
import { ContentReviewTab } from "./tabs/ContentReviewTab";
import { RosterBenchTab } from "./tabs/RosterBenchTab";
import { PinResetsTab } from "./tabs/PinResetsTab";
import { PerformanceTab } from "./tabs/PerformanceTab";
import { StipendTab } from "./tabs/StipendTab";
import { RecruitmentTab } from "./tabs/RecruitmentTab";
import { SocialMetricsTab } from "./tabs/SocialMetricsTab";
import { GeminiStudioTab } from "./tabs/GeminiStudioTab";
import { IncidentsTab } from "./tabs/IncidentsTab";
import { AnnouncementsTab } from "./tabs/AnnouncementsTab";
import { SettingsTab } from "./tabs/SettingsTab";

export function PortalClient() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState(null);
  const [settings, setSettings] = useState({});
  const [summary, setSummary] = useState(null);
  const [activeTab, setActiveTab] = useState("overview");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [toast, setToast] = useState(null);

  const notify = useCallback((message, type = "success") => {
    setToast({ message, type });
    setTimeout(() => {
      setToast((prev) => (prev && prev.message === message ? null : prev));
    }, 4500);
  }, []);

  const loadSummary = useCallback(async () => {
    try {
      const res = await fetch("/api/dashboard/summary");
      if (res.ok) {
        const data = await res.json();
        setSummary(data);
      }
    } catch {
      // ignore transient error
    }
  }, []);

  const loadSession = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/me");
      if (!res.ok) {
        router.replace("/login");
        return;
      }
      const data = await res.json();
      setUser(data.user);
      setSettings(data.settings || {});
      await loadSummary();
    } catch {
      router.replace("/login");
    } finally {
      setLoading(false);
    }
  }, [router, loadSummary]);

  useEffect(() => {
    loadSession();
  }, [loadSession]);

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
  };

  if (loading || !user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-ibs-canvas">
        <div className="text-center space-y-2">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-ibs-navy border-t-transparent mx-auto" />
          <p className="text-sm text-slate-600">Loading IBS Hyderabad — DAP Portal...</p>
        </div>
      </div>
    );
  }

  const isCoord = user.role === "coordinator";
  const isHead = user.role === "head";
  const isStaff = isCoord || isHead;
  const kpis = summary?.kpis || {};

  const navItems = [
    { id: "overview", label: "Overview", icon: LayoutDashboard, show: true },
    {
      id: "pin_resets",
      label: "PIN Resets",
      icon: KeyRound,
      show: isCoord,
      badge: kpis.pending_pin_resets || 0,
      badgeColor: "bg-rose-500 text-white",
    },
    { id: "my_events", label: "My Events", icon: Calendar, show: !isCoord },
    { id: "submit_content", label: "Submit Content", icon: Upload, show: true },
    {
      id: "events_console",
      label: "Events Console",
      icon: CalendarCheck,
      show: isStaff,
      badge: kpis.pending_events || 0,
      badgeColor: "bg-amber-500 text-white",
    },
    {
      id: "content_review",
      label: "Content & Backup",
      icon: Video,
      show: isStaff,
      badge: isCoord ? kpis.pending_coord_review || 0 : kpis.pending_head_review || 0,
      badgeColor: "bg-blue-600 text-white",
    },
    { id: "gemini", label: "Gemini Idea Studio", icon: Sparkles, show: true },
    { id: "roster", label: "Roster & Bench", icon: Users, show: isStaff },
    { id: "performance", label: isStaff ? "Performance Scores" : "My Performance", icon: Award, show: true },
    { id: "stipends", label: isStaff ? "Stipend Tracker" : "My Stipend", icon: Wallet, show: true },
    { id: "recruitment", label: "Recruitment", icon: UserPlus, show: isStaff },
    { id: "metrics", label: "Social Metrics & HQ", icon: BarChart3, show: isStaff },
    { id: "incidents", label: "Incidents Log", icon: AlertTriangle, show: isStaff },
    { id: "notices", label: "Notices", icon: Megaphone, show: true },
    { id: "settings", label: "Settings", icon: Settings, show: isCoord },
  ].filter((item) => item.show);

  const selectTab = (id) => {
    setActiveTab(id);
    setDrawerOpen(false);
    loadSummary();
  };

  const renderTab = () => {
    switch (activeTab) {
      case "overview":
        return (
          <OverviewTab
            user={user}
            summary={summary}
            settings={settings}
            onNavigate={selectTab}
          />
        );
      case "pin_resets":
        return <PinResetsTab notify={notify} onChanged={loadSummary} />;
      case "my_events":
        return <MyEventsTab user={user} notify={notify} onChanged={loadSummary} />;
      case "submit_content":
        return (
          <SubmitContentTab
            user={user}
            settings={settings}
            notify={notify}
            onChanged={loadSummary}
          />
        );
      case "events_console":
        return <EventsConsoleTab user={user} notify={notify} onChanged={loadSummary} />;
      case "content_review":
        return (
          <ContentReviewTab
            user={user}
            settings={settings}
            notify={notify}
            onChanged={loadSummary}
          />
        );
      case "gemini":
        return <GeminiStudioTab user={user} settings={settings} notify={notify} />;
      case "roster":
        return <RosterBenchTab user={user} notify={notify} onChanged={loadSummary} />;
      case "performance":
        return <PerformanceTab user={user} notify={notify} />;
      case "stipends":
        return <StipendTab user={user} settings={settings} notify={notify} onChanged={loadSummary} />;
      case "recruitment":
        return <RecruitmentTab user={user} notify={notify} onChanged={loadSummary} />;
      case "metrics":
        return <SocialMetricsTab user={user} notify={notify} />;
      case "incidents":
        return <IncidentsTab notify={notify} />;
      case "notices":
        return <AnnouncementsTab user={user} notify={notify} onChanged={loadSummary} />;
      case "settings":
        return (
          <SettingsTab
            settings={settings}
            notify={notify}
            onUpdated={loadSession}
          />
        );
      default:
        return (
          <OverviewTab
            user={user}
            summary={summary}
            settings={settings}
            onNavigate={selectTab}
          />
        );
    }
  };

  return (
    <div className="min-h-screen flex bg-ibs-canvas">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex w-64 flex-col bg-ibs-navy text-slate-200 shrink-0 sticky top-0 h-screen">
        <div className="px-5 py-4 border-b border-white/10 flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/10 text-ibs-gold border border-white/15">
            <Camera className="h-5 w-5" />
          </span>
          <div className="leading-tight min-w-0">
            <p className="text-xs font-bold text-white truncate">IBS Hyderabad</p>
            <p className="text-[11px] text-ibs-gold font-medium truncate">DAP Portal</p>
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-0.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => selectTab(item.id)}
                className={`w-full flex items-center justify-between gap-2 rounded-lg px-3 py-2 text-xs font-medium transition ${
                  active
                    ? "bg-white/15 text-white shadow-sm"
                    : "text-slate-300 hover:bg-white/10 hover:text-white"
                }`}
              >
                <span className="flex items-center gap-2.5 truncate">
                  <Icon className={`h-4 w-4 shrink-0 ${active ? "text-ibs-gold" : "text-slate-400"}`} />
                  <span className="truncate">{item.label}</span>
                </span>
                {item.badge > 0 && (
                  <span className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${item.badgeColor}`}>
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="border-t border-white/10 p-4 space-y-2.5">
          <div className="min-w-0">
            <p className="text-xs font-semibold text-white truncate">{user.fullName}</p>
            <p className="text-[11px] text-slate-400 font-mono truncate">{user.enrollmentNo}</p>
            <div className="mt-1">
              <StatusBadge value={user.role} label={user.role === "head" ? "DAP Head" : user.role} />
            </div>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 rounded-lg border border-white/20 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-white/10 transition"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-slate-900/50" onClick={() => setDrawerOpen(false)} />
          <aside className="relative w-72 max-w-[85vw] bg-ibs-navy text-slate-200 flex flex-col h-full shadow-2xl">
            <div className="px-4 py-3.5 border-b border-white/10 flex items-center justify-between">
              <span className="text-sm font-bold text-white">IBS Hyderabad — DAP</span>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="p-1 text-slate-300 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-0.5">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => selectTab(item.id)}
                    className={`w-full flex items-center justify-between rounded-lg px-3 py-2 text-xs font-medium ${
                      active ? "bg-white/15 text-white" : "text-slate-300"
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <Icon className="h-4 w-4" />
                      {item.label}
                    </span>
                    {item.badge > 0 && (
                      <span className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${item.badgeColor}`}>
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
            <div className="p-4 border-t border-white/10">
              <button
                type="button"
                onClick={handleLogout}
                className="w-full flex items-center justify-center gap-2 rounded-lg border border-white/20 px-3 py-2 text-xs font-medium text-white"
              >
                <LogOut className="h-4 w-4" /> Sign Out
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-20 flex items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="lg:hidden rounded-lg p-1.5 text-slate-600 hover:bg-slate-100"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <h1 className="text-sm sm:text-base font-bold text-ibs-navy truncate">
                {navItems.find((n) => n.id === activeTab)?.label || "Overview"}
              </h1>
              <p className="text-[11px] text-slate-500 truncate hidden sm:block">
                IBS Hyderabad — DAP Portal
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="hidden sm:inline text-xs text-slate-600">
              {user.fullName}
            </span>
            <StatusBadge value={user.role} label={user.role === "head" ? "DAP Head" : user.role} />
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 max-w-7xl w-full mx-auto">
          {renderTab()}
        </main>
      </div>

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
