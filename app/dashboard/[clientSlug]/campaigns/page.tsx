// app/dashboard/[clientSlug]/campaigns/page.tsx
"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import {
  Megaphone,
  Send,
  Users,
  CheckCircle2,
  AlertTriangle,
  Loader2,
  Clock,
  Filter,
} from "lucide-react";
import { CampaignHistorySkeleton } from "@/components/Skeleton";

interface Campaign {
  id: string;
  name: string;
  targetStatus: string | null;
  message: string;
  sentCount: number;
  failedCount: number;
  status: string;
  createdAt: string;
}

const LEAD_STATUSES = [
  "ALL",
  "NEW",
  "CONTACTED",
  "QUALIFIED",
  "CONVERTED",
  "LOST",
];

export default function CampaignsPage() {
  const params = useParams();
  const clientSlug = params.clientSlug as string;

  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);

  // Form state
  const [name, setName] = useState("");
  const [targetStatus, setTargetStatus] = useState("NEW");
  const [message, setMessage] = useState("");
  const [notice, setNotice] = useState<{
    type: "success" | "error";
    msg: string;
  } | null>(null);

  const fetchCampaigns = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/clients/${clientSlug}/campaigns`);
      const data = await res.json();
      if (res.ok) {
        setCampaigns(data.campaigns || []);
      }
    } catch {
      console.error("Failed to load campaigns");
    } finally {
      setLoading(false);
    }
  }, [clientSlug]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchCampaigns();
  }, [fetchCampaigns]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !message.trim()) return;

    if (
      !confirm(
        `Send "${name}" to all ${targetStatus} leads? This cannot be undone.`,
      )
    )
      return;

    const savedName = name.trim();
    const savedMsg = message.trim();
    const savedTarget = targetStatus;
    const prevCampaigns = campaigns;
    const optimisticId = `opt-camp-${Date.now()}`;

    const optimisticCampaign: Campaign = {
      id: optimisticId,
      name: savedName,
      targetStatus: savedTarget === "ALL" ? null : savedTarget,
      message: savedMsg,
      sentCount: 0,
      failedCount: 0,
      status: "QUEUED",
      createdAt: new Date().toISOString(),
    };

    // Optimistically add to history list and clear form
    setCampaigns((prev) => [optimisticCampaign, ...prev]);
    setName("");
    setMessage("");
    setSending(true);
    setNotice({
      type: "success",
      msg: `Campaign "${savedName}" queued for dispatch!`,
    });

    try {
      const res = await fetch(`/api/clients/${clientSlug}/campaigns`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: savedName,
          targetStatus: savedTarget,
          message: savedMsg,
        }),
      });
      const data = await res.json().catch(() => null);

      if (res.ok) {
        setNotice({
          type: "success",
          msg: `Campaign dispatched! ${data.sentCount ?? 0} messages queued, ${data.failedCount ?? 0} failed.`,
        });
        fetchCampaigns();
      } else {
        // Rollback
        setCampaigns(prevCampaigns);
        setName(savedName);
        setMessage(savedMsg);
        setNotice({
          type: "error",
          msg: data?.error || "Failed to send campaign. Reverting.",
        });
      }
    } catch {
      setCampaigns(prevCampaigns);
      setName(savedName);
      setMessage(savedMsg);
      setNotice({ type: "error", msg: "Network error. Please try again." });
    } finally {
      setSending(false);
      setTimeout(() => setNotice(null), 8000);
    }
  };

  const charCount = message.length;
  const charWarning = charCount > 4000;

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Header */}
      <div className="bg-white border border-slate-200/90 rounded-2xl p-6 shadow-xs">
        <div className="flex items-center gap-3 mb-1">
          <div className="w-8 h-8 rounded-xl bg-violet-50 border border-violet-200 text-violet-600 flex items-center justify-center">
            <Megaphone className="h-4 w-4" />
          </div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">
            Outbound Campaigns
          </h1>
        </div>
        <p className="text-xs text-slate-500 pl-11">
          Send a proactive WhatsApp message to a group of leads. Messages are
          queued and dispatched via the WhatsApp Cloud API.
        </p>

        <div className="mt-3 pl-11 flex items-start gap-2 p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-800">
          <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
          <span>
            <strong>WhatsApp Policy:</strong> You can only send free-form
            messages to leads who messaged you within the last 24 hours. For
            leads outside that window, use a pre-approved Meta Message Template
            (contact Meta Business Manager). We recommend using this feature for{" "}
            <strong>CONTACTED / QUALIFIED</strong> leads who are actively in
            conversation.
          </span>
        </div>
      </div>

      {/* Campaign Composer */}
      <div className="bg-white border border-slate-200/90 rounded-2xl p-6 shadow-xs">
        <h2 className="text-sm font-bold text-slate-900 mb-5">New Campaign</h2>

        {notice && (
          <div
            className={`mb-5 p-3.5 rounded-xl text-xs flex items-center gap-2.5 border ${
              notice.type === "success"
                ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                : "bg-red-50 text-red-800 border-red-200"
            }`}
          >
            {notice.type === "success" ? (
              <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
            ) : (
              <AlertTriangle className="h-4 w-4 text-red-600 shrink-0" />
            )}
            <span className="font-medium">{notice.msg}</span>
          </div>
        )}

        <form onSubmit={handleSend} className="space-y-4">
          {/* Campaign Name */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Campaign Name
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. August Property Launch Follow-up"
              required
              className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
            />
          </div>

          {/* Target Lead Status */}
          <div>
            <label className="text-xs font-semibold text-slate-700 mb-1.5 flex items-center gap-1.5">
              <Filter className="h-3 w-3" />
              Target Lead Status
            </label>
            <div className="flex flex-wrap gap-2">
              {LEAD_STATUSES.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setTargetStatus(s)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all ${
                    targetStatus === s
                      ? "bg-blue-600 text-white border-blue-600"
                      : "bg-white text-slate-600 border-slate-200 hover:border-blue-300"
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
            <p className="text-[11px] text-slate-400 mt-1.5">
              Selects all leads with this status. &apos;ALL&apos; targets every
              lead in your workspace.
            </p>
          </div>

          {/* Message Body */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-semibold text-slate-700">
                Message
              </label>
              <span
                className={`text-[10px] font-mono ${charWarning ? "text-red-500" : "text-slate-400"}`}
              >
                {charCount} / 4096
              </span>
            </div>
            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              rows={6}
              required
              placeholder="Hi {name}, we have exciting new properties that might interest you! Reply to know more."
              className="w-full px-3 py-2.5 border border-slate-200 rounded-xl text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none transition-all font-mono"
            />
            <p className="text-[11px] text-slate-400 mt-1">
              Tip: The lead&apos;s name is available for personalisation (future
              feature). Keep messages concise and valuable.
            </p>
          </div>

          {/* Lead Count Preview + Send */}
          <div className="flex items-center justify-between pt-2 border-t border-slate-100">
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <Users className="h-4 w-4 text-blue-500" />
              <span>
                Targeting{" "}
                <strong className="text-slate-900">
                  {targetStatus === "ALL" ? "all" : targetStatus}
                </strong>{" "}
                leads in your workspace
              </span>
            </div>

            <button
              type="submit"
              disabled={
                sending || !name.trim() || !message.trim() || charWarning
              }
              className="flex items-center gap-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-500 disabled:bg-slate-200 disabled:text-slate-400 text-white text-xs font-bold rounded-xl shadow-sm shadow-blue-500/20 transition-all cursor-pointer disabled:cursor-not-allowed"
            >
              {sending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
              {sending ? "Sending..." : "Send Campaign"}
            </button>
          </div>
        </form>
      </div>

      {/* Campaign History */}
      <div className="bg-white border border-slate-200/90 rounded-2xl p-6 shadow-xs">
        <h2 className="text-sm font-bold text-slate-900 mb-5">
          Campaign History
        </h2>

        {loading ? (
          <CampaignHistorySkeleton count={3} />
        ) : campaigns.length === 0 ? (
          <div className="text-center py-12 space-y-2">
            <Megaphone className="h-8 w-8 text-slate-300 mx-auto" />
            <p className="text-xs text-slate-400">No campaigns sent yet</p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {campaigns.map((campaign) => (
              <div
                key={campaign.id}
                className="py-4 flex items-center justify-between gap-4"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm font-semibold text-slate-900 truncate">
                      {campaign.name}
                    </span>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                        campaign.status === "COMPLETED"
                          ? "bg-emerald-50 border-emerald-200 text-emerald-700"
                          : "bg-red-50 border-red-200 text-red-600"
                      }`}
                    >
                      {campaign.status}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 mt-1 text-[11px] text-slate-400 flex-wrap">
                    <span className="flex items-center gap-1">
                      <Filter className="h-3 w-3" />
                      {campaign.targetStatus || "ALL"}
                    </span>
                    <span className="flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      {new Date(campaign.createdAt).toLocaleDateString(
                        "en-IN",
                        {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        },
                      )}
                    </span>
                    <span className="text-emerald-600 font-semibold">
                      ✓ {campaign.sentCount} sent
                    </span>
                    {campaign.failedCount > 0 && (
                      <span className="text-red-500 font-semibold">
                        ✕ {campaign.failedCount} failed
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-500 mt-1.5 truncate max-w-md">
                    {campaign.message}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
