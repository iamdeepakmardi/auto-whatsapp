// app/dashboard/[clientSlug]/tickets/[id]/page.tsx
"use client";

import React, { useEffect, useState, useCallback } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  LifeBuoy,
  Send,
  MessageSquare,
  Clock,
  CheckCircle2,
  AlertTriangle,
  Tag,
  Paperclip,
  UploadCloud,
  Shield,
  Bot,
  RefreshCw,
} from "lucide-react";
import { TicketDetailSkeleton } from "@/components/Skeleton";

interface TicketUser {
  id: string;
  name: string;
  email: string;
  role: string;
  avatarUrl?: string | null;
}

interface TicketMessage {
  id: string;
  message: string;
  senderType: "CLIENT" | "ADMIN" | "SYSTEM";
  attachments: string[];
  createdAt: string;
  sender: TicketUser;
}

interface ClientTicketDetail {
  id: string;
  ticketNumber: number;
  subject: string;
  description: string;
  status: "OPEN" | "IN_PROGRESS" | "WAITING_ON_CLIENT" | "RESOLVED" | "CLOSED";
  priority: "LOW" | "MEDIUM" | "HIGH" | "URGENT";
  category: "TECHNICAL" | "WHATSAPP_API" | "BILLING" | "FEATURE_REQUEST" | "BUG" | "ACCOUNT_ACCESS" | "OTHER";
  createdAt: string;
  updatedAt: string;
  lastRepliedAt: string | null;
  resolvedAt: string | null;
  closedAt: string | null;
  createdBy: TicketUser;
  messages: TicketMessage[];
}

const STATUS_CONFIG: Record<string, { label: string; bg: string; text: string; border: string }> = {
  OPEN: { label: "Under Review", bg: "bg-blue-50 text-blue-700", text: "text-blue-700", border: "border-blue-200" },
  IN_PROGRESS: { label: "In Progress", bg: "bg-amber-50 text-amber-700", text: "text-amber-700", border: "border-amber-200" },
  WAITING_ON_CLIENT: { label: "Waiting on You", bg: "bg-purple-50 text-purple-700", text: "text-purple-700", border: "border-purple-200" },
  RESOLVED: { label: "Resolved", bg: "bg-emerald-50 text-emerald-700", text: "text-emerald-700", border: "border-emerald-200" },
  CLOSED: { label: "Closed", bg: "bg-slate-100 text-slate-600", text: "text-slate-600", border: "border-slate-200" },
};

const PRIORITY_CONFIG: Record<string, { label: string; bg: string; text: string; border: string }> = {
  URGENT: { label: "Urgent", bg: "bg-red-50 text-red-700", text: "text-red-700", border: "border-red-200" },
  HIGH: { label: "High", bg: "bg-orange-50 text-orange-700", text: "text-orange-700", border: "border-orange-200" },
  MEDIUM: { label: "Normal", bg: "bg-blue-50 text-blue-700", text: "text-blue-700", border: "border-blue-200" },
  LOW: { label: "Low", bg: "bg-slate-100 text-slate-600", text: "text-slate-600", border: "border-slate-200" },
};

export default function ClientTicketDetailPage() {
  const params = useParams();
  const clientSlug = params.clientSlug as string;
  const id = params.id as string;

  const [ticket, setTicket] = useState<ClientTicketDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Reply Composer
  const [replyMessage, setReplyMessage] = useState("");
  const [attachmentUrl, setAttachmentUrl] = useState("");
  const [uploadingFile, setUploadingFile] = useState(false);
  const [submittingReply, setSubmittingReply] = useState(false);
  const [replyError, setReplyError] = useState<string | null>(null);
  const [updatingStatus, setUpdatingStatus] = useState(false);

  const fetchTicket = useCallback(async () => {
    try {
      const res = await fetch(`/api/clients/${clientSlug}/tickets/${id}`);
      const data = await res.json();
      if (res.ok) {
        setTicket(data.ticket);
      } else {
        setError(data.error || "Failed to load ticket details");
      }
    } catch {
      setError("Network error while loading ticket");
    } finally {
      setLoading(false);
    }
  }, [clientSlug, id]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchTicket();
  }, [fetchTicket]);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingFile(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("folder", "tickets");

      const res = await fetch(`/api/clients/${clientSlug}/media/upload`, {
        method: "POST",
        body: formData,
      });

      const data = await res.json();
      if (res.ok && data.url) {
        setAttachmentUrl(data.url);
      } else {
        alert(data.error || "Failed to upload file");
      }
    } catch (err) {
      console.error(err);
      alert("Upload failed. Please try again.");
    } finally {
      setUploadingFile(false);
    }
  };

  const handleSendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!replyMessage.trim() || !ticket) return;

    const savedMsg = replyMessage.trim();
    const savedAttach = attachmentUrl ? [attachmentUrl] : [];
    const prevTicket = ticket;
    const optimisticId = `opt-msg-${Date.now()}`;

    const optimisticMessage: TicketMessage = {
      id: optimisticId,
      message: savedMsg,
      senderType: "CLIENT",
      attachments: savedAttach,
      createdAt: new Date().toISOString(),
      sender: {
        id: "user-current",
        name: "You",
        email: "",
        role: "CLIENT_AGENT",
      },
    };

    // Optimistically update ticket messages thread and clear composer immediately
    setTicket((prev) =>
      prev
        ? {
            ...prev,
            updatedAt: new Date().toISOString(),
            lastRepliedAt: new Date().toISOString(),
            messages: [...prev.messages, optimisticMessage],
          }
        : null,
    );
    setReplyMessage("");
    setAttachmentUrl("");
    setSubmittingReply(true);
    setReplyError(null);

    try {
      const res = await fetch(`/api/clients/${clientSlug}/tickets/${id}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: savedMsg,
          attachments: savedAttach,
        }),
      });

      const data = await res.json().catch(() => null);
      if (res.ok && data?.message) {
        setTicket((prev) =>
          prev
            ? {
                ...prev,
                messages: prev.messages.map((m) =>
                  m.id === optimisticId ? { ...m, ...data.message } : m,
                ),
              }
            : null,
        );
      } else if (!res.ok) {
        // Rollback
        setTicket(prevTicket);
        setReplyError(data?.error || "Failed to send response. Reverting.");
      }
    } catch {
      setTicket(prevTicket);
      setReplyError("Network error sending response. Reverting.");
    } finally {
      setSubmittingReply(false);
    }
  };

  const handleStatusChange = async (newStatus: "RESOLVED" | "CLOSED" | "OPEN") => {
    if (!ticket) return;
    const prevTicket = ticket;

    // Optimistically update status
    setTicket((prev) =>
      prev
        ? {
            ...prev,
            status: newStatus,
            resolvedAt: newStatus === "RESOLVED" ? new Date().toISOString() : prev.resolvedAt,
            closedAt: newStatus === "CLOSED" ? new Date().toISOString() : prev.closedAt,
          }
        : null,
    );
    setUpdatingStatus(true);

    try {
      const res = await fetch(`/api/clients/${clientSlug}/tickets/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setTicket(prevTicket);
        alert(data?.error || "Failed to update status. Reverting.");
      }
    } catch (err) {
      console.error("Status update error:", err);
      setTicket(prevTicket);
      alert("Network error updating status. Reverting.");
    } finally {
      setUpdatingStatus(false);
    }
  };


  if (loading) {
    return (
      <div className="p-6 md:p-8 max-w-6xl mx-auto">
        <TicketDetailSkeleton />
      </div>
    );
  }

  if (error || !ticket) {
    return (
      <div className="p-8 max-w-5xl mx-auto">
        <div className="p-6 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4" />
            <span>{error || "Ticket not found"}</span>
          </div>
          <Link
            href={`/dashboard/${clientSlug}/tickets`}
            className="px-3 py-1 bg-slate-800 text-white rounded-lg font-semibold"
          >
            Back to Tickets
          </Link>
        </div>
      </div>
    );
  }

  const statusConfig = STATUS_CONFIG[ticket.status] || STATUS_CONFIG.OPEN;
  const priorityConfig = PRIORITY_CONFIG[ticket.priority] || PRIORITY_CONFIG.MEDIUM;

  return (
    <div className="p-6 md:p-8 space-y-6 max-w-5xl mx-auto w-full font-sans antialiased text-slate-900">
      {/* Top Navigation & Status Actions */}
      <div className="bg-white border border-slate-200/90 rounded-3xl p-5 shadow-xs flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div className="flex items-center gap-3">
          <Link
            href={`/dashboard/${clientSlug}/tickets`}
            className="p-2 rounded-xl bg-slate-50 hover:bg-slate-100 text-slate-600 hover:text-slate-900 border border-slate-200 transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-mono font-bold text-blue-600">
                #{ticket.ticketNumber}
              </span>
              <h1 className="text-base font-bold text-slate-900 tracking-tight truncate max-w-md">
                {ticket.subject}
              </h1>
            </div>
            <div className="flex items-center gap-2 text-[11px] text-slate-400 mt-0.5">
              <span>Opened on {new Date(ticket.createdAt).toLocaleDateString()}</span>
              <span>•</span>
              <span className="text-slate-600 font-medium">
                {ticket.category.replace("_", " ")}
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <span
            className={`text-xs font-bold px-3 py-1 rounded-full border ${statusConfig.bg} ${statusConfig.border}`}
          >
            {statusConfig.label}
          </span>

          {ticket.status !== "RESOLVED" && ticket.status !== "CLOSED" ? (
            <button
              disabled={updatingStatus}
              onClick={() => handleStatusChange("RESOLVED")}
              className="px-3.5 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              <span>Mark as Resolved</span>
            </button>
          ) : (
            <button
              disabled={updatingStatus}
              onClick={() => handleStatusChange("OPEN")}
              className="px-3.5 py-1.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Reopen Ticket</span>
            </button>
          )}
        </div>
      </div>

      {/* Main Grid: Left Conversation vs Right Ticket Info */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Conversation Thread (2 Cols) */}
        <div className="lg:col-span-2 space-y-4">
          {/* Initial Ticket Request */}
          <div className="p-6 rounded-3xl bg-white border border-slate-200/90 shadow-xs space-y-3">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-blue-50 border border-blue-100 text-blue-600 flex items-center justify-center font-bold text-xs">
                  {ticket.createdBy.name[0]?.toUpperCase() || "U"}
                </div>
                <div>
                  <span className="text-xs font-bold text-slate-900">{ticket.createdBy.name}</span>
                  <p className="text-[10px] text-slate-400">Initial Request</p>
                </div>
              </div>
              <span className="text-[10px] text-slate-400 flex items-center gap-1">
                <Clock className="h-3 w-3" />
                {new Date(ticket.createdAt).toLocaleString()}
              </span>
            </div>

            <div className="text-xs text-slate-700 leading-relaxed whitespace-pre-wrap">
              {ticket.description}
            </div>

            <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-100">
              <span className="text-[10px] px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200 text-slate-600 flex items-center gap-1">
                <Tag className="h-3 w-3 text-slate-400" />
                {ticket.category.replace("_", " ")}
              </span>
              <span
                className={`text-[10px] px-2.5 py-1 rounded-lg border ${priorityConfig.bg} ${priorityConfig.border}`}
              >
                {priorityConfig.label} Priority
              </span>
            </div>
          </div>

          {/* Messages Timeline */}
          {ticket.messages.length > 0 && (
            <div className="space-y-3.5 pt-2">
              <div className="flex items-center gap-2 px-1">
                <MessageSquare className="h-3.5 w-3.5 text-slate-400" />
                <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Response History ({ticket.messages.length})
                </span>
              </div>

              {ticket.messages.map((msg) => {
                const isSupportTeam = msg.senderType === "ADMIN";

                return (
                  <div
                    key={msg.id}
                    className={`p-5 rounded-3xl border transition-all ${
                      isSupportTeam
                        ? "bg-blue-50/40 border-blue-200 shadow-xs"
                        : "bg-white border-slate-200/90 shadow-2xs"
                    }`}
                  >
                    <div className="flex items-center justify-between mb-2 pb-2 border-b border-slate-100">
                      <div className="flex items-center gap-2.5">
                        <div
                          className={`w-7 h-7 rounded-lg flex items-center justify-center font-bold text-xs ${
                            isSupportTeam
                              ? "bg-blue-600 text-white shadow-xs"
                              : "bg-slate-100 text-slate-700"
                          }`}
                        >
                          {isSupportTeam ? (
                            <Shield className="h-3.5 w-3.5" />
                          ) : (
                            msg.sender.name[0]?.toUpperCase() || "U"
                          )}
                        </div>

                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold text-slate-900">
                              {msg.sender.name}
                            </span>
                            {isSupportTeam && (
                              <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-blue-100 text-blue-700 uppercase tracking-wider">
                                Support Team
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <span className="text-[10px] text-slate-400">
                        {new Date(msg.createdAt).toLocaleString()}
                      </span>
                    </div>

                    <div className="text-xs text-slate-700 leading-relaxed whitespace-pre-wrap">
                      {msg.message}
                    </div>

                    {msg.attachments && msg.attachments.length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-2 pt-2 border-t border-slate-100">
                        {msg.attachments.map((att, idx) => (
                          <a
                            key={idx}
                            href={att}
                            target="_blank"
                            rel="noreferrer"
                            className="text-[11px] text-blue-600 hover:text-blue-700 flex items-center gap-1 bg-slate-50 px-2.5 py-1 rounded-lg border border-slate-200"
                          >
                            <Paperclip className="h-3 w-3" /> View Attachment {idx + 1}
                          </a>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* Reply Composer */}
          <div className="p-6 rounded-3xl bg-white border border-slate-200/90 shadow-md space-y-3 mt-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
              <Send className="h-3.5 w-3.5 text-blue-600" />
              Reply to Support Team
            </h3>

            {replyError && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs">
                {replyError}
              </div>
            )}

            <form onSubmit={handleSendReply} className="space-y-3">
              <textarea
                required
                rows={4}
                value={replyMessage}
                onChange={(e) => setReplyMessage(e.target.value)}
                placeholder="Type your response or additional details here..."
                className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-3 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-500 focus:bg-white transition-colors"
              />

              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 pt-2">
                <div className="flex items-center gap-2">
                  <label className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-xl text-xs text-slate-600 cursor-pointer transition-colors">
                    <UploadCloud className="h-3.5 w-3.5 text-blue-600" />
                    <span>{uploadingFile ? "Uploading..." : "Attach File"}</span>
                    <input
                      type="file"
                      disabled={uploadingFile}
                      onChange={handleFileUpload}
                      className="hidden"
                    />
                  </label>
                  {attachmentUrl && (
                    <span className="text-xs text-emerald-600 flex items-center gap-1 font-medium">
                      <CheckCircle2 className="h-3.5 w-3.5" /> File ready
                    </span>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={submittingReply || !replyMessage.trim() || uploadingFile}
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 shadow-md shadow-blue-500/20 disabled:opacity-50 transition-all cursor-pointer"
                >
                  <Send className="h-3.5 w-3.5" />
                  <span>{submittingReply ? "Sending..." : "Send Response"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>

        {/* Right Sidebar: Details & Help info */}
        <div className="space-y-4">
          <div className="p-6 rounded-3xl bg-white border border-slate-200/90 shadow-xs space-y-3.5 text-xs">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 pb-2 border-b border-slate-100 flex items-center gap-2">
              <LifeBuoy className="h-4 w-4 text-blue-600" />
              Ticket Information
            </h3>

            <div className="space-y-2.5">
              <div className="flex justify-between items-center">
                <span className="text-slate-400">Status:</span>
                <span
                  className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${statusConfig.bg} ${statusConfig.border}`}
                >
                  {statusConfig.label}
                </span>
              </div>

              <div className="flex justify-between items-center">
                <span className="text-slate-400">Category:</span>
                <span className="font-semibold text-slate-700">
                  {ticket.category.replace("_", " ")}
                </span>
              </div>

              <div className="flex justify-between items-center">
                <span className="text-slate-400">Priority:</span>
                <span
                  className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${priorityConfig.bg} ${priorityConfig.border}`}
                >
                  {priorityConfig.label}
                </span>
              </div>

              <div className="flex justify-between items-center">
                <span className="text-slate-400">Opened:</span>
                <span className="text-slate-700">
                  {new Date(ticket.createdAt).toLocaleDateString()}
                </span>
              </div>

              <div className="flex justify-between items-center">
                <span className="text-slate-400">Last Activity:</span>
                <span className="text-slate-700">
                  {ticket.lastRepliedAt
                    ? new Date(ticket.lastRepliedAt).toLocaleString([], {
                        dateStyle: "short",
                        timeStyle: "short",
                      })
                    : "Awaiting review"}
                </span>
              </div>

              {ticket.resolvedAt && (
                <div className="flex justify-between items-center pt-2 border-t border-slate-100">
                  <span className="text-slate-400">Resolved On:</span>
                  <span className="text-emerald-600 font-semibold">
                    {new Date(ticket.resolvedAt).toLocaleDateString()}
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Help & SLA Information */}
          <div className="p-5 rounded-3xl bg-blue-50/60 border border-blue-100 text-xs space-y-2">
            <h4 className="font-bold text-blue-900 flex items-center gap-1.5">
              <Bot className="h-4 w-4 text-blue-600" />
              Support Response SLA
            </h4>
            <p className="text-[11px] text-blue-700 leading-relaxed">
              Standard tickets are reviewed within 2-4 business hours. Urgent service tickets are
              prioritized by the engineering on-call team.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
