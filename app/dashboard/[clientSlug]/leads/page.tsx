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
import { LeadsTableSkeleton } from "@/components/Skeleton";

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

const STAGES = [
  { id: "ALL", label: "ALL" },
  { id: "NEW", label: "NEW" },
  { id: "CONTACTED", label: "CONTACTED" },
  { id: "QUALIFIED", label: "QUALIFIED" },
  { id: "CONVERTED", label: "CONVERTED" },
  { id: "LOST", label: "LOST" },
];

export default function LeadsPage() {
  const params = useParams();
  const clientSlug = params.clientSlug as string;

  const [leads, setLeads] = useState<Lead[]>([]);
  const [totalLeads, setTotalLeads] = useState(0);
  const [page, setPage] = useState(1);
  const [limit] = useState(25);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Selection for bulk actions
  const [selectedLeadIds, setSelectedLeadIds] = useState<string[]>([]);
  const [bulkUpdating, setBulkUpdating] = useState(false);

  // Modal states
  const [showAddModal, setShowAddModal] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);

  // New Lead Form state
  const [newName, setNewName] = useState("");
  const [newPhone, setNewPhone] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newStatus, setNewStatus] = useState("NEW");
  const [newNotes, setNewNotes] = useState("");
  const [addSaving, setAddSaving] = useState(false);
  const [addError, setAddError] = useState<string | null>(null);

  // CSV Import state
  const [csvFile, setCsvFile] = useState<File | null>(null);
  const [csvHeaders, setCsvHeaders] = useState<string[]>([]);
  const [columnMap, setColumnMap] = useState({
    name: "",
    phone: "",
    email: "",
    notes: "",
  });
  const [importing, setImporting] = useState(false);
  const [importResult, setImportResult] = useState<{
    imported: number;
    skipped: number;
  } | null>(null);

  const fetchLeads = async () => {
    setLoading(true);
    setError(null);
    try {
      let url = `/api/clients/${clientSlug}/leads?page=${page}&limit=${limit}`;
      if (search.trim()) url += `&search=${encodeURIComponent(search.trim())}`;
      if (statusFilter !== "ALL") url += `&status=${statusFilter}`;

      const res = await fetch(url);
      const data = await res.json();
      if (res.ok) {
        setLeads(data.leads || []);
        setTotalLeads(data.total || 0);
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
    const exportData = leads.map((l) => ({
      Name: l.name,
      Phone: l.phone,
      Email: l.email || "",
      Status: l.status,
      Source: l.source,
      Notes: l.notes || "",
      CreatedAt: l.createdAt,
    }));
    const csvString = Papa.unparse(exportData);
    const blob = new Blob([csvString], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `leads-${clientSlug}-${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.checked) {
      setSelectedLeadIds(leads.map((l) => l.id));
    } else {
      setSelectedLeadIds([]);
    }
  };

  const handleSelectOne = (id: string) => {
    setSelectedLeadIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id],
    );
  };

  const handleBulkStatusChange = async (targetStatus: string) => {
    if (selectedLeadIds.length === 0) return;
    const prevLeads = leads;
    const targetIds = [...selectedLeadIds];

    // Optimistically update selected leads
    setLeads((prev) =>
      prev.map((l) =>
        targetIds.includes(l.id) ? { ...l, status: targetStatus } : l,
      ),
    );
    setSelectedLeadIds([]);
    setBulkUpdating(true);

    try {
      const results = await Promise.all(
        targetIds.map((id) =>
          fetch(`/api/clients/${clientSlug}/leads/${id}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ status: targetStatus }),
          }),
        ),
      );
      const hasFailed = results.some((r) => !r.ok);
      if (hasFailed) {
        setLeads(prevLeads);
        alert("Failed to update some leads. Reverting changes.");
      }
    } catch {
      setLeads(prevLeads);
      alert("Network error updating leads. Reverting.");
    } finally {
      setBulkUpdating(false);
    }
  };

  const handleBulkDelete = async () => {
    if (
      !confirm(
        `Are you sure you want to permanently delete ${selectedLeadIds.length} lead(s)?`,
      )
    )
      return;

    const prevLeads = leads;
    const prevTotal = totalLeads;
    const targetIds = [...selectedLeadIds];

    // Optimistically remove
    setLeads((prev) => prev.filter((l) => !targetIds.includes(l.id)));
    setTotalLeads((prev) => Math.max(0, prev - targetIds.length));
    setSelectedLeadIds([]);
    setBulkUpdating(true);

    try {
      const results = await Promise.all(
        targetIds.map((id) =>
          fetch(`/api/clients/${clientSlug}/leads/${id}`, {
            method: "DELETE",
          }),
        ),
      );
      const hasFailed = results.some((r) => !r.ok);
      if (hasFailed) {
        setLeads(prevLeads);
        setTotalLeads(prevTotal);
        alert("Failed to delete some leads. Reverting.");
      }
    } catch {
      setLeads(prevLeads);
      setTotalLeads(prevTotal);
      alert("Network error deleting leads. Reverting.");
    } finally {
      setBulkUpdating(false);
    }
  };

  const handleUpdateStatus = async (id: string, newStatus: string) => {
    const prevLeads = leads;

    // Optimistically update
    setLeads((prev) =>
      prev.map((l) => (l.id === id ? { ...l, status: newStatus } : l)),
    );

    try {
      const res = await fetch(`/api/clients/${clientSlug}/leads/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });
      if (!res.ok) {
        setLeads(prevLeads);
        const data = await res.json().catch(() => null);
        alert(data?.error || "Failed to update lead status. Reverting.");
      }
    } catch (err) {
      console.error("Failed to update status:", err);
      setLeads(prevLeads);
      alert("Network error updating status.");
    }
  };

  const handleDeleteLead = async (id: string) => {
    if (!confirm("Are you sure you want to delete this lead?")) return;

    const prevLeads = leads;
    const prevTotal = totalLeads;

    // Optimistically remove
    setLeads((prev) => prev.filter((l) => l.id !== id));
    setTotalLeads((prev) => Math.max(0, prev - 1));

    try {
      const res = await fetch(`/api/clients/${clientSlug}/leads/${id}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        setLeads(prevLeads);
        setTotalLeads(prevTotal);
        const data = await res.json().catch(() => null);
        alert(data?.error || "Failed to delete lead. Restoring.");
      }
    } catch (err) {
      console.error("Failed to delete lead:", err);
      setLeads(prevLeads);
      setTotalLeads(prevTotal);
      alert("Network error deleting lead.");
    }
  };

  const handleCreateLead = async (e: React.FormEvent) => {
    e.preventDefault();

    let cleanPhone = newPhone.replace(/[^0-9]/g, "");
    if (!cleanPhone.startsWith("91") && cleanPhone.length === 10) {
      cleanPhone = "91" + cleanPhone;
    }

    const optimisticId = `opt-lead-${Date.now()}`;
    const prevLeads = leads;
    const prevTotal = totalLeads;

    const optimisticLead: Lead = {
      id: optimisticId,
      name: newName,
      phone: cleanPhone,
      email: newEmail || null,
      status: newStatus,
      source: "MANUAL",
      notes: newNotes || null,
      createdAt: new Date().toISOString(),
    };

    // Optimistically update list & total, close modal immediately
    setLeads((prev) => [optimisticLead, ...prev]);
    setTotalLeads((prev) => prev + 1);
    setShowAddModal(false);
    setNewName("");
    setNewPhone("");
    setNewEmail("");
    setNewNotes("");
    setAddError(null);
    setAddSaving(true);

    try {
      const res = await fetch(`/api/clients/${clientSlug}/leads`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: optimisticLead.name,
          phone: optimisticLead.phone,
          email: optimisticLead.email || undefined,
          status: optimisticLead.status,
          notes: optimisticLead.notes || undefined,
        }),
      });
      const data = await res.json().catch(() => null);

      if (res.ok && data?.lead) {
        // Reconcile ID
        setLeads((prev) =>
          prev.map((l) => (l.id === optimisticId ? { ...l, ...data.lead } : l)),
        );
      } else {
        // Rollback
        setLeads(prevLeads);
        setTotalLeads(prevTotal);
        alert(data?.error || "Failed to create lead. Reverting.");
      }
    } catch {
      setLeads(prevLeads);
      setTotalLeads(prevTotal);
      alert("Network error creating lead. Reverting.");
    } finally {
      setAddSaving(false);
    }
  };


  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setCsvFile(file);
    setImportResult(null);

    Papa.parse(file, {
      header: true,
      preview: 5,
      complete: (results) => {
        if (results.meta.fields) {
          const fields = results.meta.fields;
          setCsvHeaders(fields);
          const autoName =
            fields.find((f) => /name|lead/i.test(f)) || fields[0] || "";
          const autoPhone =
            fields.find((f) => /phone|mobile|whatsapp/i.test(f)) ||
            fields[1] ||
            "";
          const autoEmail =
            fields.find((f) => /email|mail/i.test(f)) || "";
          const autoNotes =
            fields.find((f) => /note|query|requirement/i.test(f)) || "";

          setColumnMap({
            name: autoName,
            phone: autoPhone,
            email: autoEmail,
            notes: autoNotes,
          });
        }
      },
    });
  };

  const handleProcessImport = () => {
    if (!csvFile || !columnMap.name || !columnMap.phone) {
      alert("Please map at least Name and Phone columns.");
      return;
    }
    setImporting(true);
    setImportResult(null);

    Papa.parse(csvFile, {
      header: true,
      skipEmptyLines: true,
      complete: async (results) => {
        const rows = results.data as Record<string, string>[];
        const parsedLeads = rows
          .map((r) => {
            const rawPhone = r[columnMap.phone]?.toString() || "";
            let cleanPhone = rawPhone.replace(/[^0-9]/g, "");
            if (!cleanPhone.startsWith("91") && cleanPhone.length === 10) {
              cleanPhone = "91" + cleanPhone;
            }
            return {
              name: r[columnMap.name]?.toString()?.trim() || "",
              phone: cleanPhone,
              email: columnMap.email ? r[columnMap.email]?.toString()?.trim() : undefined,
              notes: columnMap.notes ? r[columnMap.notes]?.toString()?.trim() : undefined,
            };
          })
          .filter((l) => l.name && l.phone.length >= 10);

        try {
          const res = await fetch(`/api/clients/${clientSlug}/leads/import`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ leads: parsedLeads }),
          });
          const data = await res.json();
          if (res.ok) {
            setImportResult({
              imported: data.imported || parsedLeads.length,
              skipped: data.skipped || 0,
            });
            fetchLeads();
          } else {
            alert(data.error || "Failed to import leads");
          }
        } catch {
          alert("Import failed due to network error.");
        } finally {
          setImporting(false);
        }
      },
    });
  };

  const totalPages = Math.ceil(totalLeads / limit) || 1;

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "NEW":
        return "bg-blue-50 text-blue-700 border-blue-200";
      case "CONTACTED":
        return "bg-indigo-50 text-indigo-700 border-indigo-200";
      case "QUALIFIED":
        return "bg-purple-50 text-purple-700 border-purple-200";
      case "CONVERTED":
        return "bg-emerald-50 text-emerald-700 border-emerald-200";
      case "LOST":
        return "bg-red-50 text-red-700 border-red-200";
      default:
        return "bg-slate-100 text-slate-700 border-slate-200";
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Top Header Card */}
      <div className="bg-white border border-slate-200/90 rounded-2xl p-6 sm:p-7 shadow-xs flex flex-col md:flex-row justify-between items-start md:items-center gap-5">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
              Leads Pipeline & CRM
            </h1>
            <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-blue-50 text-blue-600 border border-blue-200">
              {totalLeads} Total Leads
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Manage buyer inquiries, ingest CSV spreadsheets, assign sales stages, and initiate direct WhatsApp conversations.
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2.5 flex-wrap w-full md:w-auto">
          <button
            onClick={handleExportCSV}
            className="px-3.5 py-2 bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 rounded-xl text-xs font-semibold flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
          >
            <Download className="h-3.5 w-3.5 text-slate-500" />
            <span>Export CSV</span>
          </button>

          <button
            onClick={() => setShowImportModal(true)}
            className="px-3.5 py-2 bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 rounded-xl text-xs font-semibold flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
          >
            <Upload className="h-3.5 w-3.5 text-slate-500" />
            <span>Import CSV</span>
          </button>

          <button
            onClick={() => setShowAddModal(true)}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-semibold flex items-center gap-2 shadow-sm shadow-blue-500/20 transition-all cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>Add Single Lead</span>
          </button>
        </div>
      </div>

      {/* Search & Pipeline Stage Tabs */}
      <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-xs flex flex-col md:flex-row gap-4 items-center justify-between">
        {/* Search Bar */}
        <form onSubmit={handleSearchSubmit} className="relative w-full md:w-96">
          <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
          <input
            type="text"
            placeholder="Search leads by name, phone, email, notes..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-8 pr-8 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-500 focus:bg-white transition-all shadow-2xs"
          />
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

        {/* Stage Filter Pills */}
        <div className="flex bg-slate-100 p-1 rounded-xl gap-1 overflow-x-auto w-full md:w-auto">
          {STAGES.map((s) => (
            <button
              key={s.id}
              onClick={() => {
                setStatusFilter(s.id);
                setPage(1);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer shrink-0 ${
                statusFilter === s.id
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-500 hover:text-slate-900"
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>

      {/* Bulk Action Bar (Visible when rows are selected) */}
      {selectedLeadIds.length > 0 && (
        <div className="bg-blue-50 border border-blue-200 rounded-2xl p-3.5 flex flex-wrap items-center justify-between gap-4 shadow-xs">
          <div className="flex items-center gap-2 text-xs font-bold text-blue-900">
            <span className="w-6 h-6 rounded-full bg-blue-600 text-white flex items-center justify-center text-[10px]">
              {selectedLeadIds.length}
            </span>
            <span>Leads Selected for Batch Action</span>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs text-blue-700 font-semibold">
              Change stage to:
            </span>
            {["NEW", "CONTACTED", "QUALIFIED", "CONVERTED", "LOST"].map((st) => (
              <button
                key={st}
                disabled={bulkUpdating}
                onClick={() => handleBulkStatusChange(st)}
                className="px-2.5 py-1 text-[10px] font-bold rounded-lg bg-white border border-blue-200 text-blue-800 hover:bg-blue-100 transition-colors cursor-pointer"
              >
                {st}
              </button>
            ))}

            <button
              disabled={bulkUpdating}
              onClick={handleBulkDelete}
              className="px-3 py-1 text-xs font-semibold rounded-lg bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 ml-2 transition-colors cursor-pointer flex items-center gap-1"
            >
              <Trash2 className="h-3 w-3" />
              <span>Delete</span>
            </button>
          </div>
        </div>
      )}

      {/* Main Leads Data Table */}
      {loading ? (
        <LeadsTableSkeleton rows={8} />
      ) : error ? (
        <div className="bg-red-50 border border-red-200 p-4 rounded-2xl text-center text-xs text-red-600">
          {error}
        </div>
      ) : leads.length === 0 ? (
        <div className="text-center py-24 bg-white rounded-2xl border border-slate-200/90 space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-slate-100 flex items-center justify-center mx-auto text-slate-400">
            <Users className="h-6 w-6" />
          </div>
          <h3 className="text-sm font-bold text-slate-900">
            No leads found
          </h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            Try adjusting your search filters or import a CSV lead sheet to start automated outreach.
          </p>
        </div>
      ) : (
        <div className="bg-white border border-slate-200/90 rounded-2xl overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-[10px] uppercase font-bold text-slate-500 tracking-wider">
                  <th className="px-4 py-3.5 text-center w-10">
                    <input
                      type="checkbox"
                      onChange={handleSelectAll}
                      checked={
                        leads.length > 0 &&
                        selectedLeadIds.length === leads.length
                      }
                      className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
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
              <tbody className="divide-y divide-slate-100">
                {leads.map((lead) => {
                  const isSelected = selectedLeadIds.includes(lead.id);
                  const initials = lead.name
                    ? lead.name.substring(0, 2).toUpperCase()
                    : "LD";

                  return (
                    <tr
                      key={lead.id}
                      className={`hover:bg-slate-50/80 transition-colors ${
                        isSelected ? "bg-blue-50/40" : ""
                      }`}
                    >
                      <td className="px-4 py-3.5 text-center">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => handleSelectOne(lead.id)}
                          className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                        />
                      </td>
                      <td className="px-6 py-3.5">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-xl bg-slate-100 border border-slate-200 text-slate-700 font-bold text-xs flex items-center justify-center shrink-0">
                            {initials}
                          </div>
                          <div className="flex flex-col">
                            <span className="font-bold text-slate-900">
                              {lead.name}
                            </span>
                            <span className="text-[10px] text-slate-400">
                              Added {new Date(lead.createdAt).toLocaleDateString()}
                            </span>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-3.5 font-mono text-slate-700">
                        <div className="flex items-center gap-1.5">
                          <Phone className="h-3 w-3 text-emerald-600" />
                          <span>+{lead.phone}</span>
                        </div>
                      </td>
                      <td className="px-6 py-3.5 text-slate-600">
                        {lead.email ? (
                          <div className="flex items-center gap-1.5">
                            <Mail className="h-3 w-3 text-slate-400" />
                            <span>{lead.email}</span>
                          </div>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>
                      <td className="px-6 py-3.5">
                        <select
                          value={lead.status}
                          onChange={(e) =>
                            handleUpdateStatus(lead.id, e.target.value)
                          }
                          className={`text-[10px] font-bold uppercase rounded-lg px-2.5 py-1 border cursor-pointer focus:outline-none ${getStatusBadge(
                            lead.status,
                          )}`}
                        >
                          <option value="NEW">New</option>
                          <option value="CONTACTED">Contacted</option>
                          <option value="QUALIFIED">Qualified</option>
                          <option value="CONVERTED">Converted</option>
                          <option value="LOST">Lost</option>
                        </select>
                      </td>
                      <td className="px-6 py-3.5">
                        <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 text-[10px] font-semibold border border-slate-200">
                          {lead.source || "Manual"}
                        </span>
                      </td>
                      <td className="px-6 py-3.5 text-slate-600 max-w-xs truncate">
                        {lead.notes || "—"}
                      </td>
                      <td className="px-6 py-3.5 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <Link
                            href={`/dashboard/${clientSlug}/conversations`}
                            className="p-1.5 rounded-lg border border-slate-200 text-blue-600 hover:bg-blue-50 text-xs font-semibold flex items-center gap-1 transition-colors"
                            title="Chat on WhatsApp"
                          >
                            <MessageSquare className="h-3.5 w-3.5" />
                            <span>Chat</span>
                          </Link>
                          <button
                            onClick={() => handleDeleteLead(lead.id)}
                            className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
                            title="Delete Lead"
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

          {/* Pagination bar */}
          <div className="px-6 py-4 border-t border-slate-200 flex items-center justify-between text-xs text-slate-500 bg-slate-50">
            <div>
              Showing page{" "}
              <span className="font-bold text-slate-900">{page}</span> of{" "}
              <span className="font-bold text-slate-900">{totalPages}</span> (
              {totalLeads} total leads)
            </div>
            <div className="flex items-center gap-2">
              <button
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 disabled:opacity-40 transition-colors"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                disabled={page >= totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 disabled:opacity-40 transition-colors"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ------------------- MODAL: ADD SINGLE LEAD ------------------- */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-md w-full p-6 shadow-xl space-y-4">
            <div className="flex justify-between items-center border-b border-slate-100 pb-3">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-900 flex items-center gap-2">
                <Plus className="h-4 w-4 text-blue-600" />
                Add Single Lead
              </h2>
              <button
                onClick={() => setShowAddModal(false)}
                className="p-1 text-slate-400 hover:text-slate-600"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {addError && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs">
                {addError}
              </div>
            )}

            <form onSubmit={handleCreateLead} className="space-y-3.5">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. John Doe"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  WhatsApp Phone Number *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. +91 9876543210 or 9876543210"
                  value={newPhone}
                  onChange={(e) => setNewPhone(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs text-slate-900 font-mono focus:bg-white focus:outline-none focus:border-blue-500"
                />
                <span className="text-[10px] text-slate-400 mt-1 block">
                  Include country code (e.g. 91 for India).
                </span>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Email Address
                </label>
                <input
                  type="email"
                  placeholder="e.g. john@gmail.com"
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Initial Pipeline Stage
                </label>
                <select
                  value={newStatus}
                  onChange={(e) => setNewStatus(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-blue-500 cursor-pointer"
                >
                  <option value="NEW">NEW</option>
                  <option value="CONTACTED">CONTACTED</option>
                  <option value="QUALIFIED">QUALIFIED</option>
                  <option value="CONVERTED">CONVERTED</option>
                  <option value="LOST">LOST</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Property Notes / Specific Requirements
                </label>
                <textarea
                  rows={2}
                  placeholder="e.g. Looking for 3 BHK in Whitefield under ₹1.5 Cr"
                  value={newNotes}
                  onChange={(e) => setNewNotes(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-blue-500 resize-none"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 border border-slate-200 hover:bg-slate-100 rounded-xl text-xs font-semibold text-slate-600 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={addSaving}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-semibold disabled:opacity-50 transition-colors shadow-sm shadow-blue-500/20"
                >
                  {addSaving ? "Saving..." : "Add Lead"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ------------------- MODAL: CSV IMPORT ------------------- */}
      {showImportModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-lg w-full p-6 shadow-xl space-y-4">
            <div className="flex justify-between items-center border-b border-slate-100 pb-3">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-900 flex items-center gap-2">
                <FileSpreadsheet className="h-4 w-4 text-emerald-600" />
                CSV Lead Ingestion
              </h2>
              <button
                onClick={() => {
                  setShowImportModal(false);
                  setCsvFile(null);
                  setImportResult(null);
                }}
                className="p-1 text-slate-400 hover:text-slate-600"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* File Upload Box */}
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1.5">
                Select CSV Spreadsheet
              </label>
              <input
                type="file"
                accept=".csv"
                onChange={handleFileChange}
                className="w-full text-xs text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 cursor-pointer"
              />
            </div>

            {/* Column Mapping Selectors */}
            {csvHeaders.length > 0 && (
              <div className="space-y-3 pt-2 border-t border-slate-100">
                <h4 className="text-[10px] font-bold uppercase text-slate-500 tracking-wider">
                  Map CSV Columns to Fields
                </h4>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[10px] font-semibold text-slate-700 mb-1">
                      Lead Name *
                    </label>
                    <select
                      value={columnMap.name}
                      onChange={(e) =>
                        setColumnMap({ ...columnMap, name: e.target.value })
                      }
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2 text-xs text-slate-900"
                    >
                      <option value="">Select column</option>
                      {csvHeaders.map((h) => (
                        <option key={h} value={h}>
                          {h}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[10px] font-semibold text-slate-700 mb-1">
                      WhatsApp Phone *
                    </label>
                    <select
                      value={columnMap.phone}
                      onChange={(e) =>
                        setColumnMap({ ...columnMap, phone: e.target.value })
                      }
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2 text-xs text-slate-900"
                    >
                      <option value="">Select column</option>
                      {csvHeaders.map((h) => (
                        <option key={h} value={h}>
                          {h}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[10px] font-semibold text-slate-700 mb-1">
                      Email
                    </label>
                    <select
                      value={columnMap.email}
                      onChange={(e) =>
                        setColumnMap({ ...columnMap, email: e.target.value })
                      }
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2 text-xs text-slate-900"
                    >
                      <option value="">(Optional)</option>
                      {csvHeaders.map((h) => (
                        <option key={h} value={h}>
                          {h}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[10px] font-semibold text-slate-700 mb-1">
                      Notes / Requirements
                    </label>
                    <select
                      value={columnMap.notes}
                      onChange={(e) =>
                        setColumnMap({ ...columnMap, notes: e.target.value })
                      }
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2 text-xs text-slate-900"
                    >
                      <option value="">(Optional)</option>
                      {csvHeaders.map((h) => (
                        <option key={h} value={h}>
                          {h}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
            )}

            {/* Ingestion result feedback */}
            {importResult && (
              <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-center">
                <CheckCircle2 className="h-4 w-4 mx-auto mb-1 text-emerald-600" />
                <span className="text-xs font-bold">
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

            <div className="pt-3 border-t border-slate-100 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setShowImportModal(false);
                  setCsvFile(null);
                  setImportResult(null);
                }}
                className="px-4 py-2 border border-slate-200 hover:bg-slate-100 rounded-xl text-xs font-semibold text-slate-600 transition-colors"
              >
                Close
              </button>
              <button
                type="button"
                disabled={!csvFile || importing}
                onClick={handleProcessImport}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-semibold disabled:opacity-50 transition-colors shadow-sm shadow-emerald-500/20 flex items-center gap-2"
              >
                {importing ? "Ingesting Leads..." : "Start Lead Import"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
