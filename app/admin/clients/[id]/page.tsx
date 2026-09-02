// app/admin/clients/[id]/page.tsx
"use client";

import React, { useEffect, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  Trash2,
  CheckCircle2,
  AlertCircle,
  Key,
  Users,
  Copy,
  Check,
  Eye,
  EyeOff,
  Sparkles,
  X,
} from "lucide-react";
import { AdminClientDetailSkeleton } from "@/components/Skeleton";

interface WhatsAppConfig {
  phoneNumberId: string;
  wabaId: string;
  accessToken: string;
  webhookSecret: string;
  displayPhone: string;
}

export interface ClientUser {
  id: string;
  name: string;
  email: string;
  role: string;
  isActive: boolean;
  createdAt: string;
}

interface ClientConfig {
  id: string;
  name: string;
  slug: string;
  isActive: boolean;
  expiresAt: string | null;
  plan: string;
  billingNote: string | null;
  primaryColor: string;
  agentName: string;
  aiEnabled: boolean;
  whatsappEnabled: boolean;
  sheetsEnabled: boolean;
  csvImportEnabled: boolean;
  calendarEnabled: boolean;
  maxLeads: number | null;
  maxAgents: number | null;
  maxKBDocs: number | null;
  maxStorageMB: number | null;
  aiModel: string;
  aiSystemPrompt: string | null;
  whatsAppConfig: WhatsAppConfig | null;
  users?: ClientUser[];
}

export default function ClientConfigurePage() {
  const router = useRouter();
  const params = useParams();
  const id = params.id as string;
  const [client, setClient] = useState<ClientConfig | null>(null);
  const [users, setUsers] = useState<ClientUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Form states
  const [formData, setFormData] = useState<Partial<ClientConfig>>({});
  const [whatsappData, setWhatsappData] = useState<Partial<WhatsAppConfig>>({});

  // Reset Password Modal State
  const [resetModalUser, setResetModalUser] = useState<ClientUser | null>(null);
  const [newPassword, setNewPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [resettingPassword, setResettingPassword] = useState(false);
  const [resetError, setResetError] = useState<string | null>(null);
  const [resetSuccessMsg, setResetSuccessMsg] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const generateStrongPassword = () => {
    const chars = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789!@#$%&*";
    let pwd = "";
    for (let i = 0; i < 12; i++) {
      pwd += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    setNewPassword(pwd);
    setShowPassword(true);
  };

  const handleCopyPassword = () => {
    if (!newPassword) return;
    navigator.clipboard.writeText(newPassword);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetModalUser || !newPassword) return;
    setResettingPassword(true);
    setResetError(null);
    setResetSuccessMsg(null);

    try {
      const res = await fetch(`/api/admin/users/${resetModalUser.id}/reset-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ newPassword }),
      });
      const data = await res.json();
      if (res.ok) {
        setResetSuccessMsg(data.message || "Password updated successfully!");
        setTimeout(() => {
          setResetModalUser(null);
          setNewPassword("");
          setResetSuccessMsg(null);
        }, 2000);
      } else {
        setResetError(data.error || "Failed to reset password");
      }
    } catch {
      setResetError("Network error while resetting password");
    } finally {
      setResettingPassword(false);
    }
  };

  useEffect(() => {
    const fetchClientDetails = async () => {
      try {
        const res = await fetch(`/api/admin/clients/${id}`);
        const data = await res.json();
        if (res.ok) {
          setClient(data.client);
          setFormData(data.client);
          if (data.client.users) {
            setUsers(data.client.users);
          }
          if (data.client.whatsAppConfig) {
            setWhatsappData(data.client.whatsAppConfig);
          }
        } else {
          setError(data.error || "Failed to fetch client details");
        }
      } catch {
        setError("Network error. Failed to load client details.");
      } finally {
        setLoading(false);
      }
    };

    if (id) {
      fetchClientDetails();
    }
  }, [id]);

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setSuccess(false);
    setError(null);

    try {
      const updateData = {
        ...formData,
        whatsAppConfig: whatsappData,
      };

      const finalRes = await fetch(`/api/admin/clients/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updateData),
      });

      if (finalRes.ok) {
        setSuccess(true);
        window.scrollTo({ top: 0, behavior: "smooth" });
        setTimeout(() => setSuccess(false), 5000);
      } else {
        const data = await finalRes.json();
        throw new Error(data.error || "Failed to save configuration");
      }
    } catch (err) {
      const error = err instanceof Error ? err : new Error(String(err));
      setError(error.message || "An error occurred during update");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (
      !confirm(
        "WARNING: Are you absolutely sure you want to delete this client? This will delete all users, leads, messages, and knowledge base files permanently.",
      )
    ) {
      return;
    }

    try {
      const res = await fetch(`/api/admin/clients/${id}`, {
        method: "DELETE",
      });
      if (res.ok) {
        router.push("/admin");
      } else {
        const data = await res.json();
        setError(data.error || "Failed to delete client");
      }
    } catch {
      setError("Network error. Failed to delete.");
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#f8fafc] text-slate-900 px-6 py-8">
        <AdminClientDetailSkeleton />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-900 font-sans antialiased">
      {/* Header */}
      <nav className="border-b border-slate-200 bg-white sticky top-0 z-40 shadow-2xs">
        <div className="max-w-4xl mx-auto px-6 py-3.5 flex justify-between items-center">
          <Link
            href="/admin"
            className="text-xs font-semibold text-slate-600 hover:text-slate-900 flex items-center gap-1.5 transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Clients List</span>
          </Link>
          <span className="text-xs font-bold uppercase tracking-wider text-slate-900">
            Configure Workspace
          </span>
          <div className="flex items-center gap-2">
            <button
              onClick={handleDelete}
              className="px-3 py-1.5 rounded-xl border border-red-200 bg-red-50 text-red-700 hover:bg-red-100 text-xs font-semibold transition-colors flex items-center gap-1 cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Delete Client</span>
            </button>
          </div>
        </div>
      </nav>

      <div className="max-w-4xl mx-auto px-6 py-8">
        <div className="mb-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold text-slate-900 tracking-tight">
              {client?.name}
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              Configure tenant scopes, limits, feature sets, and integrations.
            </p>
          </div>
          {client && (
            <div className="flex items-center gap-2">
              <Link
                href={`/dashboard/${client.slug}`}
                target="_blank"
                className="px-3 py-1.5 bg-white border border-slate-200 hover:bg-slate-50 rounded-xl text-xs font-semibold text-slate-700 shadow-2xs transition-colors"
              >
                Client CRM & Inbox ↗
              </Link>
            </div>
          )}
        </div>

        {success && (
          <div className="mb-6 bg-emerald-50 border border-emerald-200 text-emerald-800 p-3.5 rounded-xl text-center text-xs font-semibold flex items-center justify-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            <span>Workspace configuration updated successfully!</span>
          </div>
        )}

        {error && (
          <div className="mb-6 bg-red-50 border border-red-200 text-red-700 p-3.5 rounded-xl text-center text-xs font-semibold flex items-center justify-center gap-2">
            <AlertCircle className="h-4 w-4 text-red-600" />
            <span>Error: {error}</span>
          </div>
        )}

        <form onSubmit={handleUpdate} className="space-y-6 pb-20">
          {/* Main Account details */}
          <div className="bg-white border border-slate-200/90 rounded-2xl p-6 shadow-xs space-y-4">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-900 border-b border-slate-100 pb-2.5">
              Account & Billing details
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-700 mb-1">
                  Company Name
                </label>
                <input
                  type="text"
                  value={formData.name || ""}
                  onChange={(e) =>
                    setFormData({ ...formData, name: e.target.value })
                  }
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-blue-500 font-semibold"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-700 mb-1">
                  URL Slug
                </label>
                <input
                  type="text"
                  value={formData.slug || ""}
                  onChange={(e) =>
                    setFormData({ ...formData, slug: e.target.value })
                  }
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-blue-500 font-mono"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-700 mb-1">
                  Billing Plan
                </label>
                <select
                  value={formData.plan || "starter"}
                  onChange={(e) =>
                    setFormData({ ...formData, plan: e.target.value })
                  }
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-blue-500 cursor-pointer"
                >
                  <option value="starter">Starter</option>
                  <option value="growth">Growth</option>
                  <option value="pro">Pro</option>
                  <option value="custom">Custom</option>
                </select>
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-700 mb-1">
                  Expiry Date
                </label>
                <input
                  type="date"
                  value={
                    formData.expiresAt
                      ? formData.expiresAt.substring(0, 10)
                      : ""
                  }
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      expiresAt: e.target.value || null,
                    })
                  }
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs text-slate-900 focus:bg-white focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-700 mb-1">
                  System Status
                </label>
                <div className="flex items-center mt-2.5">
                  <input
                    id="isActive"
                    type="checkbox"
                    checked={formData.isActive || false}
                    onChange={(e) =>
                      setFormData({ ...formData, isActive: e.target.checked })
                    }
                    className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                  />
                  <label
                    htmlFor="isActive"
                    className="ml-2 block text-xs font-semibold text-slate-800 cursor-pointer"
                  >
                    Active Status (Enable Login & Sync)
                  </label>
                </div>
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-700 mb-1">
                Billing & Private Notes
              </label>
              <textarea
                rows={3}
                value={formData.billingNote || ""}
                onChange={(e) =>
                  setFormData({ ...formData, billingNote: e.target.value })
                }
                placeholder="e.g. UPI payment status details."
                className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-blue-500 resize-none"
              />
            </div>
          </div>

          {/* Quotas */}
          <div className="bg-white border border-slate-200/90 rounded-2xl p-6 shadow-xs space-y-4">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-900 border-b border-slate-100 pb-2.5">
              Usage Limits (Quotas, null is unlimited)
            </h2>
            <p className="text-[11px] text-slate-400">
              Leave blank or set to 0 for unlimited allocations.
            </p>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div>
                <label className="block text-[10px] font-bold text-slate-700 mb-1">
                  Max Leads
                </label>
                <input
                  type="number"
                  value={formData.maxLeads === null ? "" : formData.maxLeads}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      maxLeads:
                        e.target.value === "" ? null : Number(e.target.value),
                    })
                  }
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2 text-xs text-slate-900 focus:bg-white focus:outline-none font-mono"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-700 mb-1">
                  Max Agents
                </label>
                <input
                  type="number"
                  value={formData.maxAgents === null ? "" : formData.maxAgents}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      maxAgents:
                        e.target.value === "" ? null : Number(e.target.value),
                    })
                  }
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2 text-xs text-slate-900 focus:bg-white focus:outline-none font-mono"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-700 mb-1">
                  Max KB Docs
                </label>
                <input
                  type="number"
                  value={formData.maxKBDocs === null ? "" : formData.maxKBDocs}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      maxKBDocs:
                        e.target.value === "" ? null : Number(e.target.value),
                    })
                  }
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2 text-xs text-slate-900 focus:bg-white focus:outline-none font-mono"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-slate-700 mb-1">
                  Max Storage (MB)
                </label>
                <input
                  type="number"
                  value={
                    formData.maxStorageMB === null ? "" : formData.maxStorageMB
                  }
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      maxStorageMB:
                        e.target.value === "" ? null : Number(e.target.value),
                    })
                  }
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2 text-xs text-slate-900 focus:bg-white focus:outline-none font-mono"
                />
              </div>
            </div>
          </div>

          {/* Feature Flags */}
          <div className="bg-white border border-slate-200/90 rounded-2xl p-6 shadow-xs space-y-4">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-900 border-b border-slate-100 pb-2.5">
              Feature Toggle Flags
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="flex items-start p-3 bg-slate-50 border border-slate-200 rounded-xl">
                <input
                  id="aiEnabled"
                  type="checkbox"
                  checked={formData.aiEnabled || false}
                  onChange={(e) =>
                    setFormData({ ...formData, aiEnabled: e.target.checked })
                  }
                  className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                />
                <label
                  htmlFor="aiEnabled"
                  className="ml-3 block text-xs text-slate-600 cursor-pointer"
                >
                  <span className="font-bold text-slate-900 block">
                    AI Auto-Reply Engine
                  </span>
                  Allows Groq model responses to be generated on incoming messages.
                </label>
              </div>

              <div className="flex items-start p-3 bg-slate-50 border border-slate-200 rounded-xl">
                <input
                  id="whatsappEnabled"
                  type="checkbox"
                  checked={formData.whatsappEnabled || false}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      whatsappEnabled: e.target.checked,
                    })
                  }
                  className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                />
                <label
                  htmlFor="whatsappEnabled"
                  className="ml-3 block text-xs text-slate-600 cursor-pointer"
                >
                  <span className="font-bold text-slate-900 block">
                    WhatsApp Message Sending
                  </span>
                  Enables outgoing messages via WhatsApp Cloud integration.
                </label>
              </div>

              <div className="flex items-start p-3 bg-slate-50 border border-slate-200 rounded-xl">
                <input
                  id="sheetsEnabled"
                  type="checkbox"
                  checked={formData.sheetsEnabled || false}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      sheetsEnabled: e.target.checked,
                    })
                  }
                  className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                />
                <label
                  htmlFor="sheetsEnabled"
                  className="ml-3 block text-xs text-slate-600 cursor-pointer"
                >
                  <span className="font-bold text-slate-900 block">
                    Google Sheets Lead Sync
                  </span>
                  Exposes Sheet Sync configs and triggers sync operations.
                </label>
              </div>

              <div className="flex items-start p-3 bg-slate-50 border border-slate-200 rounded-xl">
                <input
                  id="csvImportEnabled"
                  type="checkbox"
                  checked={formData.csvImportEnabled || false}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      csvImportEnabled: e.target.checked,
                    })
                  }
                  className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                />
                <label
                  htmlFor="csvImportEnabled"
                  className="ml-3 block text-xs text-slate-600 cursor-pointer"
                >
                  <span className="font-bold text-slate-900 block">
                    CSV Ingestion Console
                  </span>
                  Exposes CSV import options on dashboard interface.
                </label>
              </div>

              <div className="flex items-start p-3 bg-slate-50 border border-slate-200 rounded-xl md:col-span-2">
                <input
                  id="calendarEnabled"
                  type="checkbox"
                  checked={formData.calendarEnabled || false}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      calendarEnabled: e.target.checked,
                    })
                  }
                  className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                />
                <label
                  htmlFor="calendarEnabled"
                  className="ml-3 block text-xs text-slate-600 cursor-pointer"
                >
                  <span className="font-bold text-slate-900 block">
                    Google Calendar Scheduling
                  </span>
                  Allows AI to look up availability, propose slots, and schedule site visits via Google Calendar.
                </label>
              </div>
            </div>
          </div>

          {/* AI Configuration */}
          <div className="bg-white border border-slate-200/90 rounded-2xl p-6 shadow-xs space-y-4">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-900 border-b border-slate-100 pb-2.5">
              AI Model & System Customizations
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-700 mb-1">
                  AI Agent Persona Name
                </label>
                <input
                  type="text"
                  value={formData.agentName || ""}
                  onChange={(e) =>
                    setFormData({ ...formData, agentName: e.target.value })
                  }
                  placeholder="e.g. Priya"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-blue-500"
                />
              </div>
              <div className="md:col-span-2">
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-700 mb-1">
                  Active LLM Model Engine
                </label>
                <select
                  value={formData.aiModel || "openai/gpt-oss-120b"}
                  onChange={(e) =>
                    setFormData({ ...formData, aiModel: e.target.value })
                  }
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-blue-500 cursor-pointer"
                >
                  <option value="openai/gpt-oss-120b">
                    OpenAI GPT-OSS 120B (High Intelligence & Reasoning, ~500 T/s)
                  </option>
                  <option value="openai/gpt-oss-20b">
                    OpenAI GPT-OSS 20B (Super Fast, Low Latency, ~1000 T/s)
                  </option>
                  <option value="groq/compound">
                    Groq Compound (Agentic Tooling System, ~450 T/s)
                  </option>
                  <option value="groq/compound-mini">
                    Groq Compound Mini (Fast Agentic System, ~450 T/s)
                  </option>
                  <option value="qwen/qwen3.6-27b">
                    Qwen 3.6 27B (Alibaba Cloud, ~500 T/s)
                  </option>
                  <option value="minimaxai/minimax-m2.7">
                    MiniMax M2.7 (Deep Context, ~260 T/s)
                  </option>
                  <option value="openai/gpt-oss-safeguard-20b">
                    OpenAI Safety GPT-OSS 20B (~1000 T/s)
                  </option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-700 mb-1">
                Custom System Prompt Override
              </label>
              <textarea
                rows={5}
                value={formData.aiSystemPrompt || ""}
                onChange={(e) =>
                  setFormData({ ...formData, aiSystemPrompt: e.target.value })
                }
                placeholder="Leave blank to use default real estate agent system prompt template."
                className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-slate-900 focus:bg-white focus:outline-none focus:border-blue-500 font-mono text-xs leading-relaxed resize-none"
              />
            </div>
          </div>

          {/* WhatsApp Config */}
          <div className="bg-white border border-slate-200/90 rounded-2xl p-6 shadow-xs space-y-4">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-900 border-b border-slate-100 pb-2.5">
              WhatsApp Business Integration (Kapso & Meta)
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-700 mb-1">
                  Phone Number ID (Kapso / Meta)
                </label>
                <input
                  type="text"
                  value={whatsappData.phoneNumberId || ""}
                  onChange={(e) =>
                    setWhatsappData({
                      ...whatsappData,
                      phoneNumberId: e.target.value,
                    })
                  }
                  placeholder="e.g. Kapso Phone ID or Meta Phone Number ID"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-blue-500 font-mono"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-700 mb-1">
                  WhatsApp Business Account ID (WABA)
                </label>
                <input
                  type="text"
                  value={whatsappData.wabaId || ""}
                  onChange={(e) =>
                    setWhatsappData({ ...whatsappData, wabaId: e.target.value })
                  }
                  placeholder="e.g. Kapso WABA ID or Meta WABA ID"
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-blue-500 font-mono"
                />
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-700 mb-1">
                WhatsApp Display Phone Number
              </label>
              <input
                type="text"
                value={whatsappData.displayPhone || ""}
                onChange={(e) =>
                  setWhatsappData({
                    ...whatsappData,
                    displayPhone: e.target.value,
                  })
                }
                placeholder="e.g. +91 98765 43210"
                className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-blue-500 font-mono"
              />
            </div>

            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-700 mb-1">
                API Key / Access Token
              </label>
              <input
                type="password"
                value={whatsappData.accessToken || ""}
                onChange={(e) =>
                  setWhatsappData({
                    ...whatsappData,
                    accessToken: e.target.value,
                  })
                }
                placeholder="Paste Kapso Project API Key or Meta Permanent Token"
                className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-blue-500 font-mono"
              />
            </div>

            <div className="bg-slate-50 border border-slate-200 p-4 rounded-xl text-xs space-y-2">
              <div className="flex justify-between items-center text-[10px] font-bold uppercase tracking-wider text-slate-500">
                <span>WhatsApp Cloud Webhook Details</span>
                <span className="text-slate-400 font-normal">Read Only</span>
              </div>
              <div className="space-y-1.5 font-mono text-[11px]">
                <div className="flex items-center gap-2">
                  <span className="text-slate-500">Callback URL:</span>
                  <code className="text-slate-900 bg-white px-2 py-0.5 rounded border border-slate-200 select-all">
                    {typeof window !== "undefined"
                      ? `${window.location.origin}/api/webhooks/whatsapp`
                      : "/api/webhooks/whatsapp"}
                  </code>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-slate-500">Verify Secret Token:</span>
                  <code className="text-slate-900 bg-white px-2 py-0.5 rounded border border-slate-200 select-all">
                    {whatsappData.webhookSecret}
                  </code>
                </div>
              </div>
            </div>
          </div>

          {/* Team Members & Credentials Management */}
          <div className="bg-white border border-slate-200/90 rounded-2xl p-6 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <div>
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-900 flex items-center gap-2">
                  <Users className="h-4 w-4 text-blue-600" />
                  Team Members & Credentials
                </h2>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Super Admin direct credential control: instantly reset passwords for workspace owners and agents without email links.
                </p>
              </div>
              <span className="text-[11px] font-semibold text-slate-500 bg-slate-100 px-2.5 py-1 rounded-lg self-start sm:self-auto">
                {users.length} {users.length === 1 ? "User" : "Users"}
              </span>
            </div>

            {users.length === 0 ? (
              <div className="text-center py-8 text-xs text-slate-400">
                No users found for this workspace.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-100 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      <th className="pb-2.5">User</th>
                      <th className="pb-2.5">Role</th>
                      <th className="pb-2.5">Status</th>
                      <th className="pb-2.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {users.map((u) => (
                      <tr key={u.id} className="hover:bg-slate-50/50 transition-colors">
                        <td className="py-3">
                          <div className="font-semibold text-slate-900">{u.name}</div>
                          <div className="text-[11px] text-slate-500 font-mono">{u.email}</div>
                        </td>
                        <td className="py-3">
                          <span
                            className={`inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold ${
                              u.role === "CLIENT_ADMIN"
                                ? "bg-purple-50 text-purple-700 border border-purple-200"
                                : u.role === "SUPER_ADMIN"
                                  ? "bg-red-50 text-red-700 border border-red-200"
                                  : "bg-blue-50 text-blue-700 border border-blue-200"
                            }`}
                          >
                            {u.role === "CLIENT_ADMIN"
                              ? "WORKSPACE ADMIN"
                              : u.role === "SUPER_ADMIN"
                                ? "SUPER ADMIN"
                                : "AGENT"}
                          </span>
                        </td>
                        <td className="py-3">
                          <span
                            className={`inline-flex items-center gap-1.5 text-[11px] font-medium ${
                              u.isActive ? "text-emerald-700" : "text-slate-400"
                            }`}
                          >
                            <span
                              className={`h-1.5 w-1.5 rounded-full ${
                                u.isActive ? "bg-emerald-500" : "bg-slate-300"
                              }`}
                            />
                            {u.isActive ? "Active" : "Inactive"}
                          </span>
                        </td>
                        <td className="py-3 text-right">
                          <button
                            type="button"
                            onClick={() => {
                              setResetModalUser(u);
                              setNewPassword("");
                              setResetError(null);
                              setResetSuccessMsg(null);
                            }}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-blue-50 hover:border-blue-200 hover:text-blue-700 text-slate-700 text-xs font-semibold shadow-2xs transition-all cursor-pointer"
                          >
                            <Key className="h-3.5 w-3.5" />
                            <span>Reset Password</span>
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Form Actions */}
          <div className="flex justify-end gap-3 sticky bottom-4 z-40 bg-white/90 backdrop-blur-md p-4 border border-slate-200 rounded-2xl shadow-lg">
            <Link
              href="/admin"
              className="px-4 py-2 border border-slate-200 hover:bg-slate-50 rounded-xl text-xs font-semibold transition-colors text-slate-600 hover:text-slate-900"
            >
              Cancel
            </Link>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-semibold disabled:opacity-50 transition-colors shadow-sm shadow-blue-500/20 cursor-pointer"
            >
              {submitting ? "Saving..." : "Save Configuration"}
            </button>
          </div>
        </form>

        {/* ------------------- MODAL: DIRECT RESET PASSWORD ------------------- */}
        {resetModalUser && (
          <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white border border-slate-200 rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
              <div className="flex justify-between items-center border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2">
                  <div className="p-2 rounded-xl bg-blue-50 text-blue-600 border border-blue-100">
                    <Key className="h-4 w-4" />
                  </div>
                  <div>
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900">
                      Direct Password Reset
                    </h3>
                    <p className="text-[11px] text-slate-500">
                      Instant update without email reset links
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setResetModalUser(null)}
                  className="p-1 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition-colors"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Target User Info Card */}
              <div className="p-3 bg-slate-50 border border-slate-200/80 rounded-xl flex items-center justify-between">
                <div>
                  <div className="text-xs font-bold text-slate-900">
                    {resetModalUser.name}
                  </div>
                  <div className="text-[11px] text-slate-500 font-mono">
                    {resetModalUser.email}
                  </div>
                </div>
                <span className="text-[10px] font-bold px-2 py-0.5 bg-white border border-slate-200 rounded-md text-slate-700">
                  {resetModalUser.role}
                </span>
              </div>

              {resetError && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium">
                  {resetError}
                </div>
              )}

              {resetSuccessMsg && (
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                  <span>{resetSuccessMsg}</span>
                </div>
              )}

              <form onSubmit={handleResetPassword} className="space-y-4">
                <div>
                  <div className="flex justify-between items-center mb-1">
                    <label className="block text-[11px] font-bold text-slate-700">
                      New Password *
                    </label>
                    <button
                      type="button"
                      onClick={generateStrongPassword}
                      className="text-[11px] font-semibold text-blue-600 hover:text-blue-700 flex items-center gap-1 cursor-pointer"
                    >
                      <Sparkles className="h-3 w-3" />
                      Generate Strong
                    </button>
                  </div>
                  <div className="relative">
                    <input
                      type={showPassword ? "text" : "password"}
                      required
                      minLength={6}
                      placeholder="Enter new password (min 6 chars)"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 pr-20 text-xs text-slate-900 font-mono focus:bg-white focus:outline-none focus:border-blue-500"
                    />
                    <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
                      {newPassword && (
                        <button
                          type="button"
                          onClick={handleCopyPassword}
                          title="Copy Password"
                          className="p-1 text-slate-400 hover:text-slate-700 rounded transition-colors"
                        >
                          {copied ? (
                            <Check className="h-3.5 w-3.5 text-emerald-600" />
                          ) : (
                            <Copy className="h-3.5 w-3.5" />
                          )}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="p-1 text-slate-400 hover:text-slate-700 rounded transition-colors"
                      >
                        {showPassword ? (
                          <EyeOff className="h-3.5 w-3.5" />
                        ) : (
                          <Eye className="h-3.5 w-3.5" />
                        )}
                      </button>
                    </div>
                  </div>
                </div>

                <div className="pt-2 flex justify-end gap-2 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setResetModalUser(null)}
                    className="px-4 py-2 border border-slate-200 hover:bg-slate-100 rounded-xl text-xs font-semibold text-slate-600 transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={resettingPassword || !newPassword}
                    className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-semibold disabled:opacity-50 transition-colors shadow-sm shadow-blue-500/20 cursor-pointer flex items-center gap-1.5"
                  >
                    <Key className="h-3.5 w-3.5" />
                    <span>{resettingPassword ? "Updating..." : "Update Password"}</span>
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
