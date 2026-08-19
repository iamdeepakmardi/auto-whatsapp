"use client";

import React, { useState } from "react";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import {
  Bot,
  ArrowRight,
  Database,
  Check,
  Zap,
  Sparkles,
  Layers,
  Cpu,
  Table,
  ArrowUpRight,
} from "lucide-react";

export default function LandingPage() {
  // Simulator State
  const [simulatorText, setSimulatorText] = useState("");
  const [simulatorMessages, setSimulatorMessages] = useState<
    Array<{ sender: "user" | "ai" | "system"; text: string }>
  >([
    {
      sender: "user",
      text: "Hello! Is the 3 BHK layout available for Prestige Greens? What is the booking fee?",
    },
    {
      sender: "ai",
      text: "Hi Suresh! Yes, the 3 BHK units are 1800 sqft. The booking token is 10% under our construction plan.",
    },
  ]);
  const [simulatorTyping, setSimulatorTyping] = useState(false);
  const [simulatorOverride, setSimulatorOverride] = useState(false);

  // ROI Calculator State
  const [leadsVolume, setLeadsVolume] = useState(250);

  // FAQ Accordion State
  const [activeFaq, setActiveFaq] = useState<number | null>(null);

  const faqs = [
    {
      q: "How does the AI sync with my Google Sheets inventory?",
      a: "Our app uses secure Google APIs to listen for changes on your sheet. The second you update a price or add a property row, the system chunks the text, computes embeddings, and updates the AI knowledge base dynamically.",
    },
    {
      q: "Can I connect multiple agents to the same WhatsApp number?",
      a: "Yes. Our dashboard includes a multi-agent shared team inbox. Leads are routed dynamically based on region or availability, and any agent can view active chats and override the AI with a single click.",
    },
    {
      q: "Are my clients' chat records private and secure?",
      a: "Absolutely. All messages pass through official Meta APIs and are encrypted. Data stored on our servers is strictly sandboxed by client tenant accounts, ensuring other clients cannot access your database.",
    },
    {
      q: "Is there a limit on standard WhatsApp message templates?",
      a: "No. You can configure arbitrary utility, marketing, and authentication templates using Meta Cloud API parameters. All triggers are managed programmatically from our portal.",
    },
  ];

  const handleSimulatorSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!simulatorText.trim()) return;

    const query = simulatorText;
    setSimulatorMessages((prev) => [...prev, { sender: "user", text: query }]);
    setSimulatorText("");

    if (simulatorOverride) {
      setTimeout(() => {
        setSimulatorMessages((prev) => [
          ...prev,
          {
            sender: "system",
            text: "🚨 Messages queued. A human broker will reply shortly.",
          },
        ]);
      }, 800);
      return;
    }

    setSimulatorTyping(true);

    setTimeout(() => {
      let reply =
        "Thanks for asking! I'm reviewing our inventory sheet. Could you tell me your preferred floor level?";
      const lowerQuery = query.toLowerCase();
      if (
        lowerQuery.includes("price") ||
        lowerQuery.includes("cost") ||
        lowerQuery.includes("how much")
      ) {
        reply =
          "Our records indicate standard units in Prestige Greens range from $180,000 to $260,000, with flexible EMI options.";
      } else if (
        lowerQuery.includes("visit") ||
        lowerQuery.includes("schedule") ||
        lowerQuery.includes("tour")
      ) {
        reply =
          "I'd be glad to schedule a visit! We have openings tomorrow at 2:00 PM. Would that work for you?";
      }
      setSimulatorMessages((prev) => [...prev, { sender: "ai", text: reply }]);
      setSimulatorTyping(false);
    }, 1200);
  };

  const toggleOverride = () => {
    const nextState = !simulatorOverride;
    setSimulatorOverride(nextState);
    setSimulatorMessages((prev) => [
      ...prev,
      {
        sender: "system",
        text: nextState
          ? "🚨 Human Takeover Activated. AI automation paused."
          : "🤖 AI Autopilot Restored. Automatic answers reactivated.",
      },
    ]);
  };

  // ROI calculations
  const hoursSaved = Math.round((leadsVolume * 15) / 60); // 15 mins per lead manual follow-up
  const estimatedConversionBoost = Math.round(leadsVolume * 0.08); // 8% average boost

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-50 font-sans selection:bg-zinc-800 selection:text-white flex flex-col relative overflow-x-hidden">
      {/* Global Navbar */}
      <Navbar />

      {/* SECTION 1: Hero Section */}
      <section className="relative pt-20 pb-16 md:pt-28 md:pb-24 border-b border-zinc-900 bg-zinc-950">
        {/* Glow backdrop */}
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[350px] bg-gradient-to-tr from-violet-600 to-indigo-600 rounded-full blur-[140px] opacity-10 pointer-events-none" />

        <div className="max-w-7xl mx-auto px-6 relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            {/* Hero text */}
            <div className="lg:col-span-7 space-y-6 text-left">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-zinc-900 border border-zinc-800 rounded-full text-zinc-300 text-xs font-semibold uppercase tracking-wider">
                <Zap className="h-3.5 w-3.5 text-zinc-400" />
                Real Estate Leads Automation
              </div>

              <h1 className="text-3xl sm:text-4xl md:text-6xl font-semibold tracking-tight text-white leading-tight">
                Convert Property Leads <br />
                <span className="text-zinc-400 bg-gradient-to-r from-violet-400 to-indigo-300 bg-clip-text text-transparent">
                  Instantly on WhatsApp.
                </span>
              </h1>

              <p className="text-xs sm:text-sm md:text-base text-zinc-400 max-w-xl leading-relaxed">
                Ingest leads from Google Sheets, Meta Forms, or CSVs. Send
                instant localized greetings, answer complex property questions
                with verified RAG AI, and step in with one-click broker
                overrides.
              </p>

              <div className="flex flex-row gap-3 pt-2">
                <a
                  href="mailto:deepakmardi22@gmail.com"
                  id="hero-primary-cta"
                  className="px-5 py-3 bg-zinc-100 hover:bg-zinc-200 text-zinc-950 text-xs font-semibold rounded-lg transition-colors flex items-center justify-center gap-1.5"
                >
                  Contact Sales
                  <ArrowRight className="h-3.5 w-3.5" />
                </a>
                <a
                  href="#playground"
                  id="hero-secondary-cta"
                  className="px-5 py-3 bg-zinc-900 border border-zinc-800 hover:bg-zinc-850 text-zinc-300 hover:text-white text-xs font-semibold rounded-lg transition-colors flex items-center justify-center"
                >
                  Try WhatsApp Simulator
                </a>
              </div>

              {/* Quick Metrics Grid */}
              <div className="grid grid-cols-3 gap-6 pt-10 border-t border-zinc-900 max-w-md">
                <div>
                  <p className="text-2xl font-bold text-white font-mono">
                    100%
                  </p>
                  <p className="text-[9px] text-zinc-500 font-semibold uppercase tracking-wider mt-0.5">
                    Zero-Hallucination RAG
                  </p>
                </div>
                <div>
                  <p className="text-2xl font-bold text-white font-mono">
                    &lt; 3s
                  </p>
                  <p className="text-[9px] text-zinc-500 font-semibold uppercase tracking-wider mt-0.5">
                    Response Speed
                  </p>
                </div>
                <div>
                  <p className="text-2xl font-bold text-white font-mono">
                    Free
                  </p>
                  <p className="text-[9px] text-zinc-500 font-semibold uppercase tracking-wider mt-0.5">
                    Developer Tier
                  </p>
                </div>
              </div>
            </div>

            {/* Visual Phone Mockup preview */}
            <div className="lg:col-span-5 flex justify-center lg:justify-end">
              <div className="w-80 bg-zinc-950 border border-zinc-850 rounded-3xl p-3 shadow-2xl relative">
                <div className="absolute -top-3 -right-3 h-10 w-10 bg-violet-500/10 border border-violet-500/20 rounded-full flex items-center justify-center text-violet-400 animate-pulse">
                  <Sparkles className="h-5 w-5" />
                </div>

                <div className="bg-zinc-900 rounded-2xl overflow-hidden border border-zinc-800 flex flex-col h-[400px]">
                  {/* Header */}
                  <div className="bg-zinc-950 px-4 py-3 border-b border-zinc-850 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="h-7 w-7 rounded-full bg-zinc-800 border border-zinc-700 flex items-center justify-center text-zinc-300 font-bold text-xs">
                        AI
                      </div>
                      <div>
                        <h4 className="text-[10px] font-semibold text-white">
                          Agent Autopilot
                        </h4>
                        <p className="text-[8px] text-zinc-400">
                          Powered by RAG
                        </p>
                      </div>
                    </div>
                    <span className="px-1.5 py-0.5 bg-emerald-950 text-emerald-400 border border-emerald-900/60 rounded text-[7px] font-medium uppercase tracking-wider">
                      Online
                    </span>
                  </div>

                  {/* Message stack */}
                  <div className="flex-1 p-3 space-y-3 overflow-y-auto text-[10px] bg-zinc-950/40">
                    <div className="flex justify-start">
                      <div className="bg-zinc-950 border border-zinc-850 rounded-lg px-3 py-2 text-zinc-300 max-w-[85%]">
                        Are booking slots for Acme heights penthouse still open?
                      </div>
                    </div>
                    <div className="flex justify-end">
                      <div className="bg-zinc-800 border border-zinc-700 text-zinc-100 rounded-lg px-3 py-2 max-w-[85%]">
                        Checking listings database... Yes, 2 penthouses are
                        available starting from $420k. Booking deposit is 10%.
                      </div>
                    </div>
                    <div className="flex justify-start">
                      <div className="bg-zinc-950 border border-zinc-850 rounded-lg px-3 py-2 text-zinc-300 max-w-[85%]">
                        Can I schedule a site tour tomorrow at 3 PM?
                      </div>
                    </div>
                    <div className="text-center">
                      <span className="px-2 py-0.5 bg-zinc-900 border border-zinc-850 text-zinc-400 rounded text-[7px] font-medium tracking-wide uppercase">
                        🚨 Switched to Human Takeover
                      </span>
                    </div>
                  </div>

                  {/* Input line */}
                  <div className="p-2.5 bg-zinc-950 border-t border-zinc-850 text-zinc-550 text-[8px] flex items-center justify-between">
                    <span>Broker has entered chat...</span>
                    <div className="h-5 w-5 bg-zinc-850 border border-zinc-800 rounded flex items-center justify-center text-zinc-400">
                      →
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 2: Capabilities Overview */}
      <section
        id="features"
        className="py-20 border-b border-zinc-900 bg-zinc-950/20"
      >
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-left space-y-3 max-w-2xl mb-16">
            <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">
              Core Capabilities
            </span>
            <h2 className="text-2xl sm:text-3xl font-semibold text-white tracking-tight">
              Smarter Lead Conversations, Fully Automated
            </h2>
            <p className="text-xs sm:text-sm text-zinc-450 leading-relaxed">
              Equip your sales team with automated vector lookup and fluid
              broker takeover interfaces to engage real estate clients.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Capability 1 */}
            <Link
              href="/features/ai-agent"
              className="bg-zinc-900/30 border border-zinc-900 hover:border-zinc-850 p-6 rounded-2xl transition-all duration-300 space-y-4 group"
            >
              <div className="h-10 w-10 bg-zinc-900 border border-zinc-800 text-zinc-400 group-hover:text-violet-400 group-hover:border-violet-500/20 rounded-xl flex items-center justify-center transition-colors">
                <Bot className="h-5 w-5" />
              </div>
              <div className="space-y-1.5">
                <h3 className="text-sm font-semibold text-white flex items-center gap-1.5">
                  AI Conversational Agent
                  <ArrowUpRight className="h-3.5 w-3.5 opacity-0 group-hover:opacity-100 transition-opacity" />
                </h3>
                <p className="text-xs text-zinc-450 leading-relaxed">
                  Engage buyer queries using intent classification models
                  trained on localized property details. Set boundaries, select
                  tone, and schedule site tours automagically.
                </p>
              </div>
            </Link>

            {/* Capability 2 */}
            <Link
              href="/features/knowledge-base"
              className="bg-zinc-900/30 border border-zinc-900 hover:border-zinc-850 p-6 rounded-2xl transition-all duration-300 space-y-4 group"
            >
              <div className="h-10 w-10 bg-zinc-900 border border-zinc-800 text-zinc-400 group-hover:text-violet-400 group-hover:border-violet-500/20 rounded-xl flex items-center justify-center transition-colors">
                <Sparkles className="h-5 w-5" />
              </div>
              <div className="space-y-1.5">
                <h3 className="text-sm font-semibold text-white flex items-center gap-1.5">
                  RAG Knowledge Base
                  <ArrowUpRight className="h-3.5 w-3.5 opacity-0 group-hover:opacity-100 transition-opacity" />
                </h3>
                <p className="text-xs text-zinc-450 leading-relaxed">
                  Sync inventory brochures, FAQs, and spec sheets. We extract
                  structure, compute vector dimensions, and inject reference
                  facts to prevent hallucinated pricing logs.
                </p>
              </div>
            </Link>

            {/* Capability 3 */}
            <Link
              href="/features/lead-routing"
              className="bg-zinc-900/30 border border-zinc-900 hover:border-zinc-850 p-6 rounded-2xl transition-all duration-300 space-y-4 group"
            >
              <div className="h-10 w-10 bg-zinc-900 border border-zinc-800 text-zinc-400 group-hover:text-violet-400 group-hover:border-violet-500/20 rounded-xl flex items-center justify-center transition-colors">
                <Layers className="h-5 w-5" />
              </div>
              <div className="space-y-1.5">
                <h3 className="text-sm font-semibold text-white flex items-center gap-1.5">
                  Smart Lead Routing
                  <ArrowUpRight className="h-3.5 w-3.5 opacity-0 group-hover:opacity-100 transition-opacity" />
                </h3>
                <p className="text-xs text-zinc-450 leading-relaxed">
                  Assign leads round-robin to active brokers. Features real-time
                  desk notifications, status pipelines, and a shared team inbox
                  for unified override execution.
                </p>
              </div>
            </Link>
          </div>
        </div>
      </section>

      {/* SECTION 3: Integration Hub */}
      <section
        id="integrations"
        className="py-20 border-b border-zinc-900 bg-zinc-950"
      >
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-left space-y-3 max-w-2xl mb-16">
            <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">
              Integrations
            </span>
            <h2 className="text-2xl sm:text-3xl font-semibold text-white tracking-tight">
              Connect to Your Existing Sales Stack
            </h2>
            <p className="text-xs sm:text-sm text-zinc-450 leading-relaxed">
              No developer required. Integrate sheets and CRMs directly to
              coordinate lead ingestion and webhook logs.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Integration 1 */}
            <Link
              href="/features/sheets-sync"
              className="bg-zinc-900/10 border border-zinc-900 hover:border-zinc-850 p-6 rounded-2xl transition-all duration-300 space-y-4 group"
            >
              <div className="h-10 w-10 bg-zinc-900 border border-zinc-800 text-zinc-400 group-hover:text-amber-400 group-hover:border-amber-500/20 rounded-xl flex items-center justify-center transition-colors">
                <Table className="h-5 w-5" />
              </div>
              <div className="space-y-1.5">
                <h3 className="text-sm font-semibold text-white flex items-center gap-1.5">
                  Google Sheets Sync
                  <ArrowUpRight className="h-3.5 w-3.5 opacity-0 group-hover:opacity-100 transition-opacity" />
                </h3>
                <p className="text-xs text-zinc-450 leading-relaxed">
                  Row additions start campaigns. Columns map dynamically. Syncs
                  chat history back to Google Sheets automatically to avoid
                  copy-paste errors.
                </p>
              </div>
            </Link>

            {/* Integration 2 */}
            <Link
              href="/features/crm-sync"
              className="bg-zinc-900/10 border border-zinc-900 hover:border-zinc-850 p-6 rounded-2xl transition-all duration-300 space-y-4 group"
            >
              <div className="h-10 w-10 bg-zinc-900 border border-zinc-800 text-zinc-400 group-hover:text-blue-400 group-hover:border-blue-500/20 rounded-xl flex items-center justify-center transition-colors">
                <Cpu className="h-5 w-5" />
              </div>
              <div className="space-y-1.5">
                <h3 className="text-sm font-semibold text-white flex items-center gap-1.5">
                  Multi-Channel CRM Sync
                  <ArrowUpRight className="h-3.5 w-3.5 opacity-0 group-hover:opacity-100 transition-opacity" />
                </h3>
                <p className="text-xs text-zinc-450 leading-relaxed">
                  Log chats inside Salesforce, HubSpot & Zoho timelines. Enrich
                  records, synchronize property preferences, and advance
                  pipeline cards dynamically.
                </p>
              </div>
            </Link>

            {/* Integration 3 */}
            <Link
              href="/features/developer-api"
              className="bg-zinc-900/10 border border-zinc-900 hover:border-zinc-850 p-6 rounded-2xl transition-all duration-300 space-y-4 group"
            >
              <div className="h-10 w-10 bg-zinc-900 border border-zinc-800 text-zinc-400 group-hover:text-cyan-400 group-hover:border-cyan-500/20 rounded-xl flex items-center justify-center transition-colors">
                <Database className="h-5 w-5" />
              </div>
              <div className="space-y-1.5">
                <h3 className="text-sm font-semibold text-white flex items-center gap-1.5">
                  Developer API & Webhooks
                  <ArrowUpRight className="h-3.5 w-3.5 opacity-0 group-hover:opacity-100 transition-opacity" />
                </h3>
                <p className="text-xs text-zinc-450 leading-relaxed">
                  Scoped keys and signature webhooks for developers.
                  Programmatically dispatch template sequences and receive
                  delivery event logs instantly.
                </p>
              </div>
            </Link>
          </div>
        </div>
      </section>

      {/* SECTION 4: WhatsApp Interactive Playground */}
      <section
        id="playground"
        className="py-20 border-b border-zinc-900 bg-zinc-950/20"
      >
        <div className="max-w-7xl mx-auto px-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            {/* Playground description */}
            <div className="lg:col-span-5 space-y-6 text-left">
              <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                Interactive Console
              </span>
              <h2 className="text-2xl sm:text-3xl font-semibold text-white tracking-tight">
                Try the WhatsApp Agent in Real-Time
              </h2>
              <p className="text-xs sm:text-sm text-zinc-450 leading-relaxed">
                Test client-agent interaction loops. Type questions in the
                WhatsApp phone panel, send, and examine the AI response. Or
                trigger human override to halt autopilot updates.
              </p>

              <div className="bg-zinc-900/50 border border-zinc-900 rounded-xl p-4 space-y-3.5">
                <p className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 flex items-center gap-1.5">
                  <span
                    className={`h-2 w-2 rounded-full ${simulatorOverride ? "bg-emerald-500 animate-pulse" : "bg-violet-500"}`}
                  />
                  {simulatorOverride
                    ? "Manual Takeover Enabled"
                    : "RAG Autopilot Engaged"}
                </p>
                <p className="text-xs text-zinc-400 leading-relaxed">
                  Click below to switch routing policies. In manual override,
                  the AI auto-reply turns off, allowing agents to respond
                  directly.
                </p>
                <button
                  onClick={toggleOverride}
                  id="playground-override-btn"
                  className={`w-full py-2 border rounded-lg text-xs font-semibold transition-all ${
                    simulatorOverride
                      ? "bg-zinc-100 border-zinc-200 text-zinc-950 hover:bg-zinc-200"
                      : "bg-zinc-900 border-zinc-800 text-zinc-200 hover:bg-zinc-850"
                  }`}
                >
                  {simulatorOverride
                    ? "Engage RAG Autopilot"
                    : "Trigger Manual Override"}
                </button>
              </div>
            </div>

            {/* Interactive Phone Widget */}
            <div className="lg:col-span-7 flex justify-center lg:justify-end">
              <div className="w-full max-w-md bg-zinc-900/30 border border-zinc-900 rounded-2xl p-4 shadow-2xl">
                <div className="bg-zinc-950 rounded-xl overflow-hidden border border-zinc-850 flex flex-col h-[380px]">
                  {/* Phone Header */}
                  <div className="bg-zinc-900 px-4 py-2.5 border-b border-zinc-850 flex justify-between items-center text-[10px]">
                    <div className="flex items-center gap-2">
                      <div className="h-6 w-6 rounded-full bg-zinc-850 flex items-center justify-center font-bold text-zinc-300">
                        {simulatorOverride ? "M" : "A"}
                      </div>
                      <div>
                        <p className="font-semibold text-white">
                          {simulatorOverride
                            ? "Broker Arjun (Manual)"
                            : "Priya (AI Assistant)"}
                        </p>
                        <p className="text-[7px] text-zinc-500 font-mono">
                          {simulatorOverride
                            ? "Human Mode Override"
                            : "Vector Database Active"}
                        </p>
                      </div>
                    </div>
                    <span className="text-[8px] bg-zinc-900 px-2 py-0.5 rounded border border-zinc-850 font-bold uppercase tracking-wider text-zinc-400">
                      Mock Channel
                    </span>
                  </div>

                  {/* Chat Content Panel */}
                  <div className="flex-1 p-3.5 space-y-3 overflow-y-auto text-[10px] bg-zinc-950/20">
                    {simulatorMessages.map((msg, idx) => (
                      <div
                        key={idx}
                        className={`flex ${
                          msg.sender === "user"
                            ? "justify-end"
                            : msg.sender === "ai"
                              ? "justify-start"
                              : "justify-center"
                        }`}
                      >
                        {msg.sender === "system" ? (
                          <span className="px-2 py-0.5 bg-zinc-900 border border-zinc-850/60 rounded text-[7px] text-zinc-550 uppercase font-mono max-w-[90%] text-center">
                            {msg.text}
                          </span>
                        ) : (
                          <div
                            className={`rounded-lg px-3 py-1.5 leading-relaxed max-w-[85%] ${
                              msg.sender === "user"
                                ? "bg-zinc-800 text-white"
                                : "bg-zinc-900 border border-zinc-850 text-zinc-300 animate-in fade-in"
                            }`}
                          >
                            <p className="text-[6px] font-bold text-zinc-500 uppercase tracking-wide mb-0.5">
                              {msg.sender === "user" ? "Lead" : "Priya (RAG)"}
                            </p>
                            {msg.text}
                          </div>
                        )}
                      </div>
                    ))}
                    {simulatorTyping && (
                      <div className="flex justify-start">
                        <div className="bg-zinc-900/60 border border-zinc-850 text-zinc-500 rounded-lg px-3 py-1.5 italic animate-pulse">
                          AI is reading sheet indices...
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Input Form */}
                  <form
                    onSubmit={handleSimulatorSubmit}
                    className="p-2 bg-zinc-900 border-t border-zinc-850 flex gap-2"
                  >
                    <input
                      type="text"
                      id="playground-input"
                      value={simulatorText}
                      onChange={(e) => setSimulatorText(e.target.value)}
                      placeholder="Type 'What is the price?' or 'Schedule a site tour'"
                      className="flex-1 bg-zinc-950 border border-zinc-800 rounded-lg px-2.5 py-1.5 text-xs focus:outline-none focus:border-zinc-700 text-zinc-200"
                    />
                    <button
                      type="submit"
                      id="playground-send-btn"
                      className="px-3 py-1.5 bg-zinc-100 hover:bg-zinc-200 text-zinc-950 text-xs font-semibold rounded-lg flex items-center justify-center shrink-0"
                    >
                      Send
                    </button>
                  </form>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 5: Core Architecture Flow */}
      <section className="py-20 border-b border-zinc-900 bg-zinc-950">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center space-y-3 max-w-2xl mx-auto mb-16">
            <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">
              How It Works
            </span>
            <h2 className="text-2xl sm:text-3xl font-semibold text-white tracking-tight">
              A Seamless Pipeline from Lead to Close
            </h2>
            <p className="text-xs text-zinc-400 leading-relaxed">
              We coordinate lead discovery and instant chat automation under one
              dashboard layout.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-8 text-center md:text-left relative">
            {/* Step 1 */}
            <div className="space-y-3">
              <div className="flex flex-col md:flex-row items-center gap-2">
                <span className="h-6 w-6 rounded-full bg-zinc-100 text-zinc-950 font-bold font-mono text-[10px] flex items-center justify-center shrink-0">
                  01
                </span>
                <h4 className="text-xs font-bold uppercase tracking-wider text-zinc-200">
                  Ingest Data
                </h4>
              </div>
              <p className="text-xs text-zinc-450 leading-relaxed">
                Connect your Google Sheets lead roster or paste raw CSV
                listings. Rows queue automatically.
              </p>
            </div>

            {/* Step 2 */}
            <div className="space-y-3">
              <div className="flex flex-col md:flex-row items-center gap-2">
                <span className="h-6 w-6 rounded-full bg-zinc-100 text-zinc-950 font-bold font-mono text-[10px] flex items-center justify-center shrink-0">
                  02
                </span>
                <h4 className="text-xs font-bold uppercase tracking-wider text-zinc-200">
                  Extract Context
                </h4>
              </div>
              <p className="text-xs text-zinc-450 leading-relaxed">
                Our RAG search parses spreadsheets to locate details like layout
                maps, amenities, and booking fees.
              </p>
            </div>

            {/* Step 3 */}
            <div className="space-y-3">
              <div className="flex flex-col md:flex-row items-center gap-2">
                <span className="h-6 w-6 rounded-full bg-zinc-100 text-zinc-950 font-bold font-mono text-[10px] flex items-center justify-center shrink-0">
                  03
                </span>
                <h4 className="text-xs font-bold uppercase tracking-wider text-zinc-200">
                  Engage AI
                </h4>
              </div>
              <p className="text-xs text-zinc-450 leading-relaxed">
                AI composes a reply in under 3 seconds, incorporating localized
                language patterns to welcome leads.
              </p>
            </div>

            {/* Step 4 */}
            <div className="space-y-3">
              <div className="flex flex-col md:flex-row items-center gap-2">
                <span className="h-6 w-6 rounded-full bg-zinc-100 text-zinc-950 font-bold font-mono text-[10px] flex items-center justify-center shrink-0">
                  04
                </span>
                <h4 className="text-xs font-bold uppercase tracking-wider text-zinc-200">
                  Human Handshake
                </h4>
              </div>
              <p className="text-xs text-zinc-450 leading-relaxed">
                Brokers can step in via our unified inbox dashboard, triggering
                one-click manual overrides immediately.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 6: ROI Calculator */}
      <section className="py-20 border-b border-zinc-900 bg-zinc-950/20">
        <div className="max-w-5xl mx-auto px-6">
          <div className="bg-zinc-900/25 border border-zinc-900 rounded-3xl p-8 md:p-12 hover:border-zinc-850 transition-colors">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
              {/* Slider panel */}
              <div className="lg:col-span-7 space-y-6">
                <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                  Performance Metrics
                </span>
                <h2 className="text-2xl font-semibold text-white tracking-tight">
                  Calculate Your Automations ROI
                </h2>
                <p className="text-xs text-zinc-450 leading-relaxed">
                  Drag the slider to match your estimated monthly inbound lead
                  volume and review estimated savings and conversion statistics.
                </p>

                <div className="space-y-2 pt-2">
                  <div className="flex justify-between items-center text-xs font-mono">
                    <span className="text-zinc-450 uppercase text-[9px] font-bold">
                      Monthly Leads Volume
                    </span>
                    <span className="text-white font-bold text-sm">
                      {leadsVolume} Leads
                    </span>
                  </div>
                  <input
                    type="range"
                    min="50"
                    max="2000"
                    step="50"
                    value={leadsVolume}
                    onChange={(e) => setLeadsVolume(Number(e.target.value))}
                    className="w-full h-1.5 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-zinc-100"
                  />
                  <div className="flex justify-between text-[9px] text-zinc-650 font-semibold">
                    <span>50 Leads</span>
                    <span>1,000 Leads</span>
                    <span>2,000 Leads</span>
                  </div>
                </div>
              </div>

              {/* Outputs panel */}
              <div className="lg:col-span-5 bg-zinc-950 border border-zinc-850 rounded-2xl p-6 space-y-6">
                <div className="space-y-1">
                  <p className="text-3xl font-bold font-mono text-white leading-none">
                    {hoursSaved}{" "}
                    <span className="text-xs font-normal text-zinc-400">
                      Hours
                    </span>
                  </p>
                  <p className="text-[9px] text-zinc-500 uppercase tracking-wider font-bold">
                    Broker Time Saved / Month
                  </p>
                </div>
                <div className="space-y-1 border-t border-zinc-900 pt-4">
                  <p className="text-3xl font-bold font-mono text-emerald-400 leading-none">
                    +{estimatedConversionBoost}{" "}
                    <span className="text-xs font-normal text-zinc-400">
                      Bookings
                    </span>
                  </p>
                  <p className="text-[9px] text-zinc-500 uppercase tracking-wider font-bold">
                    Estimated Conversion Boost
                  </p>
                </div>
                <div className="space-y-1 border-t border-zinc-900 pt-4">
                  <p className="text-3xl font-bold font-mono text-white leading-none">
                    $0.00
                  </p>
                  <p className="text-[9px] text-zinc-500 uppercase tracking-wider font-bold">
                    Extra Integration Fees
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 7: Security & Compliance Panel */}
      <section className="py-20 border-b border-zinc-900 bg-zinc-950/40">
        <div className="max-w-7xl mx-auto px-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-5 space-y-5 text-left">
              <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                Trust & Security
              </span>
              <h2 className="text-2xl sm:text-3xl font-semibold text-white tracking-tight">
                Enterprise-Grade Privacy & Compliance
              </h2>
              <p className="text-xs sm:text-sm text-zinc-450 leading-relaxed">
                We handle private broker documents and customer conversation
                histories with strict compliance.
              </p>
            </div>

            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-6">
              {/* Security card 1 */}
              <div className="bg-zinc-900/20 border border-zinc-900 p-5 rounded-xl space-y-2">
                <Check className="h-4 w-4 text-zinc-300" />
                <h4 className="text-xs font-semibold text-white uppercase tracking-wider">
                  End-to-End Encryption
                </h4>
                <p className="text-[10px] text-zinc-450 leading-relaxed">
                  Message contents are encrypted during transport and at rest.
                  We never sell lead details.
                </p>
              </div>

              {/* Security card 2 */}
              <div className="bg-zinc-900/20 border border-zinc-900 p-5 rounded-xl space-y-2">
                <Check className="h-4 w-4 text-zinc-300" />
                <h4 className="text-xs font-semibold text-white uppercase tracking-wider">
                  Tenant Sandboxing
                </h4>
                <p className="text-[10px] text-zinc-450 leading-relaxed">
                  Database keys are strictly partitioned. Your vector embeddings
                  are safe from crosstalk.
                </p>
              </div>

              {/* Security card 3 */}
              <div className="bg-zinc-900/20 border border-zinc-900 p-5 rounded-xl space-y-2">
                <Check className="h-4 w-4 text-zinc-300" />
                <h4 className="text-xs font-semibold text-white uppercase tracking-wider">
                  Compliance API
                </h4>
                <p className="text-[10px] text-zinc-450 leading-relaxed">
                  Satisfies deletion regulations. Purge user histories
                  programmatically with simple calls.
                </p>
              </div>

              {/* Security card 4 */}
              <div className="bg-zinc-900/20 border border-zinc-900 p-5 rounded-xl space-y-2">
                <Check className="h-4 w-4 text-zinc-300" />
                <h4 className="text-xs font-semibold text-white uppercase tracking-wider">
                  Official WhatsApp Business
                </h4>
                <p className="text-[10px] text-zinc-450 leading-relaxed">
                  Leverages legitimate Cloud API endpoints ensuring official
                  compliance and zero phone blocks.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 8: Testimonials Grid */}
      <section className="py-20 border-b border-zinc-900 bg-zinc-950">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center space-y-3 max-w-2xl mx-auto mb-16">
            <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">
              Testimonials
            </span>
            <h2 className="text-2xl sm:text-3xl font-semibold text-white tracking-tight">
              Trusted by Top Brokerages
            </h2>
            <p className="text-xs text-zinc-400 leading-relaxed">
              Read how real estate teams automate greetings and close
              properties.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Testimonial 1 */}
            <div className="bg-zinc-900/20 border border-zinc-900 hover:border-zinc-850 p-6 rounded-2xl space-y-4 transition-colors">
              <p className="text-xs text-zinc-300 italic leading-relaxed">
                &quot;We synced our developer brochure sheet and were shocked at
                the accuracy. Priya handles over 80% of off-hour queries
                instantly.&quot;
              </p>
              <div className="flex items-center gap-3">
                <div className="h-8 w-8 rounded-full bg-zinc-800 flex items-center justify-center font-bold text-xs">
                  SM
                </div>
                <div>
                  <h4 className="text-xs font-semibold text-white">
                    Suresh Mehta
                  </h4>
                  <p className="text-[9px] text-zinc-500 uppercase tracking-wider font-semibold">
                    Director, Acme Realty
                  </p>
                </div>
              </div>
            </div>

            {/* Testimonial 2 */}
            <div className="bg-zinc-900/20 border border-zinc-900 hover:border-zinc-850 p-6 rounded-2xl space-y-4 transition-colors">
              <p className="text-xs text-zinc-300 italic leading-relaxed">
                &quot;The one-click human takeover is incredibly smooth. I see
                client conversations in real time, type a reply, and AI steps
                aside instantly.&quot;
              </p>
              <div className="flex items-center gap-3">
                <div className="h-8 w-8 rounded-full bg-zinc-800 flex items-center justify-center font-bold text-xs">
                  AK
                </div>
                <div>
                  <h4 className="text-xs font-semibold text-white">
                    Aditi Kulkarni
                  </h4>
                  <p className="text-[9px] text-zinc-500 uppercase tracking-wider font-semibold">
                    Lead Broker, Vertex Homes
                  </p>
                </div>
              </div>
            </div>

            {/* Testimonial 3 */}
            <div className="bg-zinc-900/20 border border-zinc-900 hover:border-zinc-850 p-6 rounded-2xl space-y-4 transition-colors">
              <p className="text-xs text-zinc-300 italic leading-relaxed">
                &quot;Connecting lead columns on our sheets was simple. Within
                minutes, new entries received high-fidelity greetings on
                WhatsApp.&quot;
              </p>
              <div className="flex items-center gap-3">
                <div className="h-8 w-8 rounded-full bg-zinc-800 flex items-center justify-center font-bold text-xs">
                  RK
                </div>
                <div>
                  <h4 className="text-xs font-semibold text-white">
                    Rahul Kapoor
                  </h4>
                  <p className="text-[9px] text-zinc-500 uppercase tracking-wider font-semibold">
                    Sales Ops, Paramount Realty
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION: FAQ Accordion */}
      <section
        id="faq"
        className="py-20 border-b border-zinc-900 bg-zinc-950/20"
      >
        <div className="max-w-3xl mx-auto px-6">
          <div className="text-center space-y-3 max-w-2xl mx-auto mb-16">
            <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">
              FAQ
            </span>
            <h2 className="text-2xl sm:text-3xl font-semibold text-white tracking-tight">
              Frequently Asked Questions
            </h2>
            <p className="text-xs text-zinc-450 leading-relaxed font-medium">
              Everything you need to know about the product, sync setup, and
              billing cycles.
            </p>
          </div>

          <div className="space-y-4">
            {faqs.map((faq, idx) => (
              <div
                key={idx}
                className="bg-zinc-900/10 border border-zinc-900 hover:border-zinc-850 p-5 rounded-xl transition-all duration-200 cursor-pointer"
                onClick={() => setActiveFaq(activeFaq === idx ? null : idx)}
              >
                <div className="flex justify-between items-center">
                  <h4 className="text-xs font-semibold text-zinc-200 uppercase tracking-wider select-none">
                    {faq.q}
                  </h4>
                  <span className="text-zinc-500 text-sm shrink-0 ml-4 select-none">
                    {activeFaq === idx ? "−" : "+"}
                  </span>
                </div>
                {activeFaq === idx && (
                  <p className="text-xs text-zinc-400 mt-3 leading-relaxed animate-in fade-in duration-200">
                    {faq.a}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION 9: Final Conversion CTA */}
      <section className="py-24 bg-zinc-950 relative overflow-hidden border-b border-zinc-900">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[300px] bg-gradient-to-tr from-violet-600 to-indigo-600 rounded-full blur-[120px] opacity-10 pointer-events-none" />

        <div className="max-w-4xl mx-auto px-6 relative z-10">
          <div className="bg-zinc-900/40 border border-zinc-900 hover:border-zinc-850 p-8 md:p-12 rounded-3xl text-center space-y-6 transition-colors">
            <h2 className="text-2xl sm:text-4xl font-semibold text-white tracking-tight">
              Ready to Accelerate Your Property Sales?
            </h2>
            <p className="text-xs sm:text-sm text-zinc-400 max-w-xl mx-auto leading-relaxed">
              Deploy your WhatsApp agent in under 10 minutes. Sync your first
              lead sheet for free on our developer tier.
            </p>
            <div className="flex flex-row justify-center gap-3 pt-2">
              <a
                href="mailto:deepakmardi22@gmail.com"
                id="footer-cta-primary"
                className="px-5 py-3 bg-zinc-100 hover:bg-zinc-200 text-zinc-950 text-xs font-semibold rounded-lg transition-colors flex items-center justify-center gap-1.5"
              >
                Contact Sales
                <ArrowRight className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Global Footer */}
      <Footer />
    </div>
  );
}
