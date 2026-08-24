// app/admin/tickets/[id]/page.tsx
"use client";

import React, { useEffect, useState, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  Send,
  Lock,
  MessageSquare,
  Building2,
  Clock,
  AlertTriangle,
  Tag,
  Shield,
  Trash2,
  Paperclip,
  ExternalLink,
} from "lucide-react";
import { TicketDetailSkeleton } from "@/components/Skeleton";

interface TicketClient {
  id: string;
  name: string;
  slug: string;
  plan: string;
  primaryColor?: string;
  isActive?: boolean;
  expiresAt?: string | null;
}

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
  isInternalNote: boolean;
  attachments: string[];
  createdAt: string;
  sender: TicketUser;
}

interface SupportTicketDetail {
  id: string;
  ticketNumber: number;
  subject: string;
  description: string;
  status: "OPEN" | "IN_PROGRESS" | "WAITING_ON_CLIENT" | "RESOLVED" | "CLOSED";
  priority: "LOW" | "MEDIUM" | "HIGH" | "URGENT";
  category:
    | "TECHNICAL"
    | "WHATSAPP_API"
    | "BILLING"
    | "FEATURE_REQUEST"
    | "BUG"
    | "ACCOUNT_ACCESS"
    | "OTHER";
  createdAt: string;
  updatedAt: string;
  lastRepliedAt: string | null;
  resolvedAt: string | null;
  closedAt: string | null;
  client: TicketClient;
  createdBy: TicketUser;
  assignedTo?: TicketUser | null;
  messages: TicketMessage[];
}

const STATUS_CONFIG: Record<
  string,
  { label: string; bg: string; text: string; border: string }
> = {
  OPEN: {
    label: "Open",
    bg: "bg-blue-50 text-blue-700",
    text: "text-blue-700",
    border: "border-blue-200",
  },
  IN_PROGRESS: {
    label: "In Progress",
    bg: "bg-amber-50 text-amber-700",
    text: "text-amber-700",
    border: "border-amber-200",
  },
  WAITING_ON_CLIENT: {
    label: "Waiting on Client",
    bg: "bg-purple-50 text-purple-700",
    text: "text-purple-700",
    border: "border-purple-200",
  },
  RESOLVED: {
    label: "Resolved",
    bg: "bg-emerald-50 text-emerald-700",
    text: "text-emerald-700",
    border: "border-emerald-200",
  },
  CLOSED: {
    label: "Closed",
    bg: "bg-slate-100 text-slate-600",
    text: "text-slate-600",
    border: "border-slate-200",
  },
};

const PRIORITY_CONFIG: Record<
  string,
  { label: string; bg: string; text: string; border: string }
> = {
  URGENT: {
    label: "Urgent",
    bg: "bg-red-50 text-red-700",
    text: "text-red-700",
    border: "border-red-200",
  },
  HIGH: {
    label: "High",
    bg: "bg-orange-50 text-orange-700",
    text: "text-orange-700",
    border: "border-orange-200",
  },
  MEDIUM: {
    label: "Medium",
    bg: "bg-blue-50 text-blue-700",
    text: "text-blue-700",
    border: "border-blue-200",
  },
  LOW: {
    label: "Low",
    bg: "bg-slate-100 text-slate-600",
    text: "text-slate-600",
    border: "border-slate-200",
  },
};

export default function AdminTicketDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;

  const [ticket, setTicket] = useState<SupportTicketDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Composer State
  const [activeTab, setActiveTab] = useState<"reply" | "note">("reply");
  const [replyMessage, setReplyMessage] = useState("");
  const [replyStatus, setReplyStatus] = useState<string>("WAITING_ON_CLIENT");
  const [submittingReply, setSubmittingReply] = useState(false);
  const [replyError, setReplyError] = useState<string | null>(null);

  // Status/Priority update states
  const [updatingStatus, setUpdatingStatus] = useState(false);

  const fetchTicket = useCallback(async () => {
    try {
      const res = await fetch(`/api/admin/tickets/${id}`);
      const data = await res.json();
      if (res.ok) {
        setTicket(data.ticket);
        if (data.ticket.status === "OPEN") {
          setReplyStatus("WAITING_ON_CLIENT");
        } else {
          setReplyStatus(data.ticket.status);
        }
      } else {
        setError(data.error || "Failed to load ticket details");
      }
    } catch {
      setError("Network error loading ticket details");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchTicket();
  }, [fetchTicket]);

  const handleUpdateTicket = async (
    updates: Partial<{
      status: SupportTicketDetail["status"];
      priority: SupportTicketDetail["priority"];
      category: SupportTicketDetail["category"];
    }>,
  ) => {
    if (!ticket) return;
    const prevTicket = ticket;

    // Optimistically update properties
    setTicket((prev) =>
      prev
        ? {
            ...prev,
            ...updates,
            updatedAt: new Date().toISOString(),
          }
        : null,
    );
    setUpdatingStatus(true);

    try {
      const res = await fetch(`/api/admin/tickets/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updates),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setTicket(prevTicket);
        alert(data?.error || "Failed to update ticket properties. Reverting.");
      }
    } catch (err) {
      console.error("Failed to update ticket properties:", err);
      setTicket(prevTicket);
      alert("Network error updating ticket. Reverting.");
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!replyMessage.trim() || !ticket) return;

    const savedMsg = replyMessage.trim();
    const isInternalNote = activeTab === "note";
    const prevTicket = ticket;
    const optimisticId = `opt-admin-msg-${Date.now()}`;

    const optimisticMessage: TicketMessage = {
      id: optimisticId,
      message: savedMsg,
      senderType: "ADMIN",
      isInternalNote,
      attachments: [],
      createdAt: new Date().toISOString(),
      sender: {
        id: "admin-current",
        name: "Super Admin",
        email: "",
        role: "ADMIN",
      },
    };

    // Optimistically update timeline and status immediately
    setTicket((prev) =>
      prev
        ? {
            ...prev,
            status: !isInternalNote
              ? (replyStatus as SupportTicketDetail["status"])
              : prev.status,
            updatedAt: new Date().toISOString(),
            lastRepliedAt: !isInternalNote
              ? new Date().toISOString()
              : prev.lastRepliedAt,
            messages: [...prev.messages, optimisticMessage],
          }
        : null,
    );
    setReplyMessage("");
    setSubmittingReply(true);
    setReplyError(null);

    try {
      const res = await fetch(`/api/admin/tickets/${id}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: savedMsg,
          isInternalNote,
          newStatus: !isInternalNote ? replyStatus : undefined,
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
        setReplyError(data?.error || "Failed to post message. Reverting.");
      }
    } catch {
      setTicket(prevTicket);
      setReplyError("Network error while sending message. Reverting.");
    } finally {
      setSubmittingReply(false);
    }
  };

  const handleDeleteTicket = async () => {
    if (
      !confirm(
        "Are you sure you want to permanently delete this ticket and all its messages?",
      )
    ) {
      return;
    }

    try {
      const res = await fetch(`/api/admin/tickets/${id}`, {
        method: "DELETE",
      });
      if (res.ok) {
        router.push("/admin/tickets");
      }
    } catch (err) {
      console.error(err);
    }
  };

  if (loading) {
    return (
      <div className="p-6 md:p-8 max-w-7xl mx-auto">
        <TicketDetailSkeleton />
      </div>
    );
  }

  if (error || !ticket) {
    return (
      <div className="p-8 max-w-7xl mx-auto">
        <div className="p-6 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4" />
            <span>{error || "Ticket not found"}</span>
          </div>
          <Link
            href="/admin/tickets"
            className="px-3 py-1 bg-slate-800 hover:bg-slate-700 text-white rounded-lg font-semibold"
          >
            Back to Tickets
          </Link>
        </div>
      </div>
    );
  }

  const statusConfig = STATUS_CONFIG[ticket.status] || STATUS_CONFIG.OPEN;
  const priorityConfig =
    PRIORITY_CONFIG[ticket.priority] || PRIORITY_CONFIG.MEDIUM;

  return (
    <div className="p-6 md:p-8 space-y-6 max-w-7xl mx-auto w-full font-sans antialiased text-slate-900">
      {/* Top Navigation & Status Actions Bar */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white border border-slate-200/90 rounded-3xl p-5 shadow-xs">
        <div className="flex items-center gap-3">
          <Link
            href="/admin/tickets"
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
            <div className="flex items-center gap-2 text-[11px] text-slate-500 mt-0.5">
              <span>
                Opened {new Date(ticket.createdAt).toLocaleDateString()}
              </span>
              <span>•</span>
              <span className="text-slate-800 font-semibold">
                {ticket.client.name}
              </span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Status Dropdown */}
          <select
            disabled={updatingStatus}
            value={ticket.status}
            onChange={(e) =>
              handleUpdateTicket({
                status: e.target.value as SupportTicketDetail["status"],
              })
            }
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold border ${statusConfig.bg} ${statusConfig.border} focus:outline-none cursor-pointer`}
          >
            <option value="OPEN">Status: Open</option>
            <option value="IN_PROGRESS">Status: In Progress</option>
            <option value="WAITING_ON_CLIENT">Status: Waiting on Client</option>
            <option value="RESOLVED">Status: Resolved</option>
            <option value="CLOSED">Status: Closed</option>
          </select>

          {/* Priority Dropdown */}
          <select
            disabled={updatingStatus}
            value={ticket.priority}
            onChange={(e) =>
              handleUpdateTicket({
                priority: e.target.value as SupportTicketDetail["priority"],
              })
            }
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold border ${priorityConfig.bg} ${priorityConfig.border} focus:outline-none cursor-pointer`}
          >
            <option value="LOW">Priority: Low</option>
            <option value="MEDIUM">Priority: Medium</option>
            <option value="HIGH">Priority: High</option>
            <option value="URGENT">Priority: Urgent</option>
          </select>

          <button
            onClick={handleDeleteTicket}
            className="p-2 rounded-xl text-red-600 hover:text-red-700 hover:bg-red-50 border border-red-200 transition-colors cursor-pointer"
            title="Delete Ticket"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Main Grid: Left Timeline vs Right Client Info */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Timeline & Conversation (2 Cols) */}
        <div className="lg:col-span-2 space-y-4">
          {/* Initial Ticket Ingestion Card */}
          <div className="p-6 rounded-3xl bg-white border border-slate-200/90 shadow-xs space-y-3">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-blue-50 border border-blue-100 text-blue-600 flex items-center justify-center font-bold text-xs">
                  {ticket.createdBy.name[0]?.toUpperCase() || "U"}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-slate-900">
                      {ticket.createdBy.name}
                    </span>
                    <span className="text-[10px] px-1.5 py-0.2 rounded bg-slate-100 text-slate-600 font-medium">
                      Reporter ({ticket.createdBy.role})
                    </span>
                  </div>
                  <p className="text-[10px] text-slate-500">
                    {ticket.createdBy.email}
                  </p>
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
              <span className="text-[10px] px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200 text-slate-600 flex items-center gap-1.5">
                <Tag className="h-3 w-3 text-slate-400" />
                Category: {ticket.category.replace("_", " ")}
              </span>
              <span className="text-[10px] px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200 text-slate-600 flex items-center gap-1.5">
                <Building2 className="h-3 w-3 text-blue-600" />
                Tenant: {ticket.client.name}
              </span>
            </div>
          </div>

          {/* Messages & Timeline Thread */}
          {ticket.messages.length > 0 && (
            <div className="space-y-3.5 pt-2">
              <div className="flex items-center gap-2 px-1">
                <MessageSquare className="h-3.5 w-3.5 text-slate-400" />
                <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Conversation & Internal Notes ({ticket.messages.length})
                </span>
              </div>

              {ticket.messages.map((msg) => {
                const isAdmin = msg.senderType === "ADMIN";
                const isInternalNote = msg.isInternalNote;

                return (
                  <div
                    key={msg.id}
                    className={`p-5 rounded-3xl border transition-all ${
                      isInternalNote
                        ? "bg-amber-50/70 border-amber-200/90 shadow-2xs"
                        : isAdmin
                          ? "bg-blue-50/40 border-blue-200 shadow-2xs"
                          : "bg-white border-slate-200/90 shadow-2xs"
                    }`}
                  >
                    <div className="flex items-center justify-between mb-2 pb-2 border-b border-slate-100">
                      <div className="flex items-center gap-2">
                        <div
                          className={`w-7 h-7 rounded-lg flex items-center justify-center font-bold text-xs ${
                            isInternalNote
                              ? "bg-amber-100 text-amber-800 border border-amber-300"
                              : isAdmin
                                ? "bg-blue-600 text-white shadow-xs"
                                : "bg-slate-100 text-slate-700"
                          }`}
                        >
                          {isInternalNote ? (
                            <Lock className="h-3.5 w-3.5" />
                          ) : (
                            msg.sender.name[0]?.toUpperCase() || "U"
                          )}
                        </div>

                        <span className="text-xs font-bold text-slate-900">
                          {msg.sender.name}
                        </span>

                        {isInternalNote ? (
                          <span className="text-[9px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-300 flex items-center gap-1 uppercase tracking-wider">
                            <Lock className="h-2.5 w-2.5" /> Staff Internal Note
                          </span>
                        ) : isAdmin ? (
                          <span className="text-[9px] font-semibold px-2 py-0.5 rounded-full bg-blue-100 text-blue-700 border border-blue-200 uppercase tracking-wider">
                            Support Team
                          </span>
                        ) : (
                          <span className="text-[9px] font-medium px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                            Client
                          </span>
                        )}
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
                            <Paperclip className="h-3 w-3" /> Attachment{" "}
                            {idx + 1}
                          </a>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* Reply / Internal Note Composer */}
          <div className="p-6 rounded-3xl bg-white border border-slate-200/90 shadow-md space-y-3 mt-4">
            {/* Tabs */}
            <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
              <button
                type="button"
                onClick={() => setActiveTab("reply")}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer ${
                  activeTab === "reply"
                    ? "bg-blue-600 text-white shadow-xs"
                    : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
                }`}
              >
                <Send className="h-3.5 w-3.5" />
                <span>Public Reply</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab("note")}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer ${
                  activeTab === "note"
                    ? "bg-amber-600 text-white shadow-xs"
                    : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
                }`}
              >
                <Lock className="h-3.5 w-3.5" />
                <span>Internal Staff Note</span>
              </button>
            </div>

            {activeTab === "note" && (
              <div className="p-3 rounded-2xl bg-amber-50 border border-amber-200 text-amber-800 text-xs flex items-center gap-2">
                <Lock className="h-4 w-4 shrink-0 text-amber-600" />
                <span>
                  Internal notes are strictly private to Super Admins. The
                  client organization will never see this message.
                </span>
              </div>
            )}

            {replyError && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs">
                {replyError}
              </div>
            )}

            <form onSubmit={handleSendMessage} className="space-y-3">
              <textarea
                required
                rows={4}
                value={replyMessage}
                onChange={(e) => setReplyMessage(e.target.value)}
                placeholder={
                  activeTab === "note"
                    ? "Write private staff note or debugging logs..."
                    : "Write public response to the client organization..."
                }
                className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-3 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-500 focus:bg-white transition-colors"
              />

              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 pt-2">
                {activeTab === "reply" ? (
                  <div className="flex items-center gap-2 text-xs">
                    <span className="text-slate-500">Next Status:</span>
                    <select
                      value={replyStatus}
                      onChange={(e) => setReplyStatus(e.target.value)}
                      className="bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1.5 text-xs text-slate-700 focus:outline-none focus:border-blue-500 focus:bg-white"
                    >
                      <option value="WAITING_ON_CLIENT">
                        Waiting on Client
                      </option>
                      <option value="IN_PROGRESS">In Progress</option>
                      <option value="RESOLVED">Resolved</option>
                      <option value="CLOSED">Closed</option>
                      <option value="OPEN">Keep Open</option>
                    </select>
                  </div>
                ) : (
                  <div className="text-[11px] text-slate-500">
                    Status will remain unchanged for internal notes.
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submittingReply || !replyMessage.trim()}
                  className={`px-5 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 text-white disabled:opacity-50 transition-all shadow-md cursor-pointer ${
                    activeTab === "note"
                      ? "bg-amber-600 hover:bg-amber-500 shadow-amber-600/20"
                      : "bg-blue-600 hover:bg-blue-500 shadow-blue-600/20"
                  }`}
                >
                  {activeTab === "note" ? (
                    <>
                      <Lock className="h-3.5 w-3.5" />
                      <span>
                        {submittingReply
                          ? "Saving Note..."
                          : "Save Internal Note"}
                      </span>
                    </>
                  ) : (
                    <>
                      <Send className="h-3.5 w-3.5" />
                      <span>
                        {submittingReply ? "Sending..." : "Send Reply"}
                      </span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>

        {/* Right Sidebar: Client Details & Ticket Summary */}
        <div className="space-y-4">
          {/* Client Organization Card */}
          <div className="p-6 rounded-3xl bg-white border border-slate-200/90 shadow-xs space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <Building2 className="h-4 w-4 text-blue-600" />
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900">
                  Client Workspace
                </h3>
              </div>
              <Link
                href={`/admin/clients/${ticket.client.id}`}
                className="text-[11px] text-blue-600 hover:text-blue-700 flex items-center gap-1 font-semibold"
              >
                <span>Config</span>
                <ExternalLink className="h-3 w-3" />
              </Link>
            </div>

            <div className="space-y-2.5 text-xs">
              <div className="flex justify-between items-center">
                <span className="text-slate-500">Organization:</span>
                <span className="font-semibold text-slate-900">
                  {ticket.client.name}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-500">Slug:</span>
                <span className="font-mono text-slate-700">
                  {ticket.client.slug}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-500">Plan:</span>
                <span className="uppercase font-bold text-[10px] px-2 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200">
                  {ticket.client.plan}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-500">Workspace Status:</span>
                <span
                  className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                    ticket.client.isActive !== false
                      ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                      : "bg-red-50 text-red-700 border border-red-200"
                  }`}
                >
                  {ticket.client.isActive !== false ? "Active" : "Suspended"}
                </span>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100">
              <Link
                href={`/dashboard/${ticket.client.slug}`}
                target="_blank"
                className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-semibold transition-colors border border-slate-200"
              >
                <span>Impersonate Dashboard</span>
                <ExternalLink className="h-3.5 w-3.5 text-slate-400" />
              </Link>
            </div>
          </div>

          {/* Ticket Information Card */}
          <div className="p-6 rounded-3xl bg-white border border-slate-200/90 shadow-xs space-y-3 text-xs">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 pb-2 border-b border-slate-100 flex items-center gap-2">
              <Shield className="h-4 w-4 text-purple-600" />
              Ticket Audit
            </h3>

            <div className="space-y-2.5">
              <div className="flex justify-between items-center">
                <span className="text-slate-500">Ticket ID:</span>
                <span className="font-mono text-slate-700 text-[11px] truncate max-w-37.5">
                  {ticket.id}
                </span>
              </div>

              <div className="flex justify-between items-center">
                <span className="text-slate-500">Created:</span>
                <span className="text-slate-700 text-[11px]">
                  {new Date(ticket.createdAt).toLocaleDateString()}
                </span>
              </div>

              <div className="flex justify-between items-center">
                <span className="text-slate-500">Last Replied:</span>
                <span className="text-slate-700 text-[11px]">
                  {ticket.lastRepliedAt
                    ? new Date(ticket.lastRepliedAt).toLocaleString()
                    : "No reply yet"}
                </span>
              </div>

              {ticket.resolvedAt && (
                <div className="flex justify-between items-center">
                  <span className="text-slate-500">Resolved At:</span>
                  <span className="text-emerald-600 font-semibold text-[11px]">
                    {new Date(ticket.resolvedAt).toLocaleDateString()}
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
