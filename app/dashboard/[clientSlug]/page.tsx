"use client";

import React, { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import {
  Users,
  MessageSquare,
  Bot,
  AlertTriangle,
  RefreshCw,
  ArrowUpRight,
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
  const [syncMsg, setSyncMsg] = useState<string | null>(null);

  const fetchStats = async () => {
    try {
      const res = await fetch(`/api/clients/${clientSlug}/analytics`);
      const data = await res.json();
      if (res.ok) {
        setMetrics(data.metrics);
        setRecent(data.recentConversations);
        setStatusDist(data.statusDistribution);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, [clientSlug]);

  const handleSyncSheets = async () => {
    setSyncing(true);
    setSyncMsg(null);
    try {
      const res = await fetch(`/api/clients/${clientSlug}/google-sheets/sync`, {
        method: "POST",
      });
      const data = await res.json();
      if (res.ok) {
        setSyncMsg(
          `Sync complete! Imported: ${data.summary?.imported || 0} leads.`,
        );
        fetchStats();
      } else {
        setSyncMsg(`Sync skipped: ${data.error || "Check configuration"}`);
      }
    } catch (err) {
      setSyncMsg("Sync error occurred.");
    } finally {
      setSyncing(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center py-20">
        <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-blue-500" />
      </div>
    );
  }

  const statCards = [
    {
      name: "Total Leads Ingested",
      value: metrics?.totalLeads || 0,
      icon: Users,
      desc: "All imported records",
      color: "from-blue-650 to-blue-500",
    },
    {
      name: "New Leads Today",
      value: metrics?.newLeadsToday || 0,
      icon: ArrowUpRight,
      desc: "Added since midnight",
      color: "from-emerald-650 to-emerald-500",
    },
    {
      name: "Active WhatsApp Chats",
      value: metrics?.activeChats || 0,
      icon: MessageSquare,
      desc: "Leads actively chatting",
      color: "from-indigo-650 to-indigo-500",
    },
    {
      name: "Human Takeover Required",
      value: metrics?.takeoverCount || 0,
      icon: AlertTriangle,
      desc: "AI paused, needs agent",
      color: "from-amber-600 to-amber-500",
    },
  ];

  return (
    <div className="space-y-8">
      {/* Top Welcome Title */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight">
            Overview Dashboard
          </h1>
          <p className="text-xs text-gray-400 mt-1">
            Real-time status of your WhatsApp leads funnel.
          </p>
        </div>
        <div className="flex items-center gap-4">
          {syncMsg && (
            <span className="text-xs text-blue-400 font-medium">{syncMsg}</span>
          )}
          <button
            onClick={handleSyncSheets}
            disabled={syncing}
            className="px-4 py-2 border border-slate-800 hover:bg-slate-800 text-gray-300 hover:text-white rounded-xl text-xs font-semibold flex items-center gap-2 transition-all bg-slate-900/40"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${syncing ? "animate-spin" : ""}`}
            />
            {syncing ? "Syncing Sheets..." : "Sync Sheets Now"}
          </button>
        </div>
      </div>

      {/* Metrics Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {statCards.map((card) => (
          <div
            key={card.name}
            className="bg-slate-900/40 border border-slate-800/80 rounded-2xl p-6 flex flex-col justify-between hover:border-slate-700 transition-all shadow-md relative overflow-hidden"
          >
            <div className="flex justify-between items-start">
              <div>
                <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">
                  {card.name}
                </p>
                <p className="text-3xl font-extrabold text-white mt-2">
                  {card.value}
                </p>
              </div>
              <div className="p-3 bg-slate-950/60 border border-slate-850 rounded-xl">
                <card.icon className="h-5 w-5 text-blue-400" />
              </div>
            </div>
            <p className="text-[10px] text-gray-500 mt-4">{card.desc}</p>
          </div>
        ))}
      </div>

      {/* Layout Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Column: Recent Chats needing attention */}
        <div className="lg:col-span-2 bg-slate-900/20 border border-slate-800 rounded-2xl p-6 space-y-4 shadow-lg flex flex-col justify-between">
          <div>
            <h2 className="text-lg font-bold text-white border-b border-slate-800/80 pb-3">
              Recent Conversations
            </h2>
            <div className="divide-y divide-slate-850 mt-2">
              {recent.length === 0 ? (
                <p className="text-center py-10 text-xs text-gray-500">
                  No active conversations found.
                </p>
              ) : (
                recent.map((convo) => (
                  <div
                    key={convo.id}
                    className="py-4 flex justify-between items-center gap-4 hover:bg-slate-900/10 px-2 rounded-lg transition-all"
                  >
                    <div>
                      <h4 className="text-xs font-semibold text-white">
                        {convo.lead.name}
                      </h4>
                      <p className="text-[10px] text-gray-500 mt-1 line-clamp-1">
                        {convo.messages?.[0]?.body || "No messages"}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span
                        className={`inline-flex px-1.5 py-0.5 rounded text-[8px] font-bold border ${
                          convo.status === "OPEN"
                            ? "bg-blue-500/15 border-blue-500/30 text-blue-400"
                            : convo.status === "HUMAN"
                              ? "bg-yellow-500/15 border-yellow-500/30 text-yellow-400"
                              : "bg-slate-800 border-slate-700 text-gray-400"
                        }`}
                      >
                        {convo.status === "OPEN" ? "AI Auto" : convo.status}
                      </span>
                      <Link
                        href={`/dashboard/${clientSlug}/conversations`}
                        className="text-xs font-bold text-blue-400 hover:text-blue-300 hover:underline flex items-center shrink-0"
                      >
                        Open Chat
                      </Link>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
          <div className="text-right pt-4 border-t border-slate-850">
            <Link
              href={`/dashboard/${clientSlug}/conversations`}
              className="text-xs font-bold text-blue-400 hover:text-blue-300 hover:underline"
            >
              Go to inbox →
            </Link>
          </div>
        </div>

        {/* Right Column: Chat Status Distribution & Pricing Plan */}
        <div className="bg-slate-900/20 border border-slate-800 rounded-2xl p-6 space-y-6 shadow-lg flex flex-col justify-between">
          <div>
            <h2 className="text-lg font-bold text-white border-b border-slate-800/80 pb-3">
              Conversation Statuses
            </h2>

            <div className="space-y-4 mt-6">
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-gray-400">AI Managed (Open)</span>
                  <span className="font-semibold text-blue-400">
                    {statusDist.OPEN || 0}
                  </span>
                </div>
                <div className="w-full bg-slate-950 h-2 rounded-full overflow-hidden">
                  <div
                    className="bg-blue-500 h-full rounded-full"
                    style={{
                      width: `${
                        ((statusDist.OPEN || 0) /
                          ((statusDist.OPEN || 0) +
                            (statusDist.HUMAN || 0) +
                            (statusDist.CLOSED || 0) || 1)) *
                        100
                      }%`,
                    }}
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-gray-400">Human Agents Takeover</span>
                  <span className="font-semibold text-yellow-400">
                    {statusDist.HUMAN || 0}
                  </span>
                </div>
                <div className="w-full bg-slate-950 h-2 rounded-full overflow-hidden">
                  <div
                    className="bg-yellow-500 h-full rounded-full"
                    style={{
                      width: `${
                        ((statusDist.HUMAN || 0) /
                          ((statusDist.OPEN || 0) +
                            (statusDist.HUMAN || 0) +
                            (statusDist.CLOSED || 0) || 1)) *
                        100
                      }%`,
                    }}
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-gray-400">Closed (Resolved)</span>
                  <span className="font-semibold text-gray-400">
                    {statusDist.CLOSED || 0}
                  </span>
                </div>
                <div className="w-full bg-slate-950 h-2 rounded-full overflow-hidden">
                  <div
                    className="bg-slate-700 h-full rounded-full"
                    style={{
                      width: `${
                        ((statusDist.CLOSED || 0) /
                          ((statusDist.OPEN || 0) +
                            (statusDist.HUMAN || 0) +
                            (statusDist.CLOSED || 0) || 1)) *
                        100
                      }%`,
                    }}
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="bg-slate-950 border border-slate-850 p-4 rounded-xl text-center text-xs">
            <span className="text-gray-500 block">
              AI Auto-Response Accuracy
            </span>
            <span className="text-2xl font-black text-white mt-1 block">
              {(metrics?.responseRate || 0.94) * 100}%
            </span>
            <span className="text-[10px] text-emerald-400 font-semibold block mt-1">
              Excellent performance
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
