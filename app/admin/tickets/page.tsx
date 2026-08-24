// app/admin/tickets/page.tsx
"use client";

import React, { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import {
  LifeBuoy,
  Search,
  Plus,
  AlertTriangle,
  Clock,
  CheckCircle2,
  MessageSquare,
  Building2,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  X,
  User,
  Tag,
  ArrowUpRight,
} from "lucide-react";
import { TicketsListSkeleton } from "@/components/Skeleton";

interface TicketClient {
  id: string;
  name: string;
  slug: string;
  plan: string;
  primaryColor?: string;
}

interface TicketUser {
  id: string;
  name: string;
  email: string;
  role: string;
}

interface TicketMessageSummary {
  id: string;
  message: string;
  createdAt: string;
  senderType: string;
  isInternalNote: boolean;
}

interface SupportTicket {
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
  client: TicketClient;
  createdBy: TicketUser;
  assignedTo?: TicketUser | null;
  _count: {
    messages: number;
  };
  messages: TicketMessageSummary[];
}

interface Metrics {
  TOTAL: number;
  OPEN: number;
  IN_PROGRESS: number;
  WAITING_ON_CLIENT: number;
  RESOLVED: number;
  CLOSED: number;
  urgentCount: number;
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

const CATEGORIES = [
  { id: "ALL", label: "All Categories" },
  { id: "TECHNICAL", label: "Technical Issue" },
  { id: "WHATSAPP_API", label: "WhatsApp & Meta API" },
  { id: "BILLING", label: "Billing & Plans" },
  { id: "FEATURE_REQUEST", label: "Feature Request" },
  { id: "BUG", label: "Bug Report" },
  { id: "ACCOUNT_ACCESS", label: "Account & Permissions" },
  { id: "OTHER", label: "Other" },
];

export default function AdminTicketsPage() {
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [metrics, setMetrics] = useState<Metrics>({
    TOTAL: 0,
    OPEN: 0,
    IN_PROGRESS: 0,
    WAITING_ON_CLIENT: 0,
    RESOLVED: 0,
    CLOSED: 0,
    urgentCount: 0,
  });
  const [clientsList, setClientsList] = useState<
    { id: string; name: string }[]
  >([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filters & Search
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [priorityFilter, setPriorityFilter] = useState("ALL");
  const [categoryFilter, setCategoryFilter] = useState("ALL");
  const [clientFilter, setClientFilter] = useState("ALL");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);

  // Create Ticket Modal State
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newTicket, setNewTicket] = useState({
    clientId: "",
    subject: "",
    description: "",
    priority: "MEDIUM",
    category: "TECHNICAL",
    initialMessage: "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  // Fetch client list for filter dropdown & create modal
  const fetchClientsList = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/clients");
      if (res.ok) {
        const data = await res.json();
        setClientsList(data.clients || []);
      }
    } catch {
      // Non-critical
    }
  }, []);

  const fetchTickets = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      let url = `/api/admin/tickets?page=${page}&limit=20`;
      if (search.trim()) url += `&search=${encodeURIComponent(search.trim())}`;
      if (statusFilter !== "ALL") url += `&status=${statusFilter}`;
      if (priorityFilter !== "ALL") url += `&priority=${priorityFilter}`;
      if (categoryFilter !== "ALL") url += `&category=${categoryFilter}`;
      if (clientFilter !== "ALL") url += `&clientId=${clientFilter}`;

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
            urgentCount: 0,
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
  }, [
    page,
    search,
    statusFilter,
    priorityFilter,
    categoryFilter,
    clientFilter,
  ]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchClientsList();
  }, [fetchClientsList]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchTickets();
  }, [fetchTickets]);

  const handleCreateTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (
      !newTicket.clientId ||
      !newTicket.subject.trim() ||
      !newTicket.description.trim()
    )
      return;

    const prevTickets = tickets;
    const prevMetrics = metrics;
    const prevTotal = total;
    const optimisticId = `opt-admin-tkt-${Date.now()}`;
    const selectedClient = clientsList.find((c) => c.id === newTicket.clientId);

    const optimisticTicket: SupportTicket = {
      id: optimisticId,
      ticketNumber: (total || 0) + 1,
      subject: newTicket.subject.trim(),
      description: newTicket.description.trim(),
      priority: newTicket.priority as SupportTicket["priority"],
      category: newTicket.category as SupportTicket["category"],
      status: "OPEN",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      lastRepliedAt: null,
      client: {
        id: newTicket.clientId,
        name: selectedClient?.name || "Client",
        slug: "",
        plan: "starter",
      },
      createdBy: {
        id: "admin-current",
        name: "Super Admin",
        email: "",
        role: "ADMIN",
      },
      assignedTo: null,
      _count: {
        messages: newTicket.initialMessage ? 1 : 0,
      },
      messages: newTicket.initialMessage
        ? [
            {
              id: `opt-msg-${Date.now()}`,
              message: newTicket.initialMessage.trim(),
              createdAt: new Date().toISOString(),
              senderType: "ADMIN",
              isInternalNote: false,
            },
          ]
        : [],
    };

    // Optimistically update tickets list, metrics, and close modal immediately
    setTickets((prev) => [optimisticTicket, ...prev]);
    setTotal((prev) => prev + 1);
    setMetrics((prev) => ({
      ...prev,
      TOTAL: (prev.TOTAL || 0) + 1,
      OPEN: (prev.OPEN || 0) + 1,
      urgentCount:
        newTicket.priority === "URGENT"
          ? (prev.urgentCount || 0) + 1
          : prev.urgentCount,
    }));
    setShowCreateModal(false);
    setNewTicket({
      clientId: "",
      subject: "",
      description: "",
      priority: "MEDIUM",
      category: "TECHNICAL",
      initialMessage: "",
    });
    setSubmitting(true);
    setCreateError(null);

    try {
      const res = await fetch("/api/admin/tickets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newTicket),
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
        alert(data?.error || "Failed to create support ticket. Reverting.");
      }
    } catch {
      setTickets(prevTickets);
      setMetrics(prevMetrics);
      setTotal(prevTotal);
      alert("Network error creating support ticket. Reverting.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleQuickStatusChange = async (
    ticketId: string,
    newStatus: string,
  ) => {
    const prevTickets = tickets;

    // Optimistically update status in list
    setTickets((prev) =>
      prev.map((t) =>
        t.id === ticketId
          ? { ...t, status: newStatus as SupportTicket["status"] }
          : t,
      ),
    );

    try {
      const res = await fetch(`/api/admin/tickets/${ticketId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });

      if (!res.ok) {
        setTickets(prevTickets);
        const data = await res.json().catch(() => null);
        alert(data?.error || "Failed to update ticket status. Reverting.");
      }
    } catch (err) {
      console.error(err);
      setTickets(prevTickets);
      alert("Network error updating ticket status. Reverting.");
    }
  };

  return (
    <div className="p-6 md:p-8 space-y-6 max-w-7xl mx-auto w-full font-sans antialiased text-slate-900">
      {/* Header Banner */}
      <div className="bg-white border border-slate-200/90 rounded-3xl p-6 sm:p-7 shadow-xs flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 relative overflow-hidden">
        <div className="absolute right-0 top-0 w-80 h-full bg-linear-to-l from-blue-50/60 to-transparent pointer-events-none" />

        <div className="relative z-10">
          <div className="flex items-center gap-2.5 mb-1.5">
            <span className="text-[10px] uppercase font-bold px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200 tracking-wider">
              Super Admin Help Desk
            </span>
          </div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">
            Multi-Tenant Support Queue
          </h1>
          <p className="text-xs text-slate-500 mt-1 max-w-xl">
            Manage broker tenant inquiries, resolve technical issues, monitor
            SLA escalations, and collaborate via internal notes.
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
            <span>Open Admin Ticket</span>
          </button>
        </div>
      </div>

      {/* KPI Metrics Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
        <div
          onClick={() => {
            setStatusFilter("ALL");
            setPriorityFilter("ALL");
            setPage(1);
          }}
          className={`p-4 rounded-2xl border transition-all cursor-pointer ${
            statusFilter === "ALL" && priorityFilter === "ALL"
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
            All recorded issues
          </p>
        </div>

        <div
          onClick={() => {
            setStatusFilter("OPEN");
            setPriorityFilter("ALL");
            setPage(1);
          }}
          className={`p-4 rounded-2xl border transition-all cursor-pointer ${
            statusFilter === "OPEN"
              ? "bg-white border-blue-500 shadow-sm"
              : "bg-white/80 border-slate-200/90 hover:border-slate-300"
          }`}
        >
          <div className="flex items-center justify-between text-slate-500 text-xs mb-1">
            <span className="font-medium">Open</span>
            <Clock className="h-4 w-4 text-blue-500" />
          </div>
          <div className="text-2xl font-bold text-blue-600 tracking-tight">
            {metrics.OPEN}
          </div>
          <p className="text-[10px] text-slate-400 mt-0.5">
            Awaiting admin review
          </p>
        </div>

        <div
          onClick={() => {
            setStatusFilter("IN_PROGRESS");
            setPriorityFilter("ALL");
            setPage(1);
          }}
          className={`p-4 rounded-2xl border transition-all cursor-pointer ${
            statusFilter === "IN_PROGRESS"
              ? "bg-white border-amber-500 shadow-sm"
              : "bg-white/80 border-slate-200/90 hover:border-slate-300"
          }`}
        >
          <div className="flex items-center justify-between text-slate-500 text-xs mb-1">
            <span className="font-medium">In Progress</span>
            <RefreshCw className="h-4 w-4 text-amber-500" />
          </div>
          <div className="text-2xl font-bold text-amber-600 tracking-tight">
            {metrics.IN_PROGRESS}
          </div>
          <p className="text-[10px] text-slate-400 mt-0.5">
            Currently investigating
          </p>
        </div>

        <div
          onClick={() => {
            setStatusFilter("ALL");
            setPriorityFilter("URGENT");
            setPage(1);
          }}
          className={`p-4 rounded-2xl border transition-all cursor-pointer ${
            priorityFilter === "URGENT"
              ? "bg-white border-red-500 shadow-sm"
              : "bg-white/80 border-slate-200/90 hover:border-slate-300"
          }`}
        >
          <div className="flex items-center justify-between text-slate-500 text-xs mb-1">
            <span className="font-medium">Urgent Issues</span>
            <AlertTriangle className="h-4 w-4 text-red-500" />
          </div>
          <div className="text-2xl font-bold text-red-600 tracking-tight">
            {metrics.urgentCount}
          </div>
          <p className="text-[10px] text-slate-400 mt-0.5">High SLA priority</p>
        </div>

        <div
          onClick={() => {
            setStatusFilter("RESOLVED");
            setPriorityFilter("ALL");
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
            Completed solutions
          </p>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-2xs flex flex-wrap gap-3 items-center justify-between">
        <div className="flex-1 min-w-60 relative">
          <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search by #ticket, subject, client, or text..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-500 focus:bg-white transition-colors"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Client Filter */}
          <select
            value={clientFilter}
            onChange={(e) => {
              setClientFilter(e.target.value);
              setPage(1);
            }}
            className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-700 focus:outline-none focus:border-blue-500 focus:bg-white"
          >
            <option value="ALL">All Clients</option>
            {clientsList.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>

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
            <option value="OPEN">Open</option>
            <option value="IN_PROGRESS">In Progress</option>
            <option value="WAITING_ON_CLIENT">Waiting on Client</option>
            <option value="RESOLVED">Resolved</option>
            <option value="CLOSED">Closed</option>
          </select>

          {/* Priority Filter */}
          <select
            value={priorityFilter}
            onChange={(e) => {
              setPriorityFilter(e.target.value);
              setPage(1);
            }}
            className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-700 focus:outline-none focus:border-blue-500 focus:bg-white"
          >
            <option value="ALL">All Priorities</option>
            <option value="URGENT">Urgent</option>
            <option value="HIGH">High</option>
            <option value="MEDIUM">Medium</option>
            <option value="LOW">Low</option>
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
            categoryFilter !== "ALL" ||
            clientFilter !== "ALL") && (
            <button
              onClick={() => {
                setSearch("");
                setStatusFilter("ALL");
                setPriorityFilter("ALL");
                setCategoryFilter("ALL");
                setClientFilter("ALL");
                setPage(1);
              }}
              className="px-2.5 py-2 text-xs text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-xl transition-colors"
            >
              Reset
            </button>
          )}
        </div>
      </div>

      {/* Tickets List View */}
      {loading ? (
        <TicketsListSkeleton count={5} />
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
          <h3 className="text-sm font-bold text-slate-900">No Tickets Found</h3>
          <p className="text-xs text-slate-500 max-w-sm mt-1">
            There are no support tickets matching your current search or filter
            criteria.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {tickets.map((ticket) => {
            const statusConfig =
              STATUS_CONFIG[ticket.status] || STATUS_CONFIG.OPEN;
            const priorityConfig =
              PRIORITY_CONFIG[ticket.priority] || PRIORITY_CONFIG.MEDIUM;

            return (
              <div
                key={ticket.id}
                className="p-5 rounded-2xl bg-white border border-slate-200/90 hover:border-blue-500/60 transition-all group flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-2xs"
              >
                <div className="flex items-start gap-3.5 min-w-0 flex-1">
                  <div className="w-10 h-10 rounded-xl bg-slate-50 border border-slate-200 text-slate-700 flex flex-col items-center justify-center font-bold text-xs shrink-0 mt-0.5 group-hover:bg-blue-50 group-hover:text-blue-600 group-hover:border-blue-200 transition-colors">
                    <span className="text-[9px] text-slate-400">#</span>
                    <span className="text-xs font-mono font-bold">
                      {ticket.ticketNumber}
                    </span>
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2 mb-1">
                      <Link
                        href={`/admin/tickets/${ticket.id}`}
                        className="text-sm font-bold text-slate-900 hover:text-blue-600 transition-colors truncate"
                      >
                        {ticket.subject}
                      </Link>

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

                      {/* Category Tag */}
                      <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-slate-100 border border-slate-200 text-slate-600 flex items-center gap-1">
                        <Tag className="h-2.5 w-2.5 text-slate-400" />
                        {ticket.category.replace("_", " ")}
                      </span>
                    </div>

                    <p className="text-xs text-slate-500 line-clamp-1 mb-2">
                      {ticket.description}
                    </p>

                    <div className="flex flex-wrap items-center gap-y-1 gap-x-4 text-[11px] text-slate-400">
                      {/* Client Org */}
                      <div className="flex items-center gap-1.5 text-slate-700 font-medium">
                        <Building2 className="h-3.5 w-3.5 text-blue-600" />
                        <span>{ticket.client.name}</span>
                        <span className="text-[10px] text-slate-400 font-mono">
                          ({ticket.client.slug})
                        </span>
                      </div>

                      {/* Created by */}
                      <div className="flex items-center gap-1.5">
                        <User className="h-3.5 w-3.5 text-slate-400" />
                        <span>
                          {ticket.createdBy.name} ({ticket.createdBy.email})
                        </span>
                      </div>

                      {/* Time */}
                      <div className="flex items-center gap-1.5">
                        <Clock className="h-3.5 w-3.5 text-slate-400" />
                        <span>
                          Created{" "}
                          {new Date(ticket.createdAt).toLocaleDateString()}
                        </span>
                      </div>

                      {/* Message count */}
                      <div className="flex items-center gap-1.5">
                        <MessageSquare className="h-3.5 w-3.5" />
                        <span>{ticket._count.messages} messages</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Right Side Actions */}
                <div className="flex items-center gap-2 shrink-0 pt-2 md:pt-0 border-t md:border-t-0 border-slate-100">
                  {/* Status Dropdown */}
                  <select
                    value={ticket.status}
                    onChange={(e) =>
                      handleQuickStatusChange(ticket.id, e.target.value)
                    }
                    className="bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1.5 text-xs text-slate-700 focus:outline-none focus:border-blue-500 focus:bg-white"
                  >
                    <option value="OPEN">Open</option>
                    <option value="IN_PROGRESS">In Progress</option>
                    <option value="WAITING_ON_CLIENT">Waiting on Client</option>
                    <option value="RESOLVED">Resolved</option>
                    <option value="CLOSED">Closed</option>
                  </select>

                  <Link
                    href={`/admin/tickets/${ticket.id}`}
                    className="px-3.5 py-1.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 text-xs font-semibold flex items-center gap-1.5 transition-all"
                  >
                    <span>Resolve</span>
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            );
          })}

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between p-4 bg-white border border-slate-200 rounded-2xl text-xs text-slate-500 mt-4">
              <span>
                Showing {(page - 1) * 20 + 1} to {Math.min(page * 20, total)} of{" "}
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

      {/* Create Ticket Modal */}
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
                    Open Admin Support Ticket
                  </h3>
                  <p className="text-xs text-slate-500">
                    Create an inquiry or investigation for a client workspace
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
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Target Client Workspace *
                </label>
                <select
                  required
                  value={newTicket.clientId}
                  onChange={(e) =>
                    setNewTicket({ ...newTicket, clientId: e.target.value })
                  }
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs text-slate-900 focus:outline-none focus:border-blue-500 focus:bg-white"
                >
                  <option value="">Select a client workspace...</option>
                  {clientsList.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Category
                  </label>
                  <select
                    value={newTicket.category}
                    onChange={(e) =>
                      setNewTicket({ ...newTicket, category: e.target.value })
                    }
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
                    Priority
                  </label>
                  <select
                    value={newTicket.priority}
                    onChange={(e) =>
                      setNewTicket({ ...newTicket, priority: e.target.value })
                    }
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs text-slate-900 focus:outline-none focus:border-blue-500 focus:bg-white"
                  >
                    <option value="LOW">Low</option>
                    <option value="MEDIUM">Medium</option>
                    <option value="HIGH">High</option>
                    <option value="URGENT">Urgent (SLA)</option>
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
                  placeholder="e.g. WhatsApp Webhook Disconnected or Billing Inquiry"
                  value={newTicket.subject}
                  onChange={(e) =>
                    setNewTicket({ ...newTicket, subject: e.target.value })
                  }
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-500 focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Detailed Description *
                </label>
                <textarea
                  required
                  rows={4}
                  placeholder="Describe the issue, error codes, affected numbers, or relevant context..."
                  value={newTicket.description}
                  onChange={(e) =>
                    setNewTicket({ ...newTicket, description: e.target.value })
                  }
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-500 focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Initial Message (Optional)
                </label>
                <textarea
                  rows={2}
                  placeholder="Optional first reply message sent to the client..."
                  value={newTicket.initialMessage}
                  onChange={(e) =>
                    setNewTicket({
                      ...newTicket,
                      initialMessage: e.target.value,
                    })
                  }
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-500 focus:bg-white"
                />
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
                  disabled={submitting}
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-semibold disabled:opacity-50 transition-all shadow-md shadow-blue-500/20 cursor-pointer"
                >
                  {submitting ? "Opening..." : "Open Ticket"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
