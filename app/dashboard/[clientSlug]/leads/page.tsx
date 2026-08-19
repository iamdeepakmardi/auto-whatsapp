// app/dashboard/[clientSlug]/leads/page.tsx
"use client";

import React, { useEffect, useState } from "react";
import { useParams } from "next/navigation";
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
        setLeads(data.leads);
        setTotal(data.pagination.total);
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

  const totalPages = Math.ceil(total / 15) || 1;

  return (
    <div className="space-y-6">
      {/* Top Header Row */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-white">
            Leads Management & CRM
          </h1>
          <p className="text-xs text-zinc-400 mt-1">
            Manage buyers, sync spreadsheets, track sales statuses, and export
            data.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={handleExportCSV}
            className="px-3 py-1.5 border border-zinc-800 hover:bg-zinc-900 text-zinc-300 hover:text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors bg-zinc-950"
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </button>
          <button
            onClick={() => setShowImportPanel(true)}
            className="px-3 py-1.5 border border-zinc-800 hover:bg-zinc-900 text-zinc-300 hover:text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors bg-zinc-950"
          >
            <Upload className="h-3.5 w-3.5" />
            Import CSV
          </button>
          <button
            onClick={() => setShowManualModal(true)}
            className="px-3.5 py-1.5 bg-zinc-100 hover:bg-white text-zinc-950 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors shadow-sm"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Lead
          </button>
        </div>
      </div>

      {/* Filter and Search Section */}
      <div className="bg-zinc-900/40 border border-zinc-900 rounded-xl p-4 flex flex-col md:flex-row items-center justify-between gap-4">
        <form onSubmit={handleSearchSubmit} className="relative w-full md:w-80">
          <input
            type="text"
            placeholder="Search by name or phone..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-zinc-950 border border-zinc-800 rounded-lg py-2 pl-9 pr-4 text-xs focus:outline-none focus:border-zinc-500 text-white placeholder-zinc-500 transition-colors"
          />
          <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-zinc-500" />
        </form>

        <div className="flex gap-1.5 w-full md:w-auto overflow-x-auto pb-1 md:pb-0">
          {["ALL", "NEW", "CONTACTED", "QUALIFIED", "LOST", "CONVERTED"].map(
            (filter) => (
              <button
                key={filter}
                onClick={() => {
                  setStatusFilter(filter);
                  setPage(1);
                }}
                className={`px-3 py-1 rounded-lg text-[10px] font-semibold border whitespace-nowrap transition-colors ${
                  statusFilter === filter
                    ? "bg-zinc-100 border-transparent text-zinc-950 font-bold shadow-sm"
                    : "border-zinc-800 text-zinc-400 hover:text-white hover:bg-zinc-900 bg-zinc-950/20"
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
        <div className="bg-blue-950/40 border border-blue-900/60 p-3 rounded-xl flex flex-wrap items-center justify-between gap-3 text-xs animate-in fade-in duration-150">
          <span className="font-semibold text-blue-200">
            {selectedLeadIds.length} lead{selectedLeadIds.length > 1 ? "s" : ""}{" "}
            selected
          </span>
          <div className="flex items-center gap-2">
            <span className="text-zinc-400 text-[10px] font-bold uppercase">
              Set Status:
            </span>
            <select
              onChange={(e) => {
                if (e.target.value) handleBulkStatusChange(e.target.value);
              }}
              defaultValue=""
              disabled={bulkActionLoading}
              className="bg-zinc-900 border border-zinc-800 rounded-lg px-2 py-1 text-xs text-zinc-200 focus:outline-none"
            >
              <option value="" disabled>
                Select Status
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
              className="px-3 py-1 bg-red-950/30 hover:bg-red-950/50 border border-red-900/40 text-red-400 font-semibold rounded-lg flex items-center gap-1.5 transition-colors disabled:opacity-50"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Delete Selected
            </button>
          </div>
        </div>
      )}

      {/* Main Leads Table */}
      {loading ? (
        <div className="flex justify-center items-center py-20">
          <div className="animate-spin rounded-full h-6 w-6 border-t-2 border-b-2 border-zinc-500" />
        </div>
      ) : error ? (
        <div className="bg-red-950/20 border border-red-900/30 p-4 rounded-xl text-center text-xs text-red-400">
          {error}
        </div>
      ) : leads.length === 0 ? (
        <div className="text-center py-20 border border-dashed border-zinc-800 rounded-xl bg-zinc-950/20">
          <p className="text-zinc-500 text-xs">No leads match the filters.</p>
        </div>
      ) : (
        <div className="bg-zinc-950 border border-zinc-900 rounded-xl overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-zinc-900 bg-zinc-950 text-zinc-400 font-semibold uppercase tracking-wider text-[9px] select-none">
                  <th className="px-4 py-3.5 w-8 text-center">
                    <input
                      type="checkbox"
                      checked={
                        leads.length > 0 &&
                        selectedLeadIds.length === leads.length
                      }
                      onChange={handleToggleSelectAll}
                      className="rounded border-zinc-800 bg-zinc-900 cursor-pointer"
                    />
                  </th>
                  <th className="px-6 py-3.5">Name</th>
                  <th className="px-6 py-3.5">Phone</th>
                  <th className="px-6 py-3.5">Email</th>
                  <th className="px-6 py-3.5">Status</th>
                  <th className="px-6 py-3.5">Source</th>
                  <th className="px-6 py-3.5">Notes</th>
                  <th className="px-6 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-900/60">
                {leads.map((lead) => {
                  const isSelected = selectedLeadIds.includes(lead.id);
                  return (
                    <tr
                      key={lead.id}
                      className={`hover:bg-zinc-900/20 transition-colors text-zinc-300 ${isSelected ? "bg-zinc-900/30" : ""}`}
                    >
                      <td className="px-4 py-3.5 text-center">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => handleToggleSelectOne(lead.id)}
                          className="rounded border-zinc-800 bg-zinc-900 cursor-pointer"
                        />
                      </td>
                      <td className="px-6 py-3.5 font-semibold text-white">
                        {lead.name}
                      </td>
                      <td className="px-6 py-3.5 font-mono text-[11px]">
                        {lead.phone}
                      </td>
                      <td className="px-6 py-3.5">{lead.email || "—"}</td>
                      <td className="px-6 py-3.5">
                        <span
                          className={`inline-flex px-2 py-0.5 rounded text-[9px] font-semibold border ${
                            lead.status === "NEW"
                              ? "bg-zinc-900 border-zinc-800 text-zinc-300"
                              : lead.status === "CONTACTED"
                                ? "bg-amber-950/20 border-amber-900/30 text-amber-400"
                                : lead.status === "QUALIFIED"
                                  ? "bg-blue-950/20 border-blue-900/30 text-blue-400 font-bold"
                                  : lead.status === "CONVERTED"
                                    ? "bg-emerald-950/20 border-emerald-900/30 text-emerald-400 font-bold"
                                    : "bg-red-950/20 border-red-900/30 text-red-400"
                          }`}
                        >
                          {lead.status}
                        </span>
                      </td>
                      <td className="px-6 py-3.5 text-zinc-400">
                        {lead.source}
                      </td>
                      <td
                        className="px-6 py-3.5 max-w-xs truncate"
                        title={lead.notes || ""}
                      >
                        {lead.notes || "—"}
                      </td>
                      <td className="px-6 py-3.5 text-right">
                        <a
                          href={`/dashboard/${clientSlug}/conversations`}
                          className="text-blue-400 hover:text-blue-300 font-semibold"
                        >
                          Chat
                        </a>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="px-6 py-3.5 border-t border-zinc-900 flex justify-between items-center text-xs text-zinc-500 bg-zinc-950">
            <span>
              Showing {(page - 1) * 15 + 1} to {Math.min(page * 15, total)} of{" "}
              {total} leads
            </span>
            <div className="flex gap-2">
              <button
                onClick={() => setPage(Math.max(1, page - 1))}
                disabled={page === 1}
                className="p-1.5 rounded-md border border-zinc-800 bg-zinc-950 hover:bg-zinc-900 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
              </button>
              <button
                onClick={() => setPage(Math.min(totalPages, page + 1))}
                disabled={page === totalPages}
                className="p-1.5 rounded-md border border-zinc-800 bg-zinc-950 hover:bg-zinc-900 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
              >
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Manual Modal */}
      {showManualModal && (
        <div className="fixed inset-0 bg-zinc-950/80 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-zinc-900 border border-zinc-800 rounded-xl w-full max-w-md overflow-hidden shadow-xl animate-in fade-in duration-200">
            <div className="px-6 py-4 border-b border-zinc-800 flex justify-between items-center bg-zinc-950">
              <h2 className="text-xs font-bold uppercase tracking-wider text-white">
                Create Single Lead
              </h2>
              <button
                onClick={() => setShowManualModal(false)}
                className="text-zinc-400 hover:text-white"
              >
                ✕
              </button>
            </div>
            <form onSubmit={handleAddManualLead} className="p-6 space-y-4">
              {addError && (
                <div className="bg-red-950/20 border border-red-900/30 text-red-400 p-2.5 rounded-lg text-xs text-center font-medium">
                  {addError}
                </div>
              )}
              <div>
                <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-400 mb-1">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  value={manualLead.name}
                  onChange={(e) =>
                    setManualLead({ ...manualLead, name: e.target.value })
                  }
                  placeholder="e.g. Suresh Kumar"
                  className="w-full bg-zinc-950 border border-zinc-850 rounded-lg p-2 text-xs focus:outline-none focus:border-zinc-550 text-white"
                />
              </div>
              <div>
                <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-400 mb-1">
                  Phone Number (E.164, e.g. +919876543210)
                </label>
                <input
                  type="text"
                  required
                  value={manualLead.phone}
                  onChange={(e) =>
                    setManualLead({ ...manualLead, phone: e.target.value })
                  }
                  placeholder="e.g. +91 98765 43210"
                  className="w-full bg-zinc-950 border border-zinc-850 rounded-lg p-2 text-xs focus:outline-none focus:border-zinc-550 text-white"
                />
              </div>
              <div>
                <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-400 mb-1">
                  Email Address
                </label>
                <input
                  type="email"
                  value={manualLead.email}
                  onChange={(e) =>
                    setManualLead({ ...manualLead, email: e.target.value })
                  }
                  placeholder="suresh@gmail.com"
                  className="w-full bg-zinc-950 border border-zinc-850 rounded-lg p-2 text-xs focus:outline-none focus:border-zinc-550 text-white"
                />
              </div>
              <div>
                <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-400 mb-1">
                  Notes / Query Detail
                </label>
                <textarea
                  rows={3}
                  value={manualLead.notes}
                  onChange={(e) =>
                    setManualLead({ ...manualLead, notes: e.target.value })
                  }
                  placeholder="Interested in Whitefield 3 BHK..."
                  className="w-full bg-zinc-950 border border-zinc-850 rounded-lg p-2 text-xs focus:outline-none focus:border-zinc-550 text-white"
                />
              </div>
              <div className="flex justify-end gap-2.5 pt-4 border-t border-zinc-800">
                <button
                  type="button"
                  onClick={() => setShowManualModal(false)}
                  className="px-3.5 py-2 border border-zinc-800 hover:bg-zinc-800 rounded-lg text-xs text-zinc-300 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={adding}
                  className="px-3.5 py-2 bg-zinc-100 hover:bg-zinc-200 text-zinc-950 rounded-lg text-xs font-semibold disabled:opacity-50 transition-colors"
                >
                  {adding ? "Adding..." : "Save Lead"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CSV Bulk Ingestion Slide Panel */}
      {showImportPanel && (
        <div className="fixed inset-0 bg-zinc-950/80 backdrop-blur-xs z-50 flex justify-end">
          <div className="bg-zinc-900 border-l border-zinc-800 w-full max-w-xl h-full p-8 shadow-xl flex flex-col justify-between animate-in slide-in-from-right duration-200">
            <div>
              <div className="flex justify-between items-center mb-6">
                <div>
                  <h2 className="text-sm font-bold uppercase tracking-wider text-white flex items-center gap-2">
                    <FileSpreadsheet className="h-4.5 w-4.5 text-zinc-400" />
                    CSV Ingestion Console
                  </h2>
                  <p className="text-xs text-zinc-400 mt-1">
                    Copy & paste sheet details or select a file to map.
                  </p>
                </div>
                <button
                  onClick={() => {
                    setShowImportPanel(false);
                    setImportResult(null);
                  }}
                  className="text-zinc-450 hover:text-white"
                >
                  ✕
                </button>
              </div>

              {importResult && (
                <div className="mb-6 bg-zinc-950 border border-zinc-800 text-zinc-300 p-4 rounded-xl text-center text-xs">
                  <span className="font-bold text-white block">
                    ✅ Ingestion Completed
                  </span>
                  <div className="flex justify-center gap-6 mt-2 text-zinc-400">
                    <span>Imported: {importResult.imported}</span>
                    <span>Skipped: {importResult.skipped}</span>
                  </div>
                </div>
              )}

              {importError && (
                <div className="mb-6 bg-red-950/20 border border-red-900/30 text-red-400 p-3 rounded-xl text-center text-xs">
                  {importError}
                </div>
              )}

              <div className="space-y-4">
                {/* File picker */}
                <div>
                  <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-400 mb-1.5">
                    Select CSV file
                  </label>
                  <input
                    type="file"
                    accept=".csv"
                    onChange={handleFileUpload}
                    className="w-full bg-zinc-950 border border-zinc-850 rounded-lg p-2 text-xs text-white focus:outline-none file:bg-zinc-800 file:border-none file:text-zinc-300 file:text-[9px] file:font-semibold file:px-2.5 file:py-1 file:rounded file:cursor-pointer file:mr-3 hover:file:bg-zinc-700"
                  />
                </div>

                {/* Text Area */}
                <div>
                  <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-400 mb-1.5">
                    Or Paste Raw CSV Data
                  </label>
                  <textarea
                    rows={5}
                    value={csvText}
                    onChange={handleCsvTextChange}
                    placeholder="Name,Phone,Email,Notes&#10;Suresh Kumar,9876543210,suresh@gmail.com,3 BHK Query"
                    className="w-full bg-zinc-950 border border-zinc-850 rounded-lg p-3 text-xs text-white focus:outline-none font-mono focus:border-zinc-550"
                  />
                </div>

                {/* Headers preview & Column mapping dropdowns */}
                {csvHeaders.length > 0 && (
                  <div className="bg-zinc-950 border border-zinc-850 p-4 rounded-xl space-y-4">
                    <h3 className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 border-b border-zinc-850 pb-2">
                      Header Column Mapping
                    </h3>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-[9px] font-semibold text-zinc-400 mb-1">
                          Name Target *
                        </label>
                        <select
                          value={columnMapping.name}
                          onChange={(e) =>
                            setColumnMapping({
                              ...columnMapping,
                              name: e.target.value,
                            })
                          }
                          className="w-full bg-zinc-900 border border-zinc-800 rounded-lg p-2 text-xs text-white focus:outline-none focus:border-zinc-550"
                        >
                          <option value="">-- Choose Column --</option>
                          {csvHeaders.map((header, index) => (
                            <option key={index} value={index.toString()}>
                              {index + 1}: {header}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-[9px] font-semibold text-zinc-400 mb-1">
                          Phone Target *
                        </label>
                        <select
                          value={columnMapping.phone}
                          onChange={(e) =>
                            setColumnMapping({
                              ...columnMapping,
                              phone: e.target.value,
                            })
                          }
                          className="w-full bg-zinc-900 border border-zinc-800 rounded-lg p-2 text-xs text-white focus:outline-none focus:border-zinc-550"
                        >
                          <option value="">-- Choose Column --</option>
                          {csvHeaders.map((header, index) => (
                            <option key={index} value={index.toString()}>
                              {index + 1}: {header}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-[9px] font-semibold text-zinc-400 mb-1">
                          Email Target (Optional)
                        </label>
                        <select
                          value={columnMapping.email}
                          onChange={(e) =>
                            setColumnMapping({
                              ...columnMapping,
                              email: e.target.value,
                            })
                          }
                          className="w-full bg-zinc-900 border border-zinc-800 rounded-lg p-2 text-xs text-white focus:outline-none focus:border-zinc-550"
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
                        <label className="block text-[9px] font-semibold text-zinc-400 mb-1">
                          Notes Target (Optional)
                        </label>
                        <select
                          value={columnMapping.notes}
                          onChange={(e) =>
                            setColumnMapping({
                              ...columnMapping,
                              notes: e.target.value,
                            })
                          }
                          className="w-full bg-zinc-900 border border-zinc-800 rounded-lg p-2 text-xs text-white focus:outline-none focus:border-zinc-550"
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

            <div className="flex gap-3 border-t border-zinc-800 pt-6">
              <button
                type="button"
                onClick={() => {
                  setShowImportPanel(false);
                  setImportResult(null);
                }}
                className="flex-1 py-2.5 border border-zinc-800 hover:bg-zinc-800 rounded-lg text-xs transition-colors"
              >
                Close Console
              </button>
              <button
                type="button"
                onClick={handleRunImport}
                disabled={importing || parsedRows.length === 0}
                className="flex-1 py-2.5 bg-zinc-100 hover:bg-zinc-200 text-zinc-950 rounded-lg text-xs font-semibold disabled:opacity-50 transition-colors"
              >
                {importing
                  ? "Importing..."
                  : `Confirm Import (${parsedRows.length} Rows)`}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
