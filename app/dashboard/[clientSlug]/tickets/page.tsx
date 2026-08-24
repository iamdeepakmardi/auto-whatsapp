// app/dashboard/[clientSlug]/tickets/page.tsx
"use client";

import React, { useEffect, useState, useCallback } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import {
  LifeBuoy,
  Search,
  Plus,
  Clock,
  CheckCircle2,
  AlertTriangle,
  MessageSquare,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  X,
  Tag,
  ArrowUpRight,
  UploadCloud,
} from "lucide-react";
import { TicketsListSkeleton } from "@/components/Skeleton";

interface TicketUser {
  id: string;
  name: string;
  email: string;
}

interface TicketMessageSummary {
  id: string;
  message: string;
  createdAt: string;
  senderType: string;
}

interface ClientSupportTicket {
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
  createdBy: TicketUser;
  _count: {
    messages: number;
  };
  messages: TicketMessageSummary[];
}

interface ClientTicketMetrics {
  TOTAL: number;
  OPEN: number;
  IN_PROGRESS: number;
  WAITING_ON_CLIENT: number;
  RESOLVED: number;
  CLOSED: number;
}

const STATUS_CONFIG: Record<
  string,
  { label: string; bg: string; text: string; border: string }
> = {
  OPEN: {
    label: "Under Review",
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
    label: "Waiting on You",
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
    label: "Normal",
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

const CATEGORIES = [
  { id: "ALL", label: "All Categories" },
  { id: "TECHNICAL", label: "Technical Issue" },
  { id: "WHATSAPP_API", label: "WhatsApp & Meta Webhook" },
  { id: "BILLING", label: "Plan & Billing" },
  { id: "FEATURE_REQUEST", label: "Feature Request" },
  { id: "BUG", label: "Bug Report" },
  { id: "ACCOUNT_ACCESS", label: "Team & Account" },
  { id: "OTHER", label: "Other Support" },
];

export default function ClientTicketsPage() {
  const params = useParams();
  const clientSlug = params.clientSlug as string;

  const [tickets, setTickets] = useState<ClientSupportTicket[]>([]);
  const [metrics, setMetrics] = useState<ClientTicketMetrics>({
    TOTAL: 0,
    OPEN: 0,
    IN_PROGRESS: 0,
    WAITING_ON_CLIENT: 0,
    RESOLVED: 0,
    CLOSED: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filters
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [priorityFilter, setPriorityFilter] = useState("ALL");
  const [categoryFilter, setCategoryFilter] = useState("ALL");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);

  // Modal & Form State
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newSubject, setNewSubject] = useState("");
  const [newDescription, setNewDescription] = useState("");
  const [newCategory, setNewCategory] = useState("TECHNICAL");
  const [newPriority, setNewPriority] = useState("MEDIUM");
  const [attachmentUrl, setAttachmentUrl] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  // File upload state for attachments
  const [uploadingFile, setUploadingFile] = useState(false);
  const [uploadSuccess, setUploadSuccess] = useState(false);

  const fetchTickets = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      let url = `/api/clients/${clientSlug}/tickets?page=${page}&limit=15`;
      if (search.trim()) url += `&search=${encodeURIComponent(search.trim())}`;
      if (statusFilter !== "ALL") url += `&status=${statusFilter}`;
      if (priorityFilter !== "ALL") url += `&priority=${priorityFilter}`;
      if (categoryFilter !== "ALL") url += `&category=${categoryFilter}`;

      const res = await fetch(url);
      const data = await res.json();
      if (res.ok) {
        setTickets(data.tickets || []);
        setMetrics(
          data.metrics || {
            TOTAL: 0,
            OPEN: 0,
            IN_PROGRESS: 0,
            WAITING_ON_CLIENT: 0,
            RESOLVED: 0,
            CLOSED: 0,
          },
        );
        setTotalPages(data.totalPages || 1);
        setTotal(data.total || 0);
      } else {
        setError(data.error || "Failed to load support tickets");
      }
    } catch {
      setError("Network error. Failed to load support tickets.");
    } finally {
      setLoading(false);
    }
  }, [clientSlug, page, search, statusFilter, priorityFilter, categoryFilter]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchTickets();
  }, [fetchTickets]);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingFile(true);
    setUploadSuccess(false);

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
        setUploadSuccess(true);
      } else {
        alert(data.error || "Failed to upload attachment");
      }
    } catch (err) {
      console.error(err);
      alert("Error uploading attachment file");
    } finally {
      setUploadingFile(false);
    }
  };

  const handleCreateTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSubject.trim() || !newDescription.trim()) return;

    const prevTickets = tickets;
    const prevMetrics = metrics;
    const prevTotal = total;
    const optimisticId = `opt-tkt-${Date.now()}`;

    const optimisticTicket: ClientSupportTicket = {
      id: optimisticId,
      ticketNumber: (total || 0) + 1,
      subject: newSubject.trim(),
      description: newDescription.trim(),
      category: newCategory as ClientSupportTicket["category"],
      priority: newPriority as ClientSupportTicket["priority"],
      status: "OPEN",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      lastRepliedAt: null,
      createdBy: {
        id: "user-current",
        name: "You",
        email: "",
      },
      _count: {
        messages: 1,
      },
      messages: [
        {
          id: `opt-msg-${Date.now()}`,
          message: newDescription.trim(),
          createdAt: new Date().toISOString(),
          senderType: "CLIENT",
        },
      ],
    };

    // Optimistically update tickets list, metrics, and close modal immediately
    setTickets((prev) => [optimisticTicket, ...prev]);
    setTotal((prev) => prev + 1);
    setMetrics((prev) => ({
      ...prev,
      TOTAL: (prev.TOTAL || 0) + 1,
      OPEN: (prev.OPEN || 0) + 1,
    }));
    setShowCreateModal(false);
    setNewSubject("");
    setNewDescription("");
    setNewCategory("TECHNICAL");
    setNewPriority("MEDIUM");
    setAttachmentUrl("");
    setUploadSuccess(false);
    setSubmitting(true);
    setCreateError(null);

    try {
      const res = await fetch(`/api/clients/${clientSlug}/tickets`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subject: optimisticTicket.subject,
          description: optimisticTicket.description,
          category: optimisticTicket.category,
          priority: optimisticTicket.priority,
          attachments: attachmentUrl ? [attachmentUrl] : [],
        }),
      });

      const data = await res.json().catch(() => null);
      if (res.ok && data?.ticket) {
        setTickets((prev) =>
          prev.map((t) =>
            t.id === optimisticId ? { ...t, ...data.ticket } : t,
          ),
        );
      } else {
        // Rollback
        setTickets(prevTickets);
        setMetrics(prevMetrics);
        setTotal(prevTotal);
        alert(data?.error || "Failed to submit ticket. Reverting.");
      }
    } catch {
      setTickets(prevTickets);
      setMetrics(prevMetrics);
      setTotal(prevTotal);
      alert("Network error creating ticket. Reverting.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="p-6 md:p-8 space-y-6 max-w-6xl mx-auto w-full font-sans antialiased text-slate-900">
      {/* Top Banner */}
      <div className="bg-white border border-slate-200/90 rounded-3xl p-6 sm:p-7 shadow-xs flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 relative overflow-hidden">
        <div className="absolute right-0 top-0 w-80 h-full bg-linear-to-l from-blue-50/60 to-transparent pointer-events-none" />

        <div className="relative z-10">
          <div className="flex items-center gap-2 mb-1.5">
            <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
              Direct Engineering Support
            </span>
          </div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">
            Help Desk & Support Tickets
          </h1>
          <p className="text-xs text-slate-500 mt-1 max-w-xl">
            Submit questions, report issues, or request configuration changes.
            Our support team monitors and responds directly to your tickets.
          </p>
        </div>

        <div className="flex items-center gap-2.5 relative z-10">
          <button
            onClick={() => fetchTickets()}
            className="p-2.5 rounded-xl bg-slate-50 hover:bg-slate-100 text-slate-600 border border-slate-200 transition-colors"
            title="Refresh tickets"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
          </button>
          <button
            onClick={() => setShowCreateModal(true)}
            className="px-4 py-2.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 shadow-md shadow-blue-500/20 transition-all cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>New Support Ticket</span>
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
        <div
          onClick={() => {
            setStatusFilter("ALL");
            setPage(1);
          }}
          className={`p-4 rounded-2xl border transition-all cursor-pointer ${
            statusFilter === "ALL"
              ? "bg-white border-blue-500 shadow-sm"
              : "bg-white/80 border-slate-200/90 hover:border-slate-300"
          }`}
        >
          <div className="flex items-center justify-between text-slate-500 text-xs mb-1">
            <span className="font-medium">Total Tickets</span>
            <LifeBuoy className="h-4 w-4 text-blue-500" />
          </div>
          <div className="text-2xl font-bold text-slate-900 tracking-tight">
            {metrics.TOTAL}
          </div>
          <p className="text-[10px] text-slate-400 mt-0.5">
            Your submitted tickets
          </p>
        </div>

        <div
          onClick={() => {
            setStatusFilter("OPEN");
            setPage(1);
          }}
          className={`p-4 rounded-2xl border transition-all cursor-pointer ${
            statusFilter === "OPEN"
              ? "bg-white border-blue-500 shadow-sm"
              : "bg-white/80 border-slate-200/90 hover:border-slate-300"
          }`}
        >
          <div className="flex items-center justify-between text-slate-500 text-xs mb-1">
            <span className="font-medium">Under Review</span>
            <Clock className="h-4 w-4 text-blue-500" />
          </div>
          <div className="text-2xl font-bold text-blue-600 tracking-tight">
            {metrics.OPEN}
          </div>
          <p className="text-[10px] text-slate-400 mt-0.5">
            Waiting for initial reply
          </p>
        </div>

        <div
          onClick={() => {
            setStatusFilter("WAITING_ON_CLIENT");
            setPage(1);
          }}
          className={`p-4 rounded-2xl border transition-all cursor-pointer ${
            statusFilter === "WAITING_ON_CLIENT"
              ? "bg-white border-purple-500 shadow-sm"
              : "bg-white/80 border-slate-200/90 hover:border-slate-300"
          }`}
        >
          <div className="flex items-center justify-between text-slate-500 text-xs mb-1">
            <span className="font-medium">Waiting on You</span>
            <MessageSquare className="h-4 w-4 text-purple-500" />
          </div>
          <div className="text-2xl font-bold text-purple-600 tracking-tight">
            {metrics.WAITING_ON_CLIENT}
          </div>
          <p className="text-[10px] text-slate-400 mt-0.5">
            Support replied & awaiting input
          </p>
        </div>

        <div
          onClick={() => {
            setStatusFilter("RESOLVED");
            setPage(1);
          }}
          className={`p-4 rounded-2xl border transition-all cursor-pointer ${
            statusFilter === "RESOLVED"
              ? "bg-white border-emerald-500 shadow-sm"
              : "bg-white/80 border-slate-200/90 hover:border-slate-300"
          }`}
        >
          <div className="flex items-center justify-between text-slate-500 text-xs mb-1">
            <span className="font-medium">Resolved</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-500" />
          </div>
          <div className="text-2xl font-bold text-emerald-600 tracking-tight">
            {metrics.RESOLVED}
          </div>
          <p className="text-[10px] text-slate-400 mt-0.5">
            Successfully closed
          </p>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-2xs flex flex-wrap gap-3 items-center justify-between">
        <div className="flex-1 min-w-60 relative">
          <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search by ticket # or keyword..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-500 focus:bg-white transition-colors"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Status Filter */}
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-700 focus:outline-none focus:border-blue-500 focus:bg-white"
          >
            <option value="ALL">All Statuses</option>
            <option value="OPEN">Under Review</option>
            <option value="IN_PROGRESS">In Progress</option>
            <option value="WAITING_ON_CLIENT">Waiting on You</option>
            <option value="RESOLVED">Resolved</option>
            <option value="CLOSED">Closed</option>
          </select>

          {/* Category Filter */}
          <select
            value={categoryFilter}
            onChange={(e) => {
              setCategoryFilter(e.target.value);
              setPage(1);
            }}
            className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-700 focus:outline-none focus:border-blue-500 focus:bg-white"
          >
            {CATEGORIES.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.label}
              </option>
            ))}
          </select>

          {(search ||
            statusFilter !== "ALL" ||
            priorityFilter !== "ALL" ||
            categoryFilter !== "ALL") && (
            <button
              onClick={() => {
                setSearch("");
                setStatusFilter("ALL");
                setPriorityFilter("ALL");
                setCategoryFilter("ALL");
                setPage(1);
              }}
              className="px-2.5 py-2 text-xs text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-xl transition-colors"
            >
              Reset
            </button>
          )}
        </div>
      </div>

      {/* Ticket List Cards */}
      {loading ? (
        <TicketsListSkeleton count={4} />
      ) : error ? (
        <div className="p-6 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4" />
            <span>{error}</span>
          </div>
          <button
            onClick={() => fetchTickets()}
            className="px-3 py-1 bg-red-100 hover:bg-red-200 rounded-lg font-semibold"
          >
            Retry
          </button>
        </div>
      ) : tickets.length === 0 ? (
        <div className="p-12 text-center bg-white border border-slate-200/90 rounded-3xl flex flex-col items-center shadow-2xs">
          <div className="w-14 h-14 rounded-2xl bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-600 mb-4 shadow-xs">
            <LifeBuoy className="h-7 w-7" />
          </div>
          <h3 className="text-sm font-bold text-slate-900">
            No Support Tickets Yet
          </h3>
          <p className="text-xs text-slate-500 max-w-sm mt-1 mb-5">
            Need help with your WhatsApp integration, AI agent instructions, or
            lead automations? Create a support ticket and our team will assist
            you.
          </p>
          <button
            onClick={() => setShowCreateModal(true)}
            className="px-4 py-2.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 shadow-md shadow-blue-500/20 cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>Create First Ticket</span>
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {tickets.map((ticket) => {
            const statusConfig =
              STATUS_CONFIG[ticket.status] || STATUS_CONFIG.OPEN;
            const priorityConfig =
              PRIORITY_CONFIG[ticket.priority] || PRIORITY_CONFIG.MEDIUM;

            return (
              <Link
                key={ticket.id}
                href={`/dashboard/${clientSlug}/tickets/${ticket.id}`}
                className="block p-5 rounded-2xl bg-white border border-slate-200/90 hover:border-blue-500/60 hover:shadow-md transition-all group shadow-2xs"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-start gap-3.5 min-w-0 flex-1">
                    <div className="w-10 h-10 rounded-xl bg-slate-50 border border-slate-200 text-slate-700 flex flex-col items-center justify-center font-bold text-xs shrink-0 mt-0.5 group-hover:bg-blue-50 group-hover:text-blue-600 group-hover:border-blue-200 transition-colors">
                      <span className="text-[9px] text-slate-400">#</span>
                      <span className="text-xs font-mono font-bold">
                        {ticket.ticketNumber}
                      </span>
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2 mb-1">
                        <h3 className="text-sm font-bold text-slate-900 group-hover:text-blue-600 transition-colors truncate">
                          {ticket.subject}
                        </h3>

                        {/* Status Badge */}
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${statusConfig.bg} ${statusConfig.border}`}
                        >
                          {statusConfig.label}
                        </span>

                        {/* Priority Badge */}
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${priorityConfig.bg} ${priorityConfig.border}`}
                        >
                          {priorityConfig.label}
                        </span>

                        {/* Category */}
                        <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-slate-100 border border-slate-200 text-slate-600 flex items-center gap-1">
                          <Tag className="h-2.5 w-2.5 text-slate-400" />
                          {ticket.category.replace("_", " ")}
                        </span>
                      </div>

                      <p className="text-xs text-slate-500 line-clamp-1 mb-2">
                        {ticket.description}
                      </p>

                      <div className="flex flex-wrap items-center gap-y-1 gap-x-4 text-[11px] text-slate-400">
                        <div className="flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          <span>
                            Opened{" "}
                            {new Date(ticket.createdAt).toLocaleDateString()}
                          </span>
                        </div>

                        <div className="flex items-center gap-1">
                          <MessageSquare className="h-3 w-3" />
                          <span>{ticket._count.messages} responses</span>
                        </div>

                        {ticket.lastRepliedAt && (
                          <div className="flex items-center gap-1 text-slate-600 font-medium">
                            <span>
                              Last update:{" "}
                              {new Date(
                                ticket.lastRepliedAt,
                              ).toLocaleDateString()}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 text-xs font-semibold text-blue-600 shrink-0 self-end sm:self-center">
                    <span>View Conversation</span>
                    <ArrowUpRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </div>
                </div>
              </Link>
            );
          })}

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between p-4 bg-white border border-slate-200 rounded-2xl text-xs text-slate-500 mt-4">
              <span>
                Showing {(page - 1) * 15 + 1} to {Math.min(page * 15, total)} of{" "}
                {total} tickets
              </span>
              <div className="flex items-center gap-2">
                <button
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-30 disabled:pointer-events-none"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <span className="font-semibold text-slate-900">
                  {page} / {totalPages}
                </span>
                <button
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-30 disabled:pointer-events-none"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Create Support Ticket Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white border border-slate-200 rounded-3xl max-w-xl w-full p-6 sm:p-7 shadow-2xl space-y-4 my-8 animate-in fade-in">
            <div className="flex justify-between items-center pb-3 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-blue-50 border border-blue-100 text-blue-600 flex items-center justify-center font-bold shadow-xs">
                  <LifeBuoy className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    New Support Ticket
                  </h3>
                  <p className="text-xs text-slate-500">
                    Reach our technical and product support team directly
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowCreateModal(false)}
                className="text-slate-400 hover:text-slate-600 p-1.5 rounded-lg hover:bg-slate-100 transition-colors"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {createError && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs">
                {createError}
              </div>
            )}

            <form onSubmit={handleCreateTicket} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Category *
                  </label>
                  <select
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs text-slate-900 focus:outline-none focus:border-blue-500 focus:bg-white"
                  >
                    {CATEGORIES.filter((c) => c.id !== "ALL").map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Priority / Urgency
                  </label>
                  <select
                    value={newPriority}
                    onChange={(e) => setNewPriority(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs text-slate-900 focus:outline-none focus:border-blue-500 focus:bg-white"
                  >
                    <option value="LOW">Low - General Question</option>
                    <option value="MEDIUM">Normal - Standard Inquiry</option>
                    <option value="HIGH">High - Workflow Impacted</option>
                    <option value="URGENT">Urgent - Service Disruption</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Subject *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. WhatsApp QR disconnected or AI prompt update needed"
                  value={newSubject}
                  onChange={(e) => setNewSubject(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-500 focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Description & Details *
                </label>
                <textarea
                  required
                  rows={4}
                  placeholder="Please describe the issue in detail, including phone numbers, steps to reproduce, or error messages encountered..."
                  value={newDescription}
                  onChange={(e) => setNewDescription(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-500 focus:bg-white"
                />
              </div>

              {/* Attachment upload */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Attach Screenshot or Log File (Optional)
                </label>
                <div className="flex items-center gap-3">
                  <label className="flex items-center gap-2 px-3 py-2 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-xl text-xs font-medium text-slate-700 cursor-pointer transition-colors">
                    <UploadCloud className="h-4 w-4 text-blue-600" />
                    <span>
                      {uploadingFile
                        ? "Uploading..."
                        : "Upload Screenshot/File"}
                    </span>
                    <input
                      type="file"
                      disabled={uploadingFile}
                      onChange={handleFileUpload}
                      className="hidden"
                    />
                  </label>
                  {uploadSuccess && (
                    <span className="text-xs text-emerald-600 flex items-center gap-1 font-medium">
                      <CheckCircle2 className="h-4 w-4" /> File attached
                    </span>
                  )}
                </div>
              </div>

              <div className="flex justify-end gap-2.5 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 border border-slate-200 hover:bg-slate-50 rounded-xl text-xs text-slate-600 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting || uploadingFile}
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-semibold disabled:opacity-50 transition-all shadow-md shadow-blue-500/20 cursor-pointer"
                >
                  {submitting ? "Submitting..." : "Submit Ticket"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
