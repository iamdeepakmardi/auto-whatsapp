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
  Copy,
  Check,
  Palette,
  Users,
  Save,
  CheckCircle2,
  AlertCircle,
  HardDrive,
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

  const [activeTab, setActiveTab] = useState<
    "integrations" | "ai" | "team" | "brand"
  >("integrations");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [saving, setSaving] = useState(false);
  const [copiedWebhook, setCopiedWebhook] = useState(false);
  const [copiedSecret, setCopiedSecret] = useState(false);

  // Client Data
  const [client, setClient] = useState<ClientInfo | null>(null);

  // Form inputs
  const [profileData, setProfileData] = useState({
    name: "",
    agentName: "",
    primaryColor: "#3b82f6",
    aiModel: "openai/gpt-oss-20b",
    aiSystemPrompt: "",
  });

  const [whatsappData, setWhatsappData] = useState({
    phoneNumberId: "",
    wabaId: "",
    displayPhone: "",
    greetingTemplate: "",
    accessToken: "", // Masked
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
          aiModel: data.client.aiModel || "openai/gpt-oss-20b",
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
              name: sync.columnMapping?.name?.toString() || "0",
              phone: sync.columnMapping?.phone?.toString() || "1",
              email: sync.columnMapping?.email?.toString() || "2",
              notes: sync.columnMapping?.notes?.toString() || "3",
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
    fetchSettings();
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchCalendar();
    fetchCalendarMeetings();

    // Check query param for tab
    const tabParam = searchParams?.get("tab");
    if (
      tabParam === "ai" ||
      tabParam === "team" ||
      tabParam === "brand" ||
      tabParam === "integrations"
    ) {
      setActiveTab(tabParam);
    }

    // Show success/error from OAuth redirect
    const calendarConnected = searchParams?.get("calendar_connected");
    const calendarError = searchParams?.get("calendar_error");
    if (calendarConnected) {
      setCalendarNotice({
        type: "success",
        msg: "Google Calendar connected successfully!",
      });
    } else if (calendarError) {
      setCalendarNotice({
        type: "error",
        msg: `Calendar connection failed: ${calendarError}`,
      });
    }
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
        "Disconnect Google Calendar? The AI will stop scheduling meetings automatically.",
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
        setTimeout(() => setSuccess(false), 5000);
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
        setTimeout(() => setAgentSuccess(false), 5000);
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

  const copyToClipboard = (text: string, type: "webhook" | "secret") => {
    navigator.clipboard.writeText(text);
    if (type === "webhook") {
      setCopiedWebhook(true);
      setTimeout(() => setCopiedWebhook(false), 2500);
    } else {
      setCopiedSecret(true);
      setTimeout(() => setCopiedSecret(false), 2500);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col justify-center items-center py-28 space-y-3">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-slate-300 dark:border-zinc-700 border-t-blue-500" />
        <span className="text-xs text-slate-500 dark:text-zinc-400">
          Loading settings...
        </span>
      </div>
    );
  }

  const webhookUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}/api/webhooks/whatsapp`
      : "/api/webhooks/whatsapp";

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white dark:bg-zinc-900/60 p-6 rounded-2xl border border-slate-200/90 dark:border-zinc-800/80 shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl md:text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              Workspace Configuration
            </h1>
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-400 border border-blue-200 dark:border-blue-800 uppercase">
              {client?.plan || "Starter"} Plan
            </span>
          </div>
          <p className="text-xs text-slate-500 dark:text-zinc-400 mt-1">
            Manage Meta WhatsApp credentials, AI instructions, Google Calendar,
            Sheets sync, and team members.
          </p>
        </div>

        {activeTab !== "team" && (
          <button
            onClick={handleSaveSettings}
            disabled={saving}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-semibold flex items-center gap-2 shadow-md shadow-blue-500/20 transition-all cursor-pointer shrink-0"
          >
            <Save className="h-3.5 w-3.5" />
            <span>{saving ? "Saving Changes..." : "Save Settings"}</span>
          </button>
        )}
      </div>

      {/* Plan & Storage Usage Card */}
      {client && (
        <div className="bg-white dark:bg-zinc-900/60 border border-slate-200/90 dark:border-zinc-800/80 rounded-2xl p-5 shadow-2xs">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 border border-blue-200 dark:border-blue-900/40">
                <HardDrive className="h-4 w-4" />
              </div>
              <div>
                <span className="text-xs font-bold text-slate-900 dark:text-white block">
                  Media & Vector Storage
                </span>
                <span className="text-[11px] text-slate-500 dark:text-zinc-400">
                  {client.storageUsedMB ?? 0} MB utilized of{" "}
                  {client.maxStorageMB !== null
                    ? `${client.maxStorageMB} MB allocated`
                    : "Unlimited"}
                </span>
              </div>
            </div>

            <div className="w-full sm:w-64 space-y-1">
              <div className="flex justify-between text-[10px] text-slate-500 dark:text-zinc-400 font-semibold">
                <span>Usage</span>
                <span>
                  {client.maxStorageMB
                    ? `${Math.round(
                        ((client.storageUsedMB ?? 0) / client.maxStorageMB) *
                          100,
                      )}%`
                    : "100%"}
                </span>
              </div>
              <div className="w-full bg-slate-100 dark:bg-zinc-800 h-2 rounded-full overflow-hidden">
                <div
                  className="bg-blue-600 h-full rounded-full transition-all duration-500"
                  style={{
                    width: `${Math.min(
                      100,
                      client.maxStorageMB
                        ? ((client.storageUsedMB ?? 0) / client.maxStorageMB) *
                            100
                        : 5,
                    )}%`,
                  }}
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Notifications */}
      {success && (
        <div className="bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900/50 text-emerald-800 dark:text-emerald-300 p-3.5 rounded-2xl text-xs font-semibold flex items-center gap-2 animate-in fade-in">
          <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
          <span>Workspace configuration saved successfully!</span>
        </div>
      )}

      {error && (
        <div className="bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-900/30 text-red-600 dark:text-red-400 p-3.5 rounded-2xl text-xs font-semibold flex items-center gap-2 animate-in fade-in">
          <AlertCircle className="h-4 w-4 text-red-500 shrink-0" />
          <span>Error: {error}</span>
        </div>
      )}

      {/* Tabs Navigation */}
      <div className="flex gap-2 border-b border-slate-200 dark:border-zinc-800 pb-1 overflow-x-auto">
        {[
          { id: "integrations", label: "Integrations & APIs", icon: Phone },
          { id: "ai", label: "AI Engine & Persona", icon: Bot },
          { id: "brand", label: "Brand & Workspace", icon: Palette },
          {
            id: "team",
            label: `Team (${client?.users?.length || 0} / ${client?.maxAgents || "∞"})`,
            icon: Users,
          },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() =>
              setActiveTab(tab.id as "integrations" | "ai" | "team" | "brand")
            }
            className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer whitespace-nowrap ${
              activeTab === tab.id
                ? "bg-slate-900 text-white dark:bg-zinc-800 dark:text-white shadow-xs"
                : "text-slate-500 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-200 hover:bg-slate-100 dark:hover:bg-zinc-900"
            }`}
          >
            <tab.icon className="h-4 w-4" />
            <span>{tab.label}</span>
          </button>
        ))}
      </div>

      {/* Form Content */}
      <form onSubmit={handleSaveSettings}>
        {/* Tab 1: Integrations */}
        {activeTab === "integrations" && (
          <div className="space-y-6">
            {/* WhatsApp Cloud API */}
            <div className="bg-white dark:bg-zinc-900/60 border border-slate-200/90 dark:border-zinc-800/80 rounded-2xl p-6 space-y-4 shadow-xs">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-zinc-800/80">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-900/40">
                    <Phone className="h-4 w-4" />
                  </div>
                  <div>
                    <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                      Meta WhatsApp Cloud API Configuration
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-zinc-400">
                      Connect your verified Meta developer account to send &
                      receive WhatsApp messages.
                    </p>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-zinc-400 mb-1">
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
                    className="w-full bg-slate-100/80 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl p-2.5 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-blue-500 font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-zinc-400 mb-1">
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
                    className="w-full bg-slate-100/80 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl p-2.5 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-blue-500 font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-zinc-400 mb-1">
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
                    className="w-full bg-slate-100/80 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl p-2.5 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-zinc-400 mb-1">
                    Meta Permanent Access Token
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
                    className="w-full bg-slate-100/80 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl p-2.5 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-blue-500 font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-zinc-400 mb-1">
                  Autonomous Greeting Template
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
                  placeholder="Hi {name}! Thanks for contacting us. How can I help you find your dream property today?"
                  className="w-full bg-slate-100/80 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl p-2.5 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-blue-500 resize-none"
                />
              </div>

              {/* Webhook Copy Box */}
              <div className="bg-slate-50 dark:bg-zinc-950 p-4 border border-slate-200 dark:border-zinc-800 rounded-xl space-y-3 font-mono text-xs">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="truncate">
                    <span className="text-slate-500 dark:text-zinc-500 block text-[10px] uppercase font-bold">
                      Webhook Callback URL
                    </span>
                    <span className="text-slate-800 dark:text-zinc-300 select-all truncate block">
                      {webhookUrl}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => copyToClipboard(webhookUrl, "webhook")}
                    className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-slate-700 dark:text-zinc-300 hover:bg-slate-100 text-[11px] font-semibold flex items-center gap-1 shrink-0 cursor-pointer"
                  >
                    {copiedWebhook ? (
                      <Check className="h-3 w-3 text-emerald-500" />
                    ) : (
                      <Copy className="h-3 w-3" />
                    )}
                    <span>{copiedWebhook ? "Copied!" : "Copy URL"}</span>
                  </button>
                </div>

                {client?.whatsAppConfig?.webhookSecret && (
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-2 border-t border-slate-200/60 dark:border-zinc-850">
                    <div>
                      <span className="text-slate-500 dark:text-zinc-500 block text-[10px] uppercase font-bold">
                        Webhook Verify Secret
                      </span>
                      <span className="text-slate-800 dark:text-zinc-300 select-all">
                        {client.whatsAppConfig.webhookSecret}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        copyToClipboard(
                          client?.whatsAppConfig?.webhookSecret || "",
                          "secret",
                        )
                      }
                      className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-slate-700 dark:text-zinc-300 hover:bg-slate-100 text-[11px] font-semibold flex items-center gap-1 shrink-0 cursor-pointer"
                    >
                      {copiedSecret ? (
                        <Check className="h-3 w-3 text-emerald-500" />
                      ) : (
                        <Copy className="h-3 w-3" />
                      )}
                      <span>{copiedSecret ? "Copied!" : "Copy Token"}</span>
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Google Sheets Sync */}
            <div className="bg-white dark:bg-zinc-900/60 border border-slate-200/90 dark:border-zinc-800/80 rounded-2xl p-6 space-y-4 shadow-xs">
              <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100 dark:border-zinc-800/80">
                <div className="p-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-900/40">
                  <Sheet className="h-4 w-4" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                    Google Sheets Real-time Lead Intake
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-zinc-400">
                    Automatically poll your Google Sheet to import newly added
                    buyer rows.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-zinc-400 mb-1">
                    Google Sheet ID
                  </label>
                  <input
                    type="text"
                    value={sheetData.sheetId}
                    onChange={(e) =>
                      setSheetData({ ...sheetData, sheetId: e.target.value })
                    }
                    placeholder="e.g. 1BxiMVs0XRA5nFMdKvBdBZjgm..."
                    className="w-full bg-slate-100/80 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl p-2.5 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-blue-500 font-mono"
                  />
                  <p className="text-[10px] text-slate-500 dark:text-zinc-400 mt-1">
                    Ensure link sharing is set to &quot;Anyone with the link can
                    view&quot;.
                  </p>
                </div>
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-zinc-400 mb-1">
                    Sheet Tab Name
                  </label>
                  <input
                    type="text"
                    value={sheetData.sheetName}
                    onChange={(e) =>
                      setSheetData({ ...sheetData, sheetName: e.target.value })
                    }
                    placeholder="e.g. Leads"
                    className="w-full bg-slate-100/80 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl p-2.5 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              {/* Column mapping configuration */}
              <div className="bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 p-4 rounded-xl space-y-3">
                <h4 className="text-[10px] font-bold text-slate-600 dark:text-zinc-400 uppercase tracking-wider border-b border-slate-200 dark:border-zinc-850 pb-2">
                  Column index mapping (0-indexed: Column A = 0, Column B = 1,
                  Column C = 2)
                </h4>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div>
                    <label className="block text-[10px] font-semibold text-slate-500 dark:text-zinc-400 mb-1">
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
                      className="w-full bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-lg p-2 text-xs text-slate-900 dark:text-white focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-semibold text-slate-500 dark:text-zinc-400 mb-1">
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
                      className="w-full bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-lg p-2 text-xs text-slate-900 dark:text-white focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-semibold text-slate-500 dark:text-zinc-400 mb-1">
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
                      className="w-full bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-lg p-2 text-xs text-slate-900 dark:text-white focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-semibold text-slate-500 dark:text-zinc-400 mb-1">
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
                      className="w-full bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-lg p-2 text-xs text-slate-900 dark:text-white focus:outline-none"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Google Calendar Integration */}
            <div className="bg-white dark:bg-zinc-900/60 border border-slate-200/90 dark:border-zinc-800/80 rounded-2xl p-6 space-y-4 shadow-xs">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-zinc-800/80">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 rounded-xl bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 border border-blue-200 dark:border-blue-900/40">
                    <Calendar className="h-4 w-4" />
                  </div>
                  <div>
                    <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                      Google Calendar — Autonomous Site Visit Scheduling
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-zinc-400">
                      Enable the AI assistant to check availability and book
                      calendar visits directly via WhatsApp.
                    </p>
                  </div>
                </div>

                {calendarStatus?.connected && (
                  <span className="text-[10px] font-bold bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-900/50 text-emerald-700 dark:text-emerald-400 px-2.5 py-1 rounded-full flex items-center gap-1">
                    <CheckCircle2 className="h-3 w-3 text-emerald-500" />
                    Connected
                  </span>
                )}
              </div>

              {calendarNotice && (
                <div
                  className={`p-3 rounded-xl text-xs font-semibold flex items-center justify-between gap-2 ${
                    calendarNotice.type === "success"
                      ? "bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900/50 text-emerald-800 dark:text-emerald-300"
                      : "bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-900/30 text-red-600 dark:text-red-400"
                  }`}
                >
                  <span>{calendarNotice.msg}</span>
                  <button type="button" onClick={() => setCalendarNotice(null)}>
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}

              {calendarStatus?.enabled && !calendarStatus?.connected && (
                <div className="space-y-3">
                  <p className="text-xs text-slate-600 dark:text-zinc-400 leading-relaxed">
                    Connect your Google Calendar to let the AI automatically
                    schedule site visits and consultations on your behalf when
                    leads express interest in meeting.
                  </p>
                  <button
                    type="button"
                    id="connect-google-calendar-btn"
                    onClick={handleConnectCalendar}
                    disabled={calendarConnecting}
                    className="flex items-center gap-2.5 px-4 py-2.5 bg-slate-900 dark:bg-white text-white dark:text-slate-900 rounded-xl text-xs font-bold hover:bg-slate-800 dark:hover:bg-slate-100 transition-colors disabled:opacity-50 cursor-pointer shadow-xs"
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
                    <span>
                      {calendarConnecting
                        ? "Connecting OAuth..."
                        : "Connect Google Calendar Account"}
                    </span>
                  </button>
                </div>
              )}

              {calendarStatus?.connected && calendarStatus?.config && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <p className="text-xs text-slate-800 dark:text-zinc-200 font-semibold">
                        Google Calendar
                      </p>
                      <p className="text-[10px] text-slate-500 dark:text-zinc-400">
                        Connected since{" "}
                        {new Date(
                          calendarStatus.config.createdAt,
                        ).toLocaleDateString()}{" "}
                        · Calendar ID: {calendarStatus.config.calendarId}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleDisconnectCalendar}
                      disabled={calendarDisconnecting}
                      className="flex items-center gap-1.5 px-3 py-1.5 border border-red-200 dark:border-red-900/50 text-red-600 dark:text-red-400 text-xs font-semibold rounded-xl hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" />
                      <span>
                        {calendarDisconnecting
                          ? "Disconnecting..."
                          : "Disconnect Calendar"}
                      </span>
                    </button>
                  </div>

                  {/* Calendar Settings */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-3 border-t border-slate-100 dark:border-zinc-800">
                    <div>
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-zinc-400 mb-1">
                        Meeting Title Prefix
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
                        className="w-full bg-slate-100/80 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl p-2.5 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-blue-500"
                        placeholder="Property Consultation"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-zinc-400 mb-1">
                        Consultation Duration
                      </label>
                      <select
                        value={calendarSettingsForm.meetingDuration}
                        onChange={(e) =>
                          setCalendarSettingsForm({
                            ...calendarSettingsForm,
                            meetingDuration: Number(e.target.value),
                          })
                        }
                        className="w-full bg-slate-100/80 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl p-2.5 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-blue-500"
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
                        type="button"
                        onClick={handleSaveCalendarSettings}
                        disabled={calendarSettingsSaving}
                        className="px-3.5 py-1.5 bg-slate-100 dark:bg-zinc-800 hover:bg-slate-200 dark:hover:bg-zinc-700 text-slate-800 dark:text-zinc-200 text-xs font-semibold rounded-xl transition-colors cursor-pointer"
                      >
                        {calendarSettingsSaving
                          ? "Saving..."
                          : "Save Calendar Preferences"}
                      </button>
                    </div>
                  </div>

                  {/* Scheduled Meetings list */}
                  {calendarMeetings.length > 0 && (
                    <div className="pt-3 border-t border-slate-100 dark:border-zinc-800 space-y-2">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-zinc-400">
                        Upcoming AI-Scheduled Appointments
                      </p>
                      <div className="space-y-2">
                        {calendarMeetings.map((mtg) => (
                          <div
                            key={mtg.id}
                            className="flex items-center justify-between bg-slate-50 dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded-xl p-3 gap-3 text-xs"
                          >
                            <div className="flex-1 min-w-0">
                              <p className="font-bold text-slate-900 dark:text-white truncate">
                                {mtg.lead.name}
                              </p>
                              <p className="text-[10px] text-slate-500 dark:text-zinc-400 font-mono mt-0.5">
                                {new Date(mtg.startTime).toLocaleString()} ·{" "}
                                {mtg.lead.phone}
                              </p>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-900/50">
                                {mtg.status}
                              </span>
                              {mtg.meetingLink && (
                                <a
                                  href={mtg.meetingLink}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1 font-semibold"
                                >
                                  <span>Link</span>
                                  <ExternalLink className="h-3 w-3" />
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
            <div className="bg-white dark:bg-zinc-900/60 border border-slate-200/90 dark:border-zinc-800/80 rounded-2xl p-6 space-y-5 shadow-xs">
              <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100 dark:border-zinc-800/80">
                <div className="p-2 rounded-xl bg-violet-50 dark:bg-violet-950/50 text-violet-600 dark:text-violet-400 border border-violet-200 dark:border-violet-900/40">
                  <Bot className="h-4 w-4" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                    AI Agent Engine & System Prompt
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-zinc-400">
                    Define how the autonomous AI assistant talks, introduces
                    itself, and handles property queries.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-zinc-400 mb-1">
                    AI Assistant Nickname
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
                    placeholder="e.g. Maya, Sarah, Alex"
                    className="w-full bg-slate-100/80 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl p-2.5 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-blue-500"
                  />
                  <p className="text-[10px] text-slate-500 dark:text-zinc-400 mt-1">
                    The name your AI assistant introduces itself with on
                    WhatsApp.
                  </p>
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-zinc-400 mb-1">
                    LLM Engine Model
                  </label>
                  <select
                    value={profileData.aiModel}
                    onChange={(e) =>
                      setProfileData({
                        ...profileData,
                        aiModel: e.target.value,
                      })
                    }
                    className="w-full bg-slate-100/80 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl p-2.5 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-blue-500"
                  >
                    <option value="openai/gpt-oss-20b">
                      GPT-OSS 20B (Ultra-Fast Response, Recommended)
                    </option>
                    <option value="openai/gpt-oss-120b">
                      GPT-OSS 120B (High Reasoning Depth)
                    </option>
                  </select>
                </div>
              </div>

              <div>
                <div className="flex justify-between items-center mb-1">
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-zinc-400">
                    Custom AI System Directives & Guardrails
                  </label>
                  <span className="text-[10px] text-slate-400 dark:text-zinc-500 font-mono">
                    Markdown supported
                  </span>
                </div>
                <textarea
                  rows={8}
                  value={profileData.aiSystemPrompt || ""}
                  onChange={(e) =>
                    setProfileData({
                      ...profileData,
                      aiSystemPrompt: e.target.value,
                    })
                  }
                  placeholder="You are a professional luxury real estate advisor in Bangalore. Always be polite, concise, and guide the buyer toward booking a site visit..."
                  className="w-full bg-slate-100/80 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl p-3 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-blue-500 font-mono leading-relaxed resize-none"
                />
                <p className="text-[10px] text-slate-500 dark:text-zinc-400 mt-1.5 leading-relaxed">
                  Provide custom instructions, tone of voice, disqualification
                  criteria, or project highlights.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Tab 3: Brand & Workspace Profile */}
        {activeTab === "brand" && (
          <div className="space-y-6">
            <div className="bg-white dark:bg-zinc-900/60 border border-slate-200/90 dark:border-zinc-800/80 rounded-2xl p-6 space-y-5 shadow-xs">
              <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100 dark:border-zinc-800/80">
                <div className="p-2 rounded-xl bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-900/40">
                  <Palette className="h-4 w-4" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                    Brand & Workspace Appearance
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-zinc-400">
                    Customize your workspace name and visual brand accent color.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-zinc-400 mb-1">
                    Workspace / Brokerage Name
                  </label>
                  <input
                    type="text"
                    required
                    value={profileData.name}
                    onChange={(e) =>
                      setProfileData({ ...profileData, name: e.target.value })
                    }
                    placeholder="e.g. Prestige Prime Realty"
                    className="w-full bg-slate-100/80 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl p-2.5 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-zinc-400 mb-1">
                    Brand Accent Color
                  </label>
                  <div className="flex items-center gap-3">
                    <input
                      type="color"
                      value={profileData.primaryColor}
                      onChange={(e) =>
                        setProfileData({
                          ...profileData,
                          primaryColor: e.target.value,
                        })
                      }
                      className="h-10 w-14 rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-100 dark:bg-zinc-900 p-1 cursor-pointer"
                    />
                    <input
                      type="text"
                      value={profileData.primaryColor}
                      onChange={(e) =>
                        setProfileData({
                          ...profileData,
                          primaryColor: e.target.value,
                        })
                      }
                      className="w-32 bg-slate-100/80 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl p-2.5 text-xs text-slate-900 dark:text-white font-mono uppercase"
                    />
                    <div
                      className="px-3 py-1.5 rounded-xl text-white text-xs font-bold shadow-xs"
                      style={{ backgroundColor: profileData.primaryColor }}
                    >
                      Brand Preview
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </form>

      {/* Tab 4: Team / Agents list */}
      {activeTab === "team" && (
        <div className="space-y-6">
          {/* Add Agent */}
          <div className="bg-white dark:bg-zinc-900/60 border border-slate-200/90 dark:border-zinc-800/80 rounded-2xl p-6 space-y-4 shadow-xs">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-zinc-800/80">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 border border-blue-200 dark:border-blue-900/40">
                  <Plus className="h-4 w-4" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                    Invite New Sales Agent
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-zinc-400">
                    Add human agents who can take over WhatsApp chats and manage
                    leads.
                  </p>
                </div>
              </div>
            </div>

            {agentSuccess && (
              <div className="bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900/50 text-emerald-800 dark:text-emerald-300 p-3 rounded-xl text-xs font-semibold">
                Team member added successfully!
              </div>
            )}

            {agentError && (
              <div className="bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-900/30 text-red-600 dark:text-red-400 p-3 rounded-xl text-xs font-semibold">
                Error: {agentError}
              </div>
            )}

            <form
              onSubmit={handleAddAgent}
              className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 items-end"
            >
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-zinc-400 mb-1">
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={newAgent.name}
                  onChange={(e) =>
                    setNewAgent({ ...newAgent, name: e.target.value })
                  }
                  placeholder="e.g. Priya Sharma"
                  className="w-full bg-slate-100/80 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl p-2.5 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-blue-500"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-zinc-400 mb-1">
                  Email Address *
                </label>
                <input
                  type="email"
                  required
                  value={newAgent.email}
                  onChange={(e) =>
                    setNewAgent({ ...newAgent, email: e.target.value })
                  }
                  placeholder="priya@company.com"
                  className="w-full bg-slate-100/80 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl p-2.5 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-blue-500"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-zinc-400 mb-1">
                  Temporary Password *
                </label>
                <input
                  type="password"
                  required
                  value={newAgent.password}
                  onChange={(e) =>
                    setNewAgent({ ...newAgent, password: e.target.value })
                  }
                  placeholder="••••••••"
                  className="w-full bg-slate-100/80 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl p-2.5 text-xs text-slate-900 dark:text-white focus:outline-none font-mono focus:border-blue-500"
                />
              </div>
              <div className="sm:col-span-3 text-right">
                <button
                  type="submit"
                  disabled={addingAgent}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-semibold disabled:opacity-50 transition-colors shadow-md shadow-blue-500/20 cursor-pointer"
                >
                  {addingAgent ? "Adding Member..." : "Add Team Member"}
                </button>
              </div>
            </form>
          </div>

          {/* Active Agents list */}
          <div className="bg-white dark:bg-zinc-900/60 border border-slate-200/90 dark:border-zinc-800/80 rounded-2xl p-6 shadow-xs">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-zinc-300 mb-4 pb-2 border-b border-slate-100 dark:border-zinc-800/80">
              Active Workspace Members ({client?.users?.length || 0})
            </h3>
            <div className="space-y-2.5">
              {client?.users?.map((u) => (
                <div
                  key={u.id}
                  className="flex justify-between items-center p-3.5 border border-slate-200 dark:border-zinc-800 rounded-xl bg-slate-50/50 dark:bg-zinc-950"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-slate-700 to-slate-900 text-white font-bold text-xs flex items-center justify-center shrink-0">
                      {u.name?.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <h4 className="text-xs font-bold text-slate-900 dark:text-white">
                        {u.name}
                      </h4>
                      <span className="text-[10px] text-slate-500 dark:text-zinc-400 block font-mono">
                        {u.email}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <span className="text-[9px] font-bold uppercase tracking-wide bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-900 text-blue-700 dark:text-blue-400 px-2 py-0.5 rounded-md">
                      {u.role.replace("_", " ")}
                    </span>
                    {u.role !== "CLIENT_ADMIN" ? (
                      <div className="flex gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleEditAgentClick(u)}
                          className="p-1.5 rounded-lg border border-slate-200 dark:border-zinc-800 text-slate-600 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors"
                          title="Edit agent details"
                        >
                          <Edit2 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteAgent(u.id)}
                          className="p-1.5 rounded-lg border border-red-200 dark:border-red-900/50 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors"
                          title="Remove agent"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleEditAgentClick(u)}
                        className="p-1.5 rounded-lg border border-slate-200 dark:border-zinc-800 text-slate-600 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors"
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
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#0c0c0e] border border-slate-200 dark:border-zinc-800 rounded-3xl w-full max-w-md overflow-hidden shadow-2xl animate-in fade-in zoom-in-95 duration-150">
            <div className="px-6 py-4 border-b border-slate-100 dark:border-zinc-800 flex justify-between items-center bg-slate-50/70 dark:bg-zinc-900/60">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white flex items-center gap-2">
                <Edit2 className="h-4 w-4 text-blue-500" />
                Edit Agent Member
              </h2>
              <button
                type="button"
                onClick={() => setShowEditAgentModal(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleEditAgentSubmit} className="p-6 space-y-4">
              {editAgentError && (
                <div className="bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-900/30 text-red-600 dark:text-red-400 p-3 rounded-xl text-xs text-center font-medium">
                  {editAgentError}
                </div>
              )}
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-zinc-400 mb-1">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  value={editAgentForm.name}
                  onChange={(e) =>
                    setEditAgentForm({ ...editAgentForm, name: e.target.value })
                  }
                  className="w-full bg-slate-100/80 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl p-2.5 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-blue-500"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-zinc-400 mb-1">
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
                  className="w-full bg-slate-100/80 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl p-2.5 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-blue-500"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-zinc-400 mb-1">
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
                  className="w-full bg-slate-100/80 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl p-2.5 text-xs text-slate-900 dark:text-white focus:outline-none focus:border-blue-500 font-mono"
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
                  className="rounded border-slate-300 dark:border-zinc-700 text-blue-600"
                />
                <label
                  htmlFor="agent-active"
                  className="text-xs font-semibold text-slate-700 dark:text-zinc-300"
                >
                  Account Active & Enabled
                </label>
              </div>

              <div className="flex justify-end gap-2.5 pt-4 border-t border-slate-100 dark:border-zinc-800">
                <button
                  type="button"
                  onClick={() => setShowEditAgentModal(false)}
                  className="px-4 py-2 border border-slate-200 dark:border-zinc-800 hover:bg-slate-100 dark:hover:bg-zinc-800 rounded-xl text-xs font-semibold text-slate-600 dark:text-zinc-400 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={editingAgentSaving}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-semibold disabled:opacity-50 transition-colors shadow-md shadow-blue-500/20"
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
