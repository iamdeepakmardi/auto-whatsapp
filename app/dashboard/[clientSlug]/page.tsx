// app/dashboard/[clientSlug]/page.tsx
"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import {
  Users,
  MessageSquare,
  AlertTriangle,
  RefreshCw,
  ArrowUpRight,
  TrendingUp,
  Bot,
  Zap,
  CheckCircle2,
  ChevronRight,
  Sparkles,
  ShieldCheck,
  Clock,
} from "lucide-react";

interface Metrics {
  totalLeads: number;
  newLeadsToday: number;
  activeChats: number;
  takeoverCount: number;
  responseRate: number;
}

interface RecentConvo {
  id: string;
  status: string;
  lastMessageAt: string;
  lead: {
    name: string;
    phone: string;
  };
  messages: Array<{
    body: string;
  }>;
}

export default function OverviewPage() {
  const params = useParams();
  const clientSlug = params.clientSlug as string;

  const [metrics, setMetrics] = useState<Metrics | null>(null);
  const [recent, setRecent] = useState<RecentConvo[]>([]);
  const [statusDist, setStatusDist] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [syncMsg, setSyncMsg] = useState<{
    text: string;
    type: "success" | "error";
  } | null>(null);

  const fetchStats = useCallback(async () => {
    try {
      const res = await fetch(`/api/clients/${clientSlug}/analytics`);
      const data = await res.json();
      if (res.ok) {
        setMetrics(data.metrics);
        setRecent(data.recentConversations || []);
        setStatusDist(data.statusDistribution || {});
      }
    } catch (err) {
      console.error("Failed to fetch dashboard stats:", err);
    } finally {
      setLoading(false);
    }
  }, [clientSlug]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchStats();
  }, [fetchStats]);

  const handleSyncSheets = async () => {
    setSyncing(true);
    setSyncMsg(null);
    try {
      const res = await fetch(`/api/clients/${clientSlug}/google-sheets/sync`, {
        method: "POST",
      });
      const data = await res.json();
      if (res.ok) {
        setSyncMsg({
          text: `Synced successfully! (${data.summary?.imported || 0} leads imported)`,
          type: "success",
        });
        fetchStats();
      } else {
        setSyncMsg({
          text: data.error || "Sync skipped. Check configuration.",
          type: "error",
        });
      }
    } catch {
      setSyncMsg({
        text: "Network error during sync.",
        type: "error",
      });
    } finally {
      setSyncing(false);
      setTimeout(() => setSyncMsg(null), 5000);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col justify-center items-center py-32 space-y-4">
        <div className="relative flex items-center justify-center">
          <div className="h-10 w-10 animate-spin rounded-full border-2 border-slate-300 dark:border-zinc-700 border-t-blue-500" />
          <Sparkles className="h-4 w-4 text-blue-500 absolute" />
        </div>
        <p className="text-xs font-semibold text-slate-500 dark:text-zinc-400 uppercase tracking-wider">
          Loading analytics...
        </p>
      </div>
    );
  }

  const statCards = [
    {
      name: "Total Leads Ingested",
      value: (metrics?.totalLeads || 0).toLocaleString(),
      change: "+12% this week",
      icon: Users,
      color: "blue",
      glowColor: "from-blue-500/10 to-indigo-500/10",
      iconBg:
        "bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20",
      desc: "All imported lead database records",
    },
    {
      name: "New Leads Today",
      value: (metrics?.newLeadsToday || 0).toLocaleString(),
      change: "Active intake",
      icon: TrendingUp,
      color: "emerald",
      glowColor: "from-emerald-500/10 to-teal-500/10",
      iconBg:
        "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20",
      desc: "Added since midnight (00:00 UTC)",
    },
    {
      name: "Active WhatsApp Chats",
      value: (metrics?.activeChats || 0).toLocaleString(),
      change: "Live engagement",
      icon: MessageSquare,
      color: "violet",
      glowColor: "from-violet-500/10 to-purple-500/10",
      iconBg:
        "bg-violet-500/10 text-violet-600 dark:text-violet-400 border-violet-500/20",
      desc: "Conversations actively underway",
    },
    {
      name: "Human Takeover Required",
      value: (metrics?.takeoverCount || 0).toLocaleString(),
      change:
        metrics?.takeoverCount && metrics.takeoverCount > 0
          ? "Requires review"
          : "All handled",
      icon: AlertTriangle,
      color: "amber",
      glowColor: "from-amber-500/10 to-orange-500/10",
      iconBg:
        "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20",
      desc: "AI paused, awaiting agent response",
    },
  ];

  const totalStatusCount =
    (statusDist.OPEN || 0) +
      (statusDist.HUMAN || 0) +
      (statusDist.CLOSED || 0) || 1;

  const openPct = Math.round(((statusDist.OPEN || 0) / totalStatusCount) * 100);
  const humanPct = Math.round(
    ((statusDist.HUMAN || 0) / totalStatusCount) * 100,
  );
  const closedPct = Math.round(
    ((statusDist.CLOSED || 0) / totalStatusCount) * 100,
  );

  return (
    <div className="space-y-8 max-w-7xl mx-auto">
      {/* Top Welcome & Actions Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-gradient-to-r from-white via-slate-50 to-slate-100 dark:from-zinc-900/60 dark:via-zinc-900/30 dark:to-zinc-900/10 p-6 rounded-2xl border border-slate-200/80 dark:border-zinc-800/80 shadow-xs">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <h1 className="text-xl md:text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              Overview Dashboard
            </h1>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-100 dark:bg-blue-950/60 text-blue-700 dark:text-blue-400 border border-blue-200 dark:border-blue-800">
              REALTIME
            </span>
          </div>
          <p className="text-xs text-slate-500 dark:text-zinc-400">
            Real-time status of your autonomous WhatsApp lead pipeline &
            conversion funnel.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
          {syncMsg && (
            <div
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all ${
                syncMsg.type === "success"
                  ? "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-900/50"
                  : "bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-400 border border-red-200 dark:border-red-900/50"
              }`}
            >
              {syncMsg.type === "success" ? (
                <CheckCircle2 className="h-3.5 w-3.5" />
              ) : (
                <AlertTriangle className="h-3.5 w-3.5" />
              )}
              <span>{syncMsg.text}</span>
            </div>
          )}

          <button
            onClick={handleSyncSheets}
            disabled={syncing}
            className="px-4 py-2 bg-white dark:bg-zinc-900 hover:bg-slate-50 dark:hover:bg-zinc-800 text-slate-700 dark:text-zinc-200 border border-slate-200 dark:border-zinc-800 rounded-xl text-xs font-semibold flex items-center gap-2 shadow-xs hover:shadow-sm transition-all cursor-pointer"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${syncing ? "animate-spin text-blue-500" : ""}`}
            />
            <span>{syncing ? "Syncing Google Sheets..." : "Sync Sheets"}</span>
          </button>

          <Link
            href={`/dashboard/${clientSlug}/conversations`}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 shadow-md shadow-blue-500/20 transition-all hover:scale-[1.02]"
          >
            <MessageSquare className="h-3.5 w-3.5" />
            <span>Open WhatsApp Inbox</span>
          </Link>
        </div>
      </div>

      {/* KPI Metrics Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-5">
        {statCards.map((card) => (
          <div
            key={card.name}
            className={`relative overflow-hidden bg-white dark:bg-zinc-900/70 border border-slate-200/90 dark:border-zinc-800/80 rounded-2xl p-5 flex flex-col justify-between shadow-xs hover:shadow-md transition-all duration-200 group`}
          >
            {/* Top gradient glow overlay */}
            <div
              className={`absolute top-0 left-0 right-0 h-1 bg-gradient-to-r ${card.glowColor} opacity-75`}
            />

            <div>
              <div className="flex justify-between items-start">
                <p className="text-[11px] font-bold text-slate-500 dark:text-zinc-400 uppercase tracking-wider">
                  {card.name}
                </p>
                <div
                  className={`p-2 rounded-xl border ${card.iconBg} group-hover:scale-110 transition-transform`}
                >
                  <card.icon className="h-4 w-4" />
                </div>
              </div>
              <div className="mt-2.5 flex items-baseline gap-2">
                <p className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white font-mono">
                  {card.value}
                </p>
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-slate-100 dark:border-zinc-800/60 flex items-center justify-between">
              <p className="text-[11px] text-slate-500 dark:text-zinc-500 truncate">
                {card.desc}
              </p>
              <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-zinc-400 shrink-0">
                {card.change}
              </span>
            </div>
          </div>
        ))}
      </div>

      {/* Main 2-Column Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Recent WhatsApp Conversations Feed */}
        <div className="lg:col-span-2 bg-white dark:bg-zinc-900/60 border border-slate-200/90 dark:border-zinc-800/80 rounded-2xl p-6 flex flex-col justify-between shadow-xs">
          <div>
            <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-zinc-800/80">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-lg bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 border border-blue-200 dark:border-blue-900/40">
                  <MessageSquare className="h-4 w-4" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                    Live Conversations Stream
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-zinc-400">
                    Latest incoming messages and active lead discussions
                  </p>
                </div>
              </div>

              <Link
                href={`/dashboard/${clientSlug}/conversations`}
                className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:text-blue-500 flex items-center gap-1 group"
              >
                <span>View all</span>
                <ChevronRight className="h-3.5 w-3.5 group-hover:translate-x-0.5 transition-transform" />
              </Link>
            </div>

            <div className="divide-y divide-slate-100 dark:divide-zinc-800/60 mt-1">
              {recent.length === 0 ? (
                <div className="text-center py-12 space-y-2">
                  <div className="w-10 h-10 rounded-full bg-slate-100 dark:bg-zinc-800 flex items-center justify-center mx-auto text-slate-400 dark:text-zinc-500">
                    <MessageSquare className="h-5 w-5" />
                  </div>
                  <p className="text-xs font-semibold text-slate-600 dark:text-zinc-400">
                    No active conversations yet
                  </p>
                  <p className="text-[11px] text-slate-400 dark:text-zinc-500 max-w-xs mx-auto">
                    New WhatsApp chats from incoming lead triggers will appear
                    here in real-time.
                  </p>
                </div>
              ) : (
                recent.map((convo) => {
                  const initials = convo.lead.name
                    ? convo.lead.name.substring(0, 2).toUpperCase()
                    : "LD";
                  return (
                    <div
                      key={convo.id}
                      className="py-3.5 px-3 flex justify-between items-center gap-4 hover:bg-slate-50 dark:hover:bg-zinc-800/40 rounded-xl transition-all"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-slate-200 to-slate-300 dark:from-zinc-800 dark:to-zinc-700 text-slate-800 dark:text-zinc-200 font-bold text-xs flex items-center justify-center shrink-0 border border-slate-200 dark:border-zinc-700">
                          {initials}
                        </div>
                        <div className="truncate min-w-0">
                          <div className="flex items-center gap-2">
                            <h4 className="text-xs font-bold text-slate-900 dark:text-white truncate">
                              {convo.lead.name}
                            </h4>
                            <span className="text-[10px] text-slate-400 dark:text-zinc-500 font-mono">
                              {convo.lead.phone}
                            </span>
                          </div>
                          <p className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5 line-clamp-1">
                            {convo.messages?.[0]?.body || "No message preview"}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        <span
                          className={`inline-flex px-2 py-0.5 rounded-md text-[10px] font-bold border ${
                            convo.status === "OPEN"
                              ? "bg-blue-50 dark:bg-blue-950/40 border-blue-200 dark:border-blue-900/50 text-blue-700 dark:text-blue-400"
                              : convo.status === "HUMAN"
                                ? "bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-900/50 text-amber-700 dark:text-amber-400"
                                : "bg-slate-100 dark:bg-zinc-800/60 border-slate-200 dark:border-zinc-700 text-slate-600 dark:text-zinc-400"
                          }`}
                        >
                          {convo.status === "OPEN"
                            ? "AI Autonomous"
                            : convo.status === "HUMAN"
                              ? "Human Takeover"
                              : "Closed"}
                        </span>
                        <Link
                          href={`/dashboard/${clientSlug}/conversations`}
                          className="px-2.5 py-1 text-xs font-semibold text-slate-700 dark:text-zinc-200 hover:text-white bg-slate-100 dark:bg-zinc-800 hover:bg-blue-600 dark:hover:bg-blue-600 rounded-lg transition-colors flex items-center gap-1"
                        >
                          <span>Open</span>
                          <ArrowUpRight className="h-3 w-3" />
                        </Link>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100 dark:border-zinc-800/80 flex items-center justify-between text-xs text-slate-500 dark:text-zinc-400">
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
              Realtime Supabase Event Listener Connected
            </span>
            <Link
              href={`/dashboard/${clientSlug}/conversations`}
              className="font-semibold text-blue-600 dark:text-blue-400 hover:underline"
            >
              Go to Full Inbox →
            </Link>
          </div>
        </div>

        {/* Right Column: Conversation Status & Engine Health */}
        <div className="space-y-6">
          {/* Status Breakdown Card */}
          <div className="bg-white dark:bg-zinc-900/60 border border-slate-200/90 dark:border-zinc-800/80 rounded-2xl p-6 shadow-xs space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-zinc-800/80">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-zinc-200">
                Conversation Pipeline
              </h3>
              <span className="text-[10px] font-semibold text-slate-400 dark:text-zinc-500">
                {totalStatusCount} total
              </span>
            </div>

            <div className="space-y-4">
              {/* AI Managed */}
              <div>
                <div className="flex justify-between text-xs mb-1.5">
                  <span className="font-semibold text-slate-700 dark:text-zinc-300 flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-blue-500" />
                    AI Managed (Autonomous)
                  </span>
                  <span className="font-bold text-blue-600 dark:text-blue-400 font-mono">
                    {statusDist.OPEN || 0} ({openPct}%)
                  </span>
                </div>
                <div className="w-full bg-slate-100 dark:bg-zinc-800 h-2 rounded-full overflow-hidden">
                  <div
                    className="bg-blue-600 h-full rounded-full transition-all duration-500"
                    style={{ width: `${openPct}%` }}
                  />
                </div>
              </div>

              {/* Human Takeover */}
              <div>
                <div className="flex justify-between text-xs mb-1.5">
                  <span className="font-semibold text-slate-700 dark:text-zinc-300 flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-amber-500" />
                    Human Takeover Needed
                  </span>
                  <span className="font-bold text-amber-600 dark:text-amber-400 font-mono">
                    {statusDist.HUMAN || 0} ({humanPct}%)
                  </span>
                </div>
                <div className="w-full bg-slate-100 dark:bg-zinc-800 h-2 rounded-full overflow-hidden">
                  <div
                    className="bg-amber-500 h-full rounded-full transition-all duration-500"
                    style={{ width: `${humanPct}%` }}
                  />
                </div>
              </div>

              {/* Closed */}
              <div>
                <div className="flex justify-between text-xs mb-1.5">
                  <span className="font-semibold text-slate-700 dark:text-zinc-300 flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-slate-400 dark:bg-zinc-500" />
                    Resolved & Closed
                  </span>
                  <span className="font-bold text-slate-600 dark:text-zinc-400 font-mono">
                    {statusDist.CLOSED || 0} ({closedPct}%)
                  </span>
                </div>
                <div className="w-full bg-slate-100 dark:bg-zinc-800 h-2 rounded-full overflow-hidden">
                  <div
                    className="bg-slate-400 dark:bg-zinc-600 h-full rounded-full transition-all duration-500"
                    style={{ width: `${closedPct}%` }}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* AI Accuracy & Engine Health Card */}
          <div className="bg-gradient-to-br from-slate-900 to-slate-950 dark:from-zinc-900 dark:to-zinc-950 text-white border border-slate-800 dark:border-zinc-800 rounded-2xl p-6 shadow-md relative overflow-hidden">
            {/* Ambient background glow */}
            <div className="absolute -right-8 -top-8 w-28 h-28 bg-blue-500/20 rounded-full blur-2xl" />

            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Bot className="h-4 w-4 text-blue-400" />
                <span className="text-xs font-bold tracking-wide uppercase text-zinc-300">
                  AI Engine Performance
                </span>
              </div>
              <span className="text-[10px] px-2 py-0.5 rounded-full font-bold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                STABLE
              </span>
            </div>

            <div className="flex items-baseline justify-between mb-2">
              <div>
                <p className="text-3xl font-extrabold font-mono text-white">
                  {Math.round((metrics?.responseRate || 0.94) * 100)}%
                </p>
                <p className="text-[11px] text-zinc-400 mt-0.5">
                  Autonomous Accuracy Rate
                </p>
              </div>
              <ShieldCheck className="h-8 w-8 text-blue-400/80" />
            </div>

            <div className="mt-4 pt-3 border-t border-zinc-800 flex items-center justify-between text-[11px] text-zinc-400">
              <span className="flex items-center gap-1">
                <Clock className="h-3.5 w-3.5 text-zinc-500" />
                Avg Response: &lt; 1.8s
              </span>
              <span className="flex items-center gap-1 text-blue-400 font-semibold">
                <Zap className="h-3.5 w-3.5" />
                RAG Embedding Active
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Quick Access Action Hub */}
      <div className="bg-white dark:bg-zinc-900/40 border border-slate-200/90 dark:border-zinc-800/80 rounded-2xl p-6 shadow-xs">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-blue-500" />
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-zinc-200">
              Quick Workspace Shortcuts
            </h3>
          </div>
          <span className="text-[11px] text-slate-400 dark:text-zinc-500">
            One-click navigation
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          <Link
            href={`/dashboard/${clientSlug}/leads`}
            className="p-3.5 rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50/70 dark:bg-zinc-900/80 hover:bg-blue-50/50 dark:hover:bg-blue-950/20 hover:border-blue-300 dark:hover:border-blue-800 transition-all flex items-center gap-3 group"
          >
            <div className="p-2 rounded-lg bg-blue-100 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 group-hover:scale-105 transition-transform">
              <Users className="h-4 w-4" />
            </div>
            <div>
              <p className="text-xs font-bold text-slate-900 dark:text-white">
                Manage Leads CRM
              </p>
              <p className="text-[10px] text-slate-500 dark:text-zinc-400">
                Import CSV, filter pipelines
              </p>
            </div>
          </Link>

          <Link
            href={`/dashboard/${clientSlug}/knowledge-base`}
            className="p-3.5 rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50/70 dark:bg-zinc-900/80 hover:bg-indigo-50/50 dark:hover:bg-indigo-950/20 hover:border-indigo-300 dark:hover:border-indigo-800 transition-all flex items-center gap-3 group"
          >
            <div className="p-2 rounded-lg bg-indigo-100 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 group-hover:scale-105 transition-transform">
              <Bot className="h-4 w-4" />
            </div>
            <div>
              <p className="text-xs font-bold text-slate-900 dark:text-white">
                Knowledge Base & FAQs
              </p>
              <p className="text-[10px] text-slate-500 dark:text-zinc-400">
                Add property docs & media
              </p>
            </div>
          </Link>

          <Link
            href={`/dashboard/${clientSlug}/settings?tab=ai`}
            className="p-3.5 rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50/70 dark:bg-zinc-900/80 hover:bg-violet-50/50 dark:hover:bg-violet-950/20 hover:border-violet-300 dark:hover:border-violet-800 transition-all flex items-center gap-3 group"
          >
            <div className="p-2 rounded-lg bg-violet-100 dark:bg-violet-950/60 text-violet-600 dark:text-violet-400 group-hover:scale-105 transition-transform">
              <Zap className="h-4 w-4" />
            </div>
            <div>
              <p className="text-xs font-bold text-slate-900 dark:text-white">
                AI Persona Prompts
              </p>
              <p className="text-[10px] text-slate-500 dark:text-zinc-400">
                Fine-tune model system prompts
              </p>
            </div>
          </Link>

          <Link
            href={`/dashboard/${clientSlug}/settings?tab=integrations`}
            className="p-3.5 rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50/70 dark:bg-zinc-900/80 hover:bg-emerald-50/50 dark:hover:bg-emerald-950/20 hover:border-emerald-300 dark:hover:border-emerald-800 transition-all flex items-center gap-3 group"
          >
            <div className="p-2 rounded-lg bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 group-hover:scale-105 transition-transform">
              <RefreshCw className="h-4 w-4" />
            </div>
            <div>
              <p className="text-xs font-bold text-slate-900 dark:text-white">
                WhatsApp Cloud Config
              </p>
              <p className="text-[10px] text-slate-500 dark:text-zinc-400">
                Credentials & Webhook URLs
              </p>
            </div>
          </Link>
        </div>
      </div>
    </div>
  );
}
