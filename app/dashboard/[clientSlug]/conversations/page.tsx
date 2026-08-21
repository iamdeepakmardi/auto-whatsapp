// app/dashboard/[clientSlug]/conversations/page.tsx
"use client";

import React, { useEffect, useState, useRef } from "react";
import { useParams } from "next/navigation";
import { supabase } from "@/lib/supabase";
import {
  Send,
  User,
  Bot,
  Paperclip,
  X,
  FileText,
  Image as ImageIcon,
  Loader2,
  Search,
  CheckCheck,
  Phone,
  Clock,
  ArrowLeft,
  ChevronDown,
  UserCheck,
  ShieldAlert,
  Download,
} from "lucide-react";

interface Message {
  id: string;
  conversationId: string;
  direction: "IN" | "OUT";
  sender: "AI" | "AGENT" | "SYSTEM";
  body: string;
  timestamp: string;
  waMessageId?: string | null;
  mediaUrl?: string | null;
  mediaType?: string | null;
}

interface Lead {
  id?: string;
  name: string;
  phone: string;
  status: string;
  notes?: string | null;
}

interface Agent {
  id: string;
  name: string;
  email: string;
}

interface Conversation {
  id: string;
  leadId: string;
  status: "OPEN" | "HUMAN" | "CLOSED";
  lastMessageAt: string;
  lead: Lead;
  messages: Message[];
  agentAssignment?: {
    agent: {
      id: string;
      name: string;
    };
  } | null;
}

export default function ConversationsPage() {
  const params = useParams();
  const clientSlug = params.clientSlug as string;

  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [agents, setAgents] = useState<Agent[]>([]);
  const [selectedConvoId, setSelectedConvoId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [loadingList, setLoadingList] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [filter, setFilter] = useState<"ALL" | "OPEN" | "HUMAN" | "CLOSED">(
    "ALL",
  );
  const [searchQuery, setSearchQuery] = useState("");

  // Send state
  const [replyText, setReplyText] = useState("");
  const [sending, setSending] = useState(false);
  const [takeoverLoading, setTakeoverLoading] = useState(false);

  // Media Attachment state
  const [attachment, setAttachment] = useState<{
    file: File;
    url: string;
    type: "image" | "video" | "document";
  } | null>(null);
  const [uploadingMedia, setUploadingMedia] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  // 1. Fetch Conversations list
  const fetchConversations = async () => {
    try {
      const res = await fetch(
        `/api/clients/${clientSlug}/conversations?status=${filter}&query=${encodeURIComponent(searchQuery)}`,
      );
      const data = await res.json();
      if (res.ok) {
        setConversations(data.conversations || []);
        // If nothing is selected and we're on desktop, select the first conversation automatically
        if (
          !selectedConvoId &&
          data.conversations?.length > 0 &&
          typeof window !== "undefined" &&
          window.innerWidth >= 768
        ) {
          setSelectedConvoId(data.conversations[0].id);
        }
      }
    } catch (err) {
      console.error("Failed to fetch conversations:", err);
    } finally {
      setLoadingList(false);
    }
  };

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchConversations();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filter, clientSlug, searchQuery]);

  // 1.5. Fetch Agents list
  const fetchAgents = async () => {
    try {
      const res = await fetch(`/api/clients/${clientSlug}/agents`);
      const data = await res.json();
      if (res.ok) {
        setAgents(data.agents || []);
      }
    } catch (err) {
      console.error("Failed to fetch agents:", err);
    }
  };

  useEffect(() => {
    if (clientSlug) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      fetchAgents();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clientSlug]);

  // 2. Fetch selected conversation messages
  const fetchMessages = async (convoId: string) => {
    setLoadingMessages(true);
    try {
      const res = await fetch(
        `/api/clients/${clientSlug}/conversations/${convoId}/messages`,
      );
      const data = await res.json();
      if (res.ok) {
        setMessages(data.messages || []);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingMessages(false);
    }
  };

  useEffect(() => {
    if (selectedConvoId) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      fetchMessages(selectedConvoId);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedConvoId]);

  // Scroll anchoring
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // 3. Supabase Realtime subscription for current conversation
  useEffect(() => {
    if (!selectedConvoId) return;

    const channel = supabase
      .channel(`convo:${selectedConvoId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "messages",
          filter: `conversationId=eq.${selectedConvoId}`,
        },
        (payload) => {
          const newMsg = payload.new as Message;
          setMessages((prev) => {
            if (
              prev.some(
                (m) =>
                  m.id === newMsg.id ||
                  (m.waMessageId && m.waMessageId === newMsg.waMessageId),
              )
            ) {
              return prev;
            }
            return [...prev, newMsg];
          });
        },
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [selectedConvoId]);

  // Subscribe to changes in the conversations list
  useEffect(() => {
    if (!clientSlug) return;

    const channel = supabase
      .channel("conversations-list")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "conversations",
        },
        () => {
          fetchConversations();
        },
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clientSlug]);

  const handleMediaSelected = async (
    e: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingMedia(true);
    try {
      const ext = file.name.split(".").pop();
      const type: "image" | "video" | "document" = file.type.startsWith(
        "image/",
      )
        ? "image"
        : file.type.startsWith("video/")
          ? "video"
          : "document";

      const fileName = `agent-media-${clientSlug}-${Date.now()}.${ext}`;

      const { error: uploadError } = await supabase.storage
        .from("kb-media")
        .upload(fileName, file, { upsert: true });

      if (uploadError) throw uploadError;

      const { data } = supabase.storage.from("kb-media").getPublicUrl(fileName);
      setAttachment({
        file,
        url: data.publicUrl,
        type,
      });
    } catch (err) {
      console.error("Failed to upload media:", err);
      alert("Failed to upload file. Please try again.");
    } finally {
      setUploadingMedia(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleSendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if ((!replyText.trim() && !attachment) || !selectedConvoId) return;

    setSending(true);
    try {
      const payload: Record<string, unknown> = {
        bodyText: replyText.trim(),
      };

      if (attachment) {
        payload.mediaUrl = attachment.url;
        payload.mediaType = attachment.type;
      }

      const res = await fetch(
        `/api/clients/${clientSlug}/conversations/${selectedConvoId}/messages`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        },
      );

      if (res.ok) {
        setReplyText("");
        setAttachment(null);
        fetchConversations();
      } else {
        const data = await res.json();
        alert(data.error || "Failed to send message");
      }
    } catch {
      alert("Network error. Failed to reply.");
    } finally {
      setSending(false);
    }
  };

  const handleLeadStatusChange = async (leadId: string, newStatus: string) => {
    try {
      const res = await fetch(`/api/clients/${clientSlug}/leads/${leadId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });

      if (res.ok) {
        setConversations((prev) =>
          prev.map((c) =>
            c.leadId === leadId
              ? { ...c, lead: { ...c.lead, status: newStatus } }
              : c,
          ),
        );
      }
    } catch (err) {
      console.error("Failed to update lead status:", err);
    }
  };

  const handleTakeover = async (
    id: string,
    currentStatus: string,
    explicitStatus?: "OPEN" | "HUMAN" | "CLOSED",
  ) => {
    setTakeoverLoading(true);
    const targetStatus =
      explicitStatus || (currentStatus === "HUMAN" ? "OPEN" : "HUMAN");

    try {
      const res = await fetch(
        `/api/clients/${clientSlug}/conversations/${id}/takeover`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status: targetStatus }),
        },
      );

      if (res.ok) {
        fetchConversations();
        setConversations((prev) =>
          prev.map((c) => (c.id === id ? { ...c, status: targetStatus } : c)),
        );
      }
    } catch (err) {
      console.error(err);
    } finally {
      setTakeoverLoading(false);
    }
  };

  const handleAssignAgent = async (convoId: string, agentId: string) => {
    try {
      const res = await fetch(
        `/api/clients/${clientSlug}/conversations/${convoId}/assign`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ agentId, note: "Assigned via dashboard" }),
        },
      );

      if (res.ok) {
        fetchConversations();
      } else {
        const data = await res.json();
        alert(data.error || "Failed to assign agent");
      }
    } catch (err) {
      console.error("Error assigning agent:", err);
      alert("Network error. Failed to assign agent.");
    }
  };

  const selectedConvo = conversations.find((c) => c.id === selectedConvoId);

  const getStatusBadgeStyle = (status: string) => {
    switch (status) {
      case "OPEN":
        return "bg-blue-50 dark:bg-blue-950/50 border-blue-200 dark:border-blue-900/60 text-blue-700 dark:text-blue-400";
      case "HUMAN":
        return "bg-amber-50 dark:bg-amber-950/50 border-amber-200 dark:border-amber-900/60 text-amber-700 dark:text-amber-400";
      default:
        return "bg-slate-100 dark:bg-zinc-800/80 border-slate-200 dark:border-zinc-700 text-slate-600 dark:text-zinc-400";
    }
  };

  const getLeadStageBadge = (leadStatus: string) => {
    switch (leadStatus) {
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

  return (
    <div className="h-[calc(100vh-8.5rem)] flex border border-slate-200/90 dark:border-zinc-800/80 bg-white dark:bg-[#0c0c0e] rounded-2xl overflow-hidden shadow-md max-w-7xl mx-auto">
      {/* Left panel - Conversations List */}
      <div
        className={`w-full md:w-88 border-r border-slate-200 dark:border-zinc-800 flex flex-col bg-slate-50/50 dark:bg-[#09090b] shrink-0 ${
          selectedConvoId ? "hidden md:flex" : "flex"
        }`}
      >
        {/* Filter Pills */}
        <div className="p-3.5 border-b border-slate-200 dark:border-zinc-800 flex gap-1 bg-white/70 dark:bg-[#0c0c0e]/70 backdrop-blur-sm">
          {[
            { id: "ALL", label: "All Chats" },
            { id: "OPEN", label: "AI Auto" },
            { id: "HUMAN", label: "Human" },
            { id: "CLOSED", label: "Closed" },
          ].map((item) => (
            <button
              key={item.id}
              onClick={() =>
                setFilter(item.id as "ALL" | "OPEN" | "HUMAN" | "CLOSED")
              }
              className={`flex-1 py-1.5 px-2 rounded-xl text-[11px] font-semibold transition-all cursor-pointer text-center ${
                filter === item.id
                  ? "bg-slate-900 text-white dark:bg-zinc-800 dark:text-white shadow-xs"
                  : "text-slate-500 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-200 hover:bg-slate-100 dark:hover:bg-zinc-900/60"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {/* Search Leads Input */}
        <div className="p-3.5 border-b border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#0c0c0e]">
          <div className="relative">
            <Search className="h-3.5 w-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 dark:text-zinc-500" />
            <input
              type="text"
              placeholder="Search leads by name or phone..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-slate-100/80 dark:bg-zinc-900/80 border border-slate-200 dark:border-zinc-800 rounded-xl py-2 pl-9 pr-8 text-xs focus:outline-none focus:border-blue-500 text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-zinc-500 transition-colors"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-zinc-300"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Conversations Scrollable List */}
        <div className="flex-1 overflow-y-auto divide-y divide-slate-100 dark:divide-zinc-850">
          {loadingList ? (
            <div className="flex flex-col justify-center items-center py-24 space-y-3">
              <Loader2 className="animate-spin h-6 w-6 text-blue-500" />
              <span className="text-xs text-slate-400 dark:text-zinc-500">
                Loading inbox...
              </span>
            </div>
          ) : conversations.length === 0 ? (
            <div className="text-center py-20 px-6 space-y-2">
              <div className="w-10 h-10 rounded-full bg-slate-100 dark:bg-zinc-800 flex items-center justify-center mx-auto text-slate-400 dark:text-zinc-500">
                <Search className="h-4 w-4" />
              </div>
              <p className="text-xs font-semibold text-slate-600 dark:text-zinc-400">
                No matching conversations
              </p>
              <p className="text-[11px] text-slate-400 dark:text-zinc-500">
                Try switching filters or search for another lead.
              </p>
            </div>
          ) : (
            conversations.map((convo) => {
              const latestMsg = convo.messages?.[0];
              const isSelected = convo.id === selectedConvoId;
              const initials = convo.lead.name
                ? convo.lead.name.substring(0, 2).toUpperCase()
                : "LD";

              return (
                <div
                  key={convo.id}
                  onClick={() => setSelectedConvoId(convo.id)}
                  className={`p-3.5 cursor-pointer transition-all flex items-start gap-3 border-l-4 ${
                    isSelected
                      ? "bg-blue-50/60 dark:bg-zinc-900/90 border-l-blue-600 shadow-xs"
                      : "border-l-transparent hover:bg-slate-100/60 dark:hover:bg-zinc-900/40"
                  }`}
                >
                  <div className="relative shrink-0">
                    <div
                      className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-xs ${
                        isSelected
                          ? "bg-blue-600 text-white shadow-md shadow-blue-500/20"
                          : "bg-slate-200 dark:bg-zinc-800 text-slate-700 dark:text-zinc-300"
                      }`}
                    >
                      {initials}
                    </div>
                    {convo.status === "HUMAN" && (
                      <span className="absolute -bottom-0.5 -right-0.5 h-3.5 w-3.5 rounded-full bg-amber-500 border-2 border-white dark:border-zinc-900 flex items-center justify-center">
                        <User className="h-2 w-2 text-white" />
                      </span>
                    )}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex justify-between items-baseline gap-2">
                      <h4 className="font-bold text-xs text-slate-900 dark:text-white truncate">
                        {convo.lead.name}
                      </h4>
                      {convo.lastMessageAt && (
                        <span className="text-[10px] text-slate-400 dark:text-zinc-500 shrink-0 font-medium">
                          {new Date(convo.lastMessageAt).toLocaleTimeString(
                            [],
                            {
                              hour: "2-digit",
                              minute: "2-digit",
                            },
                          )}
                        </span>
                      )}
                    </div>

                    <p className="text-[11px] text-slate-400 dark:text-zinc-500 font-mono mt-0.5 truncate">
                      {convo.lead.phone}
                    </p>

                    <p className="text-xs text-slate-600 dark:text-zinc-400 line-clamp-1 mt-1 font-normal">
                      {latestMsg?.body || "No messages yet"}
                    </p>

                    <div className="flex items-center gap-1.5 mt-2">
                      <span
                        className={`inline-flex px-1.5 py-0.5 rounded text-[9px] font-bold border ${getStatusBadgeStyle(
                          convo.status,
                        )}`}
                      >
                        {convo.status === "OPEN"
                          ? "AI Auto"
                          : convo.status === "HUMAN"
                            ? "Human Mode"
                            : "Closed"}
                      </span>

                      {convo.lead.status && (
                        <span
                          className={`inline-flex px-1.5 py-0.5 rounded text-[9px] font-semibold border ${getLeadStageBadge(
                            convo.lead.status,
                          )}`}
                        >
                          {convo.lead.status}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Right panel - Active Message Thread Workspace */}
      <div
        className={`flex-1 flex flex-col bg-slate-50/30 dark:bg-[#09090b] ${
          selectedConvoId ? "flex" : "hidden md:flex"
        }`}
      >
        {selectedConvo ? (
          <>
            {/* Thread Header */}
            <div className="px-6 py-4 border-b border-slate-200 dark:border-zinc-800 flex justify-between items-center bg-white/90 dark:bg-[#0c0c0e]/90 backdrop-blur-md sticky top-0 z-10 shadow-2xs">
              <div className="flex items-center gap-3">
                {/* Back button for mobile */}
                <button
                  type="button"
                  onClick={() => setSelectedConvoId(null)}
                  className="md:hidden p-1.5 rounded-lg border border-slate-200 dark:border-zinc-800 text-slate-600 dark:text-zinc-400 hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors"
                >
                  <ArrowLeft className="h-4 w-4" />
                </button>

                <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-blue-600 to-indigo-600 text-white font-bold text-sm flex items-center justify-center shrink-0 shadow-md shadow-blue-500/10">
                  {selectedConvo.lead.name
                    ? selectedConvo.lead.name.substring(0, 2).toUpperCase()
                    : "LD"}
                </div>

                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                      {selectedConvo.lead.name}
                    </h3>

                    {/* Lead Stage Selector */}
                    <div className="relative inline-block">
                      <select
                        value={selectedConvo.lead.status || "NEW"}
                        onChange={(e) =>
                          handleLeadStatusChange(
                            selectedConvo.leadId,
                            e.target.value,
                          )
                        }
                        className="appearance-none bg-slate-100 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-lg px-2 py-0.5 pr-6 text-[10px] font-bold text-slate-700 dark:text-zinc-300 focus:outline-none focus:border-blue-500 cursor-pointer"
                      >
                        <option value="NEW">NEW</option>
                        <option value="CONTACTED">CONTACTED</option>
                        <option value="QUALIFIED">QUALIFIED</option>
                        <option value="CONVERTED">CONVERTED</option>
                        <option value="LOST">LOST</option>
                      </select>
                      <ChevronDown className="h-3 w-3 absolute right-1.5 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400" />
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 mt-0.5">
                    <span className="text-xs text-slate-500 dark:text-zinc-400 font-mono flex items-center gap-1">
                      <Phone className="h-3 w-3 text-slate-400" />
                      {selectedConvo.lead.phone}
                    </span>
                    {selectedConvo.lead.notes && (
                      <span className="text-[10px] text-slate-500 dark:text-zinc-400 bg-slate-100 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 px-2 py-0.5 rounded-md truncate max-w-xs">
                        <span className="font-bold text-slate-400 uppercase mr-1">
                          Note:
                        </span>
                        {selectedConvo.lead.notes}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Action Controls in Header */}
              <div className="flex items-center gap-2 sm:gap-3">
                {/* Agent Assignment Selector */}
                <div className="hidden lg:flex items-center gap-1.5">
                  <UserCheck className="h-3.5 w-3.5 text-slate-400" />
                  <select
                    value={selectedConvo.agentAssignment?.agent?.id || ""}
                    onChange={(e) =>
                      handleAssignAgent(selectedConvo.id, e.target.value)
                    }
                    className="bg-slate-100 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl py-1 px-2.5 text-xs text-slate-700 dark:text-zinc-300 focus:outline-none focus:border-blue-500 cursor-pointer"
                  >
                    <option value="">Assign Agent (Auto)</option>
                    {agents.map((agent) => (
                      <option key={agent.id} value={agent.id}>
                        {agent.name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Takeover Toggle Switch */}
                <button
                  onClick={() =>
                    handleTakeover(selectedConvo.id, selectedConvo.status)
                  }
                  disabled={takeoverLoading}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold border flex items-center gap-1.5 transition-all shadow-2xs cursor-pointer ${
                    selectedConvo.status === "HUMAN"
                      ? "bg-amber-500 text-white border-amber-600 hover:bg-amber-600 shadow-amber-500/20"
                      : "bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-400 border-blue-200 dark:border-blue-900/50 hover:bg-blue-100 dark:hover:bg-blue-950/60"
                  }`}
                >
                  {takeoverLoading ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : selectedConvo.status === "HUMAN" ? (
                    <User className="h-3.5 w-3.5" />
                  ) : (
                    <Bot className="h-3.5 w-3.5" />
                  )}
                  <span>
                    {selectedConvo.status === "HUMAN"
                      ? "Human Takeover (Active)"
                      : "AI Auto (Live)"}
                  </span>
                </button>

                {/* Close/Reopen Button */}
                {selectedConvo.status !== "CLOSED" ? (
                  <button
                    onClick={() =>
                      handleTakeover(
                        selectedConvo.id,
                        selectedConvo.status,
                        "CLOSED",
                      )
                    }
                    disabled={takeoverLoading}
                    className="px-3 py-1.5 rounded-xl text-xs font-semibold border border-slate-200 dark:border-zinc-800 text-slate-600 dark:text-zinc-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 hover:border-red-200 dark:hover:border-red-900/40 transition-colors cursor-pointer"
                  >
                    Close
                  </button>
                ) : (
                  <button
                    onClick={() =>
                      handleTakeover(
                        selectedConvo.id,
                        selectedConvo.status,
                        "OPEN",
                      )
                    }
                    disabled={takeoverLoading}
                    className="px-3 py-1.5 rounded-xl text-xs font-semibold border border-emerald-200 dark:border-emerald-900 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/30 transition-colors cursor-pointer"
                  >
                    Reopen Chat
                  </button>
                )}
              </div>
            </div>

            {/* Human Takeover Alert Banner */}
            {selectedConvo.status === "HUMAN" && (
              <div className="bg-amber-500/10 border-b border-amber-500/20 px-6 py-2 flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-medium text-amber-700 dark:text-amber-400">
                  <ShieldAlert className="h-4 w-4 shrink-0 text-amber-500" />
                  <span>
                    Human Takeover Active: AI auto-replies are paused for this
                    lead. You are currently typing directly to WhatsApp.
                  </span>
                </div>
                <button
                  onClick={() =>
                    handleTakeover(selectedConvo.id, "HUMAN", "OPEN")
                  }
                  className="text-xs font-bold text-amber-700 dark:text-amber-400 underline hover:text-amber-800 ml-4 shrink-0 cursor-pointer"
                >
                  Resume AI Auto-Reply
                </button>
              </div>
            )}

            {/* Messages Chat Feed */}
            <div className="flex-1 overflow-y-auto p-6 space-y-4 bg-slate-100/40 dark:bg-zinc-950/40">
              {loadingMessages ? (
                <div className="flex flex-col justify-center items-center py-20 space-y-3">
                  <Loader2 className="animate-spin h-6 w-6 text-blue-500" />
                  <p className="text-xs text-slate-500 dark:text-zinc-400">
                    Loading conversation history...
                  </p>
                </div>
              ) : messages.length === 0 ? (
                <div className="text-center py-24 space-y-2">
                  <p className="text-xs font-semibold text-slate-600 dark:text-zinc-400">
                    No messages in this conversation yet.
                  </p>
                  <p className="text-[11px] text-slate-400 dark:text-zinc-500">
                    Send a direct reply below to initiate or resume contact.
                  </p>
                </div>
              ) : (
                messages.map((msg) => {
                  const isIncoming = msg.direction === "IN";
                  return (
                    <div
                      key={msg.id}
                      className={`flex ${isIncoming ? "justify-start" : "justify-end"}`}
                    >
                      <div
                        className={`max-w-lg rounded-2xl px-4 py-3 text-xs shadow-xs transition-all ${
                          isIncoming
                            ? "bg-white dark:bg-zinc-900 border border-slate-200/90 dark:border-zinc-800 text-slate-900 dark:text-zinc-100 rounded-tl-xs"
                            : msg.sender === "AI"
                              ? "bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-tr-xs shadow-md shadow-blue-500/10 font-normal"
                              : msg.sender === "SYSTEM"
                                ? "bg-slate-200 dark:bg-zinc-800 border border-slate-300 dark:border-zinc-700 text-slate-700 dark:text-zinc-300 rounded-tr-xs"
                                : "bg-emerald-600 text-white rounded-tr-xs shadow-md shadow-emerald-500/10"
                        }`}
                      >
                        {/* Sender info & timestamp */}
                        <div className="flex justify-between items-center gap-6 mb-1.5 text-[9px] opacity-80 border-b border-black/10 dark:border-white/10 pb-1">
                          <span className="font-bold uppercase tracking-wider flex items-center gap-1">
                            {isIncoming ? (
                              <>
                                <User className="h-2.5 w-2.5" />
                                {selectedConvo.lead.name || "Lead"}
                              </>
                            ) : msg.sender === "AI" ? (
                              <>
                                <Bot className="h-2.5 w-2.5" />
                                AI Auto-Agent
                              </>
                            ) : msg.sender === "AGENT" ? (
                              <>
                                <UserCheck className="h-2.5 w-2.5" />
                                You (Human Agent)
                              </>
                            ) : (
                              "System"
                            )}
                          </span>
                          <span className="flex items-center gap-1 font-mono">
                            <Clock className="h-2.5 w-2.5" />
                            {new Date(msg.timestamp).toLocaleTimeString([], {
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </span>
                        </div>

                        {/* Media Display */}
                        {msg.mediaUrl && (
                          <div className="mb-2 rounded-xl overflow-hidden border border-black/10 dark:border-white/10 bg-black/5 dark:bg-black/20">
                            {msg.mediaType === "image" ||
                            msg.mediaUrl.match(/\.(jpeg|jpg|gif|png|webp)/i) ? (
                              <a
                                href={msg.mediaUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="block group relative"
                              >
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img
                                  src={msg.mediaUrl}
                                  alt="Attachment"
                                  className="max-h-60 w-full object-cover group-hover:scale-102 transition-transform duration-200"
                                />
                                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white text-xs font-semibold gap-1">
                                  <Download className="h-3.5 w-3.5" />
                                  <span>View Full Image</span>
                                </div>
                              </a>
                            ) : msg.mediaType === "video" ||
                              msg.mediaUrl.match(/\.(mp4|webm|mov)/i) ? (
                              <video
                                src={msg.mediaUrl}
                                controls
                                className="max-h-60 w-full rounded-lg"
                              />
                            ) : (
                              <a
                                href={msg.mediaUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="p-3 flex items-center gap-2.5 hover:underline"
                              >
                                <FileText className="h-5 w-5 shrink-0" />
                                <span className="truncate font-semibold underline">
                                  View Document Attachment
                                </span>
                              </a>
                            )}
                          </div>
                        )}

                        {/* Body text */}
                        <div className="whitespace-pre-wrap leading-relaxed text-[13px]">
                          {msg.body}
                        </div>

                        {!isIncoming && (
                          <div className="flex justify-end mt-1 text-[8px] opacity-70">
                            <CheckCheck className="h-3 w-3" />
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Message Composer Area */}
            <div className="p-4 border-t border-slate-200 dark:border-zinc-800 bg-white dark:bg-[#0c0c0e]">
              {/* Attachment Preview Chip */}
              {attachment && (
                <div className="mb-3 p-2.5 bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-900/50 rounded-xl flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    {attachment.type === "image" ? (
                      <ImageIcon className="h-4 w-4 text-blue-500" />
                    ) : (
                      <FileText className="h-4 w-4 text-blue-500" />
                    )}
                    <span className="text-xs font-semibold text-blue-900 dark:text-blue-200 truncate max-w-sm">
                      {attachment.file.name}
                    </span>
                    <span className="text-[10px] text-blue-600 dark:text-blue-400">
                      ({Math.round(attachment.file.size / 1024)} KB)
                    </span>
                  </div>
                  <button
                    onClick={() => setAttachment(null)}
                    className="p-1 rounded-lg text-blue-600 hover:bg-blue-200/50 dark:hover:bg-blue-900/50"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}

              <form onSubmit={handleSendReply} className="flex items-end gap-2">
                {/* Media Attachment trigger */}
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleMediaSelected}
                  className="hidden"
                  accept="image/*,video/*,application/pdf"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploadingMedia || sending}
                  title="Attach image or file"
                  className="p-2.5 rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-100/80 dark:bg-zinc-900 hover:bg-slate-200 dark:hover:bg-zinc-800 text-slate-500 dark:text-zinc-400 hover:text-slate-800 dark:hover:text-zinc-200 transition-colors cursor-pointer shrink-0"
                >
                  {uploadingMedia ? (
                    <Loader2 className="h-4 w-4 animate-spin text-blue-500" />
                  ) : (
                    <Paperclip className="h-4 w-4" />
                  )}
                </button>

                {/* Text Area */}
                <div className="flex-1 relative">
                  <textarea
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && !e.shiftKey) {
                        e.preventDefault();
                        handleSendReply(e);
                      }
                    }}
                    placeholder={
                      selectedConvo.status === "HUMAN"
                        ? "Type human message to lead on WhatsApp... (Press Enter to send)"
                        : "Type message to reply directly... (Press Enter to send)"
                    }
                    rows={2}
                    className="w-full bg-slate-100/80 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl py-2.5 px-3.5 text-xs focus:outline-none focus:border-blue-500 text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-zinc-500 resize-none transition-colors"
                  />
                </div>

                {/* Send Button */}
                <button
                  type="submit"
                  disabled={sending || (!replyText.trim() && !attachment)}
                  className="p-2.5 bg-blue-600 hover:bg-blue-500 disabled:opacity-40 disabled:hover:bg-blue-600 text-white rounded-xl shadow-md shadow-blue-500/20 transition-all cursor-pointer shrink-0 flex items-center justify-center"
                >
                  {sending ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Send className="h-4 w-4" />
                  )}
                </button>
              </form>
            </div>
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center space-y-3">
            <div className="w-16 h-16 rounded-2xl bg-slate-100 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 flex items-center justify-center text-slate-400 dark:text-zinc-500 shadow-xs">
              <Bot className="h-8 w-8 text-blue-500" />
            </div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Select a conversation to start chatting
            </h3>
            <p className="text-xs text-slate-500 dark:text-zinc-400 max-w-sm">
              Pick an active WhatsApp lead thread from the left column to
              inspect messages, initiate human takeover, or assign agents.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
