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
  Key,
  Lock,
  Sparkles,
  Eye,
  EyeOff,
} from "lucide-react";
import { SettingsPageSkeleton } from "@/components/Skeleton";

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
  pollIntervalMinutes: number;
  lastSyncedAt: string | null;
  columnMapping?: {
    nameIndex: number;
    phoneIndex: number;
    emailIndex?: number;
    notesIndex?: number;
  };
}

interface ClientData {
  id: string;
  name: string;
  slug: string;
  primaryColor: string;
  systemPrompt?: string;
  aiSystemPrompt?: string;
  agentName: string;
  model?: string;
  aiModel?: string;
  plan: string;
  storageUsedMB?: number;
  maxStorageMB?: number;
  whatsappConfig?: WhatsAppConfig | null;
  whatsAppConfig?: WhatsAppConfig | null;
  sheetSyncs?: SheetSync[];
  googleSheetSyncs?: SheetSync[];
}

interface Agent {
  id: string;
  name: string;
  email: string;
  role: string;
  phone?: string | null;
  createdAt: string;
}

interface CalendarStatus {
  enabled: boolean;
  connected: boolean;
  config?: {
    calendarId: string;
    slotDurationMinutes: number;
    bufferMinutes: number;
    createdAt: string;
  };
}

interface CalendarMeeting {
  id: string;
  lead: {
    name: string;
    phone: string;
  };
  startTime: string;
  endTime: string;
  summary: string;
  meetLink?: string | null;
  status: string;
}

export default function SettingsPage() {
  const params = useParams();
  const searchParams = useSearchParams();
  const clientSlug = params.clientSlug as string;

  const [activeTab, setActiveTab] = useState<
    "integrations" | "ai" | "team" | "brand" | "security"
  >("integrations");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [saving, setSaving] = useState(false);

  // Client Data
  const [client, setClient] = useState<ClientData | null>(null);

  // Form Fields
  const [phoneId, setPhoneId] = useState("");
  const [wabaId, setWabaId] = useState("");
  const [displayPhone, setDisplayPhone] = useState("");
  const [metaToken, setMetaToken] = useState("");
  const [greeting, setGreeting] = useState("");
  const [webhookSecret, setWebhookSecret] = useState("");
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [copiedSecret, setCopiedSecret] = useState(false);

  // AI Persona
  const [prompt, setPrompt] = useState("");
  const [agentName, setAgentName] = useState("");
  const [model, setModel] = useState("gpt-oss-120b");

  // Brand
  const [primaryColor, setPrimaryColor] = useState("#3b82f6");
  const [workspaceName, setWorkspaceName] = useState("");

  // Sheet Sync
  const [sheetId, setSheetId] = useState("");
  const [sheetName, setSheetName] = useState("Sheet1");
  const [pollInterval, setPollInterval] = useState(15);
  const [nameCol, setNameCol] = useState(0);
  const [phoneCol, setPhoneCol] = useState(1);
  const [emailCol, setEmailCol] = useState(2);
  const [notesCol, setNotesCol] = useState(3);

  // Agents
  const [agents, setAgents] = useState<Agent[]>([]);
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [newAgentName, setNewAgentName] = useState("");
  const [newAgentEmail, setNewAgentEmail] = useState("");
  const [newAgentPassword, setNewAgentPassword] = useState("");
  const [newAgentRole, setNewAgentRole] = useState("SALES_AGENT");
  const [newAgentPhone, setNewAgentPhone] = useState("");
  const [inviteSaving, setInviteSaving] = useState(false);
  const [inviteError, setInviteError] = useState<string | null>(null);

  // Edit Agent modal
  const [editingAgent, setEditingAgent] = useState<Agent | null>(null);
  const [showEditAgentModal, setShowEditAgentModal] = useState(false);
  const [editAgentName, setEditAgentName] = useState("");
  const [editAgentRole, setEditAgentRole] = useState("SALES_AGENT");
  const [editAgentPhone, setEditAgentPhone] = useState("");
  const [editAgentPassword, setEditAgentPassword] = useState("");
  const [editingAgentSaving, setEditingAgentSaving] = useState(false);
  const [editAgentError, setEditAgentError] = useState<string | null>(null);

  // Reset Agent Password Modal
  const [resetAgentModal, setResetAgentModal] = useState<Agent | null>(null);
  const [resetAgentPassword, setResetAgentPassword] = useState("");
  const [showResetAgentPassword, setShowResetAgentPassword] = useState(false);
  const [resetAgentSaving, setResetAgentSaving] = useState(false);
  const [resetAgentError, setResetAgentError] = useState<string | null>(null);
  const [resetAgentSuccess, setResetAgentSuccess] = useState<string | null>(null);
  const [copiedAgentPassword, setCopiedAgentPassword] = useState(false);

  // Self-Service Change Password State
  const [currentPassword, setCurrentPassword] = useState("");
  const [newSelfPassword, setNewSelfPassword] = useState("");
  const [confirmSelfPassword, setConfirmSelfPassword] = useState("");
  const [showSelfCurrentPassword, setShowSelfCurrentPassword] = useState(false);
  const [showSelfNewPassword, setShowSelfNewPassword] = useState(false);
  const [selfPasswordSaving, setSelfPasswordSaving] = useState(false);
  const [selfPasswordError, setSelfPasswordError] = useState<string | null>(null);
  const [selfPasswordSuccess, setSelfPasswordSuccess] = useState<string | null>(null);

  const generateAgentPassword = () => {
    const chars = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789!@#$%&*";
    let pwd = "";
    for (let i = 0; i < 12; i++) {
      pwd += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    setResetAgentPassword(pwd);
    setShowResetAgentPassword(true);
  };

  const handleCopyAgentPassword = () => {
    if (!resetAgentPassword) return;
    navigator.clipboard.writeText(resetAgentPassword);
    setCopiedAgentPassword(true);
    setTimeout(() => setCopiedAgentPassword(false), 2000);
  };

  // Calendar state
  const [calendarStatus, setCalendarStatus] = useState<CalendarStatus | null>(
    null,
  );
  const [calendarMeetings, setCalendarMeetings] = useState<CalendarMeeting[]>(
    [],
  );
  const [calendarConnecting, setCalendarConnecting] = useState(false);
  const [calendarDisconnecting, setCalendarDisconnecting] = useState(false);
  const [calendarSlotDuration, setCalendarSlotDuration] = useState(30);
  const [calendarBufferMinutes, setCalendarBufferMinutes] = useState(15);
  const [calendarSettingsSaving, setCalendarSettingsSaving] = useState(false);
  const [calendarNotice, setCalendarNotice] = useState<{
    type: "success" | "error";
    msg: string;
  } | null>(null);

  const fetchSettings = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/clients/${clientSlug}/settings`);
      const data = await res.json();
      if (res.ok) {
        setClient(data.client);
        setPrompt(data.client.aiSystemPrompt || data.client.systemPrompt || "");
        setAgentName(data.client.agentName || "Priya");
        setModel(data.client.aiModel || data.client.model || "gpt-oss-120b");
        setPrimaryColor(data.client.primaryColor || "#3b82f6");
        setWorkspaceName(data.client.name || "");

        const wa = data.client.whatsAppConfig || data.client.whatsappConfig;
        if (wa) {
          setPhoneId(wa.phoneNumberId || "");
          setWabaId(wa.wabaId || "");
          setDisplayPhone(wa.displayPhone || "");
          setGreeting(wa.greetingTemplate || "");
          setWebhookSecret(wa.webhookSecret || "");
        }

        const sheets = data.client.googleSheetSyncs || data.client.sheetSyncs;
        if (sheets && sheets.length > 0) {
          const s = sheets[0];
          setSheetId(s.sheetId);
          setSheetName(s.sheetName);
          setPollInterval(s.pollIntervalMinutes);
          if (s.columnMapping) {
            setNameCol(s.columnMapping.nameIndex ?? s.columnMapping.name ?? 0);
            setPhoneCol(s.columnMapping.phoneIndex ?? s.columnMapping.phone ?? 1);
            setEmailCol(s.columnMapping.emailIndex ?? s.columnMapping.email ?? 2);
            setNotesCol(s.columnMapping.notesIndex ?? s.columnMapping.notes ?? 3);
          }
        }

        if (data.agents) {
          setAgents(data.agents);
        }
      } else {
        setError(data.error || "Failed to fetch workspace settings.");
      }
    } catch {
      setError("Network error fetching workspace settings.");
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
          setCalendarSlotDuration(data.config.slotDurationMinutes || 30);
          setCalendarBufferMinutes(data.config.bufferMinutes || 15);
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
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchSettings();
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
          msg: data.error || "Failed to start Google OAuth flow",
        });
        setCalendarConnecting(false);
      }
    } catch {
      setCalendarNotice({
        type: "error",
        msg: "Network error starting Calendar connect.",
      });
      setCalendarConnecting(false);
    }
  };

  const handleDisconnectCalendar = async () => {
    if (!confirm("Are you sure you want to disconnect Google Calendar?")) return;

    const prevCalStatus = calendarStatus;
    // Optimistically disconnect
    setCalendarStatus({ connected: false, enabled: false });
    setCalendarNotice({
      type: "success",
      msg: "Google Calendar disconnected.",
    });
    setCalendarDisconnecting(true);

    try {
      const res = await fetch(`/api/clients/${clientSlug}/calendar`, {
        method: "DELETE",
      });
      if (!res.ok) {
        setCalendarStatus(prevCalStatus);
        const data = await res.json().catch(() => null);
        setCalendarNotice({
          type: "error",
          msg: data?.error || "Failed to disconnect.",
        });
      }
    } catch {
      setCalendarStatus(prevCalStatus);
      setCalendarNotice({
        type: "error",
        msg: "Network error disconnecting Calendar.",
      });
    } finally {
      setCalendarDisconnecting(false);
    }
  };

  const handleSaveCalendarSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setCalendarSettingsSaving(true);
    try {
      const res = await fetch(`/api/clients/${clientSlug}/calendar/settings`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slotDurationMinutes: calendarSlotDuration,
          bufferMinutes: calendarBufferMinutes,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setCalendarNotice({
          type: "success",
          msg: "Calendar scheduling preferences updated.",
        });
        fetchCalendar();
      } else {
        setCalendarNotice({
          type: "error",
          msg: data.error || "Failed to save preferences.",
        });
      }
    } catch {
      setCalendarNotice({
        type: "error",
        msg: "Network error saving settings.",
      });
    } finally {
      setCalendarSettingsSaving(false);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setSuccess(false);
    try {
      const waPayload = {
        phoneNumberId: phoneId,
        wabaId,
        displayPhone,
        accessToken: metaToken || undefined,
        greetingTemplate: greeting,
        webhookSecret: webhookSecret || undefined,
      };

      const payload: Record<string, unknown> = {
        name: workspaceName,
        systemPrompt: prompt,
        aiSystemPrompt: prompt,
        agentName,
        model,
        aiModel: model,
        primaryColor,
        whatsAppConfig: waPayload,
        whatsappConfig: waPayload,
      };

      if (sheetId) {
        payload.sheetSync = {
          sheetId,
          sheetName,
          pollIntervalMinutes: pollInterval,
          columnMapping: {
            nameIndex: Number(nameCol),
            phoneIndex: Number(phoneCol),
            emailIndex: Number(emailCol),
            notesIndex: Number(notesCol),
          },
        };
      }

      const res = await fetch(`/api/clients/${clientSlug}/settings`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (res.ok) {
        setSuccess(true);
        setTimeout(() => setSuccess(false), 5000);
      } else {
        setError(data.error || "Failed to update workspace settings.");
      }
    } catch {
      setError("Network error. Failed to save changes.");
    } finally {
      setSaving(false);
    }
  };

  const handleInviteAgent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAgentName.trim() || !newAgentEmail.trim()) return;

    const prevAgents = agents;
    const optimisticId = `opt-agent-${Date.now()}`;

    const optimisticAgent: Agent = {
      id: optimisticId,
      name: newAgentName.trim(),
      email: newAgentEmail.trim(),
      role: newAgentRole,
      phone: newAgentPhone.trim() || null,
      createdAt: new Date().toISOString(),
    };

    // Optimistically update agents list and close modal
    setAgents((prev) => [optimisticAgent, ...prev]);
    setShowInviteModal(false);
    setNewAgentName("");
    setNewAgentEmail("");
    setNewAgentPassword("");
    setNewAgentPhone("");
    setInviteSaving(true);
    setInviteError(null);

    try {
      const res = await fetch(`/api/clients/${clientSlug}/agents`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: optimisticAgent.name,
          email: optimisticAgent.email,
          password: newAgentPassword,
          role: optimisticAgent.role,
          phone: optimisticAgent.phone || undefined,
        }),
      });

      const data = await res.json().catch(() => null);
      if (res.ok && data?.agent) {
        setAgents((prev) =>
          prev.map((a) => (a.id === optimisticId ? { ...a, ...data.agent } : a)),
        );
      } else {
        // Rollback
        setAgents(prevAgents);
        alert(data?.error || "Failed to invite agent. Reverting.");
      }
    } catch {
      setAgents(prevAgents);
      alert("Network error inviting agent. Reverting.");
    } finally {
      setInviteSaving(false);
    }
  };

  const handleOpenEditAgent = (agent: Agent) => {
    setEditingAgent(agent);
    setEditAgentName(agent.name);
    setEditAgentRole(agent.role);
    setEditAgentPhone(agent.phone || "");
    setEditAgentPassword("");
    setEditAgentError(null);
    setShowEditAgentModal(true);
  };

  const handleSaveEditAgent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingAgent) return;

    const prevAgents = agents;
    const targetAgentId = editingAgent.id;
    const updatedFields: {
      name: string;
      role: string;
      phone: string | null;
      password?: string;
    } = {
      name: editAgentName.trim(),
      role: editAgentRole,
      phone: editAgentPhone.trim() || null,
    };

    if (editAgentPassword.trim()) {
      updatedFields.password = editAgentPassword.trim();
    }

    // Optimistically update
    setAgents((prev) =>
      prev.map((a) => (a.id === targetAgentId ? { ...a, ...updatedFields } : a)),
    );
    setShowEditAgentModal(false);
    setEditingAgentSaving(true);
    setEditAgentError(null);

    try {
      const res = await fetch(
        `/api/clients/${clientSlug}/agents/${targetAgentId}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(updatedFields),
        },
      );

      const data = await res.json().catch(() => null);
      if (!res.ok) {
        // Rollback
        setAgents(prevAgents);
        alert(data?.error || "Failed to update agent. Reverting.");
      }
    } catch {
      setAgents(prevAgents);
      alert("Network error updating agent. Reverting.");
    } finally {
      setEditingAgentSaving(false);
    }
  };

  const handleResetAgentPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetAgentModal || !resetAgentPassword) return;
    setResetAgentSaving(true);
    setResetAgentError(null);
    setResetAgentSuccess(null);

    try {
      const res = await fetch(
        `/api/clients/${clientSlug}/agents/${resetAgentModal.id}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ password: resetAgentPassword }),
        },
      );
      const data = await res.json().catch(() => null);
      if (res.ok) {
        setResetAgentSuccess(
          `Password for ${resetAgentModal.name} (${resetAgentModal.email}) updated successfully!`,
        );
        setTimeout(() => {
          setResetAgentModal(null);
          setResetAgentPassword("");
          setResetAgentSuccess(null);
        }, 2000);
      } else {
        setResetAgentError(data?.error || "Failed to reset agent password");
      }
    } catch {
      setResetAgentError("Network error while resetting password");
    } finally {
      setResetAgentSaving(false);
    }
  };

  const handleChangeSelfPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentPassword || !newSelfPassword) return;
    if (newSelfPassword !== confirmSelfPassword) {
      setSelfPasswordError("New password and confirm password do not match");
      return;
    }
    if (newSelfPassword.length < 6) {
      setSelfPasswordError("New password must be at least 6 characters long");
      return;
    }
    setSelfPasswordSaving(true);
    setSelfPasswordError(null);
    setSelfPasswordSuccess(null);

    try {
      const res = await fetch("/api/user/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currentPassword,
          newPassword: newSelfPassword,
        }),
      });
      const data = await res.json().catch(() => null);
      if (res.ok) {
        setSelfPasswordSuccess("Your password has been changed successfully.");
        setCurrentPassword("");
        setNewSelfPassword("");
        setConfirmSelfPassword("");
      } else {
        setSelfPasswordError(data?.error || "Failed to change password");
      }
    } catch {
      setSelfPasswordError("Network error while changing password");
    } finally {
      setSelfPasswordSaving(false);
    }
  };

  const handleDeleteAgent = async (id: string) => {
    if (!confirm("Are you sure you want to remove this agent from the team?"))
      return;

    const prevAgents = agents;

    // Optimistically remove
    setAgents((prev) => prev.filter((a) => a.id !== id));

    try {
      const res = await fetch(`/api/clients/${clientSlug}/agents/${id}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        setAgents(prevAgents);
        const data = await res.json().catch(() => null);
        alert(data?.error || "Failed to delete agent. Restoring.");
      }
    } catch {
      setAgents(prevAgents);
      alert("Network error deleting agent. Restoring.");
    }
  };


  const webhookCallbackUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}/api/webhooks/whatsapp`
      : "https://your-domain.com/api/webhooks/whatsapp";

  if (loading) {
    return <SettingsPageSkeleton />;
  }

  const tabs = [
    {
      id: "integrations",
      label: "Integrations & APIs",
      icon: Phone,
      desc: "WhatsApp & Google tools",
    },
    {
      id: "ai",
      label: "AI Engine & Persona",
      icon: Bot,
      desc: "Prompt & LLM directives",
    },
    {
      id: "brand",
      label: "Brand & Workspace",
      icon: Palette,
      desc: "Colors & brokerage profile",
    },
    {
      id: "team",
      label: `Team (${agents.length})`,
      icon: Users,
      desc: "Sales reps & takeover access",
    },
    {
      id: "security",
      label: "Security & Password",
      icon: Lock,
      desc: "Personal credentials & auth",
    },
  ];

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Top Header Card */}
      <div className="bg-white border border-slate-200/90 rounded-2xl p-6 sm:p-7 shadow-xs flex flex-col md:flex-row justify-between items-start md:items-center gap-5">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
              Workspace Configuration
            </h1>
            <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-blue-50 text-blue-600 border border-blue-200">
              {client?.plan || "PRO PLAN"}
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Manage Meta WhatsApp credentials, AI instructions, Google Calendar, Sheets sync, and team members.
          </p>
        </div>

        <button
          onClick={handleSaveSettings}
          disabled={saving}
          className="px-5 py-2.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-semibold flex items-center gap-2 shadow-sm shadow-blue-500/20 transition-all cursor-pointer shrink-0 disabled:opacity-50"
        >
          <Save className="h-4 w-4" />
          <span>{saving ? "Saving Changes..." : "Save Settings"}</span>
        </button>
      </div>

      {/* Storage allocation status */}
      {client && (
        <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-blue-50 text-blue-600 border border-blue-200 flex items-center justify-center shrink-0">
              <HardDrive className="h-4 w-4" />
            </div>
            <div>
              <div className="text-xs font-bold text-slate-900">
                Media & Vector Storage
              </div>
              <div className="text-[10px] text-slate-500">
                {(client.storageUsedMB ?? 0).toFixed(2)} MB utilized of{" "}
                {client.maxStorageMB ?? 100} MB allocated
              </div>
            </div>
          </div>
          <div className="w-full sm:w-48 space-y-1">
            <div className="flex justify-between text-[10px] text-slate-400 font-mono">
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
            <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-blue-600 rounded-full"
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
      )}

      {/* Global Alerts */}
      {success && (
        <div className="p-3.5 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
          <span>Workspace configuration saved successfully.</span>
        </div>
      )}
      {error && (
        <div className="p-3.5 bg-red-50 border border-red-200 text-red-800 rounded-xl text-xs flex items-center gap-2">
          <AlertCircle className="h-4 w-4 text-red-600 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Tabs Navigation */}
      <div className="flex bg-slate-100 p-1 rounded-xl gap-1 overflow-x-auto">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() =>
              setActiveTab(tab.id as "integrations" | "ai" | "team" | "brand")
            }
            className={`px-4 py-2.5 rounded-lg text-xs font-bold transition-all flex items-center gap-2 cursor-pointer whitespace-nowrap ${
              activeTab === tab.id
                ? "bg-white text-slate-900 shadow-xs"
                : "text-slate-500 hover:text-slate-900"
            }`}
          >
            <tab.icon className="h-3.5 w-3.5 text-blue-600" />
            <span>{tab.label}</span>
          </button>
        ))}
      </div>

      {/* ========================================================================= */}
      {/* TAB 1: INTEGRATIONS & APIS                                               */}
      {/* ========================================================================= */}
      {activeTab === "integrations" && (
        <div className="space-y-6">
          {/* 1. WhatsApp Messaging Configuration Card (Kapso & Meta) */}
          <div className="bg-white border border-slate-200/90 rounded-2xl p-6 shadow-xs space-y-5">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 border border-emerald-200 flex items-center justify-center">
                  <Phone className="h-5 w-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-sm font-bold text-slate-900">
                      WhatsApp Messaging Configuration
                    </h2>
                    <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-100 text-emerald-800 border border-emerald-200">
                      Kapso & Meta Compatible
                    </span>
                  </div>
                  <p className="text-xs text-slate-500">
                    Connect via <strong>Kapso (Recommended — no developer review hurdles)</strong> or Meta WhatsApp Cloud API.
                  </p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Phone Number ID
                </label>
                <input
                  type="text"
                  placeholder="e.g. Kapso Phone ID or Meta Phone Number ID"
                  value={phoneId}
                  onChange={(e) => setPhoneId(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-blue-500 font-mono"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  WhatsApp Business Account ID (WABA)
                </label>
                <input
                  type="text"
                  placeholder="e.g. Kapso WABA ID or Meta WABA ID"
                  value={wabaId}
                  onChange={(e) => setWabaId(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-blue-500 font-mono"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Display Phone Number
                </label>
                <input
                  type="text"
                  placeholder="e.g. +91 9876543210"
                  value={displayPhone}
                  onChange={(e) => setDisplayPhone(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-blue-500 font-mono"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  API Key / Access Token
                </label>
                <input
                  type="password"
                  placeholder="Paste Kapso Project API Key (or Meta Permanent Token)"
                  value={metaToken}
                  onChange={(e) => setMetaToken(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-blue-500 font-mono"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Autonomous Greeting Template
              </label>
              <textarea
                rows={2}
                placeholder="Hi {name}! Thanks for your interest in {clientName}. Priya here. How can I help you today?"
                value={greeting}
                onChange={(e) => setGreeting(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-blue-500 leading-relaxed resize-none"
              />
            </div>

            {/* Webhook Endpoint Box */}
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
              <div>
                <h3 className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                  Webhook Settings (Kapso & Meta)
                </h3>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  In Kapso, create a Webhook for your Phone Number with <strong>Kind: &quot;meta&quot; (Raw)</strong> or standard Kapso format, and paste these values:
                </p>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2 p-2 rounded-lg bg-white border border-slate-200">
                  <div className="min-w-0 flex-1">
                    <span className="text-[9px] font-bold text-slate-400 uppercase block">
                      Webhook Callback URL
                    </span>
                    <span className="text-xs text-slate-800 font-mono truncate block">
                      {webhookCallbackUrl}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(webhookCallbackUrl);
                      setCopiedUrl(true);
                      setTimeout(() => setCopiedUrl(false), 2000);
                    }}
                    className="px-2.5 py-1 text-[11px] font-semibold border border-slate-200 bg-white hover:bg-slate-50 rounded-md flex items-center gap-1 cursor-pointer shrink-0 text-slate-700"
                  >
                    {copiedUrl ? (
                      <Check className="h-3 w-3 text-emerald-600" />
                    ) : (
                      <Copy className="h-3 w-3" />
                    )}
                    <span>{copiedUrl ? "Copied" : "Copy URL"}</span>
                  </button>
                </div>

                <div className="flex items-center justify-between gap-2 p-2 rounded-lg bg-white border border-slate-200">
                  <div className="min-w-0 flex-1">
                    <span className="text-[9px] font-bold text-slate-400 uppercase block">
                      Webhook Verify Secret
                    </span>
                    <span className="text-xs text-slate-800 font-mono truncate block">
                      {webhookSecret || "mywebhooksecret"}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(
                        webhookSecret || "mywebhooksecret",
                      );
                      setCopiedSecret(true);
                      setTimeout(() => setCopiedSecret(false), 2000);
                    }}
                    className="px-2.5 py-1 text-[11px] font-semibold border border-slate-200 bg-white hover:bg-slate-50 rounded-md flex items-center gap-1 cursor-pointer shrink-0 text-slate-700"
                  >
                    {copiedSecret ? (
                      <Check className="h-3 w-3 text-emerald-600" />
                    ) : (
                      <Copy className="h-3 w-3" />
                    )}
                    <span>{copiedSecret ? "Copied" : "Copy Token"}</span>
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* 2. Google Sheets Real-time Intake Card */}
          <div className="bg-white border border-slate-200/90 rounded-2xl p-6 shadow-xs space-y-5">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 border border-emerald-200 flex items-center justify-center">
                  <Sheet className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-slate-900">
                    Google Sheets Real-time Lead Intake
                  </h2>
                  <p className="text-xs text-slate-500">
                    Automatically poll your Google Sheet to import newly added buyer rows.
                  </p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Google Spreadsheet ID / URL
                </label>
                <input
                  type="text"
                  placeholder="e.g. 1BxiMVs0XRm4Z68s-74t-K5g_rGqZ_..."
                  value={sheetId}
                  onChange={(e) => setSheetId(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-blue-500 font-mono"
                />
                <p className="text-[10px] text-slate-400 mt-1">
                  Ensure link sharing is set to &quot;Anyone with the link can view&quot;.
                </p>
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Sheet Tab Name
                </label>
                <input
                  type="text"
                  placeholder="e.g. Sheet1 or Leads"
                  value={sheetName}
                  onChange={(e) => setSheetName(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-blue-500"
                />
              </div>
            </div>

            {/* Column mapping configuration */}
            <div className="bg-slate-50 border border-slate-200 p-4 rounded-xl space-y-3">
              <h3 className="text-[10px] font-bold text-slate-500 uppercase tracking-wider border-b border-slate-200 pb-2">
                Column index mapping (0-indexed: Column A = 0, Column B = 1, Column C = 2)
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-[10px] font-bold text-slate-700 mb-1">
                    Name Column
                  </label>
                  <input
                    type="number"
                    value={nameCol}
                    onChange={(e) => setNameCol(Number(e.target.value))}
                    className="w-full bg-white border border-slate-200 rounded-lg p-2 text-xs text-slate-900 text-center font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-700 mb-1">
                    Phone Column
                  </label>
                  <input
                    type="number"
                    value={phoneCol}
                    onChange={(e) => setPhoneCol(Number(e.target.value))}
                    className="w-full bg-white border border-slate-200 rounded-lg p-2 text-xs text-slate-900 text-center font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-700 mb-1">
                    Email Column
                  </label>
                  <input
                    type="number"
                    value={emailCol}
                    onChange={(e) => setEmailCol(Number(e.target.value))}
                    className="w-full bg-white border border-slate-200 rounded-lg p-2 text-xs text-slate-900 text-center font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-700 mb-1">
                    Notes Column
                  </label>
                  <input
                    type="number"
                    value={notesCol}
                    onChange={(e) => setNotesCol(Number(e.target.value))}
                    className="w-full bg-white border border-slate-200 rounded-lg p-2 text-xs text-slate-900 text-center font-mono"
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Background Poll Interval (Minutes)
              </label>
              <select
                value={pollInterval}
                onChange={(e) => setPollInterval(Number(e.target.value))}
                className="w-full sm:w-64 bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-blue-500 cursor-pointer"
              >
                <option value={5}>Every 5 minutes</option>
                <option value={15}>Every 15 minutes (Recommended)</option>
                <option value={30}>Every 30 minutes</option>
                <option value={60}>Every hour</option>
              </select>
            </div>
          </div>

          {/* 3. Google Calendar Scheduling Card */}
          <div className="bg-white border border-slate-200/90 rounded-2xl p-6 shadow-xs space-y-5">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 border border-blue-200 flex items-center justify-center">
                  <Calendar className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-slate-900">
                    Google Calendar — Autonomous Site Visit Scheduling
                  </h2>
                  <p className="text-xs text-slate-500">
                    Enable the AI assistant to check availability and book calendar visits directly via WhatsApp.
                  </p>
                </div>
              </div>

              {calendarStatus?.connected && (
                <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">
                  CONNECTED
                </span>
              )}
            </div>

            {/* Calendar notice feedback */}
            {calendarNotice && (
              <div
                className={`p-3 rounded-xl text-xs flex items-center gap-2 ${
                  calendarNotice.type === "success"
                    ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                    : "bg-red-50 text-red-800 border border-red-200"
                }`}
              >
                {calendarNotice.type === "success" ? (
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                ) : (
                  <AlertCircle className="h-4 w-4 text-red-600 shrink-0" />
                )}
                <span>{calendarNotice.msg}</span>
              </div>
            )}

            {/* Calendar OAuth connection action */}
            {!calendarStatus?.connected ? (
              <div className="space-y-3">
                <p className="text-xs text-slate-600 leading-relaxed">
                  Connect your Google Calendar to let the AI automatically schedule site visits and consultations on your behalf when leads express interest in meeting.
                </p>
                <button
                  type="button"
                  onClick={handleConnectCalendar}
                  disabled={calendarConnecting}
                  className="inline-flex items-center gap-2 px-4 py-2.5 bg-white border border-slate-200 hover:bg-slate-50 text-slate-900 text-xs font-semibold rounded-xl transition-all shadow-xs cursor-pointer disabled:opacity-50"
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
                      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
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
            ) : (
              <div className="space-y-4">
                <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between">
                  <div>
                    <p className="text-xs font-bold text-slate-900">
                      Google Calendar Connected
                    </p>
                    <p className="text-[10px] text-slate-500">
                      Connected since{" "}
                      {new Date(
                        calendarStatus.config?.createdAt || "",
                      ).toLocaleDateString()}{" "}
                      · Calendar ID: {calendarStatus.config?.calendarId}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleDisconnectCalendar}
                    disabled={calendarDisconnecting}
                    className="flex items-center gap-1.5 px-3 py-1.5 border border-red-200 text-red-600 text-xs font-semibold rounded-xl hover:bg-red-50 transition-colors cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                    <span>
                      {calendarDisconnecting
                        ? "Disconnecting..."
                        : "Disconnect"}
                    </span>
                  </button>
                </div>

                {/* Slot duration controls */}
                <form
                  onSubmit={handleSaveCalendarSettings}
                  className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end"
                >
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      Meeting Slot Length
                    </label>
                    <select
                      value={calendarSlotDuration}
                      onChange={(e) =>
                        setCalendarSlotDuration(Number(e.target.value))
                      }
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2 text-xs text-slate-900 cursor-pointer"
                    >
                      <option value={15}>15 Minutes</option>
                      <option value={30}>30 Minutes</option>
                      <option value={45}>45 Minutes</option>
                      <option value={60}>60 Minutes</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      Buffer Between Bookings
                    </label>
                    <select
                      value={calendarBufferMinutes}
                      onChange={(e) =>
                        setCalendarBufferMinutes(Number(e.target.value))
                      }
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2 text-xs text-slate-900 cursor-pointer"
                    >
                      <option value={0}>0 Minutes (Back-to-back)</option>
                      <option value={15}>15 Minutes</option>
                      <option value={30}>30 Minutes</option>
                    </select>
                  </div>

                  <div>
                    <button
                      type="submit"
                      disabled={calendarSettingsSaving}
                      className="w-full py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold rounded-xl transition-colors cursor-pointer border border-slate-200"
                    >
                      {calendarSettingsSaving
                        ? "Saving..."
                        : "Save Preferences"}
                    </button>
                  </div>
                </form>

                {/* Upcoming scheduled visits preview */}
                {calendarMeetings.length > 0 && (
                  <div className="space-y-2 pt-2 border-t border-slate-100">
                    <h4 className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                      Recently Scheduled Site Visits
                    </h4>
                    <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden bg-white">
                      {calendarMeetings.map((mtg) => (
                        <div
                          key={mtg.id}
                          className="p-3 flex items-center justify-between gap-3 text-xs"
                        >
                          <div>
                            <p className="font-bold text-slate-900">
                              {mtg.summary || "Property Site Visit"} —{" "}
                              {mtg.lead.name}
                            </p>
                            <p className="text-[10px] text-slate-500 font-mono mt-0.5">
                              {new Date(mtg.startTime).toLocaleString()} ·{" "}
                              {mtg.lead.phone}
                            </p>
                          </div>
                          {mtg.meetLink && (
                            <a
                              href={mtg.meetLink}
                              target="_blank"
                              rel="noreferrer"
                              className="text-xs text-blue-600 hover:underline flex items-center gap-1 font-semibold"
                            >
                              <span>Join Meet</span>
                              <ExternalLink className="h-3 w-3" />
                            </a>
                          )}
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

      {/* ========================================================================= */}
      {/* TAB 2: AI ENGINE & PERSONA                                               */}
      {/* ========================================================================= */}
      {activeTab === "ai" && (
        <div className="bg-white border border-slate-200/90 rounded-2xl p-6 shadow-xs space-y-5">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 border border-blue-200 flex items-center justify-center">
                <Bot className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  AI Agent Engine & System Prompt
                </h2>
                <p className="text-xs text-slate-500">
                  Define how the autonomous AI assistant talks, introduces itself, and handles property queries.
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                AI Assistant Persona Name
              </label>
              <input
                type="text"
                placeholder="e.g. Priya"
                value={agentName}
                onChange={(e) => setAgentName(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-blue-500"
              />
              <p className="text-[10px] text-slate-400 mt-1">
                The name your AI assistant introduces itself with on WhatsApp.
              </p>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Primary LLM Model Engine
              </label>
              <select
                value={model}
                onChange={(e) => setModel(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-blue-500 cursor-pointer"
              >
                <option value="openai/gpt-oss-120b">
                  OpenAI GPT-OSS 120B (Best Real Estate Reasoning, ~500 T/s)
                </option>
                <option value="openai/gpt-oss-20b">
                  OpenAI GPT-OSS 20B (Ultra-Low Latency & Fast, ~1000 T/s)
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
            <label className="block text-[11px] font-bold text-slate-700 mb-1">
              Custom System Directives & Prompt
            </label>
            <textarea
              rows={9}
              placeholder="You are Priya, a polite real estate consultant for Acme Realty. Always reply on WhatsApp in concise, helpful messages with relevant emojis. Never make up prices not found in the knowledge base. If buyer asks for human assistance, trigger human handoff."
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-blue-500 font-mono leading-relaxed resize-none"
            />
            <p className="text-[10px] text-slate-400 mt-1.5">
              Provide custom instructions, tone of voice, disqualification criteria, or project highlights.
            </p>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 3: BRAND & WORKSPACE                                                 */}
      {/* ========================================================================= */}
      {activeTab === "brand" && (
        <div className="bg-white border border-slate-200/90 rounded-2xl p-6 shadow-xs space-y-5">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-violet-50 text-violet-600 border border-violet-200 flex items-center justify-center">
                <Palette className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  Brokerage Brand & Styling
                </h2>
                <p className="text-xs text-slate-500">
                  Customize the brand identity for this workspace.
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Brokerage Name
              </label>
              <input
                type="text"
                value={workspaceName}
                onChange={(e) => setWorkspaceName(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-blue-500 font-semibold"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Brand Accent Color
              </label>
              <div className="flex items-center gap-3">
                <input
                  type="color"
                  value={primaryColor}
                  onChange={(e) => setPrimaryColor(e.target.value)}
                  className="h-10 w-12 rounded-lg bg-transparent border border-slate-200 cursor-pointer"
                />
                <input
                  type="text"
                  value={primaryColor}
                  onChange={(e) => setPrimaryColor(e.target.value)}
                  className="flex-1 bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs text-slate-900 font-mono"
                />
              </div>
            </div>
          </div>

          {/* Live Preview Box */}
          <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
              Workspace Brand Badge Preview
            </span>
            <div className="flex items-center gap-3 p-3 bg-white border border-slate-200 rounded-xl w-fit shadow-2xs">
              <div
                className="w-10 h-10 rounded-lg flex items-center justify-center font-bold text-white text-sm"
                style={{ backgroundColor: primaryColor }}
              >
                {workspaceName ? workspaceName.substring(0, 2).toUpperCase() : "BW"}
              </div>
              <div>
                <p className="text-xs font-bold text-slate-900">
                  {workspaceName || "Broker Workspace"}
                </p>
                <span className="text-[10px] text-emerald-600 font-semibold">
                  ● AI Active
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 4: TEAM & AGENTS                                                     */}
      {/* ========================================================================= */}
      {activeTab === "team" && (
        <div className="bg-white border border-slate-200/90 rounded-2xl p-6 shadow-xs space-y-5">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100 flex-wrap gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 border border-blue-200 flex items-center justify-center">
                <Users className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  Sales Team & Human Agents
                </h2>
                <p className="text-xs text-slate-500">
                  Manage team members who can perform human takeover on WhatsApp leads.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowInviteModal(true)}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 shadow-sm shadow-blue-500/20 transition-all cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              <span>Invite Sales Agent</span>
            </button>
          </div>

          {/* Agents List Table */}
          <div className="border border-slate-200 rounded-xl overflow-hidden">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-[10px] uppercase font-bold text-slate-500 tracking-wider">
                  <th className="px-5 py-3">Agent Name</th>
                  <th className="px-5 py-3">Email</th>
                  <th className="px-5 py-3">Role</th>
                  <th className="px-5 py-3">Phone</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {agents.map((agent) => (
                  <tr key={agent.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-5 py-3.5 font-bold text-slate-900">
                      <div className="flex items-center gap-2.5">
                        <div className="w-7 h-7 rounded-lg bg-blue-50 text-blue-600 font-bold text-[11px] flex items-center justify-center border border-blue-200">
                          {agent.name.substring(0, 2).toUpperCase()}
                        </div>
                        <span>{agent.name}</span>
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-slate-600">{agent.email}</td>
                    <td className="px-5 py-3.5">
                      <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-200">
                        {agent.role}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-slate-600 font-mono">
                      {agent.phone || "—"}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setResetAgentModal(agent);
                            setResetAgentPassword("");
                            setResetAgentError(null);
                            setResetAgentSuccess(null);
                          }}
                          title="Reset Password"
                          className="p-1.5 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors cursor-pointer"
                        >
                          <Key className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleOpenEditAgent(agent)}
                          title="Edit Agent"
                          className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                        >
                          <Edit2 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteAgent(agent.id)}
                          title="Delete Agent"
                          className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 5: SECURITY & ACCOUNT PASSWORD                                       */}
      {/* ========================================================================= */}
      {activeTab === "security" && (
        <div className="bg-white border border-slate-200/90 rounded-2xl p-6 sm:p-7 shadow-xs space-y-6 max-w-2xl">
          <div className="flex items-center gap-3 pb-4 border-b border-slate-100">
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 border border-blue-200 flex items-center justify-center">
              <Lock className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Account Security & Credentials
              </h2>
              <p className="text-xs text-slate-500">
                Update your login password for this workspace account.
              </p>
            </div>
          </div>

          {selfPasswordError && (
            <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium flex items-center gap-2">
              <AlertCircle className="h-4 w-4 text-red-600 shrink-0" />
              <span>{selfPasswordError}</span>
            </div>
          )}

          {selfPasswordSuccess && (
            <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
              <span>{selfPasswordSuccess}</span>
            </div>
          )}

          <form onSubmit={handleChangeSelfPassword} className="space-y-4">
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                Current Password *
              </label>
              <div className="relative">
                <input
                  type={showSelfCurrentPassword ? "text" : "password"}
                  required
                  placeholder="Enter your current password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 pr-10 text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-blue-500 font-mono"
                />
                <button
                  type="button"
                  onClick={() => setShowSelfCurrentPassword(!showSelfCurrentPassword)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 rounded"
                >
                  {showSelfCurrentPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                New Password *
              </label>
              <div className="relative">
                <input
                  type={showSelfNewPassword ? "text" : "password"}
                  required
                  minLength={6}
                  placeholder="Enter new password (min 6 chars)"
                  value={newSelfPassword}
                  onChange={(e) => setNewSelfPassword(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 pr-10 text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-blue-500 font-mono"
                />
                <button
                  type="button"
                  onClick={() => setShowSelfNewPassword(!showSelfNewPassword)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 rounded"
                >
                  {showSelfNewPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                Confirm New Password *
              </label>
              <input
                type="password"
                required
                minLength={6}
                placeholder="Re-enter new password"
                value={confirmSelfPassword}
                onChange={(e) => setConfirmSelfPassword(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-blue-500 font-mono"
              />
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="submit"
                disabled={selfPasswordSaving || !currentPassword || !newSelfPassword}
                className="px-5 py-2.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-semibold disabled:opacity-50 transition-colors shadow-sm shadow-blue-500/20 flex items-center gap-2 cursor-pointer"
              >
                <Lock className="h-4 w-4" />
                <span>{selfPasswordSaving ? "Updating Password..." : "Change Password"}</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ------------------- MODAL: INVITE AGENT ------------------- */}
      {showInviteModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-md w-full p-6 shadow-xl space-y-4">
            <div className="flex justify-between items-center border-b border-slate-100 pb-3">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-900 flex items-center gap-2">
                <Users className="h-4 w-4 text-blue-600" />
                Invite New Sales Agent
              </h2>
              <button
                onClick={() => setShowInviteModal(false)}
                className="p-1 text-slate-400 hover:text-slate-600"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {inviteError && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs">
                {inviteError}
              </div>
            )}

            <form onSubmit={handleInviteAgent} className="space-y-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Ramesh Patel"
                  value={newAgentName}
                  onChange={(e) => setNewAgentName(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Email Address *
                </label>
                <input
                  type="email"
                  required
                  placeholder="e.g. ramesh@brokerage.com"
                  value={newAgentEmail}
                  onChange={(e) => setNewAgentEmail(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Temporary Password *
                </label>
                <input
                  type="password"
                  required
                  placeholder="••••••••"
                  value={newAgentPassword}
                  onChange={(e) => setNewAgentPassword(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Phone (WhatsApp notification)
                </label>
                <input
                  type="text"
                  placeholder="e.g. +91 9876543210"
                  value={newAgentPhone}
                  onChange={(e) => setNewAgentPhone(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs text-slate-900 font-mono focus:bg-white focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Role
                </label>
                <select
                  value={newAgentRole}
                  onChange={(e) => setNewAgentRole(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-blue-500 cursor-pointer"
                >
                  <option value="SALES_AGENT">SALES AGENT</option>
                  <option value="CLIENT_ADMIN">WORKSPACE ADMIN</option>
                </select>
              </div>

              <div className="pt-3 flex justify-end gap-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowInviteModal(false)}
                  className="px-4 py-2 border border-slate-200 hover:bg-slate-100 rounded-xl text-xs font-semibold text-slate-600 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={inviteSaving}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-semibold disabled:opacity-50 transition-colors shadow-sm shadow-blue-500/20"
                >
                  {inviteSaving ? "Inviting..." : "Send Invitation"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ------------------- MODAL: EDIT AGENT ------------------- */}
      {showEditAgentModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-md w-full p-6 shadow-xl space-y-4">
            <div className="flex justify-between items-center border-b border-slate-100 pb-3">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-900 flex items-center gap-2">
                <Edit2 className="h-4 w-4 text-blue-600" />
                Edit Agent
              </h2>
              <button
                onClick={() => setShowEditAgentModal(false)}
                className="p-1 text-slate-400 hover:text-slate-600"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {editAgentError && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs">
                {editAgentError}
              </div>
            )}

            <form onSubmit={handleSaveEditAgent} className="space-y-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={editAgentName}
                  onChange={(e) => setEditAgentName(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Phone (WhatsApp notification)
                </label>
                <input
                  type="text"
                  placeholder="e.g. +91 9876543210"
                  value={editAgentPhone}
                  onChange={(e) => setEditAgentPhone(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs text-slate-900 font-mono focus:bg-white focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Role
                </label>
                <select
                  value={editAgentRole}
                  onChange={(e) => setEditAgentRole(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-blue-500 cursor-pointer"
                >
                  <option value="SALES_AGENT">SALES AGENT</option>
                  <option value="CLIENT_ADMIN">WORKSPACE ADMIN</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Set New Password (optional)
                </label>
                <input
                  type="password"
                  placeholder="Leave blank to keep current password"
                  value={editAgentPassword}
                  onChange={(e) => setEditAgentPassword(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-blue-500 font-mono"
                />
              </div>

              <div className="pt-3 flex justify-end gap-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowEditAgentModal(false)}
                  className="px-4 py-2 border border-slate-200 hover:bg-slate-100 rounded-xl text-xs font-semibold text-slate-600 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={editingAgentSaving}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-semibold disabled:opacity-50 transition-colors shadow-sm shadow-blue-500/20"
                >
                  {editingAgentSaving ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ------------------- MODAL: RESET AGENT PASSWORD ------------------- */}
      {resetAgentModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex justify-between items-center border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-xl bg-blue-50 text-blue-600 border border-blue-100">
                  <Key className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900">
                    Reset Agent Password
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Set a new password directly without email reset links
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setResetAgentModal(null)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition-colors"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Target Agent Card */}
            <div className="p-3 bg-slate-50 border border-slate-200/80 rounded-xl flex items-center justify-between">
              <div>
                <div className="text-xs font-bold text-slate-900">
                  {resetAgentModal.name}
                </div>
                <div className="text-[11px] text-slate-500 font-mono">
                  {resetAgentModal.email}
                </div>
              </div>
              <span className="text-[10px] font-bold px-2 py-0.5 bg-white border border-slate-200 rounded-md text-slate-700">
                {resetAgentModal.role}
              </span>
            </div>

            {resetAgentError && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium">
                {resetAgentError}
              </div>
            )}

            {resetAgentSuccess && (
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                <span>{resetAgentSuccess}</span>
              </div>
            )}

            <form onSubmit={handleResetAgentPassword} className="space-y-4">
              <div>
                <div className="flex justify-between items-center mb-1">
                  <label className="block text-[11px] font-bold text-slate-700">
                    New Password *
                  </label>
                  <button
                    type="button"
                    onClick={generateAgentPassword}
                    className="text-[11px] font-semibold text-blue-600 hover:text-blue-700 flex items-center gap-1 cursor-pointer"
                  >
                    <Sparkles className="h-3 w-3" />
                    Generate Strong
                  </button>
                </div>
                <div className="relative">
                  <input
                    type={showResetAgentPassword ? "text" : "password"}
                    required
                    minLength={6}
                    placeholder="Enter new password (min 6 chars)"
                    value={resetAgentPassword}
                    onChange={(e) => setResetAgentPassword(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 pr-20 text-xs text-slate-900 font-mono focus:bg-white focus:outline-none focus:border-blue-500"
                  />
                  <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
                    {resetAgentPassword && (
                      <button
                        type="button"
                        onClick={handleCopyAgentPassword}
                        title="Copy Password"
                        className="p-1 text-slate-400 hover:text-slate-700 rounded transition-colors"
                      >
                        {copiedAgentPassword ? (
                          <Check className="h-3.5 w-3.5 text-emerald-600" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setShowResetAgentPassword(!showResetAgentPassword)}
                      className="p-1 text-slate-400 hover:text-slate-700 rounded transition-colors"
                    >
                      {showResetAgentPassword ? (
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
                  onClick={() => setResetAgentModal(null)}
                  className="px-4 py-2 border border-slate-200 hover:bg-slate-100 rounded-xl text-xs font-semibold text-slate-600 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={resetAgentSaving || !resetAgentPassword}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-semibold disabled:opacity-50 transition-colors shadow-sm shadow-blue-500/20 cursor-pointer flex items-center gap-1.5"
                >
                  <Key className="h-3.5 w-3.5" />
                  <span>{resetAgentSaving ? "Updating..." : "Update Password"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
