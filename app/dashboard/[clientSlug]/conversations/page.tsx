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
  ArrowLeft,
  ChevronDown,
  UserCheck,
  ShieldAlert,
  Download,
} from "lucide-react";
import {
  ConversationListSkeleton,
  ChatMessagesSkeleton,
} from "@/components/Skeleton";

interface Message {
  id: string;
  conversationId: string;
  direction: "IN" | "OUT";
  sender: "AI" | "AGENT" | "SYSTEM";
  body: string;
  timestamp: string;
  waMessageId?: string | null;
  isRead?: boolean;
  deliveredAt?: string | null;
  readAt?: string | null;
  mediaUrl?: string | null;
  mediaType?: string | null;
}

interface Conversation {
  id: string;
  leadId: string;
  status: "OPEN" | "HUMAN" | "CLOSED";
  lastMessageAt: string | null;
  lastMessageText?: string | null;
  assignedAgentId?: string | null;
  lead: {
    id: string;
    name: string;
    phone: string;
    status: string;
    notes?: string | null;
  };
  agent?: {
    id: string;
    name: string;
    email: string;
  } | null;
}

interface AgentOption {
  id: string;
  name: string;
  email: string;
  role: string;
}

export default function ConversationsPage() {
  const params = useParams();
  const clientSlug = params.clientSlug as string;

  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selectedConvoId, setSelectedConvoId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [loadingList, setLoadingList] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [filter, setFilter] = useState<"ALL" | "OPEN" | "HUMAN" | "CLOSED">(
    "ALL",
  );
  const [searchQuery, setSearchQuery] = useState("");

  // Send state
  const [inputMessage, setInputMessage] = useState("");
  const [sending, setSending] = useState(false);

  // File Upload Attachment state
  const [attachedMedia, setAttachedMedia] = useState<{
    url: string;
    type: "image" | "video" | "document";
    name: string;
  } | null>(null);
  const [uploadingMedia, setUploadingMedia] = useState(false);

  // Agents list for assignment dropdown
  const [agents, setAgents] = useState<AgentOption[]>([]);
  const [assigningAgent, setAssigningAgent] = useState(false);

  // Auto-scroll ref
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // 1. Fetch conversations list
  const fetchConversations = async () => {
    setLoadingList(true);
    try {
      let url = `/api/clients/${clientSlug}/conversations`;
      const queryParts: string[] = [];
      if (filter !== "ALL") queryParts.push(`status=${filter}`);
      if (searchQuery.trim())
        queryParts.push(`search=${encodeURIComponent(searchQuery.trim())}`);

      if (queryParts.length > 0) {
        url += `?${queryParts.join("&")}`;
      }

      const res = await fetch(url);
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

  // Request browser notification permission on inbox load
  useEffect(() => {
    if (typeof window !== "undefined" && "Notification" in window) {
      if (Notification.permission === "default") {
        Notification.requestPermission();
      }
    }
  }, []);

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
          event: "*",
          schema: "public",
          table: "messages",
        },
        (payload) => {
          const raw = payload.new as Record<string, unknown>;
          if (!raw) return;

          const msgConvoId = raw.conversationId || raw.conversation_id;
          if (msgConvoId !== selectedConvoId) return;

          const updatedMsg: Message = {
            id: String(raw.id),
            conversationId: String(msgConvoId),
            direction: raw.direction as "IN" | "OUT",
            sender: raw.sender as "AI" | "AGENT" | "SYSTEM",
            body: String(raw.body || ""),
            timestamp: String(raw.timestamp || raw.created_at || new Date().toISOString()),
            waMessageId: (raw.waMessageId || raw.wa_message_id || null) as string | null,
            isRead: Boolean(raw.isRead ?? raw.is_read ?? false),
            deliveredAt: (raw.deliveredAt || raw.delivered_at || null) as string | null,
            readAt: (raw.readAt || raw.read_at || null) as string | null,
            mediaUrl: (raw.mediaUrl || raw.media_url || null) as string | null,
            mediaType: (raw.mediaType || raw.media_type || null) as string | null,
          };

          if (payload.eventType === "INSERT") {
            setMessages((prev) => {
              // If already present by real ID, don't duplicate
              if (prev.some((m) => m.id === updatedMsg.id)) return prev;

              // Reconcile matching optimistic temporary message
              const optIndex = prev.findIndex(
                (m) =>
                  m.id.startsWith("opt-") &&
                  m.body === updatedMsg.body &&
                  m.direction === updatedMsg.direction,
              );
              if (optIndex !== -1) {
                const next = [...prev];
                next[optIndex] = updatedMsg;
                return next;
              }

              return [...prev, updatedMsg];
            });
          } else if (payload.eventType === "UPDATE") {
            setMessages((prev) =>
              prev.map((m) => (m.id === updatedMsg.id ? { ...m, ...updatedMsg } : m)),
            );
          }
        },
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [selectedConvoId]);

  // Realtime subscription for conversations list updates + human takeover notifications
  useEffect(() => {
    const listChannel = supabase
      .channel("conversations-list")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "conversations" },
        (payload) => {
          fetchConversations();
          // Fire a browser notification when a conversation switches to HUMAN mode
          if (
            payload.eventType === "UPDATE" &&
            payload.new?.status === "HUMAN" &&
            payload.old?.status !== "HUMAN"
          ) {
            if (
              typeof window !== "undefined" &&
              "Notification" in window &&
              Notification.permission === "granted"
            ) {
              new Notification("🚨 Human Takeover Requested", {
                body: "A lead has requested to speak with a human agent. Check the inbox.",
                icon: "/favicon.ico",
              });
            }
          }
        },
      )
      .subscribe();

    return () => {
      supabase.removeChannel(listChannel);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clientSlug]);

  // 4. Send outgoing Agent message (Optimistic)
  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if ((!inputMessage.trim() && !attachedMedia) || !selectedConvoId || sending)
      return;

    const messageText = inputMessage.trim();
    const mediaToSend = attachedMedia;
    const optimisticId = `opt-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const nowIso = new Date().toISOString();

    // 1. Snapshot previous state for rollback
    const prevMessages = messages;
    const prevConversations = conversations;

    // 2. Clear composer inputs immediately for snappy feel
    setInputMessage("");
    setAttachedMedia(null);
    setSending(true);

    // 3. Optimistic Message
    const optimisticMsg: Message = {
      id: optimisticId,
      conversationId: selectedConvoId,
      direction: "OUT",
      sender: "AGENT",
      body: messageText,
      timestamp: nowIso,
      mediaUrl: mediaToSend?.url || null,
      mediaType: mediaToSend?.type || null,
      isRead: false,
      deliveredAt: null,
      readAt: null,
    };

    // Optimistically update message thread
    setMessages((prev) => [...prev, optimisticMsg]);

    // Optimistically update sidebar conversation item snippet and move to top
    setConversations((prev) => {
      const target = prev.find((c) => c.id === selectedConvoId);
      if (!target) return prev;
      const updated: Conversation = {
        ...target,
        lastMessageText: messageText || (mediaToSend ? `[${mediaToSend.type}]` : "Sent attachment"),
        lastMessageAt: nowIso,
      };
      return [updated, ...prev.filter((c) => c.id !== selectedConvoId)];
    });

    try {
      const res = await fetch(
        `/api/clients/${clientSlug}/conversations/${selectedConvoId}/messages`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            body: messageText,
            mediaUrl: mediaToSend?.url,
            mediaType: mediaToSend?.type,
          }),
        },
      );

      const data = await res.json().catch(() => null);

      if (res.ok) {
        // Reconcile temporary ID if real message returned
        if (data?.message?.id) {
          const realMsg: Message = {
            id: String(data.message.id),
            conversationId: selectedConvoId,
            direction: "OUT",
            sender: (data.message.sender as "AI" | "AGENT" | "SYSTEM") || "AGENT",
            body: data.message.body || messageText,
            timestamp: data.message.timestamp || data.message.createdAt || nowIso,
            waMessageId: data.message.waMessageId || null,
            isRead: Boolean(data.message.isRead),
            deliveredAt: data.message.deliveredAt || null,
            readAt: data.message.readAt || null,
            mediaUrl: data.message.mediaUrl || mediaToSend?.url || null,
            mediaType: data.message.mediaType || mediaToSend?.type || null,
          };
          setMessages((prev) =>
            prev.map((m) => (m.id === optimisticId ? realMsg : m)),
          );
        }
      } else {
        // Server rejected - rollback
        setMessages(prevMessages);
        setConversations(prevConversations);
        alert(data?.error || "Failed to send message via WhatsApp. Rolling back.");
      }
    } catch (err) {
      console.error("Optimistic send failed:", err);
      setMessages(prevMessages);
      setConversations(prevConversations);
      alert("Network error sending message. Please check connection.");
    } finally {
      setSending(false);
    }
  };

  // 5. Handle Media Upload
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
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

      const fileName = `${clientSlug}/${Date.now()}-${Math.random().toString(36).substring(2)}.${ext}`;

      const { error: uploadError } = await supabase.storage
        .from("kb-media")
        .upload(fileName, file, { cacheControl: "3600", upsert: true });

      if (uploadError) throw uploadError;

      const { data: publicUrlData } = supabase.storage
        .from("kb-media")
        .getPublicUrl(fileName);

      setAttachedMedia({
        url: publicUrlData.publicUrl,
        type,
        name: file.name,
      });
    } catch (err) {
      console.error("Failed to upload media:", err);
      alert("Failed to upload attachment to storage.");
    } finally {
      setUploadingMedia(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  // 6. Handle Takeover Status change (Optimistic)
  const handleTakeover = async (
    convoId: string,
    currentStatus: string,
    targetStatus?: "OPEN" | "HUMAN" | "CLOSED",
  ) => {
    const newStatus: "OPEN" | "HUMAN" | "CLOSED" =
      targetStatus || (currentStatus === "HUMAN" ? "OPEN" : "HUMAN");

    // Snapshot for rollback
    const prevConversations = conversations;

    // Optimistically update
    setConversations((prev) =>
      prev.map((c) => (c.id === convoId ? { ...c, status: newStatus } : c)),
    );

    try {
      const res = await fetch(
        `/api/clients/${clientSlug}/conversations/${convoId}/takeover`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status: newStatus }),
        },
      );

      if (!res.ok) {
        setConversations(prevConversations);
        const data = await res.json().catch(() => null);
        alert(data?.error || "Failed to update takeover status. Reverting.");
      }
    } catch (err) {
      console.error("Failed to update takeover status:", err);
      setConversations(prevConversations);
      alert("Network error updating takeover mode.");
    }
  };

  // 7. Handle Agent Assignment (Optimistic)
  const handleAssignAgent = async (
    convoId: string,
    agentId: string | null,
  ) => {
    const prevConversations = conversations;
    const foundAgent = agents.find((a) => a.id === agentId) || null;

    // Optimistically update
    setConversations((prev) =>
      prev.map((c) =>
        c.id === convoId
          ? {
              ...c,
              assignedAgentId: agentId,
              agent: foundAgent
                ? {
                    id: foundAgent.id,
                    name: foundAgent.name,
                    email: foundAgent.email,
                  }
                : null,
            }
          : c,
      ),
    );

    setAssigningAgent(true);
    try {
      const res = await fetch(
        `/api/clients/${clientSlug}/conversations/${convoId}/assign`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ agentId }),
        },
      );

      if (!res.ok) {
        setConversations(prevConversations);
        const data = await res.json().catch(() => null);
        alert(data?.error || "Failed to assign agent. Reverting.");
      }
    } catch (err) {
      console.error("Failed to assign agent:", err);
      setConversations(prevConversations);
      alert("Network error while assigning agent.");
    } finally {
      setAssigningAgent(false);
    }
  };

  // 8. Handle Lead Stage Update (Optimistic)
  const handleUpdateLeadStatus = async (leadId: string, newStatus: string) => {
    const prevConversations = conversations;

    // Optimistically update
    setConversations((prev) =>
      prev.map((c) =>
        c.lead.id === leadId
          ? { ...c, lead: { ...c.lead, status: newStatus } }
          : c,
      ),
    );

    try {
      const res = await fetch(`/api/clients/${clientSlug}/leads/${leadId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });
      if (!res.ok) {
        setConversations(prevConversations);
        const data = await res.json().catch(() => null);
        alert(data?.error || "Failed to update lead status. Reverting.");
      }
    } catch (err) {
      console.error("Failed to update lead status:", err);
      setConversations(prevConversations);
      alert("Network error updating lead status.");
    }
  };


  const selectedConvo = conversations.find((c) => c.id === selectedConvoId);

  return (
    <div className="h-[calc(100vh-6.5rem)] flex flex-col md:flex-row bg-white border border-slate-200/90 rounded-2xl overflow-hidden shadow-sm">
      {/* ------------------- LEFT COLUMN: INBOX LIST ------------------- */}
      <div
        className={`${
          selectedConvoId ? "hidden md:flex" : "flex"
        } w-full md:w-80 lg:w-96 flex-col border-r border-slate-200 bg-white shrink-0`}
      >
        {/* Search & Filters */}
        <div className="p-3.5 border-b border-slate-100 bg-slate-50/70 space-y-2.5">
          <div className="relative">
            <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
            <input
              type="text"
              placeholder="Search lead or phone..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-8 pr-7 py-1.5 text-xs rounded-xl bg-white border border-slate-200 text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-500 shadow-2xs"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery("")}
                className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-600"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {/* Filter Pills */}
          <div className="flex bg-slate-100 p-0.5 rounded-xl gap-0.5">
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
                className={`flex-1 py-1.5 px-2 rounded-lg text-[11px] font-semibold transition-all cursor-pointer text-center ${
                  filter === item.id
                    ? "bg-white text-slate-900 shadow-xs"
                    : "text-slate-500 hover:text-slate-900"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        {/* Conversation List Scroll Area */}
        <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
          {loadingList ? (
            <ConversationListSkeleton count={7} />
          ) : conversations.length === 0 ? (
            <div className="text-center py-20 px-6 space-y-2">
              <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center mx-auto text-slate-400">
                <Bot className="h-5 w-5" />
              </div>
              <p className="text-xs font-bold text-slate-700">
                No conversations found
              </p>
              <p className="text-[11px] text-slate-400">
                {searchQuery
                  ? "Try searching for another phone number."
                  : "Incoming WhatsApp leads will appear here automatically."}
              </p>
            </div>
          ) : (
            conversations.map((convo) => {
              const isSelected = convo.id === selectedConvoId;
              const initials = convo.lead.name
                ? convo.lead.name.substring(0, 2).toUpperCase()
                : "WA";

              return (
                <div
                  key={convo.id}
                  onClick={() => setSelectedConvoId(convo.id)}
                  className={`p-3.5 flex items-start gap-3 cursor-pointer transition-all ${
                    isSelected
                      ? "bg-blue-50/70 border-l-4 border-blue-600"
                      : "hover:bg-slate-50"
                  }`}
                >
                  {/* Lead Avatar */}
                  <div className="relative shrink-0">
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold text-xs border ${
                        convo.status === "HUMAN"
                          ? "bg-amber-50 text-amber-700 border-amber-200"
                          : "bg-blue-50 text-blue-600 border-blue-200"
                      }`}
                    >
                      {initials}
                    </div>
                    {convo.status === "HUMAN" && (
                      <span className="absolute -top-1 -right-1 flex h-3 w-3">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
                        <span className="relative inline-flex rounded-full h-3 w-3 bg-amber-500"></span>
                      </span>
                    )}
                  </div>

                  {/* Details */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-1 mb-0.5">
                      <h4 className="text-xs font-bold text-slate-900 truncate">
                        {convo.lead.name || convo.lead.phone}
                      </h4>
                      {convo.lastMessageAt && (
                        <span className="text-[10px] text-slate-400 shrink-0 font-medium">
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

                    <p className="text-[11px] text-slate-500 font-mono truncate mb-1">
                      {convo.lead.phone}
                    </p>

                    <p className="text-xs text-slate-600 truncate line-clamp-1 mb-2">
                      {convo.lastMessageText || "New incoming lead session"}
                    </p>

                    {/* Status & Stage Badges */}
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span
                        className={`text-[9px] font-bold px-1.5 py-0.5 rounded border ${
                          convo.status === "OPEN"
                            ? "bg-blue-50 text-blue-600 border-blue-200"
                            : convo.status === "HUMAN"
                              ? "bg-amber-50 text-amber-700 border-amber-200"
                              : "bg-slate-100 text-slate-600 border-slate-200"
                        }`}
                      >
                        {convo.status === "OPEN"
                          ? "AI Auto"
                          : convo.status === "HUMAN"
                            ? "Human Mode"
                            : "Closed"}
                      </span>

                      {convo.lead.status && (
                        <span className="text-[9px] font-semibold px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200 uppercase">
                          {convo.lead.status}
                        </span>
                      )}

                      {convo.agent && (
                        <span className="text-[9px] font-medium text-slate-500 flex items-center gap-0.5">
                          <User className="h-2.5 w-2.5" />
                          {convo.agent.name}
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

      {/* ------------------- RIGHT COLUMN: ACTIVE CHAT THREAD ------------------- */}
      <div
        className={`${
          selectedConvoId ? "flex" : "hidden md:flex"
        } flex-1 flex-col bg-[#f8fafc] overflow-hidden`}
      >
        {selectedConvo ? (
          <>
            {/* Active Thread Header */}
            <div className="px-5 py-3.5 border-b border-slate-200 bg-white flex flex-wrap items-center justify-between gap-3 shrink-0 shadow-2xs">
              <div className="flex items-center gap-3 min-w-0">
                <button
                  onClick={() => setSelectedConvoId(null)}
                  className="md:hidden p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100"
                >
                  <ArrowLeft className="h-4 w-4" />
                </button>

                <div className="w-10 h-10 rounded-xl bg-blue-50 border border-blue-200 text-blue-600 font-bold text-xs flex items-center justify-center shrink-0">
                  {selectedConvo.lead.name
                    ? selectedConvo.lead.name.substring(0, 2).toUpperCase()
                    : "WA"}
                </div>

                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-xs font-bold text-slate-900 truncate">
                      {selectedConvo.lead.name || "WhatsApp Lead"}
                    </h3>

                    {/* Inline Lead Stage selector */}
                    <select
                      value={selectedConvo.lead.status || "NEW"}
                      onChange={(e) =>
                        handleUpdateLeadStatus(
                          selectedConvo.lead.id,
                          e.target.value,
                        )
                      }
                      className="text-[10px] font-bold uppercase rounded-lg px-2 py-0.5 bg-slate-50 border border-slate-200 text-slate-700 cursor-pointer focus:outline-none"
                    >
                      <option value="NEW">New</option>
                      <option value="CONTACTED">Contacted</option>
                      <option value="QUALIFIED">Qualified</option>
                      <option value="CONVERTED">Converted</option>
                      <option value="LOST">Lost</option>
                    </select>
                  </div>

                  <div className="flex items-center gap-2 text-[11px] text-slate-500 font-mono mt-0.5">
                    <span className="flex items-center gap-1">
                      <Phone className="h-3 w-3 text-slate-400" />
                      {selectedConvo.lead.phone}
                    </span>
                    {selectedConvo.lead.notes && (
                      <span className="text-[10px] text-slate-500 bg-slate-100 border border-slate-200 px-2 py-0.5 rounded-md truncate max-w-xs">
                        <span className="font-bold text-slate-400 uppercase mr-1">
                          Note:
                        </span>
                        {selectedConvo.lead.notes}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Action Controls */}
              <div className="flex items-center gap-2 flex-wrap">
                {/* Agent Assignment dropdown */}
                <div className="relative">
                  <select
                    disabled={assigningAgent}
                    value={selectedConvo.assignedAgentId || ""}
                    onChange={(e) =>
                      handleAssignAgent(
                        selectedConvo.id,
                        e.target.value ? e.target.value : null,
                      )
                    }
                    className="text-xs font-semibold py-1.5 pl-3 pr-7 rounded-xl bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 cursor-pointer focus:outline-none shadow-2xs"
                  >
                    <option value="">Assign Agent (Auto)</option>
                    {agents.map((ag) => (
                      <option key={ag.id} value={ag.id}>
                        {ag.name} ({ag.role})
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="h-3.5 w-3.5 text-slate-400 absolute right-2 top-2.5 pointer-events-none" />
                </div>

                {/* Human Takeover Toggle Switch */}
                <button
                  onClick={() =>
                    handleTakeover(selectedConvo.id, selectedConvo.status)
                  }
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all cursor-pointer shadow-2xs ${
                    selectedConvo.status === "HUMAN"
                      ? "bg-amber-500 text-white border-amber-600 shadow-amber-500/20"
                      : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
                  }`}
                >
                  {selectedConvo.status === "HUMAN" ? (
                    <UserCheck className="h-3.5 w-3.5" />
                  ) : (
                    <Bot className="h-3.5 w-3.5" />
                  )}
                  <span>
                    {selectedConvo.status === "HUMAN"
                      ? "Human Takeover (Active)"
                      : "AI Auto (Live)"}
                  </span>
                </button>

                {/* Close/Reopen thread */}
                <button
                  onClick={() =>
                    handleTakeover(
                      selectedConvo.id,
                      selectedConvo.status,
                      selectedConvo.status === "CLOSED" ? "OPEN" : "CLOSED",
                    )
                  }
                  className={`text-xs px-2.5 py-1.5 rounded-xl border font-semibold transition-colors cursor-pointer ${
                    selectedConvo.status === "CLOSED"
                      ? "bg-emerald-50 border-emerald-200 text-emerald-700 hover:bg-emerald-100"
                      : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  {selectedConvo.status === "CLOSED" ? "Reopen" : "Close"}
                </button>
              </div>
            </div>

            {/* Human Takeover Alert Banner */}
            {selectedConvo.status === "HUMAN" && (
              <div className="bg-amber-50 border-b border-amber-200 px-5 py-2.5 flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-medium text-amber-800">
                  <ShieldAlert className="h-4 w-4 shrink-0 text-amber-600" />
                  <span>
                    Human Takeover Active: AI auto-replies are paused for this lead. You are currently typing directly to WhatsApp.
                  </span>
                </div>
                <button
                  onClick={() =>
                    handleTakeover(selectedConvo.id, "HUMAN", "OPEN")
                  }
                  className="text-xs font-bold text-amber-800 underline hover:text-amber-900 ml-4 shrink-0 cursor-pointer"
                >
                  Resume AI Auto-Reply
                </button>
              </div>
            )}

            {/* Message Feed Canvas */}
            <div className="flex-1 overflow-y-auto p-5 space-y-4 bg-slate-50/50">
              {loadingMessages ? (
                <ChatMessagesSkeleton />
              ) : messages.length === 0 ? (
                <div className="text-center py-24 space-y-2">
                  <Bot className="h-8 w-8 text-slate-400 mx-auto" />
                  <p className="text-xs font-bold text-slate-700">
                    No messages in this chat yet.
                  </p>
                  <p className="text-[11px] text-slate-400">
                    Send a direct reply or attach a brochure below.
                  </p>
                </div>
              ) : (
                messages.map((msg) => {
                  const isInbound = msg.direction === "IN";
                  const isAI = msg.sender === "AI";
                  const isAgent = msg.sender === "AGENT";

                  return (
                    <div
                      key={msg.id}
                      className={`flex flex-col ${
                        isInbound ? "items-start" : "items-end"
                      }`}
                    >
                      {/* Sender label */}
                      <div className="flex items-center gap-1 text-[10px] font-semibold text-slate-400 px-1 mb-1">
                        {isInbound ? (
                          <>
                            <User className="h-2.5 w-2.5 text-slate-500" />
                            <span>{selectedConvo.lead.name || "Lead"}</span>
                          </>
                        ) : isAI ? (
                          <>
                            <Bot className="h-2.5 w-2.5 text-blue-600" />
                            <span className="text-blue-600 font-bold">
                              AI AUTO-AGENT
                            </span>
                          </>
                        ) : isAgent ? (
                          <>
                            <UserCheck className="h-2.5 w-2.5 text-emerald-600" />
                            <span className="text-emerald-700 font-bold">
                              HUMAN AGENT
                            </span>
                          </>
                        ) : (
                          <span>SYSTEM</span>
                        )}
                        <span>·</span>
                        <span>
                          {new Date(msg.timestamp).toLocaleTimeString([], {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </span>
                      </div>

                      {/* Speech Bubble */}
                      <div
                        className={`max-w-md lg:max-w-xl rounded-2xl px-4 py-3 text-xs leading-relaxed transition-all shadow-xs ${
                          isInbound
                            ? "bg-white text-slate-900 border border-slate-200/90 rounded-tl-sm"
                            : isAI
                              ? "bg-blue-600 text-white rounded-tr-sm"
                              : "bg-emerald-600 text-white rounded-tr-sm"
                        }`}
                      >
                        {/* Media Attachment Previews */}
                        {msg.mediaUrl && (
                          <div className="mb-2.5 rounded-xl overflow-hidden border border-black/10">
                            {msg.mediaType === "image" ||
                            msg.mediaUrl.match(/\.(jpeg|jpg|png|webp)$/i) ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={msg.mediaUrl}
                                alt="Attachment"
                                className="max-h-64 w-full object-cover cursor-pointer hover:opacity-95 transition-opacity"
                                onClick={() =>
                                  msg.mediaUrl && window.open(msg.mediaUrl, "_blank")
                                }
                              />
                            ) : msg.mediaType === "video" ||
                              msg.mediaUrl.match(/\.(mp4|webm|mov)$/i) ? (
                              <video
                                src={msg.mediaUrl}
                                controls
                                className="max-h-64 w-full rounded-lg"
                              />
                            ) : (
                              <a
                                href={msg.mediaUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="flex items-center gap-2 p-2.5 bg-black/10 hover:bg-black/20 text-white rounded-lg transition-colors"
                              >
                                <Download className="h-4 w-4" />
                                <span className="font-medium underline truncate">
                                  Download Attached File
                                </span>
                              </a>
                            )}
                          </div>
                        )}

                        <p className="whitespace-pre-wrap">{msg.body}</p>

                        {!isInbound && (
                          <div className="flex justify-end mt-1 text-[10px]">
                            {msg.readAt ? (
                              // Blue double tick — read
                              <span title="Read"><CheckCheck className="h-3 w-3 text-blue-300" /></span>
                            ) : msg.deliveredAt ? (
                              // Grey double tick — delivered
                              <span title="Delivered"><CheckCheck className="h-3 w-3 text-white/60" /></span>
                            ) : (
                              // Single faint tick — sent/queued
                              <span title="Sent"><CheckCheck className="h-3 w-3 text-white/30" /></span>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Composer Footer */}
            <div className="p-4 border-t border-slate-200 bg-white">
              {/* Media Attachment Staging Chip */}
              {attachedMedia && (
                <div className="mb-3 flex items-center justify-between p-2.5 bg-slate-50 border border-slate-200 rounded-xl">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 border border-blue-200 flex items-center justify-center shrink-0">
                      {attachedMedia.type === "image" ? (
                        <ImageIcon className="h-4 w-4" />
                      ) : (
                        <FileText className="h-4 w-4" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-slate-900 truncate">
                        {attachedMedia.name}
                      </p>
                      <p className="text-[10px] text-slate-400 uppercase font-mono">
                        Ready to dispatch
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => setAttachedMedia(null)}
                    className="p-1 text-slate-400 hover:text-slate-600 rounded-lg"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              )}

              <form onSubmit={handleSendMessage} className="flex items-center gap-2">
                {/* File Attachment Button */}
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleFileUpload}
                  className="hidden"
                  accept="image/*,video/*,.pdf,.doc,.docx"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploadingMedia || sending}
                  title="Attach property brochure, floorplan or video"
                  className="p-2.5 text-slate-500 hover:text-slate-900 border border-slate-200 hover:bg-slate-50 rounded-xl transition-colors cursor-pointer"
                >
                  {uploadingMedia ? (
                    <Loader2 className="h-4 w-4 animate-spin text-blue-600" />
                  ) : (
                    <Paperclip className="h-4 w-4" />
                  )}
                </button>

                {/* Text Input */}
                <input
                  type="text"
                  placeholder="Type message to reply directly... (Press Enter to send)"
                  value={inputMessage}
                  onChange={(e) => setInputMessage(e.target.value)}
                  disabled={sending}
                  className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-500 focus:bg-white transition-all shadow-2xs"
                />

                {/* Send Button */}
                <button
                  type="submit"
                  disabled={
                    (!inputMessage.trim() && !attachedMedia) ||
                    sending ||
                    uploadingMedia
                  }
                  className="p-2.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl disabled:opacity-40 transition-all cursor-pointer shadow-sm shadow-blue-500/20 shrink-0"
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
          <div className="flex-1 flex flex-col justify-center items-center p-8 text-center space-y-3">
            <div className="w-14 h-14 rounded-2xl bg-white border border-slate-200 flex items-center justify-center text-blue-600 shadow-xs">
              <Bot className="h-7 w-7" />
            </div>
            <h3 className="text-sm font-bold text-slate-900">
              Select a conversation to start chatting
            </h3>
            <p className="text-xs text-slate-500 max-w-sm">
              Pick an active WhatsApp lead thread from the left column to inspect messages, initiate human takeover, or assign agents.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
