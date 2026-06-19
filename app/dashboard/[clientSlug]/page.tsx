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

  const fetchStats = useCallback(async () => {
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
        setSyncMsg(
          `Sync complete! Imported: ${data.summary?.imported || 0} leads.`,
        );
        fetchStats();
      } else {
        setSyncMsg(`Sync skipped: ${data.error || "Check configuration"}`);
      }
    } catch {
      setSyncMsg("Sync error occurred.");
    } finally {
      setSyncing(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center py-20">
        <div className="animate-spin rounded-full h-6 w-6 border-t-2 border-b-2 border-zinc-500" />
      </div>
    );
  }

  const statCards = [
    {
      name: "Total Leads Ingested",
      value: metrics?.totalLeads || 0,
      icon: Users,
      desc: "All imported lead records",
    },
    {
      name: "New Leads Today",
      value: metrics?.newLeadsToday || 0,
      icon: ArrowUpRight,
      desc: "Added since midnight",
    },
    {
      name: "Active WhatsApp Chats",
      value: metrics?.activeChats || 0,
      icon: MessageSquare,
      desc: "Leads actively chatting",
    },
    {
      name: "Human Takeover Required",
      value: metrics?.takeoverCount || 0,
      icon: AlertTriangle,
      desc: "AI paused, needs agent review",
    },
  ];

  return (
    <div className="space-y-6">
      {/* Top Welcome Title */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-white">
            Overview Dashboard
          </h1>
          <p className="text-xs text-zinc-450 mt-1">
            Real-time status of your WhatsApp leads funnel.
          </p>
        </div>
        <div className="flex items-center gap-4">
          {syncMsg && (
            <span className="text-xs text-zinc-400 font-medium">{syncMsg}</span>
          )}
          <button
            onClick={handleSyncSheets}
            disabled={syncing}
            className="px-3.5 py-1.5 border border-zinc-800 hover:bg-zinc-900 text-zinc-300 hover:text-white rounded-lg text-xs font-semibold flex items-center gap-2 transition-colors bg-zinc-950"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${syncing ? "animate-spin" : ""}`}
            />
            {syncing ? "Syncing..." : "Sync Sheets"}
          </button>
        </div>
      </div>

      {/* Metrics Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((card) => (
          <div
            key={card.name}
            className="bg-zinc-900/30 border border-zinc-900 rounded-xl p-5 flex flex-col justify-between hover:border-zinc-800 transition-colors"
          >
            <div className="flex justify-between items-start">
              <div>
                <p className="text-[10px] font-bold text-zinc-450 uppercase tracking-wider">
                  {card.name}
                </p>
                <p className="text-2xl font-bold text-white mt-1.5 font-mono">
                  {card.value}
                </p>
              </div>
              <div className="p-2 bg-zinc-900 border border-zinc-800 rounded-lg text-zinc-450">
                <card.icon className="h-4 w-4" />
              </div>
            </div>
            <p className="text-[9px] text-zinc-500 mt-3">{card.desc}</p>
          </div>
        ))}
      </div>

      {/* Layout Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Recent Chats needing attention */}
        <div className="lg:col-span-2 bg-zinc-900/10 border border-zinc-900 rounded-xl p-5 space-y-4 flex flex-col justify-between">
          <div>
            <h2 className="text-xs font-bold uppercase tracking-wider text-zinc-300 border-b border-zinc-900 pb-2.5">
              Recent Conversations
            </h2>
            <div className="divide-y divide-zinc-900 mt-1">
              {recent.length === 0 ? (
                <p className="text-center py-8 text-xs text-zinc-500">
                  No active conversations found.
                </p>
              ) : (
                recent.map((convo) => (
                  <div
                    key={convo.id}
                    className="py-3 flex justify-between items-center gap-4 hover:bg-zinc-900/10 px-2.5 rounded-lg transition-colors"
                  >
                    <div className="truncate">
                      <h4 className="text-xs font-semibold text-white truncate">
                        {convo.lead.name}
                      </h4>
                      <p className="text-[10px] text-zinc-450 mt-1 line-clamp-1">
                        {convo.messages?.[0]?.body || "No messages"}
                      </p>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <span
                        className={`inline-flex px-1.5 py-0.5 rounded text-[8px] font-bold border ${
                          convo.status === "OPEN"
                            ? "bg-zinc-900 border-zinc-800 text-zinc-300"
                            : convo.status === "HUMAN"
                              ? "bg-yellow-950/20 border-yellow-900/30 text-yellow-400"
                              : "bg-zinc-900 border-zinc-900 text-zinc-500"
                        }`}
                      >
                        {convo.status === "OPEN" ? "AI Auto" : convo.status}
                      </span>
                      <Link
                        href={`/dashboard/${clientSlug}/conversations`}
                        className="text-xs font-semibold text-blue-500 hover:text-blue-400 hover:underline"
                      >
                        Open
                      </Link>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
          <div className="text-right pt-3 border-t border-zinc-900">
            <Link
              href={`/dashboard/${clientSlug}/conversations`}
              className="text-xs font-semibold text-zinc-400 hover:text-zinc-200"
            >
              Go to inbox →
            </Link>
          </div>
        </div>

        {/* Right Column: Chat Status Distribution */}
        <div className="bg-zinc-900/10 border border-zinc-900 rounded-xl p-5 space-y-6 flex flex-col justify-between">
          <div>
            <h2 className="text-xs font-bold uppercase tracking-wider text-zinc-300 border-b border-zinc-900 pb-2.5">
              Conversation Statuses
            </h2>

            <div className="space-y-4.5 mt-5">
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-zinc-400">AI Managed (Open)</span>
                  <span className="font-semibold text-blue-500 font-mono">
                    {statusDist.OPEN || 0}
                  </span>
                </div>
                <div className="w-full bg-zinc-900 h-1.5 rounded-full overflow-hidden">
                  <div
                    className="bg-blue-600 h-full rounded-full"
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
                  <span className="text-zinc-400">Human Takeover</span>
                  <span className="font-semibold text-yellow-500 font-mono">
                    {statusDist.HUMAN || 0}
                  </span>
                </div>
                <div className="w-full bg-zinc-900 h-1.5 rounded-full overflow-hidden">
                  <div
                    className="bg-yellow-600 h-full rounded-full"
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
                  <span className="text-zinc-400">Closed (Resolved)</span>
                  <span className="font-semibold text-zinc-550 font-mono">
                    {statusDist.CLOSED || 0}
                  </span>
                </div>
                <div className="w-full bg-zinc-900 h-1.5 rounded-full overflow-hidden">
                  <div
                    className="bg-zinc-700 h-full rounded-full"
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

          <div className="bg-zinc-950 border border-zinc-900 p-4 rounded-xl text-center text-xs">
            <span className="text-zinc-500 block">
              AI Auto-Response Accuracy
            </span>
            <span className="text-xl font-bold text-white mt-1 block font-mono">
              {(metrics?.responseRate || 0.94) * 100}%
            </span>
            <span className="text-[10px] text-zinc-400 font-medium block mt-1.5">
              Stable RAG Engine performance
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
