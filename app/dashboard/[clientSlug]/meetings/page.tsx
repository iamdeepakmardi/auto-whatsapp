// app/dashboard/[clientSlug]/meetings/page.tsx
"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import {
  Calendar,
  Video,
  Clock,
  CheckCircle2,
  XCircle,
  RefreshCw,
  ExternalLink,
  AlertTriangle,
  Phone,
} from "lucide-react";
import { MeetingsListSkeleton } from "@/components/Skeleton";

interface Meeting {
  id: string;
  startTime: string;
  endTime: string;
  meetingLink: string | null;
  status: string;
  lead: {
    name: string;
    phone: string;
  };
}

const STATUS_FILTERS = ["ALL", "CONFIRMED", "CANCELLED"] as const;

export default function MeetingsPage() {
  const params = useParams();
  const clientSlug = params.clientSlug as string;

  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<"ALL" | "CONFIRMED" | "CANCELLED">("ALL");
  const [cancelling, setCancelling] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ type: "success" | "error"; msg: string } | null>(null);

  const fetchMeetings = useCallback(async () => {
    setLoading(true);
    try {
      const url =
        filter === "ALL"
          ? `/api/clients/${clientSlug}/calendar/meetings`
          : `/api/clients/${clientSlug}/calendar/meetings?status=${filter}`;
      const res = await fetch(url);
      const data = await res.json();
      if (res.ok) {
        setMeetings(data.meetings || []);
      }
    } catch {
      console.error("Failed to load meetings");
    } finally {
      setLoading(false);
    }
  }, [clientSlug, filter]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchMeetings();
  }, [fetchMeetings]);

  const handleCancel = async (meetingId: string) => {
    if (!confirm("Cancel this meeting? The lead will NOT be automatically notified via WhatsApp.")) return;

    const prevMeetings = meetings;

    // Optimistically update status
    setMeetings((prev) =>
      prev.map((m) => (m.id === meetingId ? { ...m, status: "CANCELLED" } : m)),
    );
    setCancelling(meetingId);
    setNotice({ type: "success", msg: "Meeting cancelled successfully." });

    try {
      const res = await fetch(
        `/api/clients/${clientSlug}/calendar/meetings/${meetingId}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status: "CANCELLED" }),
        },
      );
      if (!res.ok) {
        setMeetings(prevMeetings);
        const data = await res.json().catch(() => null);
        setNotice({ type: "error", msg: data?.error || "Failed to cancel. Reverting." });
      }
    } catch {
      setMeetings(prevMeetings);
      setNotice({ type: "error", msg: "Network error. Reverting." });
    } finally {
      setCancelling(null);
      setTimeout(() => setNotice(null), 5000);
    }
  };

  const handleRestore = async (meetingId: string) => {
    const prevMeetings = meetings;

    // Optimistically update status
    setMeetings((prev) =>
      prev.map((m) => (m.id === meetingId ? { ...m, status: "CONFIRMED" } : m)),
    );
    setCancelling(meetingId);
    setNotice({ type: "success", msg: "Meeting restored to Confirmed." });

    try {
      const res = await fetch(
        `/api/clients/${clientSlug}/calendar/meetings/${meetingId}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status: "CONFIRMED" }),
        },
      );
      if (!res.ok) {
        setMeetings(prevMeetings);
        const data = await res.json().catch(() => null);
        setNotice({ type: "error", msg: data?.error || "Failed to restore. Reverting." });
      }
    } catch {
      setMeetings(prevMeetings);
      setNotice({ type: "error", msg: "Network error. Reverting." });
    } finally {
      setCancelling(null);
      setTimeout(() => setNotice(null), 5000);
    }
  };


  const upcomingCount = meetings.filter(
    (m) => m.status === "CONFIRMED" && new Date(m.startTime) > new Date(),
  ).length;

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Header */}
      <div className="bg-white border border-slate-200/90 rounded-2xl p-6 shadow-xs flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-blue-50 border border-blue-200 text-blue-600 flex items-center justify-center">
              <Calendar className="h-4 w-4" />
            </div>
            <h1 className="text-xl font-bold tracking-tight text-slate-900">
              Scheduled Meetings
            </h1>
          </div>
          <p className="text-xs text-slate-500 pl-10">
            All site visits and property consultations booked via the AI agent
          </p>
        </div>

        <div className="flex items-center gap-3">
          {upcomingCount > 0 && (
            <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700">
              {upcomingCount} upcoming
            </span>
          )}
          <button
            onClick={fetchMeetings}
            className="p-2 text-slate-500 hover:text-slate-700 hover:bg-slate-100 rounded-xl transition-colors border border-slate-200"
            title="Refresh"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
          </button>
        </div>
      </div>

      {/* Notice */}
      {notice && (
        <div
          className={`p-3.5 rounded-xl text-xs flex items-center gap-2.5 border ${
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

      {/* Filter Tabs */}
      <div className="flex gap-2">
        {STATUS_FILTERS.map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all border ${
              filter === f
                ? "bg-blue-600 text-white border-blue-600 shadow-sm"
                : "bg-white text-slate-600 border-slate-200 hover:border-blue-300"
            }`}
          >
            {f}
          </button>
        ))}
      </div>

      {/* Meetings Table */}
      {loading ? (
        <MeetingsListSkeleton count={4} />
      ) : meetings.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-14 text-center space-y-3">
          <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center mx-auto">
            <Calendar className="h-5 w-5 text-slate-400" />
          </div>
          <p className="text-xs font-bold text-slate-700">No meetings found</p>
          <p className="text-[11px] text-slate-400 max-w-xs mx-auto">
            Meetings booked by the AI agent via Google Calendar will appear here.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {meetings.map((meeting) => {
            const start = new Date(meeting.startTime);
            const end = new Date(meeting.endTime);
            const isUpcoming = start > new Date();
            const isCancelled = meeting.status === "CANCELLED";

            return (
              <div
                key={meeting.id}
                className={`bg-white border rounded-2xl p-5 shadow-xs transition-all flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 ${
                  isCancelled
                    ? "border-slate-200 opacity-60"
                    : isUpcoming
                    ? "border-emerald-200 hover:border-emerald-300"
                    : "border-slate-200 hover:border-slate-300"
                }`}
              >
                {/* Left: Lead info + time */}
                <div className="flex items-center gap-4 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-blue-50 border border-blue-200 text-blue-600 font-bold text-xs flex items-center justify-center shrink-0">
                    {meeting.lead.name.substring(0, 2).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-bold text-slate-900 truncate">
                        {meeting.lead.name}
                      </span>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                          isCancelled
                            ? "bg-red-50 border-red-200 text-red-600"
                            : isUpcoming
                            ? "bg-emerald-50 border-emerald-200 text-emerald-700"
                            : "bg-slate-100 border-slate-200 text-slate-500"
                        }`}
                      >
                        {isCancelled ? "Cancelled" : isUpcoming ? "Upcoming" : "Past"}
                      </span>
                    </div>

                    <div className="flex items-center gap-3 mt-1 text-[11px] text-slate-500 flex-wrap">
                      <span className="flex items-center gap-1">
                        <Phone className="h-3 w-3" />
                        {meeting.lead.phone}
                      </span>
                      <span className="flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {start.toLocaleDateString("en-IN", {
                          weekday: "short",
                          day: "numeric",
                          month: "short",
                        })}{" "}
                        {start.toLocaleTimeString("en-IN", {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}{" "}
                        –{" "}
                        {end.toLocaleTimeString("en-IN", {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Right: Actions */}
                <div className="flex items-center gap-2 shrink-0 ml-auto">
                  {meeting.meetingLink && (
                    <a
                      href={meeting.meetingLink}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-blue-600 border border-blue-200 bg-blue-50 rounded-lg hover:bg-blue-100 transition-colors"
                    >
                      <Video className="h-3.5 w-3.5" />
                      Meet Link
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  )}

                  {isCancelled ? (
                    <button
                      onClick={() => handleRestore(meeting.id)}
                      disabled={cancelling === meeting.id}
                      className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-emerald-600 border border-emerald-200 bg-emerald-50 rounded-lg hover:bg-emerald-100 transition-colors disabled:opacity-50"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Restore
                    </button>
                  ) : (
                    <button
                      onClick={() => handleCancel(meeting.id)}
                      disabled={cancelling === meeting.id}
                      className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-red-600 border border-red-200 bg-red-50 rounded-lg hover:bg-red-100 transition-colors disabled:opacity-50"
                    >
                      {cancelling === meeting.id ? (
                        <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <XCircle className="h-3.5 w-3.5" />
                      )}
                      Cancel
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
