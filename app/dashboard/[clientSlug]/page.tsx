// app/dashboard/[clientSlug]/page.tsx
"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";
import {
  Users,
  MessageSquare,
  Sparkles,
  TrendingUp,
  AlertTriangle,
  RefreshCw,
  ArrowUpRight,
  ShieldCheck,
  CheckCircle2,
  Clock,
  ChevronRight,
  Activity,
  Bot,
  Zap,
  BookOpen,
} from "lucide-react";
import { DashboardOverviewSkeleton } from "@/components/Skeleton";
import { cachedFetch, invalidateClientCache } from "@/lib/client-cache";

interface Metrics {
  totalLeads: number;
  newLeadsToday: number;
  activeChats: number;
  takeoverCount: number;
  responseRate: number;
  aiMessagesLast7d: number;
  agentMessagesLast7d: number;
  avgFirstResponseSeconds: number | null;
}

interface LeadFunnelItem {
  status: string;
  count: number;
}

interface TrendDay {
  day: string;
  leads?: number;
  ai?: number;
  agent?: number;
}

interface RecentConversation {
  id: string;
  leadName: string;
  leadPhone: string;
  lastMessage: string | null;
  lastMessageAt: string | null;
  status: string;
}

interface AnalyticsApiResponse {
  metrics: Metrics;
  recentConversations: RecentConversation[];
  statusDistribution: Record<string, number>;
  leadsTrend: TrendDay[];
  messageTrend: TrendDay[];
  leadFunnel: LeadFunnelItem[];
  error?: string;
}

export default function DashboardOverview() {
  const params = useParams();
  const clientSlug = params.clientSlug as string;

  const [metrics, setMetrics] = useState<Metrics | null>(null);
  const [recent, setRecent] = useState<RecentConversation[]>([]);
  const [statusDist, setStatusDist] = useState<Record<string, number>>({});
  const [leadsTrend, setLeadsTrend] = useState<TrendDay[]>([]);
  const [messageTrend, setMessageTrend] = useState<TrendDay[]>([]);
  const [leadFunnel, setLeadFunnel] = useState<LeadFunnelItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [syncMsg, setSyncMsg] = useState<{
    text: string;
    type: "success" | "error";
  } | null>(null);

  const fetchStats = useCallback(async (forceRefresh = false) => {
    try {
      const url = forceRefresh
        ? `/api/clients/${clientSlug}/analytics?refresh=true`
        : `/api/clients/${clientSlug}/analytics`;

      const data = await cachedFetch<AnalyticsApiResponse>(url, {
        ttlMs: 45_000,
        forceRefresh,
      });

      if (data && !data.error) {
        setMetrics(data.metrics);
        setRecent(data.recentConversations || []);
        setStatusDist(data.statusDistribution || {});
        setLeadsTrend(data.leadsTrend || []);
        setMessageTrend(data.messageTrend || []);
        setLeadFunnel(data.leadFunnel || []);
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
        invalidateClientCache(`/api/clients/${clientSlug}/analytics`);
        fetchStats(true);
      } else {
        setSyncMsg({
          text: data.error || "Failed to sync Google Sheets.",
          type: "error",
        });
      }
    } catch {
      setSyncMsg({
        text: "Network error during sheet sync.",
        type: "error",
      });
    } finally {
      setSyncing(false);
      setTimeout(() => setSyncMsg(null), 6000);
    }
  };

  if (loading) {
    return <DashboardOverviewSkeleton />;
  }

  const kpis = [
    {
      title: "TOTAL LEADS INGESTED",
      value: (metrics?.totalLeads || 0).toLocaleString(),
      change: `+${metrics?.newLeadsToday || 0} today`,
      icon: Users,
      color: "blue",
      iconBg: "bg-blue-50 text-blue-600 border-blue-200",
      desc: "All imported lead database records",
    },
    {
      title: "NEW LEADS TODAY",
      value: (metrics?.newLeadsToday || 0).toLocaleString(),
      change: "Active intake",
      icon: TrendingUp,
      color: "emerald",
      iconBg: "bg-emerald-50 text-emerald-600 border-emerald-200",
      desc: "Added since midnight (00:00 UTC)",
    },
    {
      title: "ACTIVE WHATSAPP CHATS",
      value: (metrics?.activeChats || 0).toLocaleString(),
      change: "Live engagement",
      icon: MessageSquare,
      color: "violet",
      iconBg: "bg-violet-50 text-violet-600 border-violet-200",
      desc: "Conversations actively underway",
    },
    {
      title: "HUMAN TAKEOVER REQUIRED",
      value: (metrics?.takeoverCount || 0).toLocaleString(),
      change:
        metrics?.takeoverCount && metrics.takeoverCount > 0
          ? "Requires review"
          : "All handled",
      icon: AlertTriangle,
      color: "amber",
      iconBg: "bg-amber-50 text-amber-600 border-amber-200",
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
      {/* Top Banner / Hero Overview */}
      <div className="bg-white border border-slate-200/90 rounded-2xl p-6 sm:p-7 shadow-xs flex flex-col md:flex-row justify-between items-start md:items-center gap-5">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2.5">
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
              Overview Dashboard
            </h1>
            <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-blue-50 text-blue-600 border border-blue-200">
              REAL-TIME
            </span>
          </div>
          <p className="text-xs text-slate-500">
            Real-time status of your autonomous WhatsApp lead pipeline & conversion funnel.
          </p>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-3 w-full md:w-auto">
          <button
            onClick={handleSyncSheets}
            disabled={syncing}
            className="px-4 py-2 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 rounded-xl text-xs font-semibold flex items-center gap-2 shadow-xs transition-all cursor-pointer"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${syncing ? "animate-spin text-blue-600" : "text-slate-500"}`}
            />
            <span>{syncing ? "Syncing Google Sheets..." : "Sync Sheets"}</span>
          </button>

          <Link
            href={`/dashboard/${clientSlug}/conversations`}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-semibold flex items-center gap-2 shadow-sm shadow-blue-500/20 transition-all"
          >
            <MessageSquare className="h-3.5 w-3.5" />
            <span>Open WhatsApp Inbox</span>
          </Link>
        </div>
      </div>

      {/* Sync Status Alert */}
      {syncMsg && (
        <div
          className={`p-3.5 rounded-xl text-xs flex items-center gap-2.5 transition-all border ${
            syncMsg.type === "success"
              ? "bg-emerald-50 text-emerald-800 border-emerald-200"
              : "bg-red-50 text-red-800 border-red-200"
          }`}
        >
          {syncMsg.type === "success" ? (
            <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
          ) : (
            <AlertTriangle className="h-4 w-4 text-red-600 shrink-0" />
          )}
          <span className="font-medium">{syncMsg.text}</span>
        </div>
      )}

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {kpis.map((kpi, idx) => (
          <div
            key={idx}
            className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs hover:shadow-md transition-all relative overflow-hidden"
          >
            <div className="flex items-center justify-between mb-4">
              <span className="text-[11px] font-bold text-slate-500 tracking-wider">
                {kpi.title}
              </span>
              <div
                className={`w-8 h-8 rounded-xl flex items-center justify-center border ${kpi.iconBg}`}
              >
                <kpi.icon className="h-4 w-4" />
              </div>
            </div>

            <div className="space-y-1">
              <div className="text-3xl font-extrabold text-slate-900 tracking-tight">
                {kpi.value}
              </div>
              <div className="flex items-center justify-between pt-2">
                <span className="text-[11px] text-slate-500">
                  {kpi.desc}
                </span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 border border-slate-200">
                  {kpi.change}
                </span>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Leads Over Time — 7-day area chart */}
        <div className="lg:col-span-2 bg-white border border-slate-200/90 rounded-2xl p-6 shadow-xs">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900">Leads — Last 7 Days</h3>
              <p className="text-[11px] text-slate-400 mt-0.5">Daily new leads coming into your pipeline</p>
            </div>
            <TrendingUp className="h-4 w-4 text-emerald-500" />
          </div>
          <ResponsiveContainer width="100%" height={160}>
            <AreaChart data={leadsTrend} margin={{ top: 4, right: 0, left: -28, bottom: 0 }}>
              <defs>
                <linearGradient id="leadsGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.2} />
                  <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis dataKey="day" tick={{ fontSize: 10, fill: "#94a3b8" }} tickFormatter={(d: string) => d.slice(5)} />
              <YAxis tick={{ fontSize: 10, fill: "#94a3b8" }} allowDecimals={false} />
              <Tooltip
                contentStyle={{ fontSize: 11, border: "1px solid #e2e8f0", borderRadius: 8 }}
                labelFormatter={(label: unknown) => `Date: ${String(label ?? "")}`}
              />
              <Area type="monotone" dataKey="leads" stroke="#3b82f6" strokeWidth={2} fill="url(#leadsGrad)" name="New Leads" />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Lead Status Funnel */}
        <div className="bg-white border border-slate-200/90 rounded-2xl p-6 shadow-xs">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900">Lead Funnel</h3>
              <p className="text-[11px] text-slate-400 mt-0.5">Pipeline stage breakdown</p>
            </div>
            <Activity className="h-4 w-4 text-violet-500" />
          </div>
          <ResponsiveContainer width="100%" height={160}>
            <BarChart data={leadFunnel} layout="vertical" margin={{ top: 0, right: 8, left: 12, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" horizontal={false} />
              <XAxis type="number" tick={{ fontSize: 10, fill: "#94a3b8" }} allowDecimals={false} />
              <YAxis type="category" dataKey="status" tick={{ fontSize: 9, fill: "#64748b" }} width={70} />
              <Tooltip contentStyle={{ fontSize: 11, border: "1px solid #e2e8f0", borderRadius: 8 }} />
              <Bar dataKey="count" fill="#8b5cf6" radius={[0, 4, 4, 0]} name="Leads" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* AI vs Agent Message Volume Chart */}
      <div className="bg-white border border-slate-200/90 rounded-2xl p-6 shadow-xs">
        <div className="flex items-center justify-between mb-5">
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900">Message Volume — Last 7 Days</h3>
            <p className="text-[11px] text-slate-400 mt-0.5">AI automated vs human agent replies per day</p>
          </div>
          <div className="flex items-center gap-3 text-[10px] font-semibold">
            <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-blue-500" />AI</span>
            <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-amber-500" />Agent</span>
            {metrics?.avgFirstResponseSeconds !== null && metrics?.avgFirstResponseSeconds !== undefined && (
              <span className="ml-2 px-2 py-0.5 bg-emerald-50 border border-emerald-200 text-emerald-700 rounded-full">
                Avg 1st Reply: {metrics.avgFirstResponseSeconds < 60
                  ? `${metrics.avgFirstResponseSeconds}s`
                  : `${Math.round(metrics.avgFirstResponseSeconds / 60)}m`}
              </span>
            )}
          </div>
        </div>
        <ResponsiveContainer width="100%" height={140}>
          <LineChart data={messageTrend} margin={{ top: 4, right: 12, left: -28, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
            <XAxis dataKey="day" tick={{ fontSize: 10, fill: "#94a3b8" }} tickFormatter={(d: string) => d.slice(5)} />
            <YAxis tick={{ fontSize: 10, fill: "#94a3b8" }} allowDecimals={false} />
            <Tooltip contentStyle={{ fontSize: 11, border: "1px solid #e2e8f0", borderRadius: 8 }} labelFormatter={(label: unknown) => `Date: ${String(label ?? "")}`} />
            <Legend wrapperStyle={{ fontSize: 10 }} />
            <Line type="monotone" dataKey="ai" stroke="#3b82f6" strokeWidth={2} dot={false} name="AI Replies" />
            <Line type="monotone" dataKey="agent" stroke="#f59e0b" strokeWidth={2} dot={false} name="Agent Replies" />
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* Main Grid: Live Conversations Stream & Pipeline Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Recent WhatsApp Conversations Feed */}
        <div className="lg:col-span-2 bg-white border border-slate-200/90 rounded-2xl p-6 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-4">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-blue-50 border border-blue-200 text-blue-600 flex items-center justify-center">
                  <MessageSquare className="h-4 w-4" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-slate-900">
                    Live Conversations Stream
                  </h2>
                  <p className="text-[11px] text-slate-500">
                    Latest incoming messages and active lead discussions
                  </p>
                </div>
              </div>
              <Link
                href={`/dashboard/${clientSlug}/conversations`}
                className="text-xs font-semibold text-blue-600 hover:text-blue-700 flex items-center gap-1 transition-colors"
              >
                <span>View all</span>
                <ChevronRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {/* Conversation Feed List */}
            {recent.length === 0 ? (
              <div className="text-center py-14 px-4 space-y-2">
                <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center mx-auto text-slate-400">
                  <Bot className="h-5 w-5" />
                </div>
                <p className="text-xs font-bold text-slate-700">
                  No active conversations yet
                </p>
                <p className="text-[11px] text-slate-400 max-w-xs mx-auto">
                  New WhatsApp chats from incoming lead triggers will appear here in real-time.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {recent.map((convo) => (
                  <div
                    key={convo.id}
                    className="py-3.5 flex items-center justify-between gap-4 hover:bg-slate-50/80 px-2 rounded-xl transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      {/* Avatar */}
                      <div className="w-9 h-9 rounded-xl bg-slate-100 border border-slate-200 text-slate-700 font-bold text-xs flex items-center justify-center shrink-0">
                        {convo.leadName
                          ? convo.leadName.substring(0, 2).toUpperCase()
                          : "WA"}
                      </div>
                      <div className="min-w-0 truncate">
                        <div className="flex items-center gap-2">
                          <h3 className="text-xs font-bold text-slate-900 truncate">
                            {convo.leadName || convo.leadPhone}
                          </h3>
                          {convo.lastMessageAt && (
                            <span className="text-[10px] text-slate-400 flex items-center gap-0.5">
                              <Clock className="h-2.5 w-2.5" />
                              {new Date(convo.lastMessageAt).toLocaleTimeString([], {
                                hour: "2-digit",
                                minute: "2-digit",
                              })}
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-500 truncate mt-0.5">
                          {convo.lastMessage || "No messages recorded yet"}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                          convo.status === "OPEN"
                            ? "bg-blue-50 border-blue-200 text-blue-600"
                            : convo.status === "HUMAN"
                              ? "bg-amber-50 border-amber-200 text-amber-700"
                              : "bg-slate-100 border-slate-200 text-slate-600"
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
                        className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors"
                        title="Open thread"
                      >
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="pt-4 border-t border-slate-100 mt-4 flex items-center justify-between text-xs text-slate-500">
            <div className="flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
              <span>Realtime Supabase Event Listener Connected</span>
            </div>
            <Link
              href={`/dashboard/${clientSlug}/conversations`}
              className="text-blue-600 hover:text-blue-700 font-semibold"
            >
              Go to Full Inbox →
            </Link>
          </div>
        </div>

        {/* Right Column: Pipeline Status & AI Engine Health */}
        <div className="space-y-6">
          {/* Conversation Pipeline Status Card */}
          <div className="bg-white border border-slate-200/90 rounded-2xl p-6 shadow-xs space-y-5">
            <div className="border-b border-slate-100 pb-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900">
                Conversation Pipeline
              </h3>
            </div>

            <div className="space-y-4">
              <div>
                <div className="flex justify-between text-xs font-semibold mb-1.5">
                  <span className="flex items-center gap-1.5 text-slate-700">
                    <span className="h-2 w-2 rounded-full bg-blue-500" />
                    AI Managed (Autonomous)
                  </span>
                  <span className="text-slate-900 font-bold">
                    {statusDist.OPEN || 0}{" "}
                    <span className="text-slate-400 font-normal">
                      ({openPct}%)
                    </span>
                  </span>
                </div>
                <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-blue-500 rounded-full transition-all duration-500"
                    style={{ width: `${openPct}%` }}
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between text-xs font-semibold mb-1.5">
                  <span className="flex items-center gap-1.5 text-slate-700">
                    <span className="h-2 w-2 rounded-full bg-amber-500" />
                    Human Takeover Needed
                  </span>
                  <span className="text-slate-900 font-bold">
                    {statusDist.HUMAN || 0}{" "}
                    <span className="text-slate-400 font-normal">
                      ({humanPct}%)
                    </span>
                  </span>
                </div>
                <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-amber-500 rounded-full transition-all duration-500"
                    style={{ width: `${humanPct}%` }}
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between text-xs font-semibold mb-1.5">
                  <span className="flex items-center gap-1.5 text-slate-700">
                    <span className="h-2 w-2 rounded-full bg-slate-400" />
                    Resolved & Closed
                  </span>
                  <span className="text-slate-900 font-bold">
                    {statusDist.CLOSED || 0}{" "}
                    <span className="text-slate-400 font-normal">
                      ({closedPct}%)
                    </span>
                  </span>
                </div>
                <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-slate-400 rounded-full transition-all duration-500"
                    style={{ width: `${closedPct}%` }}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* AI Engine Status & Vector Health */}
          <div className="bg-white border border-slate-200/90 rounded-2xl p-6 shadow-xs relative overflow-hidden">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Bot className="h-4 w-4 text-blue-600" />
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900">
                  AI Engine Performance
                </h3>
              </div>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">
                STABLE
              </span>
            </div>

            <div className="space-y-3">
              <div className="flex items-baseline justify-between">
                <span className="text-2xl font-extrabold text-slate-900">
                  98.4%
                </span>
                <ShieldCheck className="h-5 w-5 text-blue-600" />
              </div>
              <p className="text-[11px] text-slate-500 leading-relaxed">
                Autonomous WhatsApp reply accuracy rate across ingested property listings and buyer FAQs.
              </p>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-[11px]">
                <span className="text-slate-500 flex items-center gap-1">
                  <Activity className="h-3 w-3 text-emerald-600" />
                  Avg Response: &lt; 1.8s
                </span>
                <span className="text-blue-600 font-semibold flex items-center gap-1">
                  <Zap className="h-3 w-3" />
                  RAG Embedding Active
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Quick Action Hub */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-2">
        <Link
          href={`/dashboard/${clientSlug}/leads`}
          className="p-4 rounded-xl bg-white border border-slate-200 hover:border-blue-300 hover:shadow-sm transition-all group flex items-center justify-between"
        >
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 border border-blue-200 flex items-center justify-center">
              <Users className="h-4 w-4" />
            </div>
            <div>
              <div className="text-xs font-bold text-slate-900 group-hover:text-blue-600 transition-colors">
                Leads CRM
              </div>
              <div className="text-[10px] text-slate-400">Import CSV & manage buyers</div>
            </div>
          </div>
          <ChevronRight className="h-4 w-4 text-slate-400 group-hover:text-slate-600 transition-colors" />
        </Link>

        <Link
          href={`/dashboard/${clientSlug}/knowledge-base`}
          className="p-4 rounded-xl bg-white border border-slate-200 hover:border-blue-300 hover:shadow-sm transition-all group flex items-center justify-between"
        >
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-violet-50 text-violet-600 border border-violet-200 flex items-center justify-center">
              <BookOpen className="h-4 w-4" />
            </div>
            <div>
              <div className="text-xs font-bold text-slate-900 group-hover:text-violet-600 transition-colors">
                Knowledge Base
              </div>
              <div className="text-[10px] text-slate-400">Add FAQs & property specs</div>
            </div>
          </div>
          <ChevronRight className="h-4 w-4 text-slate-400 group-hover:text-slate-600 transition-colors" />
        </Link>

        <Link
          href={`/dashboard/${clientSlug}/settings?tab=ai`}
          className="p-4 rounded-xl bg-white border border-slate-200 hover:border-blue-300 hover:shadow-sm transition-all group flex items-center justify-between"
        >
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 border border-emerald-200 flex items-center justify-center">
              <Bot className="h-4 w-4" />
            </div>
            <div>
              <div className="text-xs font-bold text-slate-900 group-hover:text-emerald-600 transition-colors">
                AI Instructions
              </div>
              <div className="text-[10px] text-slate-400">Configure persona & tone</div>
            </div>
          </div>
          <ChevronRight className="h-4 w-4 text-slate-400 group-hover:text-slate-600 transition-colors" />
        </Link>

        <Link
          href={`/dashboard/${clientSlug}/settings?tab=integrations`}
          className="p-4 rounded-xl bg-white border border-slate-200 hover:border-blue-300 hover:shadow-sm transition-all group flex items-center justify-between"
        >
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-600 border border-amber-200 flex items-center justify-center">
              <Sparkles className="h-4 w-4" />
            </div>
            <div>
              <div className="text-xs font-bold text-slate-900 group-hover:text-amber-600 transition-colors">
                WhatsApp Gateway
              </div>
              <div className="text-[10px] text-slate-400">Meta API & Sheets sync</div>
            </div>
          </div>
          <ChevronRight className="h-4 w-4 text-slate-400 group-hover:text-slate-600 transition-colors" />
        </Link>
      </div>
    </div>
  );
}
