// app/dashboard/[clientSlug]/settings/page.tsx
"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useParams, useSearchParams } from "next/navigation";
import {
  Phone,
  Sheet,
  Bot,
  Plus,
  Trash2,
  Edit2,
  Calendar,
  ExternalLink,
  X,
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
  columnMapping: Record<string, string | number | null>;
}

interface AgentUser {
  id: string;
  name: string;
  email: string;
  role: string;
  isActive: boolean;
}

interface CalendarConfig {
  calendarId: string;
  meetingDuration: number;
  meetingTitle: string;
  timezone: string;
  createdAt: string;
}

interface ScheduledMeeting {
  id: string;
  googleEventId: string;
  startTime: string;
  endTime: string;
  meetingLink: string | null;
  status: string;
  lead: { name: string; phone: string; email: string | null };
}

interface ClientInfo {
  name: string;
  agentName: string;
  primaryColor: string;
  aiModel: string;
  aiSystemPrompt: string | null;
  maxAgents: number | null;
  maxStorageMB: number | null;
  storageUsedMB?: number;
  plan: string;
  whatsAppConfig: WhatsAppConfig | null;
  googleSheetSyncs: SheetSync[];
  users: AgentUser[];
}

export default function BrokerSettingsPage() {
  const params = useParams();
  const searchParams = useSearchParams();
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
    primaryColor: "#3b82f6",
    aiModel: "llama-3.3-70b-versatile",
    aiSystemPrompt: "",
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

  // Agent edit states
  const [showEditAgentModal, setShowEditAgentModal] = useState(false);
  const [editingAgentId, setEditingAgentId] = useState<string | null>(null);
  const [editAgentForm, setEditAgentForm] = useState({
    name: "",
    email: "",
    password: "",
    isActive: true,
  });
  const [editingAgentSaving, setEditingAgentSaving] = useState(false);
  const [editAgentError, setEditAgentError] = useState<string | null>(null);

  // Calendar state
  const [calendarStatus, setCalendarStatus] = useState<{
    enabled: boolean;
    connected: boolean;
    config: CalendarConfig | null;
  } | null>(null);
  const [calendarMeetings, setCalendarMeetings] = useState<ScheduledMeeting[]>(
    [],
  );
  const [calendarConnecting, setCalendarConnecting] = useState(false);
  const [calendarDisconnecting, setCalendarDisconnecting] = useState(false);
  const [calendarSettingsSaving, setCalendarSettingsSaving] = useState(false);
  const [calendarSettingsForm, setCalendarSettingsForm] = useState({
    meetingDuration: 30,
    meetingTitle: "Property Consultation",
  });
  const [calendarNotice, setCalendarNotice] = useState<{
    type: "success" | "error";
    msg: string;
  } | null>(null);

  const handleEditAgentClick = (agent: AgentUser) => {
    setEditingAgentId(agent.id);
    setEditAgentForm({
      name: agent.name,
      email: agent.email,
      password: "",
      isActive: agent.isActive,
    });
    setEditAgentError(null);
    setShowEditAgentModal(true);
  };

  const handleEditAgentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setEditingAgentSaving(true);
    setEditAgentError(null);

    try {
      const payload: {
        name: string;
        email: string;
        isActive: boolean;
        password?: string;
      } = {
        name: editAgentForm.name,
        email: editAgentForm.email,
        isActive: editAgentForm.isActive,
      };
      if (editAgentForm.password) {
        payload.password = editAgentForm.password;
      }

      const res = await fetch(
        `/api/clients/${clientSlug}/agents/${editingAgentId}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        },
      );

      if (res.ok) {
        setShowEditAgentModal(false);
        fetchSettings();
      } else {
        const data = await res.json();
        setEditAgentError(data.error || "Failed to update agent");
      }
    } catch {
      setEditAgentError("Network error. Please try again.");
    } finally {
      setEditingAgentSaving(false);
    }
  };

  const fetchSettings = useCallback(async () => {
    try {
      const res = await fetch(`/api/clients/${clientSlug}/settings`);
      const data = await res.json();
      if (res.ok) {
        setClient(data.client);
        setProfileData({
          name: data.client.name,
          agentName: data.client.agentName,
          primaryColor: data.client.primaryColor || "#3b82f6",
          aiModel: data.client.aiModel,
          aiSystemPrompt: data.client.aiSystemPrompt || "",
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
    } catch {
      setError("Network error. Failed to load configuration.");
    } finally {
      setLoading(false);
    }
  }, [clientSlug]);

  const fetchCalendar = useCallback(async () => {
    try {
      const res = await fetch(`/api/clients/${clientSlug}/calendar`);
      if (res.ok) {
        const data = await res.json();
        setCalendarStatus(data);
        if (data.config) {
          setCalendarSettingsForm({
            meetingDuration: data.config.meetingDuration,
            meetingTitle: data.config.meetingTitle,
          });
        }
      }
    } catch {
      /* silent */
    }
  }, [clientSlug]);

  const fetchCalendarMeetings = useCallback(async () => {
    try {
      const res = await fetch(
        `/api/clients/${clientSlug}/calendar/meetings?limit=10`,
      );
      if (res.ok) {
        const data = await res.json();
        setCalendarMeetings(data.meetings || []);
      }
    } catch {
      /* silent */
    }
  }, [clientSlug]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchSettings();
      fetchCalendar();
      fetchCalendarMeetings();

      // Show success/error from OAuth redirect
      const calendarConnected = searchParams?.get("calendar_connected");
      const calendarError = searchParams?.get("calendar_error");
      if (calendarConnected) {
        setCalendarNotice({
          type: "success",
          msg: "✅ Google Calendar connected successfully!",
        });
      } else if (calendarError) {
        setCalendarNotice({
          type: "error",
          msg: `❌ Calendar connection failed: ${calendarError}`,
        });
      }
    }, 0);

    return () => clearTimeout(timer);
  }, [fetchSettings, fetchCalendar, fetchCalendarMeetings, searchParams]);

  const handleConnectCalendar = async () => {
    setCalendarConnecting(true);
    setCalendarNotice(null);
    try {
      const res = await fetch(`/api/clients/${clientSlug}/calendar/connect`);
      const data = await res.json();
      if (res.ok && data.url) {
        window.location.href = data.url;
      } else {
        setCalendarNotice({
          type: "error",
          msg: data.error || "Failed to get OAuth URL",
        });
      }
    } catch {
      setCalendarNotice({
        type: "error",
        msg: "Network error. Please try again.",
      });
    } finally {
      setCalendarConnecting(false);
    }
  };

  const handleDisconnectCalendar = async () => {
    if (
      !confirm(
        "Disconnect Google Calendar? The AI will stop scheduling meetings.",
      )
    )
      return;
    setCalendarDisconnecting(true);
    try {
      const res = await fetch(`/api/clients/${clientSlug}/calendar`, {
        method: "DELETE",
      });
      if (res.ok) {
        setCalendarNotice({ type: "success", msg: "Calendar disconnected." });
        fetchCalendar();
      } else {
        const data = await res.json();
        setCalendarNotice({
          type: "error",
          msg: data.error || "Failed to disconnect",
        });
      }
    } catch {
      setCalendarNotice({ type: "error", msg: "Network error." });
    } finally {
      setCalendarDisconnecting(false);
    }
  };

  const handleSaveCalendarSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setCalendarSettingsSaving(true);
    try {
      const res = await fetch(`/api/clients/${clientSlug}/calendar/settings`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(calendarSettingsForm),
      });
      if (res.ok) {
        setCalendarNotice({ type: "success", msg: "Calendar settings saved." });
        fetchCalendar();
      } else {
        const data = await res.json();
        setCalendarNotice({
          type: "error",
          msg: data.error || "Failed to save",
        });
      }
    } catch {
      setCalendarNotice({ type: "error", msg: "Network error." });
    } finally {
      setCalendarSettingsSaving(false);
    }
  };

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
    } catch {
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
    } catch {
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
    } catch {
      alert("Network error.");
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center py-20">
        <div className="animate-spin rounded-full h-6 w-6 border-t-2 border-b-2 border-zinc-500" />
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-white">
          Workspace Settings
        </h1>
        <p className="text-xs text-zinc-450 mt-1">
          Configure Meta integrations, AI parameters, and manage team agents.
        </p>
      </div>

      {/* Plan & Storage Usage Widget */}
      {client && (
        <div className="bg-zinc-900/30 border border-zinc-900 rounded-xl p-5 flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
          <div className="space-y-1.5 flex-1 w-full">
            <div className="flex items-center gap-2.5">
              <span className="text-xs font-bold text-white uppercase tracking-wider">
                Plan Limit & Usage
              </span>
              <span className="text-[10px] font-bold uppercase tracking-wider bg-blue-500/10 border border-blue-500/20 text-blue-400 px-2 py-0.5 rounded-full">
                {client.plan || "starter"} Plan
              </span>
            </div>
            <div className="flex justify-between items-center text-xs text-zinc-400">
              <span>Media & File Storage</span>
              <span className="font-mono font-semibold text-white">
                {client.storageUsedMB ?? 0} MB of{" "}
                {client.maxStorageMB !== null
                  ? `${client.maxStorageMB} MB`
                  : "Unlimited"}
              </span>
            </div>

            {client.maxStorageMB !== null && client.maxStorageMB > 0 ? (
              <div className="w-full bg-zinc-950 h-2.5 rounded-full overflow-hidden border border-zinc-900 relative">
                <div
                  className="h-full bg-linear-to-r from-blue-500 to-indigo-500 transition-all duration-500 rounded-full"
                  style={{
                    width: `${Math.min(
                      100,
                      ((client.storageUsedMB ?? 0) / client.maxStorageMB) * 100,
                    )}%`,
                  }}
                />
              </div>
            ) : (
              <div className="w-full bg-zinc-950 h-2.5 rounded-full overflow-hidden border border-zinc-900 relative">
                <div
                  className="h-full bg-zinc-800 transition-all duration-500 rounded-full"
                  style={{ width: "100%" }}
                />
              </div>
            )}
          </div>
        </div>
      )}

      {success && (
        <div className="bg-zinc-900 border border-zinc-800 text-zinc-200 p-3 rounded-lg text-center text-xs font-semibold">
          ✅ Settings saved successfully
        </div>
      )}

      {error && (
        <div className="bg-red-955/20 border border-red-900/30 text-red-400 p-3 rounded-lg text-center text-xs font-semibold">
          ❌ Error: {error}
        </div>
      )}

      {/* Tabs */}
      <div className="border-b border-zinc-900 flex gap-6 text-xs font-semibold mb-6">
        <button
          type="button"
          onClick={() => setActiveTab("integrations")}
          className={`pb-3 border-b-2 transition-colors ${
            activeTab === "integrations"
              ? "border-white text-white"
              : "border-transparent text-zinc-500 hover:text-zinc-300"
          }`}
        >
          Integrations
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("ai")}
          className={`pb-3 border-b-2 transition-colors ${
            activeTab === "ai"
              ? "border-white text-white"
              : "border-transparent text-zinc-500 hover:text-zinc-300"
          }`}
        >
          AI Config
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("team")}
          className={`pb-3 border-b-2 transition-colors ${
            activeTab === "team"
              ? "border-white text-white"
              : "border-transparent text-zinc-500 hover:text-zinc-300"
          }`}
        >
          Team ({client?.users?.length || 0} / {client?.maxAgents || "∞"})
        </button>
      </div>

      <form onSubmit={handleSaveSettings}>
        {/* Tab 1: Integrations */}
        {activeTab === "integrations" && (
          <div className="space-y-6">
            {/* WhatsApp Config */}
            <div className="bg-zinc-900/10 border border-zinc-900 rounded-xl p-5 space-y-4">
              <h2 className="text-xs font-bold uppercase tracking-wider text-zinc-300 border-b border-zinc-900 pb-2.5 flex items-center gap-2.5">
                <Phone className="h-4 w-4 text-zinc-400" />
                WhatsApp Cloud API Config
              </h2>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-400 mb-1">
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
                    className="w-full bg-zinc-950 border border-zinc-850 rounded-lg p-2.5 text-xs text-white focus:outline-none focus:border-zinc-550 font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-400 mb-1">
                    WhatsApp Business ID (WABA)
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
                    className="w-full bg-zinc-950 border border-zinc-850 rounded-lg p-2.5 text-xs text-white focus:outline-none focus:border-zinc-550 font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-400 mb-1">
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
                    className="w-full bg-zinc-950 border border-zinc-850 rounded-lg p-2.5 text-xs text-white focus:outline-none focus:border-zinc-550"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-400 mb-1">
                    Meta Access Token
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
                    className="w-full bg-zinc-950 border border-zinc-850 rounded-lg p-2.5 text-xs text-white focus:outline-none focus:border-zinc-550"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-400 mb-1">
                  Greeting Message Template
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
                  placeholder="Hi {name}! Thanks for your interest in our property. How can I help?"
                  className="w-full bg-zinc-950 border border-zinc-850 rounded-lg p-2.5 text-xs text-white focus:outline-none focus:border-zinc-550"
                />
              </div>

              {client?.whatsAppConfig && (
                <div className="bg-zinc-950 p-4 border border-zinc-900 rounded-xl text-[10px] space-y-2.5 font-mono">
                  <div>
                    <span className="text-zinc-500">Webhook Sync URL:</span>
                    <span className="text-zinc-300 ml-2 block sm:inline select-all">
                      {typeof window !== "undefined"
                        ? `${window.location.origin}/api/webhooks/whatsapp`
                        : "/api/webhooks/whatsapp"}
                    </span>
                  </div>
                  <div>
                    <span className="text-zinc-500">Secret Token:</span>
                    <span className="text-zinc-300 ml-2 select-all">
                      {client.whatsAppConfig.webhookSecret}
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* Google Sheets Config */}
            <div className="bg-zinc-900/10 border border-zinc-900 rounded-xl p-5 space-y-4">
              <h2 className="text-xs font-bold uppercase tracking-wider text-zinc-300 border-b border-zinc-900 pb-2.5 flex items-center gap-2.5">
                <Sheet className="h-4 w-4 text-zinc-450" />
                Google Sheets Lead Sync Setup
              </h2>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-400 mb-1">
                    Google Sheet ID
                  </label>
                  <input
                    type="text"
                    value={sheetData.sheetId}
                    onChange={(e) =>
                      setSheetData({ ...sheetData, sheetId: e.target.value })
                    }
                    placeholder="e.g. 1BxiMVs0XRA5nFMdKvBdBZjgm..."
                    className="w-full bg-zinc-950 border border-zinc-850 rounded-lg p-2.5 text-xs text-white focus:outline-none focus:border-zinc-550 font-mono"
                  />
                  <p className="text-[9px] text-zinc-500 mt-1.5 leading-relaxed">
                    Set Google Sheet link access sharing to &quot;Anyone with
                    the link can view&quot;.
                  </p>
                </div>
                <div>
                  <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-400 mb-1">
                    Sheet Tab Name
                  </label>
                  <input
                    type="text"
                    value={sheetData.sheetName}
                    onChange={(e) =>
                      setSheetData({ ...sheetData, sheetName: e.target.value })
                    }
                    placeholder="e.g. Leads"
                    className="w-full bg-zinc-950 border border-zinc-850 rounded-lg p-2.5 text-xs text-white focus:outline-none focus:border-zinc-550"
                  />
                </div>
              </div>

              {/* Column mapping configuration */}
              <div className="bg-zinc-950 border border-zinc-900 p-4 rounded-xl space-y-4">
                <h4 className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider border-b border-zinc-900 pb-2">
                  Sync column indices (0-indexed columns, e.g. A=0, B=1, C=2)
                </h4>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                  <div>
                    <label className="block text-[9px] text-zinc-500 mb-1">
                      Name Index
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
                      className="w-full bg-zinc-900 border border-zinc-850 rounded-lg p-2 text-xs text-white focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[9px] text-zinc-500 mb-1">
                      Phone Index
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
                      className="w-full bg-zinc-900 border border-zinc-850 rounded-lg p-2 text-xs text-white focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[9px] text-zinc-500 mb-1">
                      Email Index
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
                      className="w-full bg-zinc-900 border border-zinc-850 rounded-lg p-2 text-xs text-white focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[9px] text-zinc-500 mb-1">
                      Notes Index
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
                      className="w-full bg-zinc-900 border border-zinc-850 rounded-lg p-2 text-xs text-white focus:outline-none"
                    />
                  </div>
                </div>
              </div>
            </div>
            {/* Calendar Integration Section */}
            <div className="bg-zinc-900/10 border border-zinc-900 rounded-xl p-5 space-y-4">
              <h2 className="text-xs font-bold uppercase tracking-wider text-zinc-300 border-b border-zinc-900 pb-2.5 flex items-center gap-2.5">
                <Calendar className="h-4 w-4 text-green-400" />
                Google Calendar — AI Meeting Scheduling
                {calendarStatus?.connected && (
                  <span className="ml-auto text-[10px] font-bold bg-green-500/10 border border-green-500/20 text-green-400 px-2 py-0.5 rounded-full">
                    ✓ Connected
                  </span>
                )}
              </h2>

              {calendarNotice && (
                <div
                  className={`p-3 rounded-lg text-xs font-semibold flex items-center justify-between gap-2 ${
                    calendarNotice.type === "success"
                      ? "bg-green-500/10 border border-green-500/20 text-green-400"
                      : "bg-red-500/10 border border-red-500/20 text-red-400"
                  }`}
                >
                  <span>{calendarNotice.msg}</span>
                  <button type="button" onClick={() => setCalendarNotice(null)}>
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}

              {!calendarStatus?.enabled && (
                <p className="text-xs text-zinc-500">
                  Calendar integration is not enabled for your plan. Contact
                  your administrator to enable it.
                </p>
              )}

              {calendarStatus?.enabled && !calendarStatus?.connected && (
                <div className="space-y-3">
                  <p className="text-xs text-zinc-400 leading-relaxed">
                    Connect your Google Calendar to let the AI automatically
                    schedule site visits and consultations on your behalf when
                    leads express interest in meeting.
                  </p>
                  <button
                    type="button"
                    id="connect-google-calendar-btn"
                    onClick={handleConnectCalendar}
                    disabled={calendarConnecting}
                    className="flex items-center gap-2 px-4 py-2.5 bg-white text-zinc-900 rounded-lg text-xs font-bold hover:bg-zinc-100 transition-colors disabled:opacity-50"
                  >
                    <svg className="h-4 w-4" viewBox="0 0 24 24">
                      <path
                        fill="#4285F4"
                        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                      />
                      <path
                        fill="#34A853"
                        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                      />
                      <path
                        fill="#FBBC05"
                        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"
                      />
                      <path
                        fill="#EA4335"
                        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                      />
                    </svg>
                    {calendarConnecting
                      ? "Redirecting..."
                      : "Connect Google Calendar"}
                  </button>
                </div>
              )}

              {calendarStatus?.connected && calendarStatus?.config && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <p className="text-xs text-zinc-300 font-semibold">
                        Google Calendar
                      </p>
                      <p className="text-[10px] text-zinc-500">
                        Connected since{" "}
                        {new Date(
                          calendarStatus.config.createdAt,
                        ).toLocaleDateString()}
                        {" · "} Calendar: {calendarStatus.config.calendarId}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleDisconnectCalendar}
                      disabled={calendarDisconnecting}
                      className="flex items-center gap-1.5 px-3 py-1.5 border border-red-800/50 text-red-400 text-[10px] font-semibold rounded-lg hover:bg-red-500/10 transition-colors disabled:opacity-50"
                    >
                      <X className="h-3 w-3" />
                      {calendarDisconnecting
                        ? "Disconnecting..."
                        : "Disconnect"}
                    </button>
                  </div>

                  {/* Settings form */}
                  <form
                    onSubmit={handleSaveCalendarSettings}
                    className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-zinc-900"
                  >
                    <div>
                      <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-400 mb-1">
                        Meeting Title
                      </label>
                      <input
                        type="text"
                        value={calendarSettingsForm.meetingTitle}
                        onChange={(e) =>
                          setCalendarSettingsForm({
                            ...calendarSettingsForm,
                            meetingTitle: e.target.value,
                          })
                        }
                        className="w-full bg-zinc-950 border border-zinc-850 rounded-lg p-2.5 text-xs text-white focus:outline-none focus:border-zinc-550"
                        placeholder="Property Consultation"
                      />
                      <p className="text-[9px] text-zinc-500 mt-1">
                        Prefix used in calendar event names.
                      </p>
                    </div>
                    <div>
                      <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-400 mb-1">
                        Meeting Duration (minutes)
                      </label>
                      <select
                        value={calendarSettingsForm.meetingDuration}
                        onChange={(e) =>
                          setCalendarSettingsForm({
                            ...calendarSettingsForm,
                            meetingDuration: Number(e.target.value),
                          })
                        }
                        className="w-full bg-zinc-950 border border-zinc-850 rounded-lg p-2.5 text-xs text-white focus:outline-none focus:border-zinc-550"
                      >
                        <option value={15}>15 minutes</option>
                        <option value={30}>30 minutes</option>
                        <option value={45}>45 minutes</option>
                        <option value={60}>1 hour</option>
                        <option value={90}>1.5 hours</option>
                        <option value={120}>2 hours</option>
                      </select>
                    </div>
                    <div className="md:col-span-2 flex justify-end">
                      <button
                        type="submit"
                        disabled={calendarSettingsSaving}
                        className="px-4 py-2 bg-zinc-800 border border-zinc-700 text-white text-xs font-semibold rounded-lg hover:bg-zinc-700 transition-colors disabled:opacity-50"
                      >
                        {calendarSettingsSaving
                          ? "Saving..."
                          : "Save Calendar Settings"}
                      </button>
                    </div>
                  </form>

                  {/* Scheduled Meetings */}
                  {calendarMeetings.length > 0 && (
                    <div className="pt-2 border-t border-zinc-900 space-y-2">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                        Recent AI-Scheduled Meetings
                      </p>
                      <div className="space-y-2">
                        {calendarMeetings.map((mtg) => (
                          <div
                            key={mtg.id}
                            className="flex items-center justify-between bg-zinc-950 border border-zinc-900 rounded-lg px-3 py-2.5 gap-3"
                          >
                            <div className="flex-1 min-w-0">
                              <p className="text-xs font-semibold text-white truncate">
                                {mtg.lead.name}
                              </p>
                              <p className="text-[10px] text-zinc-500">
                                {new Date(mtg.startTime).toLocaleString(
                                  "en-IN",
                                  {
                                    weekday: "short",
                                    month: "short",
                                    day: "numeric",
                                    hour: "2-digit",
                                    minute: "2-digit",
                                  },
                                )}
                                {" · "}
                                {mtg.lead.phone}
                              </p>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              <span
                                className={`text-[9px] font-bold px-2 py-0.5 rounded-full border ${
                                  mtg.status === "CONFIRMED"
                                    ? "bg-green-500/10 border-green-500/20 text-green-400"
                                    : "bg-zinc-700/20 border-zinc-700/40 text-zinc-500"
                                }`}
                              >
                                {mtg.status}
                              </span>
                              {mtg.meetingLink && (
                                <a
                                  href={mtg.meetingLink}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-blue-400 hover:text-blue-300 transition-colors"
                                  title="Join Meeting"
                                >
                                  <ExternalLink className="h-3.5 w-3.5" />
                                </a>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Tab 2: AI Config */}
        {activeTab === "ai" && (
          <div className="space-y-6">
            <div className="bg-zinc-900/10 border border-zinc-900 rounded-xl p-5 space-y-4">
              <h2 className="text-xs font-bold uppercase tracking-wider text-zinc-300 border-b border-zinc-900 pb-2.5 flex items-center gap-2.5">
                <Bot className="h-4 w-4 text-zinc-450" />
                AI Agent Customizations
              </h2>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-400 mb-1">
                    AI Agent Display Name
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
                    className="w-full bg-zinc-950 border border-zinc-855 rounded-lg p-2.5 text-xs text-white focus:outline-none focus:border-zinc-550"
                  />
                  <p className="text-[9px] text-zinc-500 mt-1.5 leading-relaxed">
                    Name the AI assistant introduces itself with in chat.
                  </p>
                </div>
                <div>
                  <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-400 mb-1">
                    LLM Model Engine
                  </label>
                  <select
                    value={profileData.aiModel}
                    onChange={(e) =>
                      setProfileData({
                        ...profileData,
                        aiModel: e.target.value,
                      })
                    }
                    className="w-full bg-zinc-950 border border-zinc-855 rounded-lg p-2.5 text-xs text-white focus:outline-none focus:border-zinc-550"
                  >
                    <option value="llama-3.3-70b-versatile">
                      Llama 3.3 70B (Versatile, default)
                    </option>
                    <option value="llama-3.1-8b-instant">
                      Llama 3.1 8B (Fast response)
                    </option>
                    <option value="mixtral-8x7b-32768">
                      Mixtral 8x7B (Robust details)
                    </option>
                  </select>
                </div>
                <div className="md:col-span-2">
                  <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-400 mb-1">
                    Custom AI System Prompt
                  </label>
                  <textarea
                    rows={6}
                    value={profileData.aiSystemPrompt}
                    onChange={(e) =>
                      setProfileData({
                        ...profileData,
                        aiSystemPrompt: e.target.value,
                      })
                    }
                    placeholder="Enter custom directives, property lists, agent guidelines..."
                    className="w-full bg-zinc-950 border border-zinc-855 rounded-lg p-2.5 text-xs text-white focus:outline-none focus:border-zinc-550 font-mono leading-relaxed"
                  />
                  <p className="text-[9px] text-zinc-500 mt-1.5 leading-relaxed">
                    Overrides the default system instructions. Define custom
                    business logic, FAQs, or rules for the AI.
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Save button sticky at bottom */}
        {activeTab !== "team" && (
          <div className="mt-6 flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 bg-zinc-100 hover:bg-zinc-200 text-zinc-950 rounded-lg text-xs font-semibold disabled:opacity-50 transition-colors"
            >
              {saving ? "Saving..." : "Save Settings"}
            </button>
          </div>
        )}
      </form>

      {/* Tab 3: Team / Agents list */}
      {activeTab === "team" && (
        <div className="space-y-6">
          {/* Add Agent */}
          <div className="bg-zinc-900/10 border border-zinc-900 rounded-xl p-5 space-y-4">
            <h2 className="text-xs font-bold uppercase tracking-wider text-zinc-300 border-b border-zinc-900 pb-2.5 flex items-center gap-2.5">
              <Plus className="h-4 w-4 text-zinc-400" />
              Invite New Team Member
            </h2>

            {agentSuccess && (
              <div className="bg-zinc-950 border border-zinc-900 text-zinc-350 p-2.5 rounded-lg text-xs text-center font-medium">
                ✅ Agent added successfully!
              </div>
            )}

            {agentError && (
              <div className="bg-red-955/20 border border-red-900/30 text-red-400 p-2.5 rounded-lg text-xs text-center font-medium">
                ❌ Error: {agentError}
              </div>
            )}

            <form
              onSubmit={handleAddAgent}
              className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end"
            >
              <div>
                <label className="block text-[10px] text-zinc-450 mb-1">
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
                  className="w-full bg-zinc-950 border border-zinc-850 rounded-lg p-2 text-xs text-white focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[10px] text-zinc-450 mb-1">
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
                  className="w-full bg-zinc-950 border border-zinc-850 rounded-lg p-2 text-xs text-white focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[10px] text-zinc-450 mb-1">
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
                  className="w-full bg-zinc-950 border border-zinc-850 rounded-lg p-2 text-xs text-white focus:outline-none font-mono"
                />
              </div>
              <div className="sm:col-span-3 text-right">
                <button
                  type="submit"
                  disabled={addingAgent}
                  className="px-4 py-2 bg-zinc-100 hover:bg-zinc-200 text-zinc-950 rounded-lg text-xs font-semibold disabled:opacity-50 transition-colors"
                >
                  {addingAgent ? "Adding..." : "Add Agent"}
                </button>
              </div>
            </form>
          </div>

          {/* Active Agents list */}
          <div className="bg-zinc-900/10 border border-zinc-900 rounded-xl p-5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-355 mb-3.5 border-b border-zinc-900 pb-2.5">
              Active Workspace Members
            </h3>
            <div className="space-y-2">
              {client?.users?.map((u) => (
                <div
                  key={u.id}
                  className="flex justify-between items-center p-3 border border-zinc-900 rounded-lg bg-zinc-950/20"
                >
                  <div>
                    <h4 className="text-xs font-semibold text-white">
                      {u.name}
                    </h4>
                    <span className="text-[10px] text-zinc-500 mt-0.5 block">
                      {u.email}
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-[9px] font-semibold uppercase tracking-wide bg-zinc-900 border border-zinc-800 text-zinc-450 px-2 py-0.5 rounded">
                      {u.role.replace("_", " ")}
                    </span>
                    {u.role !== "CLIENT_ADMIN" ? (
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => handleEditAgentClick(u)}
                          className="p-1.5 rounded-lg border border-zinc-850 text-zinc-350 hover:text-white hover:bg-zinc-900 transition-colors"
                          title="Edit agent details"
                        >
                          <Edit2 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteAgent(u.id)}
                          className="p-1.5 rounded-lg border border-zinc-850 text-red-400 hover:text-red-300 hover:bg-zinc-900 transition-colors"
                          title="Remove agent"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleEditAgentClick(u)}
                        className="p-1.5 rounded-lg border border-zinc-850 text-zinc-350 hover:text-white hover:bg-zinc-900 transition-colors"
                        title="Edit details"
                      >
                        <Edit2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Edit Agent Modal */}
      {showEditAgentModal && (
        <div className="fixed inset-0 bg-zinc-950/80 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-zinc-900 border border-zinc-800 rounded-xl w-full max-w-md overflow-hidden shadow-xl animate-in fade-in zoom-in-95 duration-200">
            <div className="px-6 py-4 border-b border-zinc-800 flex justify-between items-center bg-zinc-950">
              <h2 className="text-xs font-bold uppercase tracking-wider text-white">
                Edit Agent Details
              </h2>
              <button
                type="button"
                onClick={() => setShowEditAgentModal(false)}
                className="text-zinc-400 hover:text-white"
              >
                ✕
              </button>
            </div>
            <form onSubmit={handleEditAgentSubmit} className="p-6 space-y-4">
              {editAgentError && (
                <div className="bg-red-955/20 border border-red-900/30 text-red-400 p-2.5 rounded-lg text-xs text-center font-medium">
                  {editAgentError}
                </div>
              )}
              <div>
                <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-400 mb-1">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  value={editAgentForm.name}
                  onChange={(e) =>
                    setEditAgentForm({ ...editAgentForm, name: e.target.value })
                  }
                  className="w-full bg-zinc-950 border border-zinc-850 rounded-lg p-2.5 text-xs focus:outline-none focus:border-zinc-550 text-white"
                />
              </div>
              <div>
                <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-400 mb-1">
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  value={editAgentForm.email}
                  onChange={(e) =>
                    setEditAgentForm({
                      ...editAgentForm,
                      email: e.target.value,
                    })
                  }
                  className="w-full bg-zinc-950 border border-zinc-850 rounded-lg p-2.5 text-xs focus:outline-none focus:border-zinc-550 text-white"
                />
              </div>
              <div>
                <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-400 mb-1">
                  New Password (leave blank to keep current)
                </label>
                <input
                  type="password"
                  value={editAgentForm.password}
                  onChange={(e) =>
                    setEditAgentForm({
                      ...editAgentForm,
                      password: e.target.value,
                    })
                  }
                  placeholder="••••••••"
                  className="w-full bg-zinc-950 border border-zinc-850 rounded-lg p-2.5 text-xs focus:outline-none focus:border-zinc-550 text-white font-mono"
                />
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="agent-active"
                  checked={editAgentForm.isActive}
                  onChange={(e) =>
                    setEditAgentForm({
                      ...editAgentForm,
                      isActive: e.target.checked,
                    })
                  }
                  className="rounded border-zinc-850 bg-zinc-950 text-white"
                />
                <label
                  htmlFor="agent-active"
                  className="text-[10px] font-semibold uppercase tracking-wider text-zinc-400"
                >
                  Account Active / Enabled
                </label>
              </div>

              <div className="flex justify-end gap-2.5 pt-4 border-t border-zinc-800">
                <button
                  type="button"
                  onClick={() => setShowEditAgentModal(false)}
                  className="px-3.5 py-2 border border-zinc-800 hover:bg-zinc-800 rounded-lg text-xs text-zinc-300 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={editingAgentSaving}
                  className="px-3.5 py-2 bg-zinc-100 hover:bg-zinc-200 text-zinc-950 rounded-lg text-xs font-semibold disabled:opacity-50 transition-colors"
                >
                  {editingAgentSaving ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
