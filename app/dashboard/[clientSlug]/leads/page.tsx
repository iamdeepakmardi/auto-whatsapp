// app/dashboard/[clientSlug]/leads/page.tsx
"use client";

import React, { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Papa from "papaparse";
import {
  Search,
  Plus,
  Upload,
  Sheet,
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
  const [parsedRows, setParsedRows] = useState<any[]>([]);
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
      } else {
        setError(data.error || "Failed to fetch leads");
      }
    } catch (err) {
      setError("Network error. Failed to load leads.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLeads();
  }, [page, statusFilter, clientSlug]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    fetchLeads();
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
    } catch (err) {
      setAddError("Network error. Please try again.");
    } finally {
      setAdding(false);
    }
  };

  // CSV parsing logic
  const handleCsvTextChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const text = e.target.value;
    setCsvText(text);

    if (!text.trim()) {
      setCsvHeaders([]);
      setParsedRows([]);
      return;
    }

    Papa.parse(text, {
      header: false,
      skipEmptyLines: true,
      complete: (results) => {
        if (results.data && results.data.length > 0) {
          const firstRow = results.data[0] as string[];
          setCsvHeaders(firstRow);
          setParsedRows(results.data.slice(1));

          // Auto map columns if headers match keywords
          const mapping = { name: "", phone: "", email: "", notes: "" };
          firstRow.forEach((header, index) => {
            const h = header.toLowerCase();
            const colIdx = index.toString();
            if (h.includes("name")) mapping.name = colIdx;
            else if (
              h.includes("phone") ||
              h.includes("mobile") ||
              h.includes("contact")
            )
              mapping.phone = colIdx;
            else if (h.includes("email") || h.includes("mail"))
              mapping.email = colIdx;
            else if (
              h.includes("note") ||
              h.includes("remark") ||
              h.includes("query")
            )
              mapping.notes = colIdx;
          });
          setColumnMapping(mapping);
        }
      },
    });
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (evt) => {
      const text = evt.target?.result as string;
      setCsvText(text);
      handleCsvTextChange({ target: { value: text } } as any);
    };
    reader.readAsText(file);
  };

  const handleImportLeads = async () => {
    if (!columnMapping.name || !columnMapping.phone) {
      setImportError("Please map at least Name and Phone columns");
      return;
    }

    setImporting(true);
    setImportError(null);
    setImportResult(null);

    // Map raw rows into correct schema format
    const formattedLeads = parsedRows
      .map((row) => {
        const nameIndex = Number(columnMapping.name);
        const phoneIndex = Number(columnMapping.phone);
        const emailIndex = columnMapping.email
          ? Number(columnMapping.email)
          : null;
        const notesIndex = columnMapping.notes
          ? Number(columnMapping.notes)
          : null;

        return {
          name: row[nameIndex] || "CSV Import Lead",
          phone: row[phoneIndex] || "",
          email: emailIndex !== null ? row[emailIndex] : null,
          notes: notesIndex !== null ? row[notesIndex] : null,
          source: "CSV Ingestion",
        };
      })
      .filter((l) => l.phone); // Filter empty rows

    try {
      const res = await fetch(`/api/clients/${clientSlug}/leads/import`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ leads: formattedLeads }),
      });
      const data = await res.json();

      if (res.ok) {
        setImportResult(data.summary);
        setCsvText("");
        setCsvHeaders([]);
        setParsedRows([]);
        fetchLeads();
      } else {
        setImportError(data.error || "Failed to import leads");
      }
    } catch (err) {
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
          <h1 className="text-2xl font-extrabold tracking-tight">
            Leads Ingestion
          </h1>
          <p className="text-xs text-gray-400 mt-1">
            Import property buyers, track statuses, and view conversations.
          </p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={() => setShowImportPanel(true)}
            className="px-4 py-2 border border-slate-800 hover:bg-slate-800 text-gray-300 hover:text-white rounded-xl text-xs font-semibold flex items-center gap-2 transition-all bg-slate-900/40"
          >
            <Upload className="h-4 w-4 text-blue-400" />
            Bulk Import CSV
          </button>
          <button
            onClick={() => setShowManualModal(true)}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold flex items-center gap-2 transition-all shadow-lg shadow-blue-550/10"
          >
            <Plus className="h-4 w-4" />
            Add Lead
          </button>
        </div>
      </div>

      {/* Filter and Search Section */}
      <div className="bg-slate-900/40 border border-slate-800 rounded-2xl p-4 flex flex-col md:flex-row items-center justify-between gap-4">
        <form onSubmit={handleSearchSubmit} className="relative w-full md:w-80">
          <input
            type="text"
            placeholder="Search by name or phone..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-slate-950 border border-slate-850 rounded-xl py-2 pl-9 pr-4 text-xs focus:outline-none focus:border-blue-500"
          />
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-gray-500" />
        </form>

        <div className="flex gap-2 w-full md:w-auto overflow-x-auto pb-1 md:pb-0">
          {["ALL", "NEW", "CONTACTED", "QUALIFIED", "LOST", "CONVERTED"].map(
            (filter) => (
              <button
                key={filter}
                onClick={() => {
                  setStatusFilter(filter);
                  setPage(1);
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium border whitespace-nowrap transition-all ${
                  statusFilter === filter
                    ? "bg-blue-600 border-transparent text-white font-semibold"
                    : "border-slate-800 text-gray-400 hover:text-white hover:bg-slate-800/40 bg-slate-900/20"
                }`}
              >
                {filter}
              </button>
            ),
          )}
        </div>
      </div>

      {/* Main Leads Table */}
      {loading ? (
        <div className="flex justify-center items-center py-20">
          <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-blue-500" />
        </div>
      ) : error ? (
        <div className="bg-red-500/10 border border-red-500/20 p-4 rounded-xl text-center text-xs text-red-400">
          {error}
        </div>
      ) : leads.length === 0 ? (
        <div className="text-center py-20 border border-dashed border-slate-800 rounded-2xl bg-slate-900/10">
          <p className="text-gray-400 text-sm">No leads match the filters.</p>
        </div>
      ) : (
        <div className="bg-slate-900/30 border border-slate-800 rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-800/80 bg-slate-950/40 text-gray-400 font-semibold uppercase tracking-wider text-[10px]">
                  <th className="px-6 py-4">Name</th>
                  <th className="px-6 py-4">Phone</th>
                  <th className="px-6 py-4">Email</th>
                  <th className="px-6 py-4">Status</th>
                  <th className="px-6 py-4">Source</th>
                  <th className="px-6 py-4">Notes</th>
                  <th className="px-6 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-850">
                {leads.map((lead) => (
                  <tr
                    key={lead.id}
                    className="hover:bg-slate-900/20 transition-all text-gray-300"
                  >
                    <td className="px-6 py-4 font-semibold text-white">
                      {lead.name}
                    </td>
                    <td className="px-6 py-4 font-mono">{lead.phone}</td>
                    <td className="px-6 py-4">{lead.email || "—"}</td>
                    <td className="px-6 py-4">
                      <span
                        className={`inline-flex px-2 py-0.5 rounded-md text-[10px] font-semibold border ${
                          lead.status === "NEW"
                            ? "bg-blue-500/15 border-blue-500/30 text-blue-400"
                            : lead.status === "CONTACTED"
                              ? "bg-yellow-500/15 border-yellow-500/30 text-yellow-400"
                              : lead.status === "QUALIFIED"
                                ? "bg-green-500/15 border-green-500/30 text-green-400"
                                : lead.status === "CONVERTED"
                                  ? "bg-emerald-500/15 border-emerald-500/30 text-emerald-400"
                                  : "bg-red-500/15 border-red-500/30 text-red-400"
                        }`}
                      >
                        {lead.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-gray-400">{lead.source}</td>
                    <td
                      className="px-6 py-4 max-w-xs truncate"
                      title={lead.notes || ""}
                    >
                      {lead.notes || "—"}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <a
                        href={`/dashboard/${clientSlug}/conversations`}
                        className="text-blue-400 hover:text-blue-300 font-semibold hover:underline"
                      >
                        Chat Feed
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="px-6 py-4 border-t border-slate-800 flex justify-between items-center text-xs text-gray-400">
            <span>
              Showing {(page - 1) * 15 + 1} to {Math.min(page * 15, total)} of{" "}
              {total} leads
            </span>
            <div className="flex gap-2">
              <button
                onClick={() => setPage(Math.max(1, page - 1))}
                disabled={page === 1}
                className="p-1.5 rounded-lg border border-slate-800 hover:bg-slate-800 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                onClick={() => setPage(Math.min(totalPages, page + 1))}
                disabled={page === totalPages}
                className="p-1.5 rounded-lg border border-slate-800 hover:bg-slate-800 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Manual Modal */}
      {showManualModal && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-md overflow-hidden shadow-2xl animate-in fade-in zoom-in-95 duration-200">
            <div className="px-6 py-4 border-b border-slate-800 flex justify-between items-center bg-slate-950/40">
              <h2 className="text-sm font-bold text-white">
                Create Single Lead
              </h2>
              <button
                onClick={() => setShowManualModal(false)}
                className="text-gray-400 hover:text-white"
              >
                ✕
              </button>
            </div>
            <form onSubmit={handleAddManualLead} className="p-6 space-y-4">
              {addError && (
                <div className="bg-red-500/10 border border-red-500/30 text-red-400 p-2.5 rounded-lg text-xs text-center">
                  {addError}
                </div>
              )}
              <div>
                <label className="block text-xs font-medium text-gray-400 mb-1">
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
                  className="w-full bg-slate-950 border border-slate-850 rounded-lg p-2 text-xs focus:outline-none focus:border-blue-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-400 mb-1">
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
                  className="w-full bg-slate-950 border border-slate-850 rounded-lg p-2 text-xs focus:outline-none focus:border-blue-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-400 mb-1">
                  Email Address
                </label>
                <input
                  type="email"
                  value={manualLead.email}
                  onChange={(e) =>
                    setManualLead({ ...manualLead, email: e.target.value })
                  }
                  placeholder="suresh@gmail.com"
                  className="w-full bg-slate-950 border border-slate-850 rounded-lg p-2 text-xs focus:outline-none focus:border-blue-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-400 mb-1">
                  Notes / Query Detail
                </label>
                <textarea
                  rows={3}
                  value={manualLead.notes}
                  onChange={(e) =>
                    setManualLead({ ...manualLead, notes: e.target.value })
                  }
                  placeholder="Interested in Whitefield 3 BHK..."
                  className="w-full bg-slate-950 border border-slate-850 rounded-lg p-2 text-xs focus:outline-none focus:border-blue-500"
                />
              </div>
              <div className="flex justify-end gap-3 pt-4 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowManualModal(false)}
                  className="px-4 py-2 border border-slate-800 hover:bg-slate-800 rounded-lg text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={adding}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold disabled:opacity-50"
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
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex justify-end">
          <div className="bg-slate-900 border-l border-slate-800 w-full max-w-2xl overflow-y-auto h-full p-8 shadow-2xl flex flex-col justify-between animate-in slide-in-from-right duration-250">
            <div>
              <div className="flex justify-between items-center mb-6">
                <div>
                  <h2 className="text-lg font-bold text-white flex items-center gap-2">
                    <FileSpreadsheet className="h-5 w-5 text-blue-400" />
                    CSV Ingestion Console
                  </h2>
                  <p className="text-xs text-gray-400 mt-1">
                    Copy & paste sheet details or select a file to map.
                  </p>
                </div>
                <button
                  onClick={() => {
                    setShowImportPanel(false);
                    setImportResult(null);
                  }}
                  className="text-gray-400 hover:text-white"
                >
                  ✕
                </button>
              </div>

              {importResult && (
                <div className="mb-6 bg-green-500/10 border border-green-500/20 text-green-400 p-4 rounded-xl text-center text-xs">
                  <span className="font-bold">✅ Ingestion Completed!</span>
                  <div className="flex justify-center gap-6 mt-2">
                    <span>Imported: {importResult.imported}</span>
                    <span>
                      Duplicates/Errors Skipped: {importResult.skipped}
                    </span>
                  </div>
                </div>
              )}

              {importError && (
                <div className="mb-6 bg-red-500/10 border border-red-500/20 text-red-400 p-3 rounded-xl text-center text-xs">
                  {importError}
                </div>
              )}

              <div className="space-y-4">
                {/* File picker */}
                <div>
                  <label className="block text-xs font-medium text-gray-400 mb-1">
                    Select CSV file
                  </label>
                  <input
                    type="file"
                    accept=".csv"
                    onChange={handleFileUpload}
                    className="w-full bg-slate-950 border border-slate-850 rounded-lg p-2 text-xs text-white focus:outline-none file:bg-blue-600 file:border-none file:text-white file:text-[10px] file:font-bold file:px-3 file:py-1 file:rounded-md file:cursor-pointer file:mr-3"
                  />
                </div>

                {/* Text Area */}
                <div>
                  <label className="block text-xs font-medium text-gray-400 mb-1">
                    Or Paste Raw CSV Data (comma separated)
                  </label>
                  <textarea
                    rows={6}
                    value={csvText}
                    onChange={handleCsvTextChange}
                    placeholder="Name,Phone,Email,Notes&#10;Suresh Kumar,9876543210,suresh@gmail.com,3 BHK Query&#10;Priya Sharma,9876543211,,Looking for ready unit"
                    className="w-full bg-slate-950 border border-slate-850 rounded-lg p-3 text-xs text-white focus:outline-none font-mono focus:border-blue-500"
                  />
                </div>

                {/* Headers preview & Column mapping dropdowns */}
                {csvHeaders.length > 0 && (
                  <div className="bg-slate-950 border border-slate-850 p-4 rounded-xl space-y-4">
                    <h3 className="text-xs font-bold text-white uppercase tracking-wider text-[10px] text-blue-400 border-b border-slate-850 pb-2">
                      Header Column Mapping
                    </h3>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-[10px] font-semibold text-gray-400 mb-1">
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
                          className="w-full bg-slate-900 border border-slate-800 rounded-lg p-2 text-xs text-white focus:outline-none"
                        >
                          <option value="">-- Choose Column --</option>
                          {csvHeaders.map((header, index) => (
                            <option key={index} value={index.toString()}>
                              Column {index + 1}: {header}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-[10px] font-semibold text-gray-400 mb-1">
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
                          className="w-full bg-slate-900 border border-slate-800 rounded-lg p-2 text-xs text-white focus:outline-none"
                        >
                          <option value="">-- Choose Column --</option>
                          {csvHeaders.map((header, index) => (
                            <option key={index} value={index.toString()}>
                              Column {index + 1}: {header}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-[10px] font-semibold text-gray-400 mb-1">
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
                          className="w-full bg-slate-900 border border-slate-800 rounded-lg p-2 text-xs text-white focus:outline-none"
                        >
                          <option value="">-- Ignore --</option>
                          {csvHeaders.map((header, index) => (
                            <option key={index} value={index.toString()}>
                              Column {index + 1}: {header}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-[10px] font-semibold text-gray-400 mb-1">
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
                          className="w-full bg-slate-900 border border-slate-800 rounded-lg p-2 text-xs text-white focus:outline-none"
                        >
                          <option value="">-- Ignore --</option>
                          {csvHeaders.map((header, index) => (
                            <option key={index} value={index.toString()}>
                              Column {index + 1}: {header}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="flex gap-4 border-t border-slate-800 pt-6">
              <button
                type="button"
                onClick={() => {
                  setShowImportPanel(false);
                  setImportResult(null);
                }}
                className="flex-1 py-2.5 border border-slate-800 hover:bg-slate-800 rounded-xl text-xs"
              >
                Close Console
              </button>
              <button
                type="button"
                onClick={handleImportLeads}
                disabled={importing || parsedRows.length === 0}
                className="flex-1 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold disabled:opacity-50"
              >
                {importing
                  ? "Importing Leads..."
                  : `Confirm Import (${parsedRows.length} Rows)`}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
