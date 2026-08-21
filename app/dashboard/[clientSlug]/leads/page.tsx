// app/dashboard/[clientSlug]/leads/page.tsx
"use client";

import React, { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import Papa from "papaparse";
import {
  Search,
  Plus,
  Upload,
  Download,
  Trash2,
  ChevronLeft,
  ChevronRight,
  FileSpreadsheet,
  Users,
  MessageSquare,
  Phone,
  Mail,
  CheckCircle2,
  X,
} from "lucide-react";

interface Lead {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  status: string;
  source: string;
  notes: string | null;
  createdAt: string;
}

export default function LeadsDashboardPage() {
  const params = useParams();
  const clientSlug = params.clientSlug as string;

  const [leads, setLeads] = useState<Lead[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [error, setError] = useState<string | null>(null);

  // Selection & Bulk Actions
  const [selectedLeadIds, setSelectedLeadIds] = useState<string[]>([]);
  const [bulkActionLoading, setBulkActionLoading] = useState(false);

  // Modals
  const [showManualModal, setShowManualModal] = useState(false);
  const [showImportPanel, setShowImportPanel] = useState(false);

  // Manual Add Form
  const [manualLead, setManualLead] = useState({
    name: "",
    phone: "",
    email: "",
    notes: "",
  });
  const [adding, setAdding] = useState(false);
  const [addError, setAddError] = useState<string | null>(null);

  // Import CSV states
  const [csvText, setCsvText] = useState("");
  const [csvHeaders, setCsvHeaders] = useState<string[]>([]);
  const [parsedRows, setParsedRows] = useState<string[][]>([]);
  const [columnMapping, setColumnMapping] = useState({
    name: "",
    phone: "",
    email: "",
    notes: "",
  });
  const [importing, setImporting] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);
  const [importResult, setImportResult] = useState<{
    imported: number;
    skipped: number;
  } | null>(null);

  const fetchLeads = async () => {
    setLoading(true);
    try {
      const queryParams = new URLSearchParams({
        page: page.toString(),
        limit: "15",
        status: statusFilter,
        query: search,
      });
      const res = await fetch(
        `/api/clients/${clientSlug}/leads?${queryParams.toString()}`,
      );
      const data = await res.json();
      if (res.ok) {
        setLeads(data.leads || []);
        setTotal(data.pagination?.total || 0);
        setSelectedLeadIds([]);
      } else {
        setError(data.error || "Failed to fetch leads");
      }
    } catch {
      setError("Network error. Failed to load leads.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchLeads();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, statusFilter, clientSlug]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    fetchLeads();
  };

  const handleExportCSV = () => {
    if (leads.length === 0) {
      alert("No leads available to export.");
      return;
    }

    const exportRows = leads.map((l) => ({
      Name: l.name,
      Phone: l.phone,
      Email: l.email || "",
      Status: l.status,
      Source: l.source || "",
      Notes: l.notes || "",
      "Date Ingested": new Date(l.createdAt).toLocaleString(),
    }));

    const csvString = Papa.unparse(exportRows);
    const blob = new Blob([csvString], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", `leads-${clientSlug}-${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleToggleSelectAll = () => {
    if (selectedLeadIds.length === leads.length) {
      setSelectedLeadIds([]);
    } else {
      setSelectedLeadIds(leads.map((l) => l.id));
    }
  };

  const handleToggleSelectOne = (id: string) => {
    setSelectedLeadIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id],
    );
  };

  const handleSingleStatusChange = async (id: string, newStatus: string) => {
    try {
      const res = await fetch(`/api/clients/${clientSlug}/leads/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });
      if (res.ok) {
        setLeads((prev) =>
          prev.map((l) => (l.id === id ? { ...l, status: newStatus } : l)),
        );
      }
    } catch (err) {
      console.error("Failed to update status:", err);
    }
  };

  const handleBulkStatusChange = async (newStatus: string) => {
    if (selectedLeadIds.length === 0) return;
    setBulkActionLoading(true);
    try {
      await Promise.all(
        selectedLeadIds.map((id) =>
          fetch(`/api/clients/${clientSlug}/leads/${id}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ status: newStatus }),
          }),
        ),
      );
      fetchLeads();
    } catch (err) {
      console.error("Bulk status update failed:", err);
      alert("Failed to update status for all selected leads.");
    } finally {
      setBulkActionLoading(false);
    }
  };

  const handleBulkDelete = async () => {
    if (selectedLeadIds.length === 0) return;
    if (
      !confirm(
        `Are you sure you want to delete ${selectedLeadIds.length} selected leads? This cannot be undone.`,
      )
    ) {
      return;
    }

    setBulkActionLoading(true);
    try {
      await Promise.all(
        selectedLeadIds.map((id) =>
          fetch(`/api/clients/${clientSlug}/leads/${id}`, {
            method: "DELETE",
          }),
        ),
      );
      fetchLeads();
    } catch (err) {
      console.error("Bulk delete failed:", err);
      alert("Failed to delete all selected leads.");
    } finally {
      setBulkActionLoading(false);
    }
  };

  const handleDeleteSingle = async (id: string) => {
    if (!confirm("Are you sure you want to delete this lead?")) return;
    try {
      const res = await fetch(`/api/clients/${clientSlug}/leads/${id}`, {
        method: "DELETE",
      });
      if (res.ok) {
        fetchLeads();
      }
    } catch (err) {
      console.error("Delete failed:", err);
    }
  };

  const handleAddManualLead = async (e: React.FormEvent) => {
    e.preventDefault();
    setAdding(true);
    setAddError(null);

    try {
      const res = await fetch(`/api/clients/${clientSlug}/leads`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(manualLead),
      });
      const data = await res.json();

      if (res.ok) {
        setShowManualModal(false);
        setManualLead({ name: "", phone: "", email: "", notes: "" });
        fetchLeads();
      } else {
        setAddError(data.error || "Failed to create lead");
      }
    } catch {
      setAddError("Network error. Please try again.");
    } finally {
      setAdding(false);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setImportError(null);
    setImportResult(null);

    const reader = new FileReader();
    reader.onload = (evt) => {
      const text = evt.target?.result as string;
      setCsvText(text);
      parseAndInitializeCsv(text);
    };
    reader.readAsText(file);
  };

  const handleCsvTextChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const text = e.target.value;
    setCsvText(text);
    setImportError(null);
    setImportResult(null);
    if (!text.trim()) {
      setCsvHeaders([]);
      setParsedRows([]);
      return;
    }
    parseAndInitializeCsv(text);
  };

  const parseAndInitializeCsv = (text: string) => {
    Papa.parse(text, {
      header: false,
      skipEmptyLines: true,
      complete: (results) => {
        const rows = results.data as string[][];
        if (rows.length === 0) return;

        const firstRow = rows[0];
        setCsvHeaders(firstRow);
        setParsedRows(rows.slice(1));

        const mapping = { name: "", phone: "", email: "", notes: "" };
        firstRow.forEach((col, idx) => {
          const cleanCol = col.toLowerCase();
          if (cleanCol.includes("name") && !mapping.name)
            mapping.name = idx.toString();
          if (
            (cleanCol.includes("phone") ||
              cleanCol.includes("mobile") ||
              cleanCol.includes("contact")) &&
            !mapping.phone
          )
            mapping.phone = idx.toString();
          if (cleanCol.includes("email") && !mapping.email)
            mapping.email = idx.toString();
          if (
            (cleanCol.includes("note") ||
              cleanCol.includes("comment") ||
              cleanCol.includes("message") ||
              cleanCol.includes("property")) &&
            !mapping.notes
          )
            mapping.notes = idx.toString();
        });
        setColumnMapping(mapping);
      },
    });
  };

  const handleRunImport = async () => {
    if (!columnMapping.name || !columnMapping.phone) {
      setImportError(
        "Please map at least the 'Name' and 'Phone' columns to proceed.",
      );
      return;
    }

    setImporting(true);
    setImportError(null);
    setImportResult(null);

    try {
      const res = await fetch(`/api/clients/${clientSlug}/leads/import`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          csvText,
          columnMapping: {
            name: Number(columnMapping.name),
            phone: Number(columnMapping.phone),
            email:
              columnMapping.email !== "" ? Number(columnMapping.email) : null,
            notes:
              columnMapping.notes !== "" ? Number(columnMapping.notes) : null,
          },
        }),
      });

      const data = await res.json();

      if (res.ok) {
        setImportResult(data.summary);
        fetchLeads();
      } else {
        setImportError(data.error || "Failed to import leads");
      }
    } catch {
      setImportError("Network error. Failed to run import.");
    } finally {
      setImporting(false);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "QUALIFIED":
        return "bg-purple-50 dark:bg-purple-950/40 text-purple-700 dark:text-purple-400 border-purple-200 dark:border-purple-800";
      case "CONVERTED":
        return "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800";
      case "CONTACTED":
        return "bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-400 border-blue-200 dark:border-blue-800";
      case "LOST":
        return "bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-400 border-red-200 dark:border-red-800";
      default:
        return "bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-300 border-slate-200 dark:border-zinc-700";
    }
  };

  const totalPages = Math.ceil(total / 15) || 1;

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Top Header Row */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white dark:bg-zinc-900/60 p-6 rounded-2xl border border-slate-200/90 dark:border-zinc-800/80 shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl md:text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              Leads Pipeline & CRM
            </h1>
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-400 border border-blue-200 dark:border-blue-800 font-mono">
              {total} Total Leads
            </span>
          </div>
          <p className="text-xs text-slate-500 dark:text-zinc-400 mt-1">
            Manage buyer inquiries, ingest CSV spreadsheets, assign sales
            stages, and initiate direct WhatsApp conversations.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5 w-full md:w-auto">
          <button
            onClick={handleExportCSV}
            className="px-3.5 py-2 border border-slate-200 dark:border-zinc-800 hover:bg-slate-100 dark:hover:bg-zinc-800 text-slate-700 dark:text-zinc-200 rounded-xl text-xs font-semibold flex items-center gap-2 shadow-2xs transition-all cursor-pointer"
          >
            <Download className="h-3.5 w-3.5 text-slate-500" />
            <span>Export CSV</span>
          </button>
          <button
            onClick={() => setShowImportPanel(true)}
            className="px-3.5 py-2 border border-slate-200 dark:border-zinc-800 hover:bg-slate-100 dark:hover:bg-zinc-800 text-slate-700 dark:text-zinc-200 rounded-xl text-xs font-semibold flex items-center gap-2 shadow-2xs transition-all cursor-pointer"
          >
            <Upload className="h-3.5 w-3.5 text-blue-500" />
            <span>Import CSV</span>
          </button>
          <button
            onClick={() => setShowManualModal(true)}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-semibold flex items-center gap-2 shadow-md shadow-blue-500/20 transition-all cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>Add Single Lead</span>
          </button>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white dark:bg-zinc-900/60 border border-slate-200/90 dark:border-zinc-800/80 rounded-2xl p-4 flex flex-col md:flex-row items-center justify-between gap-4 shadow-xs">
        <form onSubmit={handleSearchSubmit} className="relative w-full md:w-88">
          <input
            type="text"
            placeholder="Search leads by name, phone, email, notes..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-slate-100/80 dark:bg-zinc-900/80 border border-slate-200 dark:border-zinc-800 rounded-xl py-2 pl-9 pr-8 text-xs focus:outline-none focus:border-blue-500 text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-zinc-500 transition-colors"
          />
          <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400 dark:text-zinc-500" />
          {search && (
            <button
              type="button"
              onClick={() => {
                setSearch("");
                setPage(1);
                fetchLeads();
              }}
              className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-600"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </form>

        {/* Stage Filter Tabs */}
        <div className="flex gap-1.5 w-full md:w-auto overflow-x-auto pb-1 md:pb-0">
          {["ALL", "NEW", "CONTACTED", "QUALIFIED", "CONVERTED", "LOST"].map(
            (filter) => (
              <button
                key={filter}
                onClick={() => {
                  setStatusFilter(filter);
                  setPage(1);
                }}
                className={`px-3 py-1.5 rounded-xl text-[11px] font-semibold border whitespace-nowrap transition-all cursor-pointer ${
                  statusFilter === filter
                    ? "bg-slate-900 text-white dark:bg-zinc-800 dark:text-white border-transparent shadow-xs"
                    : "border-slate-200 dark:border-zinc-800 text-slate-600 dark:text-zinc-400 hover:bg-slate-100 dark:hover:bg-zinc-800/60 bg-transparent"
                }`}
              >
                {filter}
              </button>
            ),
          )}
        </div>
      </div>

      {/* Floating Bulk Action Bar */}
      {selectedLeadIds.length > 0 && (
        <div className="bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-900/60 p-3.5 rounded-2xl flex flex-wrap items-center justify-between gap-3 text-xs shadow-md animate-in fade-in duration-150">
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 rounded-md font-bold bg-blue-600 text-white text-[11px]">
              {selectedLeadIds.length}
            </span>
            <span className="font-semibold text-blue-900 dark:text-blue-200">
              lead{selectedLeadIds.length > 1 ? "s" : ""} selected
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            <span className="text-slate-500 dark:text-zinc-400 text-[10px] font-bold uppercase">
              Bulk Stage:
            </span>
            <select
              onChange={(e) => {
                if (e.target.value) handleBulkStatusChange(e.target.value);
              }}
              defaultValue=""
              disabled={bulkActionLoading}
              className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl px-2.5 py-1 text-xs text-slate-800 dark:text-zinc-200 focus:outline-none focus:border-blue-500 cursor-pointer"
            >
              <option value="" disabled>
                Change Stage...
              </option>
              <option value="NEW">NEW</option>
              <option value="CONTACTED">CONTACTED</option>
              <option value="QUALIFIED">QUALIFIED</option>
              <option value="CONVERTED">CONVERTED</option>
              <option value="LOST">LOST</option>
            </select>

            <button
              onClick={handleBulkDelete}
              disabled={bulkActionLoading}
              className="px-3 py-1 bg-red-50 dark:bg-red-950/30 hover:bg-red-100 dark:hover:bg-red-950/50 border border-red-200 dark:border-red-900/40 text-red-600 dark:text-red-400 font-semibold rounded-xl flex items-center gap-1.5 transition-colors disabled:opacity-50 cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Delete Selected</span>
            </button>

            <button
              onClick={() => setSelectedLeadIds([])}
              className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-zinc-200"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* Main Leads Table */}
      {loading ? (
        <div className="flex flex-col justify-center items-center py-28 space-y-3 bg-white dark:bg-zinc-900/40 rounded-2xl border border-slate-200/90 dark:border-zinc-800/80">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-slate-300 dark:border-zinc-700 border-t-blue-500" />
          <span className="text-xs text-slate-500 dark:text-zinc-400">
            Loading leads database...
          </span>
        </div>
      ) : error ? (
        <div className="bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-900/30 p-4 rounded-2xl text-center text-xs text-red-600 dark:text-red-400">
          {error}
        </div>
      ) : leads.length === 0 ? (
        <div className="text-center py-24 border border-dashed border-slate-200 dark:border-zinc-800 rounded-2xl bg-white dark:bg-zinc-900/20 space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-zinc-800 flex items-center justify-center mx-auto text-slate-400 dark:text-zinc-500">
            <Users className="h-6 w-6" />
          </div>
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
            No leads found
          </h3>
          <p className="text-xs text-slate-500 dark:text-zinc-400 max-w-sm mx-auto">
            Try adjusting your search filters or import a CSV lead sheet to
            start automated outreach.
          </p>
        </div>
      ) : (
        <div className="bg-white dark:bg-zinc-900/60 border border-slate-200/90 dark:border-zinc-800/80 rounded-2xl overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-zinc-800 bg-slate-50/70 dark:bg-zinc-900/90 text-slate-500 dark:text-zinc-400 font-bold uppercase tracking-wider text-[10px] select-none">
                  <th className="px-4 py-3.5 w-10 text-center">
                    <input
                      type="checkbox"
                      checked={
                        leads.length > 0 &&
                        selectedLeadIds.length === leads.length
                      }
                      onChange={handleToggleSelectAll}
                      className="rounded border-slate-300 dark:border-zinc-700 text-blue-600 cursor-pointer"
                    />
                  </th>
                  <th className="px-6 py-3.5">Lead Name</th>
                  <th className="px-6 py-3.5">WhatsApp Contact</th>
                  <th className="px-6 py-3.5">Email</th>
                  <th className="px-6 py-3.5">Pipeline Stage</th>
                  <th className="px-6 py-3.5">Source</th>
                  <th className="px-6 py-3.5">Notes / Query</th>
                  <th className="px-6 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-zinc-800/60">
                {leads.map((lead) => {
                  const isSelected = selectedLeadIds.includes(lead.id);
                  const initials = lead.name
                    ? lead.name.substring(0, 2).toUpperCase()
                    : "LD";

                  return (
                    <tr
                      key={lead.id}
                      className={`hover:bg-slate-50/80 dark:hover:bg-zinc-800/30 transition-colors ${
                        isSelected ? "bg-blue-50/40 dark:bg-zinc-800/40" : ""
                      }`}
                    >
                      <td className="px-4 py-3.5 text-center">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => handleToggleSelectOne(lead.id)}
                          className="rounded border-slate-300 dark:border-zinc-700 text-blue-600 cursor-pointer"
                        />
                      </td>
                      <td className="px-6 py-3.5">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-slate-200 to-slate-300 dark:from-zinc-800 dark:to-zinc-700 text-slate-700 dark:text-zinc-200 font-bold text-[11px] flex items-center justify-center shrink-0 border border-slate-200 dark:border-zinc-700">
                            {initials}
                          </div>
                          <div>
                            <span className="font-bold text-slate-900 dark:text-white block">
                              {lead.name}
                            </span>
                            <span className="text-[10px] text-slate-400 dark:text-zinc-500">
                              Added{" "}
                              {new Date(lead.createdAt).toLocaleDateString()}
                            </span>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-3.5 font-mono text-xs text-slate-700 dark:text-zinc-300">
                        <div className="flex items-center gap-1.5">
                          <Phone className="h-3 w-3 text-emerald-500" />
                          <span>{lead.phone}</span>
                        </div>
                      </td>
                      <td className="px-6 py-3.5 text-slate-600 dark:text-zinc-400">
                        {lead.email ? (
                          <div className="flex items-center gap-1.5">
                            <Mail className="h-3 w-3 text-slate-400" />
                            <span>{lead.email}</span>
                          </div>
                        ) : (
                          <span className="text-slate-400 dark:text-zinc-600">
                            —
                          </span>
                        )}
                      </td>
                      <td className="px-6 py-3.5">
                        <select
                          value={lead.status || "NEW"}
                          onChange={(e) =>
                            handleSingleStatusChange(lead.id, e.target.value)
                          }
                          className={`px-2 py-0.5 rounded-lg text-[10px] font-bold border focus:outline-none cursor-pointer ${getStatusBadge(
                            lead.status,
                          )}`}
                        >
                          <option value="NEW">NEW</option>
                          <option value="CONTACTED">CONTACTED</option>
                          <option value="QUALIFIED">QUALIFIED</option>
                          <option value="CONVERTED">CONVERTED</option>
                          <option value="LOST">LOST</option>
                        </select>
                      </td>
                      <td className="px-6 py-3.5">
                        <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-zinc-400 border border-slate-200 dark:border-zinc-700">
                          {lead.source || "DIRECT"}
                        </span>
                      </td>
                      <td
                        className="px-6 py-3.5 max-w-xs truncate text-slate-500 dark:text-zinc-400"
                        title={lead.notes || ""}
                      >
                        {lead.notes || "—"}
                      </td>
                      <td className="px-6 py-3.5 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <Link
                            href={`/dashboard/${clientSlug}/conversations`}
                            className="px-2.5 py-1 rounded-lg bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 hover:bg-blue-100 dark:hover:bg-blue-950/60 font-semibold text-xs transition-colors flex items-center gap-1"
                          >
                            <MessageSquare className="h-3 w-3" />
                            <span>Chat</span>
                          </Link>
                          <button
                            onClick={() => handleDeleteSingle(lead.id)}
                            title="Delete lead"
                            className="p-1 rounded-lg text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Pagination Controls */}
          <div className="px-6 py-4 border-t border-slate-200 dark:border-zinc-800 flex justify-between items-center text-xs text-slate-500 dark:text-zinc-400 bg-slate-50/50 dark:bg-zinc-900/60">
            <span>
              Showing {total === 0 ? 0 : (page - 1) * 15 + 1} to{" "}
              {Math.min(page * 15, total)} of {total} leads
            </span>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setPage(Math.max(1, page - 1))}
                disabled={page === 1}
                className="p-2 rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 hover:bg-slate-50 dark:hover:bg-zinc-800 disabled:opacity-30 disabled:cursor-not-allowed transition-colors shadow-2xs"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
              </button>
              <span className="font-semibold text-slate-700 dark:text-zinc-300 px-2">
                Page {page} of {totalPages}
              </span>
              <button
                onClick={() => setPage(Math.min(totalPages, page + 1))}
                disabled={page === totalPages}
                className="p-2 rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 hover:bg-slate-50 dark:hover:bg-zinc-800 disabled:opacity-30 disabled:cursor-not-allowed transition-colors shadow-2xs"
              >
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Manual Add Lead Modal */}
      {showManualModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#0c0c0e] border border-slate-200 dark:border-zinc-800 rounded-3xl w-full max-w-md overflow-hidden shadow-2xl animate-in fade-in zoom-in-95 duration-150">
            <div className="px-6 py-4 border-b border-slate-100 dark:border-zinc-800 flex justify-between items-center bg-slate-50/70 dark:bg-zinc-900/60">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white flex items-center gap-2">
                <Plus className="h-4 w-4 text-blue-500" />
                Add Single Lead
              </h2>
              <button
                onClick={() => setShowManualModal(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleAddManualLead} className="p-6 space-y-4">
              {addError && (
                <div className="bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-900/30 text-red-600 dark:text-red-400 p-3 rounded-xl text-xs text-center font-medium">
                  {addError}
                </div>
              )}

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-zinc-400 mb-1">
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={manualLead.name}
                  onChange={(e) =>
                    setManualLead({ ...manualLead, name: e.target.value })
                  }
                  placeholder="e.g. Suresh Kumar"
                  className="w-full bg-slate-100/80 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl p-2.5 text-xs focus:outline-none focus:border-blue-500 text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-zinc-400 mb-1">
                  WhatsApp Phone Number *
                </label>
                <input
                  type="text"
                  required
                  value={manualLead.phone}
                  onChange={(e) =>
                    setManualLead({ ...manualLead, phone: e.target.value })
                  }
                  placeholder="e.g. +91 98765 43210 (Include Country Code)"
                  className="w-full bg-slate-100/80 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl p-2.5 text-xs focus:outline-none focus:border-blue-500 text-slate-900 dark:text-white font-mono"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-zinc-400 mb-1">
                  Email Address (Optional)
                </label>
                <input
                  type="email"
                  value={manualLead.email}
                  onChange={(e) =>
                    setManualLead({ ...manualLead, email: e.target.value })
                  }
                  placeholder="suresh@gmail.com"
                  className="w-full bg-slate-100/80 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl p-2.5 text-xs focus:outline-none focus:border-blue-500 text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-zinc-400 mb-1">
                  Notes / Query Details
                </label>
                <textarea
                  rows={3}
                  value={manualLead.notes}
                  onChange={(e) =>
                    setManualLead({ ...manualLead, notes: e.target.value })
                  }
                  placeholder="Interested in 3 BHK Whitefield Villa..."
                  className="w-full bg-slate-100/80 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl p-2.5 text-xs focus:outline-none focus:border-blue-500 text-slate-900 dark:text-white resize-none"
                />
              </div>

              <div className="flex justify-end gap-2.5 pt-4 border-t border-slate-100 dark:border-zinc-800">
                <button
                  type="button"
                  onClick={() => setShowManualModal(false)}
                  className="px-4 py-2 border border-slate-200 dark:border-zinc-800 hover:bg-slate-100 dark:hover:bg-zinc-800 rounded-xl text-xs font-semibold text-slate-600 dark:text-zinc-400 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={adding}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-semibold disabled:opacity-50 transition-colors shadow-md shadow-blue-500/20"
                >
                  {adding ? "Saving Lead..." : "Save & Add Lead"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CSV Bulk Ingestion Slide Panel */}
      {showImportPanel && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex justify-end">
          <div className="bg-white dark:bg-[#0c0c0e] border-l border-slate-200 dark:border-zinc-800 w-full max-w-xl h-full p-8 shadow-2xl flex flex-col justify-between overflow-y-auto animate-in slide-in-from-right duration-200">
            <div>
              <div className="flex justify-between items-center mb-6 pb-4 border-b border-slate-100 dark:border-zinc-800">
                <div>
                  <h2 className="text-sm font-bold uppercase tracking-wider text-slate-900 dark:text-white flex items-center gap-2">
                    <FileSpreadsheet className="h-4 w-4 text-blue-500" />
                    CSV Leads Ingestion Console
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-zinc-400 mt-1">
                    Upload a CSV file or paste raw sheet rows to map columns.
                  </p>
                </div>
                <button
                  onClick={() => {
                    setShowImportPanel(false);
                    setImportResult(null);
                  }}
                  className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {importResult && (
                <div className="mb-6 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900/50 text-emerald-800 dark:text-emerald-300 p-4 rounded-2xl text-center text-xs space-y-1">
                  <span className="font-bold block flex items-center justify-center gap-1.5">
                    <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                    CSV Ingestion Completed
                  </span>
                  <div className="flex justify-center gap-6 mt-1 text-xs">
                    <span>
                      Imported: <strong>{importResult.imported}</strong>
                    </span>
                    <span>
                      Skipped: <strong>{importResult.skipped}</strong>
                    </span>
                  </div>
                </div>
              )}

              {importError && (
                <div className="mb-6 bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-900/30 text-red-600 dark:text-red-400 p-3 rounded-2xl text-center text-xs">
                  {importError}
                </div>
              )}

              <div className="space-y-4">
                {/* File picker */}
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-zinc-400 mb-1.5">
                    Upload CSV file
                  </label>
                  <input
                    type="file"
                    accept=".csv"
                    onChange={handleFileUpload}
                    className="w-full bg-slate-100/80 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl p-2.5 text-xs text-slate-700 dark:text-zinc-300 focus:outline-none file:bg-blue-600 file:border-none file:text-white file:text-[10px] file:font-semibold file:px-3 file:py-1 file:rounded-lg file:cursor-pointer file:mr-3 hover:file:bg-blue-500"
                  />
                </div>

                {/* Text Area */}
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-zinc-400 mb-1.5">
                    Or Paste CSV Rows
                  </label>
                  <textarea
                    rows={4}
                    value={csvText}
                    onChange={handleCsvTextChange}
                    placeholder="Name,Phone,Email,Notes&#10;Suresh Kumar,9876543210,suresh@gmail.com,Villa Query"
                    className="w-full bg-slate-100/80 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl p-3 text-xs text-slate-900 dark:text-white focus:outline-none font-mono focus:border-blue-500 resize-none"
                  />
                </div>

                {/* Headers preview & Column mapping dropdowns */}
                {csvHeaders.length > 0 && (
                  <div className="bg-slate-50 dark:bg-zinc-900/80 border border-slate-200 dark:border-zinc-800 p-4 rounded-2xl space-y-4">
                    <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-700 dark:text-zinc-300 border-b border-slate-200 dark:border-zinc-800 pb-2">
                      Column Mapping Configuration
                    </h3>
                    <div className="grid grid-cols-2 gap-3.5">
                      <div>
                        <label className="block text-[10px] font-bold text-slate-600 dark:text-zinc-400 mb-1">
                          Name Field *
                        </label>
                        <select
                          value={columnMapping.name}
                          onChange={(e) =>
                            setColumnMapping({
                              ...columnMapping,
                              name: e.target.value,
                            })
                          }
                          className="w-full bg-white dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded-xl p-2 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-blue-500"
                        >
                          <option value="">-- Select Column --</option>
                          {csvHeaders.map((header, index) => (
                            <option key={index} value={index.toString()}>
                              {index + 1}: {header}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-[10px] font-bold text-slate-600 dark:text-zinc-400 mb-1">
                          Phone Field *
                        </label>
                        <select
                          value={columnMapping.phone}
                          onChange={(e) =>
                            setColumnMapping({
                              ...columnMapping,
                              phone: e.target.value,
                            })
                          }
                          className="w-full bg-white dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded-xl p-2 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-blue-500"
                        >
                          <option value="">-- Select Column --</option>
                          {csvHeaders.map((header, index) => (
                            <option key={index} value={index.toString()}>
                              {index + 1}: {header}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-[10px] font-bold text-slate-600 dark:text-zinc-400 mb-1">
                          Email Field (Optional)
                        </label>
                        <select
                          value={columnMapping.email}
                          onChange={(e) =>
                            setColumnMapping({
                              ...columnMapping,
                              email: e.target.value,
                            })
                          }
                          className="w-full bg-white dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded-xl p-2 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-blue-500"
                        >
                          <option value="">-- Ignore --</option>
                          {csvHeaders.map((header, index) => (
                            <option key={index} value={index.toString()}>
                              {index + 1}: {header}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-[10px] font-bold text-slate-600 dark:text-zinc-400 mb-1">
                          Notes Field (Optional)
                        </label>
                        <select
                          value={columnMapping.notes}
                          onChange={(e) =>
                            setColumnMapping({
                              ...columnMapping,
                              notes: e.target.value,
                            })
                          }
                          className="w-full bg-white dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded-xl p-2 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-blue-500"
                        >
                          <option value="">-- Ignore --</option>
                          {csvHeaders.map((header, index) => (
                            <option key={index} value={index.toString()}>
                              {index + 1}: {header}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="flex gap-3 border-t border-slate-100 dark:border-zinc-800 pt-6 mt-6">
              <button
                type="button"
                onClick={() => {
                  setShowImportPanel(false);
                  setImportResult(null);
                }}
                className="flex-1 py-2.5 border border-slate-200 dark:border-zinc-800 hover:bg-slate-100 dark:hover:bg-zinc-800 rounded-xl text-xs font-semibold text-slate-600 dark:text-zinc-400 transition-colors"
              >
                Close
              </button>
              <button
                type="button"
                onClick={handleRunImport}
                disabled={importing || parsedRows.length === 0}
                className="flex-1 py-2.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-semibold disabled:opacity-50 transition-colors shadow-md shadow-blue-500/20"
              >
                {importing
                  ? "Ingesting..."
                  : `Confirm Import (${parsedRows.length} Rows)`}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
