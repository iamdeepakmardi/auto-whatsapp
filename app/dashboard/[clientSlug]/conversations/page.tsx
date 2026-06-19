// app/dashboard/[clientSlug]/conversations/page.tsx
"use client";

import React, { useEffect, useState, useRef } from "react";
import { useParams } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { Send, User, Bot, AlertCircle } from "lucide-react";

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

  const messagesEndRef = useRef<HTMLDivElement>(null);

  // 1. Fetch Conversations list
  const fetchConversations = async () => {
    try {
      const res = await fetch(
        `/api/clients/${clientSlug}/conversations?status=${filter}&query=${searchQuery}`,
      );
      const data = await res.json();
      if (res.ok) {
        setConversations(data.conversations);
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
        setMessages(data.messages);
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

  // 3. Supabase Realtime subscription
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

  const handleSendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!replyText.trim() || !selectedConvoId) return;

    setSending(true);
    try {
      const res = await fetch(
        `/api/clients/${clientSlug}/conversations/${selectedConvoId}/messages`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ bodyText: replyText }),
        },
      );

      if (res.ok) {
        setReplyText("");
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

  return (
    <div className="h-[82vh] flex border border-zinc-900 bg-zinc-950 rounded-xl overflow-hidden">
      {/* Left panel - conversations list */}
      <div
        className={`w-full md:w-76 border-r border-zinc-900 flex flex-col bg-zinc-950 shrink-0 ${selectedConvoId ? "hidden md:flex" : "flex"}`}
      >
        <div className="p-3.5 border-b border-zinc-900 flex gap-1.5 bg-zinc-950">
          {["ALL", "OPEN", "HUMAN", "CLOSED"].map((f) => (
            <button
              key={f}
              onClick={() =>
                setFilter(f as "OPEN" | "HUMAN" | "CLOSED" | "ALL")
              }
              className={`flex-1 py-1 rounded text-[9px] font-semibold transition-colors ${
                filter === f
                  ? "bg-zinc-100 text-zinc-950"
                  : "text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900"
              }`}
            >
              {f === "OPEN" ? "AI" : f}
            </button>
          ))}
        </div>
        <div className="p-3.5 border-b border-zinc-900 bg-zinc-950">
          <input
            type="text"
            placeholder="Search leads..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-zinc-950 border border-zinc-900 rounded-lg py-1.5 px-3 text-xs focus:outline-none focus:border-zinc-550 text-white placeholder-zinc-650"
          />
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-zinc-900/60">
          {loadingList ? (
            <div className="flex justify-center items-center py-20">
              <div className="animate-spin rounded-full h-5 w-5 border-t-2 border-b-2 border-zinc-500" />
            </div>
          ) : conversations.length === 0 ? (
            <div className="text-center py-20 text-zinc-500 text-[10px]">
              No active conversations.
            </div>
          ) : (
            conversations.map((convo) => {
              const latestMsg = convo.messages?.[0];
              const isSelected = convo.id === selectedConvoId;
              return (
                <div
                  key={convo.id}
                  onClick={() => setSelectedConvoId(convo.id)}
                  className={`p-4 cursor-pointer transition-colors flex flex-col justify-between border-b border-zinc-900/40 ${
                    isSelected
                      ? "bg-zinc-900 text-white"
                      : "hover:bg-zinc-900/30 text-zinc-350"
                  }`}
                >
                  <div className="flex justify-between items-start">
                    <span className="font-semibold text-xs truncate max-w-[130px] text-white">
                      {convo.lead.name}
                    </span>
                    <span
                      className={`inline-flex px-1.5 py-0.5 rounded text-[8px] font-semibold border ${
                        convo.status === "OPEN"
                          ? "bg-zinc-950 border-zinc-800 text-zinc-400"
                          : convo.status === "HUMAN"
                            ? "bg-yellow-950/20 border-yellow-900/30 text-yellow-500"
                            : "bg-zinc-950 border-zinc-900 text-zinc-500"
                      }`}
                    >
                      {convo.status === "OPEN" ? "AI" : convo.status}
                    </span>
                  </div>
                  <p className="text-[9px] text-zinc-500 mt-1 font-mono">
                    {convo.lead.phone}
                  </p>
                  <p className="text-xs text-zinc-400 line-clamp-1 mt-2.5">
                    {latestMsg ? latestMsg.body : "No messages yet"}
                  </p>
                  {convo.lastMessageAt && (
                    <span className="text-[8px] text-zinc-650 text-right mt-2.5 block">
                      {new Date(convo.lastMessageAt).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Right panel - active message thread */}
      <div
        className={`flex-1 flex flex-col bg-zinc-950 ${selectedConvoId ? "flex" : "hidden md:flex"}`}
      >
        {selectedConvo ? (
          <>
            {/* Header */}
            <div className="px-6 py-4 border-b border-zinc-900 flex justify-between items-center bg-zinc-950">
              <div className="flex items-center gap-3">
                {/* Back button for mobile */}
                <button
                  type="button"
                  onClick={() => setSelectedConvoId(null)}
                  className="md:hidden p-1.5 rounded-lg border border-zinc-800 text-zinc-400 hover:text-white hover:bg-zinc-900 text-xs font-semibold mr-1.5 transition-colors"
                >
                  ← Back
                </button>
                <div>
                  <h3 className="text-sm font-bold text-white">
                    {selectedConvo.lead.name}
                  </h3>
                  <div className="flex flex-col sm:flex-row sm:items-center gap-1.5 mt-0.5">
                    <span className="text-[9px] text-zinc-500 font-mono">
                      {selectedConvo.lead.phone}
                    </span>
                    {selectedConvo.lead.notes && (
                      <span className="text-[9px] text-zinc-400 bg-zinc-900 border border-zinc-850 px-2 py-0.5 rounded sm:ml-2">
                        <span className="text-zinc-550 font-bold uppercase mr-1">
                          Note:
                        </span>
                        {selectedConvo.lead.notes}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-3">
                {/* Agent Assignment Dropdown */}
                <div className="flex items-center gap-1.5">
                  <span className="text-[10px] text-zinc-500 uppercase font-bold tracking-wider">
                    Assign:
                  </span>
                  <select
                    value={selectedConvo.agentAssignment?.agent?.id || ""}
                    onChange={(e) =>
                      handleAssignAgent(selectedConvo.id, e.target.value)
                    }
                    className="bg-zinc-950 border border-zinc-850 rounded-lg py-1 px-2.5 text-xs text-zinc-300 focus:outline-none focus:border-zinc-550 font-sans"
                  >
                    <option value="">Unassigned</option>
                    {agents.map((agent) => (
                      <option key={agent.id} value={agent.id}>
                        {agent.name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Takeover Toggle */}
                <button
                  onClick={() =>
                    handleTakeover(selectedConvo.id, selectedConvo.status)
                  }
                  disabled={takeoverLoading}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold border flex items-center gap-1.5 transition-colors ${
                    selectedConvo.status === "HUMAN"
                      ? "bg-yellow-950/20 border-yellow-900/30 text-yellow-500 hover:bg-yellow-950/40"
                      : "border-zinc-800 text-zinc-300 hover:text-white hover:bg-zinc-900 bg-zinc-950"
                  }`}
                >
                  {selectedConvo.status === "HUMAN" ? (
                    <User className="h-3.5 w-3.5" />
                  ) : (
                    <Bot className="h-3.5 w-3.5" />
                  )}
                  {selectedConvo.status === "HUMAN"
                    ? "Handoff Active (Human)"
                    : "Let AI Respond"}
                </button>

                {/* Close/Reopen Toggle */}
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
                    className="px-3 py-1.5 rounded-lg text-xs font-semibold border border-zinc-800 text-red-400 hover:text-red-300 hover:bg-zinc-900 bg-zinc-950 transition-colors"
                  >
                    Close Chat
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
                    className="px-3 py-1.5 rounded-lg text-xs font-semibold border border-zinc-800 text-green-400 hover:text-green-300 hover:bg-zinc-900 bg-zinc-950 transition-colors"
                  >
                    Reopen Chat
                  </button>
                )}
              </div>
            </div>

            {/* Message Feed */}
            <div className="flex-1 overflow-y-auto p-6 space-y-4 bg-zinc-950/20">
              {loadingMessages ? (
                <div className="flex justify-center items-center py-20">
                  <div className="animate-spin rounded-full h-6 w-6 border-t-2 border-b-2 border-zinc-500" />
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
                        className={`max-w-md rounded-xl px-4 py-2.5 text-xs ${
                          isIncoming
                            ? "bg-zinc-900 border border-zinc-850 text-zinc-200 rounded-tl-none"
                            : msg.sender === "AI"
                              ? "bg-zinc-100 text-zinc-950 rounded-tr-none font-medium"
                              : msg.sender === "SYSTEM"
                                ? "bg-zinc-900 border border-zinc-800 text-zinc-400 rounded-tr-none"
                                : "bg-zinc-800 text-zinc-100 rounded-tr-none"
                        }`}
                      >
                        <div className="flex justify-between items-center gap-6 mb-1 text-[8px] opacity-70">
                          <span className="font-bold uppercase tracking-wide">
                            {isIncoming ? "Lead" : msg.sender}
                          </span>
                          <span>
                            {new Date(msg.timestamp).toLocaleTimeString([], {
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </span>
                        </div>
                        {msg.mediaUrl && (
                          <div className="mb-2 max-w-full rounded-lg overflow-hidden border border-zinc-800 bg-zinc-950">
                            {msg.mediaType === "image" ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={msg.mediaUrl}
                                alt="Message media attachment"
                                className="max-h-60 w-full object-cover cursor-pointer hover:opacity-90 transition-opacity"
                                onClick={() =>
                                  window.open(msg.mediaUrl!, "_blank")
                                }
                              />
                            ) : msg.mediaType === "video" ? (
                              <video
                                src={msg.mediaUrl}
                                controls
                                className="max-h-60 w-full object-contain"
                              />
                            ) : (
                              <a
                                href={msg.mediaUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="flex items-center gap-2 p-2.5 hover:bg-zinc-900 transition-colors text-[11px] font-medium text-zinc-300"
                              >
                                📂 View Document Brochure
                              </a>
                            )}
                          </div>
                        )}
                        <p className="leading-relaxed whitespace-pre-wrap">
                          {msg.body}
                        </p>
                      </div>
                    </div>
                  );
                })
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Input Bar */}
            <div className="p-4 border-t border-zinc-900 bg-zinc-950">
              {selectedConvo.status === "OPEN" ? (
                <div className="bg-zinc-900/60 border border-zinc-900 text-zinc-400 p-3 rounded-lg flex items-center justify-between text-xs">
                  <span className="flex items-center gap-2">
                    <Bot className="h-3.5 w-3.5 shrink-0" />
                    AI engine is managing replies for this lead.
                  </span>
                  <button
                    onClick={() =>
                      handleTakeover(selectedConvo.id, selectedConvo.status)
                    }
                    className="px-2.5 py-1 bg-zinc-900 border border-zinc-800 hover:bg-zinc-800 text-zinc-200 font-semibold rounded-lg transition-colors"
                  >
                    Takeover
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSendReply} className="flex gap-2">
                  <input
                    type="text"
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    placeholder="Type message to send via WhatsApp..."
                    className="flex-1 bg-zinc-950 border border-zinc-900 rounded-lg px-3.5 py-2 text-xs focus:outline-none focus:border-zinc-550 text-white placeholder-zinc-650"
                  />
                  <button
                    type="submit"
                    disabled={sending || !replyText.trim()}
                    className="px-4 py-2 bg-zinc-100 hover:bg-zinc-200 text-zinc-950 rounded-lg text-xs font-semibold flex items-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    <Send className="h-3.5 w-3.5" />
                    Send
                  </button>
                </form>
              )}
            </div>
          </>
        ) : (
          <div className="flex-1 flex flex-col justify-center items-center text-zinc-500">
            <AlertCircle className="h-8 w-8 text-zinc-800 mb-2.5" />
            <p className="text-[10px]">
              Select a conversation thread to view the chat feed.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
