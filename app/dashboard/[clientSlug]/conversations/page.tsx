// app/dashboard/[clientSlug]/conversations/page.tsx
"use client";

import React, { useEffect, useState, useRef } from "react";
import { useParams } from "next/navigation";
import { supabase } from "@/lib/supabase";
import {
  Send,
  User,
  Bot,
  AlertCircle,
  CheckCircle2,
  ShieldAlert,
} from "lucide-react";

interface Message {
  id: string;
  conversationId: string;
  direction: "IN" | "OUT";
  sender: "AI" | "AGENT" | "SYSTEM";
  body: string;
  timestamp: string;
  waMessageId?: string | null;
}

interface Lead {
  name: string;
  phone: string;
  status: string;
}

interface Conversation {
  id: string;
  status: "OPEN" | "HUMAN" | "CLOSED";
  lastMessageAt: string;
  lead: Lead;
  messages: Message[];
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

  // Send state
  const [replyText, setReplyText] = useState("");
  const [sending, setSending] = useState(false);
  const [takeoverLoading, setTakeoverLoading] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  // 1. Fetch Conversations list
  const fetchConversations = async () => {
    try {
      const res = await fetch(
        `/api/clients/${clientSlug}/conversations?status=${filter}`,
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
    fetchConversations();
  }, [filter, clientSlug]);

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
      fetchMessages(selectedConvoId);
    }
  }, [selectedConvoId]);

  // Scroll anchoring
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // 3. Supabase Realtime subscription for incoming/outgoing messages
  useEffect(() => {
    if (!selectedConvoId) return;

    console.log(
      `🔌 Subscribing to Supabase Realtime updates for conversation: ${selectedConvoId}`,
    );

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
          // Append new message to local state if not already present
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
      .subscribe((status) => {
        console.log(`Realtime channel status: ${status}`);
      });

    return () => {
      console.log(
        `🔌 Unsubscribing from Realtime for conversation: ${selectedConvoId}`,
      );
      supabase.removeChannel(channel);
    };
  }, [selectedConvoId]);

  // Also subscribe to changes in the conversations list to re-order/update previews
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
          // Trigger quick refresh of conversation items
          fetchConversations();
        },
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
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
        // Realtime inserts update the thread, but let's toggle list mode instantly
        fetchConversations();
      } else {
        const data = await res.json();
        alert(data.error || "Failed to send message");
      }
    } catch (err) {
      alert("Network error. Failed to reply.");
    } finally {
      setSending(false);
    }
  };

  const handleTakeover = async (id: string, currentStatus: string) => {
    setTakeoverLoading(true);
    const targetStatus = currentStatus === "HUMAN" ? "OPEN" : "HUMAN";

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
        // Update local object status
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

  const selectedConvo = conversations.find((c) => c.id === selectedConvoId);

  return (
    <div className="h-[80vh] flex border border-slate-800/80 bg-slate-900/20 backdrop-blur-xl rounded-2xl overflow-hidden shadow-2xl">
      {/* Left panel - conversations list */}
      <div className="w-80 border-r border-slate-800 flex flex-col bg-slate-950/40">
        <div className="p-4 border-b border-slate-800 flex gap-2">
          {["ALL", "OPEN", "HUMAN", "CLOSED"].map((f: any) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`flex-1 py-1 rounded-md text-[10px] font-bold border transition-all ${
                filter === f
                  ? "bg-blue-600 border-transparent text-white"
                  : "border-slate-800 text-gray-400 hover:text-white bg-slate-900/10"
              }`}
            >
              {f}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-slate-850">
          {loadingList ? (
            <div className="flex justify-center items-center py-20">
              <div className="animate-spin rounded-full h-6 w-6 border-t-2 border-b-2 border-blue-500" />
            </div>
          ) : conversations.length === 0 ? (
            <div className="text-center py-20 text-gray-500 text-xs">
              No active chats found.
            </div>
          ) : (
            conversations.map((convo) => {
              const latestMsg = convo.messages?.[0];
              const isSelected = convo.id === selectedConvoId;
              return (
                <div
                  key={convo.id}
                  onClick={() => setSelectedConvoId(convo.id)}
                  className={`p-4 cursor-pointer hover:bg-slate-900/40 transition-all flex flex-col justify-between ${
                    isSelected
                      ? "bg-slate-900/60 border-l-4 border-blue-500 pl-3"
                      : ""
                  }`}
                >
                  <div className="flex justify-between items-start">
                    <span className="font-semibold text-xs text-white truncate max-w-[140px]">
                      {convo.lead.name}
                    </span>
                    <span
                      className={`inline-flex px-1.5 py-0.5 rounded text-[8px] font-bold ${
                        convo.status === "OPEN"
                          ? "bg-blue-500/10 text-blue-400 border border-blue-500/20"
                          : convo.status === "HUMAN"
                            ? "bg-yellow-500/10 text-yellow-400 border border-yellow-500/20"
                            : "bg-gray-500/10 text-gray-400 border border-gray-500/20"
                      }`}
                    >
                      {convo.status === "OPEN" ? "AI" : convo.status}
                    </span>
                  </div>
                  <p className="text-[10px] text-gray-400 line-clamp-1 mt-1 font-mono">
                    {convo.lead.phone}
                  </p>
                  <p className="text-xs text-gray-500 line-clamp-1 mt-2">
                    {latestMsg ? latestMsg.body : "No messages yet"}
                  </p>
                  {convo.lastMessageAt && (
                    <span className="text-[9px] text-gray-600 text-right mt-2 block">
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
      <div className="flex-1 flex flex-col bg-slate-950/20">
        {selectedConvo ? (
          <>
            {/* Header */}
            <div className="px-6 py-4 border-b border-slate-800 flex justify-between items-center bg-slate-950/40">
              <div>
                <h3 className="text-sm font-bold text-white">
                  {selectedConvo.lead.name}
                </h3>
                <p className="text-[10px] text-gray-400 font-mono mt-0.5">
                  {selectedConvo.lead.phone}
                </p>
              </div>

              <div className="flex items-center gap-3">
                <button
                  onClick={() =>
                    handleTakeover(selectedConvo.id, selectedConvo.status)
                  }
                  disabled={takeoverLoading}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold border flex items-center gap-1.5 transition-all ${
                    selectedConvo.status === "HUMAN"
                      ? "bg-yellow-600 border-transparent text-white"
                      : "border-slate-800 text-gray-400 hover:text-white bg-slate-900/20"
                  }`}
                >
                  {selectedConvo.status === "HUMAN" ? (
                    <User className="h-3.5 w-3.5" />
                  ) : (
                    <Bot className="h-3.5 w-3.5" />
                  )}
                  {selectedConvo.status === "HUMAN"
                    ? "Takeover Active (Human)"
                    : "Let AI Handle"}
                </button>
              </div>
            </div>

            {/* Message Feed */}
            <div className="flex-1 overflow-y-auto p-6 space-y-4 bg-slate-950/10">
              {loadingMessages ? (
                <div className="flex justify-center items-center py-20">
                  <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-blue-500" />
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
                        className={`max-w-md rounded-2xl px-4 py-2.5 text-xs shadow-md ${
                          isIncoming
                            ? "bg-slate-900 border border-slate-850 text-gray-200 rounded-bl-none"
                            : msg.sender === "AI"
                              ? "bg-blue-600/90 text-white rounded-br-none"
                              : msg.sender === "SYSTEM"
                                ? "bg-slate-800/80 text-gray-300 rounded-br-none border border-slate-700"
                                : "bg-indigo-650/90 text-white rounded-br-none"
                        }`}
                      >
                        <div className="flex justify-between items-center gap-6 mb-1 text-[9px] opacity-70">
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
            <div className="p-4 border-t border-slate-850 bg-slate-950/40">
              {selectedConvo.status === "OPEN" ? (
                <div className="bg-blue-500/10 border border-blue-500/20 text-blue-400 p-3 rounded-xl flex items-center justify-between text-xs">
                  <span className="flex items-center gap-2">
                    <Bot className="h-4 w-4 shrink-0 animate-pulse" />
                    AI engine is currently handling replies for this lead.
                  </span>
                  <button
                    onClick={() =>
                      handleTakeover(selectedConvo.id, selectedConvo.status)
                    }
                    className="px-2.5 py-1 bg-blue-600/25 border border-blue-500/40 hover:bg-blue-600 text-white font-semibold rounded-lg transition-all"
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
                    className="flex-1 bg-slate-950 border border-slate-850 rounded-xl px-4 py-2.5 text-xs focus:outline-none focus:border-blue-500 text-white"
                  />
                  <button
                    type="submit"
                    disabled={sending || !replyText.trim()}
                    className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <Send className="h-4 w-4" />
                    Send
                  </button>
                </form>
              )}
            </div>
          </>
        ) : (
          <div className="flex-1 flex flex-col justify-center items-center text-gray-500">
            <AlertCircle className="h-10 w-10 text-slate-800 mb-3" />
            <p className="text-xs">
              Select a conversation thread to view the chat feed.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
