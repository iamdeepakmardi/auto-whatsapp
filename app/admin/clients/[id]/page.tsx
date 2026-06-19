// app/admin/clients/[id]/page.tsx
"use client";

import React, { useEffect, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import Link from "next/link";

interface WhatsAppConfig {
  phoneNumberId: string;
  wabaId: string;
  accessToken: string;
  webhookSecret: string;
  displayPhone: string;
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
  maxLeads: number | null;
  maxAgents: number | null;
  maxKBDocs: number | null;
  maxStorageMB: number | null;
  aiModel: string;
  aiSystemPrompt: string | null;
  whatsAppConfig: WhatsAppConfig | null;
}

export default function ClientConfigurePage() {
  const router = useRouter();
  const params = useParams();
  const id = params.id as string;
  const [client, setClient] = useState<ClientConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Form states
  const [formData, setFormData] = useState<Partial<ClientConfig>>({});
  const [whatsappData, setWhatsappData] = useState<Partial<WhatsAppConfig>>({});

  useEffect(() => {
    const fetchClientDetails = async () => {
      try {
        const res = await fetch(`/api/admin/clients/${id}`);
        const data = await res.json();
        if (res.ok) {
          setClient(data.client);
          setFormData(data.client);
          if (data.client.whatsAppConfig) {
            setWhatsappData(data.client.whatsAppConfig);
          }
        } else {
          setError(data.error || "Failed to fetch client details");
        }
      } catch (err) {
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
      // First, save main client configuration
      const res = await fetch(`/api/admin/clients/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to update client details");
      }

      // If whatsapp config is edited, we also save that. Let's make an API endpoint for that later,
      // but we can also store it in the same client PUT endpoint by modifying our API route!
      // Wait, let's verify if our PUT API route accepts whatsappConfig updates inside the transaction.
      // Ah! Currently our PUT endpoint only updates Client fields. Let's update client PUT endpoint to accept
      // and update whatsAppConfig fields too! That makes it super clean.
      // Let's bundle whatsAppConfig inside the PUT payload!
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
      } else {
        const data = await finalRes.json();
        throw new Error(data.error || "Failed to save configuration");
      }
    } catch (err: any) {
      setError(err.message || "An error occurred during update");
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
    } catch (err) {
      setError("Network error. Failed to delete.");
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center">
        <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-b-2 border-blue-500" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-white">
      <nav className="border-b border-slate-800 bg-slate-900/50 sticky top-0 z-40">
        <div className="max-w-5xl mx-auto px-4 py-4 flex justify-between items-center">
          <Link
            href="/admin"
            className="text-sm font-semibold text-gray-400 hover:text-white flex items-center"
          >
            ← Back to Clients List
          </Link>
          <span className="text-md font-bold text-white">
            Configure Workspace
          </span>
          <button
            onClick={handleDelete}
            className="px-3 py-1 bg-red-650/10 text-red-400 hover:bg-red-950/20 border border-red-900/50 rounded-lg text-xs font-semibold"
          >
            Delete Client
          </button>
        </div>
      </nav>

      <div className="max-w-5xl mx-auto px-4 py-8">
        <div className="mb-6">
          <h1 className="text-3xl font-extrabold">{client?.name}</h1>
          <p className="text-sm text-gray-400 mt-1">
            Configure tenant scopes, limits, feature sets, and integrations.
          </p>
        </div>

        {success && (
          <div className="mb-6 bg-green-500/10 border border-green-500/20 text-green-400 p-4 rounded-xl text-center text-sm font-medium">
            ✅ Workspace configuration updated successfully!
          </div>
        )}

        {error && (
          <div className="mb-6 bg-red-500/10 border border-red-500/20 text-red-400 p-4 rounded-xl text-center text-sm font-medium">
            ❌ Error: {error}
          </div>
        )}

        <form onSubmit={handleUpdate} className="space-y-8 pb-16">
          {/* Main Account details */}
          <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-6 space-y-6">
            <h2 className="text-lg font-bold text-white border-b border-slate-800 pb-3">
              Account & Billing details
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-400 mb-1">
                  Company Name
                </label>
                <input
                  type="text"
                  value={formData.name || ""}
                  onChange={(e) =>
                    setFormData({ ...formData, name: e.target.value })
                  }
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-sm text-white focus:outline-none focus:border-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-400 mb-1">
                  URL Slug
                </label>
                <input
                  type="text"
                  value={formData.slug || ""}
                  onChange={(e) =>
                    setFormData({ ...formData, slug: e.target.value })
                  }
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-sm text-white focus:outline-none focus:border-blue-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-400 mb-1">
                  Billing Plan
                </label>
                <select
                  value={formData.plan || "starter"}
                  onChange={(e) =>
                    setFormData({ ...formData, plan: e.target.value })
                  }
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-sm text-white focus:outline-none focus:border-blue-500"
                >
                  <option value="starter">Starter</option>
                  <option value="growth">Growth</option>
                  <option value="pro">Pro</option>
                  <option value="custom">Custom</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-400 mb-1">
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
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-sm text-white focus:outline-none focus:border-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-400 mb-1">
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
                    className="h-4 w-4 rounded border-slate-800 text-blue-600 bg-slate-950 focus:ring-blue-500"
                  />
                  <label
                    htmlFor="isActive"
                    className="ml-2 block text-sm font-medium text-gray-300"
                  >
                    Active (Enables login & webhook responses)
                  </label>
                </div>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-400 mb-1">
                Billing & Private Notes
              </label>
              <textarea
                rows={3}
                value={formData.billingNote || ""}
                onChange={(e) =>
                  setFormData({ ...formData, billingNote: e.target.value })
                }
                placeholder="e.g. UPI payment of ₹2500 received on 15th, next due on 15th July."
                className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-sm text-white focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>

          {/* Quotas */}
          <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-6 space-y-6">
            <h2 className="text-lg font-bold text-white border-b border-slate-800 pb-3">
              Usage Limits (Quotas)
            </h2>
            <p className="text-xs text-gray-400 mt-1">
              Leave empty or set to 0 for unlimited.
            </p>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-400 mb-1">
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
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-sm text-white focus:outline-none focus:border-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-400 mb-1">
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
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-sm text-white focus:outline-none focus:border-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-400 mb-1">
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
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-sm text-white focus:outline-none focus:border-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-400 mb-1">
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
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-sm text-white focus:outline-none focus:border-blue-500"
                />
              </div>
            </div>
          </div>

          {/* Feature Flags */}
          <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-6 space-y-6">
            <h2 className="text-lg font-bold text-white border-b border-slate-800 pb-3">
              Feature Toggle Flags
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="flex items-start">
                <input
                  id="aiEnabled"
                  type="checkbox"
                  checked={formData.aiEnabled || false}
                  onChange={(e) =>
                    setFormData({ ...formData, aiEnabled: e.target.checked })
                  }
                  className="mt-1 h-4 w-4 rounded border-slate-800 text-blue-600 bg-slate-950 focus:ring-blue-500"
                />
                <label
                  htmlFor="aiEnabled"
                  className="ml-3 block text-sm text-gray-300"
                >
                  <span className="font-semibold text-white block">
                    AI Auto-Reply Engine
                  </span>
                  Allows Groq model responses to be generated on incoming
                  messages.
                </label>
              </div>

              <div className="flex items-start">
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
                  className="mt-1 h-4 w-4 rounded border-slate-800 text-blue-600 bg-slate-950 focus:ring-blue-500"
                />
                <label
                  htmlFor="whatsappEnabled"
                  className="ml-3 block text-sm text-gray-300"
                >
                  <span className="font-semibold text-white block">
                    WhatsApp Sending Status
                  </span>
                  Enables sending messages via WhatsApp Business API (unchecking
                  pauses outgoing queue).
                </label>
              </div>

              <div className="flex items-start">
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
                  className="mt-1 h-4 w-4 rounded border-slate-800 text-blue-600 bg-slate-950 focus:ring-blue-500"
                />
                <label
                  htmlFor="sheetsEnabled"
                  className="ml-3 block text-sm text-gray-300"
                >
                  <span className="font-semibold text-white block">
                    Google Sheets Lead Sync
                  </span>
                  Exposes Sheet Sync configs and triggers sheets parsing
                  operations.
                </label>
              </div>

              <div className="flex items-start">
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
                  className="mt-1 h-4 w-4 rounded border-slate-800 text-blue-600 bg-slate-950 focus:ring-blue-500"
                />
                <label
                  htmlFor="csvImportEnabled"
                  className="ml-3 block text-sm text-gray-300"
                >
                  <span className="font-semibold text-white block">
                    CSV Ingestion Console
                  </span>
                  Exposes CSV import options on dashboard interface.
                </label>
              </div>
            </div>
          </div>

          {/* AI Configuration */}
          <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-6 space-y-6">
            <h2 className="text-lg font-bold text-white border-b border-slate-800 pb-3">
              AI Model & System Customizations
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-400 mb-1">
                  AI Agent Persona Name
                </label>
                <input
                  type="text"
                  value={formData.agentName || ""}
                  onChange={(e) =>
                    setFormData({ ...formData, agentName: e.target.value })
                  }
                  placeholder="e.g. Priya"
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-sm text-white focus:outline-none focus:border-blue-500"
                />
              </div>
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-400 mb-1">
                  Active LLM Model (Groq)
                </label>
                <select
                  value={formData.aiModel || "llama-3.3-70b-versatile"}
                  onChange={(e) =>
                    setFormData({ ...formData, aiModel: e.target.value })
                  }
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-sm text-white focus:outline-none focus:border-blue-500"
                >
                  <option value="llama-3.3-70b-versatile">
                    Llama 3.3 70B Versatile (Accurate, recommended)
                  </option>
                  <option value="llama-3.1-8b-instant">
                    Llama 3.1 8B Instant (Ultra-fast)
                  </option>
                  <option value="mixtral-8x7b-32768">
                    Mixtral 8x7B (Robust details)
                  </option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-400 mb-1">
                Custom System Prompt Override
              </label>
              <textarea
                rows={5}
                value={formData.aiSystemPrompt || ""}
                onChange={(e) =>
                  setFormData({ ...formData, aiSystemPrompt: e.target.value })
                }
                placeholder="Leave blank to use default real estate agent system prompt template."
                className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-white focus:outline-none focus:border-blue-500 font-mono text-xs"
              />
            </div>
          </div>

          {/* WhatsApp Config */}
          <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-6 space-y-6">
            <h2 className="text-lg font-bold text-white border-b border-slate-800 pb-3">
              WhatsApp Business Integration (Meta)
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-400 mb-1">
                  Meta Phone Number ID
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
                  placeholder="e.g. 104576395248175"
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-sm text-white focus:outline-none focus:border-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-400 mb-1">
                  WhatsApp Business Account ID
                </label>
                <input
                  type="text"
                  value={whatsappData.wabaId || ""}
                  onChange={(e) =>
                    setWhatsappData({ ...whatsappData, wabaId: e.target.value })
                  }
                  placeholder="e.g. 293847501928475"
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-sm text-white focus:outline-none focus:border-blue-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-400 mb-1">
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
                className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-sm text-white focus:outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-400 mb-1">
                Permanent Access Token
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
                placeholder="Paste Access Token from Meta Developer dashboard"
                className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2.5 text-sm text-white focus:outline-none focus:border-blue-500"
              />
            </div>

            <div className="bg-slate-950 border border-slate-850 p-4 rounded-xl text-sm">
              <div className="flex justify-between items-center text-xs text-gray-400 mb-2">
                <span>WhatsApp Cloud Webhook Configurations</span>
                <span className="text-blue-400 font-semibold uppercase tracking-wider text-[10px]">
                  Read Only
                </span>
              </div>
              <div className="space-y-2">
                <div>
                  <span className="text-gray-500">Callback URL:</span>
                  <code className="ml-2 text-white block md:inline font-mono select-all">
                    {typeof window !== "undefined"
                      ? `${window.location.origin}/api/webhooks/whatsapp`
                      : "/api/webhooks/whatsapp"}
                  </code>
                </div>
                <div>
                  <span className="text-gray-500">
                    Verify / Webhook Secret Token:
                  </span>
                  <code className="ml-2 text-white font-mono select-all">
                    {whatsappData.webhookSecret}
                  </code>
                </div>
              </div>
            </div>
          </div>

          {/* Form Actions */}
          <div className="flex justify-end gap-4 sticky bottom-4 z-40 bg-slate-950/80 backdrop-blur-md p-4 border border-slate-800 rounded-2xl shadow-xl">
            <Link
              href="/admin"
              className="px-5 py-2.5 border border-slate-800 hover:bg-slate-800 rounded-xl text-sm font-medium transition-all"
            >
              Cancel
            </Link>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm font-medium disabled:opacity-50 transition-all shadow-lg shadow-blue-550/20"
            >
              {submitting ? "Saving changes..." : "Save All Configurations"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
