// app/dashboard/[clientSlug]/settings/page.tsx
"use client";

import React, { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import {
  Settings,
  HelpCircle,
  Phone,
  Sheet,
  Bot,
  ShieldAlert,
  Key,
  Plus,
  Trash2,
} from "lucide-react";

interface WhatsAppConfig {
  phoneNumberId: string;
  wabaId: string;
  displayPhone: string;
  greetingTemplate: string;
  webhookSecret: string;
}

interface SheetSync {
  id: string;
  sheetId: string;
  sheetName: string;
  columnMapping: any;
}

interface AgentUser {
  id: string;
  name: string;
  email: string;
  role: string;
  isActive: boolean;
}

interface ClientInfo {
  name: string;
  agentName: string;
  primaryColor: string;
  aiModel: string;
  maxAgents: number | null;
  whatsAppConfig: WhatsAppConfig | null;
  googleSheetSyncs: SheetSync[];
  users: AgentUser[];
}

export default function BrokerSettingsPage() {
  const params = useParams();
  const clientSlug = params.clientSlug as string;

  const [activeTab, setActiveTab] = useState<"integrations" | "ai" | "team">(
    "integrations",
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [saving, setSaving] = useState(false);

  // Client Data
  const [client, setClient] = useState<ClientInfo | null>(null);

  // Form inputs
  const [profileData, setProfileData] = useState({
    name: "",
    agentName: "",
    primaryColor: "#2563EB",
    aiModel: "llama-3.3-70b-versatile",
  });

  const [whatsappData, setWhatsappData] = useState({
    phoneNumberId: "",
    wabaId: "",
    displayPhone: "",
    greetingTemplate: "",
    accessToken: "", // Keep empty unless updating
  });

  const [sheetData, setSheetData] = useState({
    id: "",
    sheetId: "",
    sheetName: "Sheet1",
    columnMapping: {
      name: "0",
      phone: "1",
      email: "2",
      notes: "3",
    },
  });

  // Agent Creation
  const [newAgent, setNewAgent] = useState({
    name: "",
    email: "",
    password: "",
  });
  const [agentError, setAgentError] = useState<string | null>(null);
  const [agentSuccess, setAgentSuccess] = useState(false);
  const [addingAgent, setAddingAgent] = useState(false);

  const fetchSettings = async () => {
    try {
      const res = await fetch(`/api/clients/${clientSlug}/settings`);
      const data = await res.json();
      if (res.ok) {
        setClient(data.client);
        setProfileData({
          name: data.client.name,
          agentName: data.client.agentName,
          primaryColor: data.client.primaryColor || "#2563EB",
          aiModel: data.client.aiModel,
        });

        if (data.client.whatsAppConfig) {
          setWhatsappData({
            phoneNumberId: data.client.whatsAppConfig.phoneNumberId || "",
            wabaId: data.client.whatsAppConfig.wabaId || "",
            displayPhone: data.client.whatsAppConfig.displayPhone || "",
            greetingTemplate: data.client.whatsAppConfig.greetingTemplate || "",
            accessToken: "", // Masked
          });
        }

        if (data.client.googleSheetSyncs?.[0]) {
          const sync = data.client.googleSheetSyncs[0];
          setSheetData({
            id: sync.id,
            sheetId: sync.sheetId,
            sheetName: sync.sheetName,
            columnMapping: {
              name: sync.columnMapping.name?.toString() || "0",
              phone: sync.columnMapping.phone?.toString() || "1",
              email: sync.columnMapping.email?.toString() || "2",
              notes: sync.columnMapping.notes?.toString() || "3",
            },
          });
        }
      } else {
        setError(data.error || "Failed to load settings");
      }
    } catch (err) {
      setError("Network error. Failed to load configuration.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSettings();
  }, [clientSlug]);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSuccess(false);
    setError(null);

    try {
      const payload = {
        ...profileData,
        whatsAppConfig: whatsappData,
        googleSheetSync: sheetData,
      };

      const res = await fetch(`/api/clients/${clientSlug}/settings`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        setSuccess(true);
        fetchSettings();
        window.scrollTo({ top: 0, behavior: "smooth" });
      } else {
        const data = await res.json();
        setError(data.error || "Failed to update settings");
      }
    } catch (err) {
      setError("Network error. Failed to save changes.");
    } finally {
      setSaving(false);
    }
  };

  const handleAddAgent = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddingAgent(true);
    setAgentError(null);
    setAgentSuccess(false);

    try {
      const res = await fetch(`/api/clients/${clientSlug}/agents`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newAgent),
      });
      const data = await res.json();

      if (res.ok) {
        setAgentSuccess(true);
        setNewAgent({ name: "", email: "", password: "" });
        fetchSettings();
      } else {
        setAgentError(data.error || "Failed to add agent");
      }
    } catch (err) {
      setAgentError("Network error. Please try again.");
    } finally {
      setAddingAgent(false);
    }
  };

  const handleDeleteAgent = async (agentId: string) => {
    if (
      !confirm(
        "Are you sure you want to remove this agent? They will lose access immediately.",
      )
    ) {
      return;
    }

    try {
      const res = await fetch(`/api/clients/${clientSlug}/agents/${agentId}`, {
        method: "DELETE",
      });
      if (res.ok) {
        fetchSettings();
      } else {
        const data = await res.json();
        alert(data.error || "Failed to delete");
      }
    } catch (err) {
      alert("Network error.");
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center py-20">
        <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-blue-500" />
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight">
          Workspace settings
        </h1>
        <p className="text-xs text-gray-400 mt-1">
          Configure Meta integrations, AI parameters, and manage team agents.
        </p>
      </div>

      {success && (
        <div className="bg-green-500/10 border border-green-500/20 text-green-400 p-4 rounded-xl text-center text-xs font-semibold">
          ✅ settings saved successfully!
        </div>
      )}

      {error && (
        <div className="bg-red-500/10 border border-red-500/20 text-red-400 p-4 rounded-xl text-center text-xs font-semibold">
          ❌ Error: {error}
        </div>
      )}

      {/* Tabs */}
      <div className="border-b border-slate-800 flex gap-6 text-sm font-semibold mb-6">
        <button
          onClick={() => setActiveTab("integrations")}
          className={`pb-3 border-b-2 transition-all ${
            activeTab === "integrations"
              ? "border-blue-500 text-white"
              : "border-transparent text-gray-400 hover:text-white"
          }`}
        >
          Integrations (WhatsApp & Sheets)
        </button>
        <button
          onClick={() => setActiveTab("ai")}
          className={`pb-3 border-b-2 transition-all ${
            activeTab === "ai"
              ? "border-blue-500 text-white"
              : "border-transparent text-gray-400 hover:text-white"
          }`}
        >
          AI Persona & Model
        </button>
        <button
          onClick={() => setActiveTab("team")}
          className={`pb-3 border-b-2 transition-all ${
            activeTab === "team"
              ? "border-blue-500 text-white"
              : "border-transparent text-gray-400 hover:text-white"
          }`}
        >
          Team/Agents ({client?.users?.length || 0} / {client?.maxAgents || "∞"}
          )
        </button>
      </div>

      <form onSubmit={handleSaveSettings}>
        {/* Tab 1: Integrations */}
        {activeTab === "integrations" && (
          <div className="space-y-8">
            {/* WhatsApp Config */}
            <div className="bg-slate-900/40 border border-slate-800 rounded-2xl p-6 space-y-6">
              <h2 className="text-md font-bold text-white border-b border-slate-800 pb-3 flex items-center gap-2">
                <Phone className="h-4 w-4 text-blue-400" />
                WhatsApp Cloud API Config
              </h2>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-xs font-medium text-gray-400 mb-1">
                    Phone Number ID
                  </label>
                  <input
                    type="text"
                    value={whatsappData.phoneNumberId}
                    onChange={(e) =>
                      setWhatsappData({
                        ...whatsappData,
                        phoneNumberId: e.target.value,
                      })
                    }
                    placeholder="e.g. 104576395248175"
                    className="w-full bg-slate-950 border border-slate-850 rounded-lg p-2.5 text-xs text-white focus:outline-none focus:border-blue-500 font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-400 mb-1">
                    WhatsApp Business Account ID (WABA)
                  </label>
                  <input
                    type="text"
                    value={whatsappData.wabaId}
                    onChange={(e) =>
                      setWhatsappData({
                        ...whatsappData,
                        wabaId: e.target.value,
                      })
                    }
                    placeholder="e.g. 293847501928475"
                    className="w-full bg-slate-950 border border-slate-850 rounded-lg p-2.5 text-xs text-white focus:outline-none focus:border-blue-500 font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-xs font-medium text-gray-400 mb-1">
                    Display Phone Number
                  </label>
                  <input
                    type="text"
                    value={whatsappData.displayPhone}
                    onChange={(e) =>
                      setWhatsappData({
                        ...whatsappData,
                        displayPhone: e.target.value,
                      })
                    }
                    placeholder="e.g. +91 98765 43210"
                    className="w-full bg-slate-950 border border-slate-850 rounded-lg p-2.5 text-xs text-white focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-400 mb-1">
                    Meta Access Token (Keep blank unless updating)
                  </label>
                  <input
                    type="password"
                    value={whatsappData.accessToken}
                    onChange={(e) =>
                      setWhatsappData({
                        ...whatsappData,
                        accessToken: e.target.value,
                      })
                    }
                    placeholder="••••••••••••••••••••••••••••"
                    className="w-full bg-slate-950 border border-slate-850 rounded-lg p-2.5 text-xs text-white focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-400 mb-1">
                  Initial Greeting Message Template
                </label>
                <textarea
                  rows={2}
                  value={whatsappData.greetingTemplate}
                  onChange={(e) =>
                    setWhatsappData({
                      ...whatsappData,
                      greetingTemplate: e.target.value,
                    })
                  }
                  placeholder="Hi {name}! Thanks for your interest in our property project. How can I help you?"
                  className="w-full bg-slate-950 border border-slate-850 rounded-lg p-2.5 text-xs text-white focus:outline-none focus:border-blue-500"
                />
              </div>

              {client?.whatsAppConfig && (
                <div className="bg-slate-950 p-4 border border-slate-850 rounded-xl text-[11px] space-y-2 font-mono">
                  <div>
                    <span className="text-gray-500">Webhook URL:</span>
                    <span className="text-white ml-2 block sm:inline select-all">
                      {typeof window !== "undefined"
                        ? `${window.location.origin}/api/webhooks/whatsapp`
                        : "/api/webhooks/whatsapp"}
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-500">
                      Verification Secret Token:
                    </span>
                    <span className="text-white ml-2 select-all">
                      {client.whatsAppConfig.webhookSecret}
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* Google Sheets Config */}
            <div className="bg-slate-900/40 border border-slate-800 rounded-2xl p-6 space-y-6">
              <h2 className="text-md font-bold text-white border-b border-slate-800 pb-3 flex items-center gap-2">
                <Sheet className="h-4 w-4 text-emerald-400" />
                Google Sheets Lead Sync Setup
              </h2>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-xs font-medium text-gray-400 mb-1">
                    Google Sheet ID
                  </label>
                  <input
                    type="text"
                    value={sheetData.sheetId}
                    onChange={(e) =>
                      setSheetData({ ...sheetData, sheetId: e.target.value })
                    }
                    placeholder="e.g. 1BxiMVs0XRA5nFMdKvBdBZjgm..."
                    className="w-full bg-slate-950 border border-slate-850 rounded-lg p-2.5 text-xs text-white focus:outline-none focus:border-blue-500 font-mono"
                  />
                  <p className="text-[10px] text-gray-500 mt-1">
                    Ensure the sheet is shared as{" "}
                    <span className="font-semibold text-gray-400">
                      "Anyone with the link can view"
                    </span>
                    .
                  </p>
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-400 mb-1">
                    Sheet Tab Name
                  </label>
                  <input
                    type="text"
                    value={sheetData.sheetName}
                    onChange={(e) =>
                      setSheetData({ ...sheetData, sheetName: e.target.value })
                    }
                    placeholder="e.g. PropertyLeads"
                    className="w-full bg-slate-950 border border-slate-850 rounded-lg p-2.5 text-xs text-white focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              {/* Column mapping configuration */}
              <div className="bg-slate-950 border border-slate-850 p-4 rounded-xl space-y-4">
                <h4 className="text-xs font-bold text-blue-400 uppercase tracking-wider text-[10px] border-b border-slate-850 pb-2">
                  Sync column mappings (0-indexed columns, e.g. A=0, B=1, C=2)
                </h4>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                  <div>
                    <label className="block text-[10px] text-gray-400 mb-1">
                      Name Target *
                    </label>
                    <input
                      type="number"
                      required
                      value={sheetData.columnMapping.name}
                      onChange={(e) =>
                        setSheetData({
                          ...sheetData,
                          columnMapping: {
                            ...sheetData.columnMapping,
                            name: e.target.value,
                          },
                        })
                      }
                      className="w-full bg-slate-900 border border-slate-800 rounded-lg p-2 text-xs text-white focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] text-gray-400 mb-1">
                      Phone Target *
                    </label>
                    <input
                      type="number"
                      required
                      value={sheetData.columnMapping.phone}
                      onChange={(e) =>
                        setSheetData({
                          ...sheetData,
                          columnMapping: {
                            ...sheetData.columnMapping,
                            phone: e.target.value,
                          },
                        })
                      }
                      className="w-full bg-slate-900 border border-slate-800 rounded-lg p-2 text-xs text-white focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] text-gray-400 mb-1">
                      Email Target
                    </label>
                    <input
                      type="number"
                      value={sheetData.columnMapping.email}
                      onChange={(e) =>
                        setSheetData({
                          ...sheetData,
                          columnMapping: {
                            ...sheetData.columnMapping,
                            email: e.target.value,
                          },
                        })
                      }
                      className="w-full bg-slate-900 border border-slate-800 rounded-lg p-2 text-xs text-white focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] text-gray-400 mb-1">
                      Notes Target
                    </label>
                    <input
                      type="number"
                      value={sheetData.columnMapping.notes}
                      onChange={(e) =>
                        setSheetData({
                          ...sheetData,
                          columnMapping: {
                            ...sheetData.columnMapping,
                            notes: e.target.value,
                          },
                        })
                      }
                      className="w-full bg-slate-900 border border-slate-800 rounded-lg p-2 text-xs text-white focus:outline-none"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Tab 2: AI Persona */}
        {activeTab === "ai" && (
          <div className="space-y-6">
            <div className="bg-slate-900/40 border border-slate-800 rounded-2xl p-6 space-y-6">
              <h2 className="text-md font-bold text-white border-b border-slate-800 pb-3 flex items-center gap-2">
                <Bot className="h-4 w-4 text-indigo-400" />
                AI Agent Customizations
              </h2>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-400 mb-1">
                    AI Agent Name (Signs replies)
                  </label>
                  <input
                    type="text"
                    required
                    value={profileData.agentName}
                    onChange={(e) =>
                      setProfileData({
                        ...profileData,
                        agentName: e.target.value,
                      })
                    }
                    className="w-full bg-slate-950 border border-slate-850 rounded-lg p-2.5 text-xs text-white focus:outline-none focus:border-blue-500"
                  />
                  <p className="text-[10px] text-gray-500 mt-1">
                    This is how the AI bot introduces itself (e.g. "I am Priya
                    from Acme Realty").
                  </p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-400 mb-1">
                    LLM Model
                  </label>
                  <select
                    value={profileData.aiModel}
                    onChange={(e) =>
                      setProfileData({
                        ...profileData,
                        aiModel: e.target.value,
                      })
                    }
                    className="w-full bg-slate-950 border border-slate-850 rounded-lg p-2.5 text-xs text-white focus:outline-none focus:border-blue-500"
                  >
                    <option value="llama-3.3-70b-versatile">
                      Llama 3.3 70B Versatile (Accurate, default)
                    </option>
                    <option value="llama-3.1-8b-instant">
                      Llama 3.1 8B Instant (Ultra-fast)
                    </option>
                    <option value="mixtral-8x7b-32768">
                      Mixtral 8x7B (Long context details)
                    </option>
                  </select>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Save button sticky at bottom */}
        {activeTab !== "team" && (
          <div className="mt-8 flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold disabled:opacity-50 transition-all shadow-lg shadow-blue-550/20"
            >
              {saving ? "Saving changes..." : "Save settings"}
            </button>
          </div>
        )}
      </form>

      {/* Tab 3: Team / Agents list */}
      {activeTab === "team" && (
        <div className="space-y-6">
          {/* Add Agent */}
          <div className="bg-slate-900/40 border border-slate-800 rounded-2xl p-6 space-y-6">
            <h2 className="text-md font-bold text-white border-b border-slate-800 pb-3 flex items-center gap-2">
              <Plus className="h-4 w-4 text-blue-400" />
              Invite New Agent / Colleague
            </h2>

            {agentSuccess && (
              <div className="bg-green-500/10 border border-green-500/20 text-green-400 p-2.5 rounded-lg text-xs text-center font-medium">
                ✅ Agent added successfully!
              </div>
            )}

            {agentError && (
              <div className="bg-red-500/10 border border-red-500/20 text-red-400 p-2.5 rounded-lg text-xs text-center font-medium">
                ❌ Error: {agentError}
              </div>
            )}

            <form
              onSubmit={handleAddAgent}
              className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end"
            >
              <div>
                <label className="block text-[10px] text-gray-400 mb-1">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  value={newAgent.name}
                  onChange={(e) =>
                    setNewAgent({ ...newAgent, name: e.target.value })
                  }
                  placeholder="e.g. Priya Sharma"
                  className="w-full bg-slate-950 border border-slate-850 rounded-lg p-2 text-xs text-white focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[10px] text-gray-400 mb-1">
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  value={newAgent.email}
                  onChange={(e) =>
                    setNewAgent({ ...newAgent, email: e.target.value })
                  }
                  placeholder="priya@company.com"
                  className="w-full bg-slate-950 border border-slate-850 rounded-lg p-2 text-xs text-white focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[10px] text-gray-400 mb-1">
                  Password
                </label>
                <input
                  type="password"
                  required
                  value={newAgent.password}
                  onChange={(e) =>
                    setNewAgent({ ...newAgent, password: e.target.value })
                  }
                  placeholder="••••••••"
                  className="w-full bg-slate-950 border border-slate-850 rounded-lg p-2 text-xs text-white focus:outline-none font-mono"
                />
              </div>
              <div className="sm:col-span-3 text-right">
                <button
                  type="submit"
                  disabled={addingAgent}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold disabled:opacity-50"
                >
                  {addingAgent ? "Inviting..." : "Add Team Member"}
                </button>
              </div>
            </form>
          </div>

          {/* Active Agents list */}
          <div className="bg-slate-900/40 border border-slate-800 rounded-2xl p-6">
            <h3 className="text-sm font-bold text-white mb-4 border-b border-slate-800 pb-3">
              Active Workspace Members
            </h3>
            <div className="space-y-4">
              {client?.users?.map((u) => (
                <div
                  key={u.id}
                  className="flex justify-between items-center p-3 border border-slate-850 rounded-xl bg-slate-950/20"
                >
                  <div>
                    <h4 className="text-xs font-semibold text-white">
                      {u.name}
                    </h4>
                    <span className="text-[10px] text-gray-500 mt-0.5 block">
                      {u.email}
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-[9px] font-bold uppercase tracking-wide bg-slate-800 text-gray-300 px-2 py-0.5 rounded">
                      {u.role.replace("_", " ")}
                    </span>
                    {u.role !== "CLIENT_ADMIN" && (
                      <button
                        onClick={() => handleDeleteAgent(u.id)}
                        className="p-1.5 rounded-lg border border-slate-850 text-red-400 hover:text-red-300 hover:bg-slate-900"
                        title="Remove agent"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
