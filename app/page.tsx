"use client";

import React, { useState, useRef } from "react";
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
  ShieldCheck,
  Calendar,
  FileText,
  UserCheck,
  Lock,
  ChevronRight,
  Send,
  Building2,
  Sliders,
  CheckCheck,
} from "lucide-react";

interface SimulatorMessage {
  id: string;
  sender: "user" | "ai" | "broker" | "system";
  text: string;
  mediaType?: "floorplan" | "brochure" | "slots";
  mediaData?: {
    title?: string;
    sub?: string;
    url?: string;
    slots?: string[];
  };
  time: string;
}

export default function LandingPage() {
  // -------------------------------------------------------------
  // Simulator State
  // -------------------------------------------------------------
  const [simulatorText, setSimulatorText] = useState("");
  const [simulatorOverride, setSimulatorOverride] = useState(false);
  const [simulatorTyping, setSimulatorTyping] = useState(false);
  const messageCounterRef = useRef(100);

  const initialMessages: SimulatorMessage[] = [
    {
      id: "1",
      sender: "user",
      text: "Hi, I saw your Instagram ad for Grandview Palms. Are the 3 BHK corner units still available?",
      time: "10:42 AM",
    },
    {
      id: "2",
      sender: "ai",
      text: "Hello! Yes, we have 4 units of 3 BHK corner residences remaining at Grandview Palms (1,840 sq.ft, East-facing). Prices start at $380,000 with a 10% launch booking token.",
      time: "10:42 AM",
    },
    {
      id: "3",
      sender: "user",
      text: "Can you send the floor plan and the project brochure?",
      time: "10:43 AM",
    },
    {
      id: "4",
      sender: "ai",
      text: "Here is the architectural 3 BHK layout and the complete project brochure verified from our RAG inventory.",
      mediaType: "floorplan",
      mediaData: {
        title: "Grandview Palms - 3 BHK Corner Layout (1,840 sq.ft)",
        sub: "Verified RERA: PRM/KA/RERA/1251 • PDF Architecture Spec",
      },
      time: "10:43 AM",
    },
  ];

  const [messages, setMessages] = useState<SimulatorMessage[]>(initialMessages);

  const presetQueries = [
    "What is the EMI schedule & payment plan?",
    "Can I schedule a site visit tomorrow?",
    "I want to speak with a human broker directly",
  ];

  const handleSendMessage = (textToSend?: string) => {
    const text = (textToSend || simulatorText).trim();
    if (!text) return;

    messageCounterRef.current += 1;
    const userMsg: SimulatorMessage = {
      id: `msg-${messageCounterRef.current}`,
      sender: "user",
      text: text,
      time: "Just now",
    };

    setMessages((prev) => [...prev, userMsg]);
    if (!textToSend) setSimulatorText("");

    if (simulatorOverride) {
      setTimeout(() => {
        messageCounterRef.current += 1;
        setMessages((prev) => [
          ...prev,
          {
            id: `msg-${messageCounterRef.current}`,
            sender: "broker",
            text: "Hello! Broker Arjun here. I have taken over this chat to assist you with custom payment terms.",
            time: "Just now",
          },
        ]);
      }, 600);
      return;
    }

    setSimulatorTyping(true);

    setTimeout(() => {
      const lower = text.toLowerCase();
      let response: SimulatorMessage;
      messageCounterRef.current += 1;
      const respId = `msg-${messageCounterRef.current}`;

      if (
        lower.includes("human") ||
        lower.includes("broker") ||
        lower.includes("agent") ||
        lower.includes("manager") ||
        lower.includes("negotiat") ||
        lower.includes("person")
      ) {
        setSimulatorOverride(true);
        response = {
          id: respId,
          sender: "system",
          text: "🚨 Auto-Handoff Triggered: Intent matched 'Human Broker'. AI paused. Broker Arjun assigned.",
          time: "Just now",
        };
      } else if (
        lower.includes("visit") ||
        lower.includes("tour") ||
        lower.includes("schedule") ||
        lower.includes("tomorrow")
      ) {
        response = {
          id: respId,
          sender: "ai",
          text: "I checked our broker calendar for tomorrow. Here are 3 available site visit slots. Tap below to confirm:",
          mediaType: "slots",
          mediaData: {
            slots: [
              "Tomorrow at 11:00 AM",
              "Tomorrow at 2:30 PM",
              "Tomorrow at 4:30 PM",
            ],
          },
          time: "Just now",
        };
      } else if (
        lower.includes("emi") ||
        lower.includes("payment") ||
        lower.includes("price") ||
        lower.includes("cost")
      ) {
        response = {
          id: respId,
          sender: "ai",
          text: "We offer a flexible 20:80 builder subvention scheme. Booking token is 10%, 10% upon foundation agreement, and remaining 80% on possession with pre-approved banking partners (HDFC, SBI, ICICI).",
          time: "Just now",
        };
      } else {
        response = {
          id: respId,
          sender: "ai",
          text: "Standard possession commences Q4 2026. Would you like me to book a private site visit or send the complete price breakdown for all tower configurations?",
          time: "Just now",
        };
      }

      setMessages((prev) => [...prev, response]);
      setSimulatorTyping(false);
    }, 900);
  };

  const handleSlotSelect = (slot: string) => {
    messageCounterRef.current += 1;
    const userSlotId = `msg-${messageCounterRef.current}`;
    messageCounterRef.current += 1;
    const confirmSlotId = `msg-${messageCounterRef.current}`;

    setMessages((prev) => [
      ...prev,
      {
        id: userSlotId,
        sender: "user",
        text: `Book slot: ${slot}`,
        time: "Just now",
      },
      {
        id: confirmSlotId,
        sender: "ai",
        text: `✅ Confirmed! Your site tour is scheduled for ${slot}. A Google Calendar invite and property location pin have been sent to your WhatsApp. A reminder will be sent 1 hour prior.`,
        time: "Just now",
      },
    ]);
  };

  const toggleTakeover = () => {
    const nextState = !simulatorOverride;
    setSimulatorOverride(nextState);
    messageCounterRef.current += 1;
    const toggleMsgId = `msg-${messageCounterRef.current}`;

    setMessages((prev) => [
      ...prev,
      {
        id: toggleMsgId,
        sender: "system",
        text: nextState
          ? "🚨 Manual Broker Takeover Active — AI automation suspended. Real human broker typing."
          : "🤖 AI Autopilot Restored — 24/7 autonomous RAG replies reactivated.",
        time: "Just now",
      },
    ]);
  };

  // -------------------------------------------------------------
  // ROI Calculator State
  // -------------------------------------------------------------
  const [leadsVolume, setLeadsVolume] = useState(350);

  const hoursSavedPerMonth = Math.round((leadsVolume * 14) / 60);
  const recoveredInquiries = Math.round(leadsVolume * 0.42);
  const additionalSiteVisits = Math.round(leadsVolume * 0.08);

  // -------------------------------------------------------------
  // Knowledge Base Demo State
  // -------------------------------------------------------------
  const [activeKbTab, setActiveKbTab] = useState<
    "pricing" | "floorplan" | "rera" | "amenities"
  >("pricing");

  const kbDocs = {
    pricing: {
      source: "Grandview_Master_Inventory_2026.xlsx (Row 42)",
      matchedFact:
        "Grandview Palms 3 BHK (1,840 sq.ft) priced at $380,000. Launch discount 5% applicable for bookings before end of month.",
      confidence: "99.4% Cosine Match",
      vectorDim: "384-dim (pgvector)",
    },
    floorplan: {
      source: "Architectural_Drawings_Tower_B.pdf (Page 4)",
      matchedFact:
        "3 BHK Unit Type A features East-facing master balcony, Italian marble flooring, and dedicated maid's quarters.",
      confidence: "98.8% Cosine Match",
      vectorDim: "384-dim (pgvector)",
    },
    rera: {
      source: "Legal_Compliance_RERA_Certificate.pdf",
      matchedFact:
        "Registration No: PRM/KA/RERA/1251/2026. Title verified with zero encumbrances. Phase 1 delivery deadline Q4 2026.",
      confidence: "100.0% Exact Match",
      vectorDim: "384-dim (pgvector)",
    },
    amenities: {
      source: "Clubhouse_Spec_Sheet_v2.docx",
      matchedFact:
        "35,000 sq.ft clubhouse with Olympic-sized temperature-controlled pool, 2 squash courts, and EV charging bays.",
      confidence: "97.6% Cosine Match",
      vectorDim: "384-dim (pgvector)",
    },
  };

  // -------------------------------------------------------------
  // FAQ State
  // -------------------------------------------------------------
  const [activeFaq, setActiveFaq] = useState<number | null>(0);

  const faqs = [
    {
      q: "How does Heirview guarantee the AI never invents fake prices or sold-out units?",
      a: "Heirview runs on strict PostgreSQL + pgvector RAG (Retrieval-Augmented Generation). The AI is strictly bound to your uploaded property sheets, PDFs, and brochures. If a lead asks a question outside your verified inventory documents, the system refuses to guess and instantly offers to route the lead to a human broker.",
    },
    {
      q: "Will our WhatsApp phone number get banned by Meta?",
      a: "No. Unlike unauthorized scrapers or unofficial WhatsApp Web automation bots, Heirview operates strictly on the official Meta WhatsApp Cloud API with HMAC SHA-256 webhook validation and pre-approved template message delivery. Your number is 100% compliant with Meta Business Policies.",
    },
    {
      q: "How fast is the 1-click human broker takeover?",
      a: "Instantaneous (0ms latency). The moment an agent clicks 'Take Over' or types a message inside our Live Shared Inbox, the conversation state is switched from OPEN to HUMAN mode. The AI immediately ceases automatic replies so your broker has total control.",
    },
    {
      q: "Can Heirview automatically book site tours in Google Calendar?",
      a: "Yes. With native OAuth2 Google Calendar integration, the AI checks your team's real-time free/busy availability, proposes 3 interactive WhatsApp slot buttons to the buyer, and creates a confirmed Google Calendar event with Google Meet/Site tour location pins and automatic 1-hour WhatsApp reminders.",
    },
    {
      q: "How does two-way Google Sheets synchronization work?",
      a: "You simply link your Google Sheet. When new lead rows appear (from Meta Ads, 99acres, MagicBricks, or CSVs), Heirview automatically triggers an immediate personalized outreach. Lead replies, budget categories, and qualification stages are written back into your Google Sheet in real time without needing Zapier.",
    },
    {
      q: "Can multiple sales agents manage conversations on the same WhatsApp number?",
      a: "Yes. Our multi-tenant dashboard includes a shared live inbox with round-robin lead assignment, status pipelines (New, Contacted, Qualified, Tour Booked, Converted), and individual agent seats.",
    },
  ];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans selection:bg-sky-100 selection:text-sky-900 flex flex-col relative overflow-x-hidden">
      {/* Navigation */}
      <Navbar />

      {/* ------------------------------------------------------------- */}
      {/* SECTION 1: LIGHT HERO SECTION */}
      {/* ------------------------------------------------------------- */}
      <section className="relative pt-12 pb-20 md:pt-20 md:pb-28 border-b border-slate-200 bg-white overflow-hidden">
        {/* Subtle Light Grid Background */}
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#f1f5f9_1px,transparent_1px),linear-gradient(to_bottom,#f1f5f9_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,#000_70%,transparent_100%)] opacity-80 pointer-events-none" />

        {/* Ambient Top Glow */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[350px] bg-gradient-to-b from-sky-100/70 via-blue-50/40 to-transparent rounded-full blur-3xl pointer-events-none" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-8 items-center">
            {/* Left Copy & Conversion CTAs */}
            <div className="lg:col-span-7 space-y-6 text-left">
              {/* Category Pill with Official Logo mark */}
              <div className="inline-flex items-center gap-2.5 px-3.5 py-1.5 bg-slate-50 border border-slate-200 rounded-full text-slate-700 text-xs font-semibold shadow-xs">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/logo-transparent.png"
                  alt="Heirview"
                  className="h-4 w-4 object-contain"
                />
                <span>Real Estate AI CRM</span>
                <span className="text-slate-300">•</span>
                <span className="text-sky-600 font-bold">
                  Official Meta Cloud API
                </span>
              </div>

              {/* High-Impact Headline */}
              <h1 className="text-3xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-slate-900 leading-[1.12]">
                Never Lose a Property Lead to{" "}
                <span className="bg-gradient-to-r from-sky-600 via-blue-600 to-indigo-600 bg-clip-text text-transparent">
                  Slow Response Times.
                </span>
              </h1>

              {/* Concrete Sub-Headline */}
              <p className="text-base sm:text-lg text-slate-600 max-w-2xl leading-relaxed">
                Autonomous 24/7 AI sales assistant on WhatsApp engineered for
                real estate developers & brokerages. Answers complex pricing &
                floor plan questions in{" "}
                <strong className="text-slate-900 font-bold">
                  &lt; 3 seconds
                </strong>{" "}
                with verified RAG, schedules Google Calendar site tours, and
                transfers to human brokers with 1 click.
              </p>

              {/* Action Buttons */}
              <div className="flex flex-col sm:flex-row gap-3 pt-2">
                <a
                  href="mailto:deepakmardi22@gmail.com"
                  id="hero-primary-cta"
                  className="px-6 py-3.5 bg-sky-600 hover:bg-sky-500 text-white text-sm font-semibold rounded-xl transition-all shadow-md hover:shadow-lg hover:shadow-sky-600/20 flex items-center justify-center gap-2 group"
                >
                  Contact Sales
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                </a>
                <a
                  href="#roi"
                  id="hero-secondary-cta"
                  className="px-6 py-3.5 bg-white border border-slate-200 hover:border-slate-300 hover:bg-slate-50 text-slate-700 hover:text-slate-900 text-sm font-semibold rounded-xl transition-all shadow-xs flex items-center justify-center gap-2"
                >
                  <Sliders className="h-4 w-4 text-sky-600" />
                  ROI & Conversion Estimator
                </a>
              </div>

              {/* Value Badges in Light Card */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-6 border-t border-slate-200">
                <div className="space-y-1">
                  <div className="flex items-center gap-1.5 text-slate-900 font-mono text-xl font-bold">
                    <Zap className="h-4 w-4 text-sky-600" /> &lt; 3s
                  </div>
                  <p className="text-xs text-slate-600 font-medium leading-tight">
                    Instant WhatsApp Lead Response
                  </p>
                </div>
                <div className="space-y-1">
                  <div className="flex items-center gap-1.5 text-slate-900 font-mono text-xl font-bold">
                    <ShieldCheck className="h-4 w-4 text-emerald-600" /> 100%
                  </div>
                  <p className="text-xs text-slate-600 font-medium leading-tight">
                    Zero-Hallucination RAG Grounding
                  </p>
                </div>
                <div className="space-y-1">
                  <div className="flex items-center gap-1.5 text-slate-900 font-mono text-xl font-bold">
                    <Calendar className="h-4 w-4 text-indigo-600" /> 1-Tap
                  </div>
                  <p className="text-xs text-slate-600 font-medium leading-tight">
                    Google Calendar Tour Booking
                  </p>
                </div>
                <div className="space-y-1">
                  <div className="flex items-center gap-1.5 text-slate-900 font-mono text-xl font-bold">
                    <UserCheck className="h-4 w-4 text-amber-600" /> 0ms
                  </div>
                  <p className="text-xs text-slate-600 font-medium leading-tight">
                    Instant 1-Click Human Takeover
                  </p>
                </div>
              </div>
            </div>

            {/* Right Hero Visual: Pristine Light Phone Mockup */}
            <div className="lg:col-span-5 flex justify-center lg:justify-end">
              <div className="w-full max-w-md bg-slate-100/80 border border-slate-200/80 rounded-3xl p-3 sm:p-4 shadow-xl backdrop-blur-sm relative">
                {/* Floating Status Indicator */}
                <div className="absolute -top-3.5 right-6 px-3 py-1 bg-white border border-emerald-200 rounded-full flex items-center gap-1.5 text-[11px] font-semibold text-emerald-700 shadow-md">
                  <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                  Meta Cloud API • Live 24/7
                </div>

                <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden flex flex-col h-[480px] shadow-sm">
                  {/* Phone Header */}
                  <div className="bg-slate-50 px-4 py-3 border-b border-slate-200 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="h-9 w-9 rounded-full bg-white border border-slate-200 p-1 flex items-center justify-center shadow-xs">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src="/logo-transparent.png"
                          alt="Brand Logo"
                          className="h-full w-full object-contain"
                        />
                      </div>
                      <div>
                        <div className="flex items-center gap-1.5">
                          <h4 className="text-xs font-bold text-slate-900">
                            Priya • Grandview AI
                          </h4>
                          <CheckCheck className="h-3.5 w-3.5 text-sky-600" />
                        </div>
                        <p className="text-[10px] text-emerald-600 font-medium flex items-center gap-1">
                          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                          Online • Verified Business Account
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Message Feed in Authentic Light WhatsApp Styling */}
                  <div className="flex-1 p-3.5 space-y-3 overflow-y-auto text-xs bg-[#efeae2]/30">
                    <div className="flex justify-start">
                      <div className="bg-white border border-slate-200/80 rounded-2xl rounded-tl-sm px-3.5 py-2.5 text-slate-800 max-w-[85%] space-y-1 shadow-xs">
                        <p>
                          Hi, I saw your ad on Instagram. What is the starting
                          price for 3 BHK?
                        </p>
                        <p className="text-[9px] text-slate-400 text-right">
                          10:14 AM
                        </p>
                      </div>
                    </div>

                    <div className="flex justify-end">
                      <div className="bg-[#d9fdd3] border border-[#c3f0bb] text-slate-900 rounded-2xl rounded-tr-sm px-3.5 py-2.5 max-w-[88%] space-y-2 shadow-xs">
                        <p className="leading-relaxed">
                          Hello Rahul! 🌟 3 BHK residences at Grandview Palms
                          start at{" "}
                          <strong className="text-slate-950">$380,000</strong>{" "}
                          (1,840 sq.ft).
                        </p>
                        <div className="p-2.5 bg-white rounded-xl border border-[#c3f0bb] flex items-center gap-2.5 text-xs shadow-2xs">
                          <FileText className="h-4 w-4 text-sky-600 shrink-0" />
                          <div className="truncate">
                            <p className="font-semibold text-slate-900 truncate">
                              Grandview_Palms_3BHK_Spec.pdf
                            </p>
                            <p className="text-[10px] text-slate-500">
                              Verified RAG Inventory • 4.2 MB
                            </p>
                          </div>
                        </div>
                        <p className="text-[9px] text-emerald-800 text-right flex items-center justify-end gap-1">
                          10:14 AM{" "}
                          <CheckCheck className="h-3 w-3 text-sky-600" />
                        </p>
                      </div>
                    </div>

                    <div className="flex justify-start">
                      <div className="bg-white border border-slate-200/80 rounded-2xl rounded-tl-sm px-3.5 py-2.5 text-slate-800 max-w-[85%] space-y-1 shadow-xs">
                        <p>Can I book a site tour tomorrow afternoon?</p>
                        <p className="text-[9px] text-slate-400 text-right">
                          10:15 AM
                        </p>
                      </div>
                    </div>

                    <div className="flex justify-end">
                      <div className="bg-[#d9fdd3] border border-[#c3f0bb] text-slate-900 rounded-2xl rounded-tr-sm p-3 max-w-[90%] space-y-2 shadow-xs">
                        <p className="text-xs leading-snug">
                          Here are 2 verified open slots from our broker
                          calendar:
                        </p>
                        <div className="grid grid-cols-2 gap-1.5">
                          <span className="text-center py-1.5 px-2 bg-white hover:bg-slate-50 border border-[#b2e5aa] rounded-lg text-[11px] font-semibold text-slate-800 shadow-2xs">
                            Tomorrow 2:30 PM
                          </span>
                          <span className="text-center py-1.5 px-2 bg-white hover:bg-slate-50 border border-[#b2e5aa] rounded-lg text-[11px] font-semibold text-slate-800 shadow-2xs">
                            Tomorrow 4:30 PM
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Bottom Bar */}
                  <div className="p-3 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-xs text-slate-600">
                    <span className="flex items-center gap-1.5 font-medium">
                      <Bot className="h-4 w-4 text-sky-600" />
                      RAG Autopilot Engaged
                    </span>
                    <span className="text-[11px] font-mono text-slate-500">
                      Latency: 1.8s
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------- */}
      {/* SECTION 2: THE COST OF LEAD DECAY IN REAL ESTATE */}
      {/* ------------------------------------------------------------- */}
      <section className="py-20 border-b border-slate-200 bg-slate-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center space-y-3 max-w-3xl mx-auto mb-16">
            <span className="text-xs font-bold uppercase tracking-wider text-sky-700 bg-sky-100 border border-sky-200 px-3 py-1 rounded-full">
              The Speed-to-Lead Crisis
            </span>
            <h2 className="text-2xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
              Why 70% of Property Inquiries Never Convert
            </h2>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              Real estate buyers expect immediate answers when browsing listings
              after work or on weekends. Every minute of delay drastically
              reduces your site-tour booking rate.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Pain Point 1 */}
            <div className="bg-white border border-slate-200 hover:border-slate-300 p-7 rounded-2xl space-y-3 transition-all shadow-xs hover:shadow-md">
              <div className="h-10 w-10 rounded-xl bg-red-50 border border-red-200 text-red-600 flex items-center justify-center font-bold text-base">
                1
              </div>
              <h3 className="text-lg font-bold text-slate-900">
                The 10-Minute Drop-off
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                Leads contacted after 10 minutes have a{" "}
                <strong className="text-slate-900">391% lower</strong>{" "}
                qualification rate. By the time a broker manually replies the
                next morning, the buyer has already messaged 3 competing
                developers.
              </p>
            </div>

            {/* Pain Point 2 */}
            <div className="bg-white border border-slate-200 hover:border-slate-300 p-7 rounded-2xl space-y-3 transition-all shadow-xs hover:shadow-md">
              <div className="h-10 w-10 rounded-xl bg-amber-50 border border-amber-200 text-amber-600 flex items-center justify-center font-bold text-base">
                2
              </div>
              <h3 className="text-lg font-bold text-slate-900">
                Hallucinated & Outdated Data
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                Generic chatbots guess numbers and quote outdated prices or
                sold-out units, leading to buyer disputes and legal friction.
                Real estate requires factual, inventory-grounded answers.
              </p>
            </div>

            {/* Pain Point 3 */}
            <div className="bg-white border border-slate-200 hover:border-slate-300 p-7 rounded-2xl space-y-3 transition-all shadow-xs hover:shadow-md">
              <div className="h-10 w-10 rounded-xl bg-sky-50 border border-sky-200 text-sky-600 flex items-center justify-center font-bold text-base">
                3
              </div>
              <h3 className="text-lg font-bold text-slate-900">
                Rigid Chatbot Traps
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                Traditional rule-based bots frustrate high-ticket buyers by
                refusing to connect with real humans. Heirview enables seamless
                0ms broker takeovers whenever negotiations begin.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------- */}
      {/* SECTION 3: INTERACTIVE WHATSAPP & HUMAN TAKEOVER SIMULATOR */}
      {/* ------------------------------------------------------------- */}
      <section
        id="simulator"
        className="py-20 md:py-28 border-b border-slate-200 bg-white"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            {/* Left Controls & Value Props */}
            <div className="lg:col-span-5 space-y-6 text-left">
              <span className="text-xs font-bold uppercase tracking-wider text-sky-700 bg-sky-100 border border-sky-200 px-3 py-1 rounded-full">
                Interactive Product Demo
              </span>
              <h2 className="text-2xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
                Test the WhatsApp AI Engine in Real-Time
              </h2>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                Experience how your property leads interact with our verified
                RAG AI. Try asking for pricing, floor plans, or site visits. Or
                toggle human takeover to see how brokers seamlessly step in.
              </p>

              {/* Preset Query Chips */}
              <div className="space-y-2.5">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Try asking a real estate question:
                </p>
                <div className="flex flex-col gap-2">
                  {presetQueries.map((q, idx) => (
                    <button
                      key={idx}
                      onClick={() => handleSendMessage(q)}
                      className="text-left px-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 hover:border-sky-400 hover:bg-sky-50/50 text-xs sm:text-sm font-medium text-slate-700 hover:text-sky-900 transition-all flex items-center justify-between group shadow-2xs"
                    >
                      <span>{q}</span>
                      <ChevronRight className="h-4 w-4 text-slate-400 group-hover:text-sky-600 transition-transform group-hover:translate-x-0.5" />
                    </button>
                  ))}
                </div>
              </div>

              {/* Takeover Switcher Box in Light Styling */}
              <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-3 shadow-xs">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span
                      className={`h-3 w-3 rounded-full ${
                        simulatorOverride
                          ? "bg-amber-500 animate-pulse"
                          : "bg-emerald-500"
                      }`}
                    />
                    <span className="text-xs sm:text-sm font-bold text-slate-900">
                      {simulatorOverride
                        ? "Human Broker Active"
                        : "AI Autopilot Engaged"}
                    </span>
                  </div>
                  <button
                    onClick={toggleTakeover}
                    id="simulator-takeover-toggle"
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all shadow-xs ${
                      simulatorOverride
                        ? "bg-sky-600 hover:bg-sky-500 text-white"
                        : "bg-white hover:bg-slate-100 border border-slate-200 text-slate-700"
                    }`}
                  >
                    {simulatorOverride
                      ? "Resume AI Autopilot"
                      : "Trigger Broker Takeover"}
                  </button>
                </div>
                <p className="text-xs text-slate-600 leading-normal">
                  {simulatorOverride
                    ? "The AI is currently suspended. In real usage, human broker messages are routed directly to the lead's WhatsApp."
                    : "AI responds in < 3s using your RAG knowledge base. Brokers can take over at any moment from the live inbox."}
                </p>
              </div>
            </div>

            {/* Right Interactive Phone UI in Clean Light WhatsApp Style */}
            <div className="lg:col-span-7 flex justify-center lg:justify-end">
              <div className="w-full max-w-lg bg-slate-100 border border-slate-200 rounded-3xl p-4 sm:p-5 shadow-xl">
                <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden flex flex-col h-[500px] shadow-sm">
                  {/* Header */}
                  <div className="bg-slate-50 px-4 py-3 border-b border-slate-200 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="h-9 w-9 rounded-full bg-white border border-slate-200 p-1 flex items-center justify-center shadow-xs">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src="/logo-transparent.png"
                          alt="Logo"
                          className="h-full w-full object-contain"
                        />
                      </div>
                      <div>
                        <div className="flex items-center gap-1.5">
                          <p className="text-xs font-bold text-slate-900">
                            {simulatorOverride
                              ? "Arjun (Sales Broker)"
                              : "Heirview Agent"}
                          </p>
                          <span
                            className={`px-1.5 py-0.5 rounded text-[9px] font-bold uppercase ${
                              simulatorOverride
                                ? "bg-amber-100 text-amber-800 border border-amber-200"
                                : "bg-sky-100 text-sky-800 border border-sky-200"
                            }`}
                          >
                            {simulatorOverride ? "Human Takeover" : "RAG AI"}
                          </span>
                        </div>
                        <p className="text-[10px] text-slate-500">
                          {simulatorOverride
                            ? "Manual broker typing"
                            : "Grounded in Project Inventory Master"}
                        </p>
                      </div>
                    </div>
                    <span className="text-[10px] font-mono text-slate-400">
                      Live Sandbox
                    </span>
                  </div>

                  {/* Message Stream */}
                  <div className="flex-1 p-4 space-y-3 overflow-y-auto text-xs bg-[#efeae2]/30">
                    {messages.map((m) => (
                      <div
                        key={m.id}
                        className={`flex ${
                          m.sender === "user"
                            ? "justify-end"
                            : m.sender === "system"
                              ? "justify-center"
                              : "justify-start"
                        }`}
                      >
                        {m.sender === "system" ? (
                          <div className="px-3.5 py-1.5 rounded-full bg-amber-50 border border-amber-200 text-[11px] text-amber-900 font-medium text-center max-w-[90%] shadow-2xs">
                            {m.text}
                          </div>
                        ) : m.sender === "user" ? (
                          <div className="bg-white border border-slate-200 rounded-2xl rounded-tr-sm px-3.5 py-2.5 max-w-[85%] space-y-1 shadow-xs text-slate-900">
                            <p>{m.text}</p>
                            <p className="text-[9px] text-slate-400 text-right">
                              {m.time}
                            </p>
                          </div>
                        ) : m.sender === "broker" ? (
                          <div className="bg-amber-50 border border-amber-200 text-amber-950 rounded-2xl rounded-tl-sm px-3.5 py-2.5 max-w-[88%] space-y-1 shadow-xs">
                            <p className="text-[9px] font-bold text-amber-700 uppercase">
                              Broker Arjun (Live Takeover)
                            </p>
                            <p>{m.text}</p>
                            <p className="text-[9px] text-amber-700 text-right">
                              {m.time}
                            </p>
                          </div>
                        ) : (
                          <div className="bg-[#d9fdd3] border border-[#c3f0bb] text-slate-900 rounded-2xl rounded-tl-sm px-3.5 py-2.5 max-w-[88%] space-y-2 shadow-xs">
                            <p className="text-[9px] font-bold text-emerald-800 uppercase">
                              Priya (AI Assistant)
                            </p>
                            <p className="leading-relaxed">{m.text}</p>

                            {/* Dynamic Media Card preview */}
                            {m.mediaType === "floorplan" && m.mediaData && (
                              <div className="p-2.5 bg-white rounded-xl border border-[#c3f0bb] space-y-1.5 shadow-2xs">
                                <div className="flex items-center gap-2">
                                  <FileText className="h-4 w-4 text-sky-600" />
                                  <span className="font-semibold text-slate-900 text-xs truncate">
                                    {m.mediaData.title}
                                  </span>
                                </div>
                                <p className="text-[10px] text-slate-500">
                                  {m.mediaData.sub}
                                </p>
                              </div>
                            )}

                            {/* Dynamic Booking Slots preview */}
                            {m.mediaType === "slots" && m.mediaData?.slots && (
                              <div className="space-y-1.5 pt-1">
                                {m.mediaData.slots.map((s, idx) => (
                                  <button
                                    key={idx}
                                    onClick={() => handleSlotSelect(s)}
                                    className="w-full text-center py-2 px-3 bg-white hover:bg-slate-50 border border-[#b2e5aa] rounded-xl text-xs font-bold text-slate-800 transition-colors shadow-2xs"
                                  >
                                    📅 Confirm: {s}
                                  </button>
                                ))}
                              </div>
                            )}

                            <p className="text-[9px] text-emerald-800 text-right">
                              {m.time}
                            </p>
                          </div>
                        )}
                      </div>
                    ))}

                    {simulatorTyping && (
                      <div className="flex justify-start">
                        <div className="bg-white border border-slate-200 text-slate-500 rounded-xl px-3 py-1.5 text-xs flex items-center gap-2 shadow-xs">
                          <span className="h-1.5 w-1.5 rounded-full bg-sky-600 animate-pulse" />
                          Querying RAG Vector Index...
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Input form */}
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      handleSendMessage();
                    }}
                    className="p-3 bg-slate-50 border-t border-slate-200 flex gap-2"
                  >
                    <input
                      type="text"
                      id="simulator-input-field"
                      value={simulatorText}
                      onChange={(e) => setSimulatorText(e.target.value)}
                      placeholder={
                        simulatorOverride
                          ? "Type message as Broker Arjun..."
                          : "Ask a question (e.g. What is the booking deposit?)"
                      }
                      className="flex-1 bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-sky-500 shadow-2xs"
                    />
                    <button
                      type="submit"
                      id="simulator-send-btn"
                      className="px-4 py-2 bg-sky-600 hover:bg-sky-500 text-white font-semibold text-xs rounded-xl flex items-center justify-center transition-colors shadow-xs"
                    >
                      <Send className="h-3.5 w-3.5" />
                    </button>
                  </form>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------- */}
      {/* SECTION 4: GROUNDED RAG KNOWLEDGE BASE DEMO */}
      {/* ------------------------------------------------------------- */}
      <section className="py-20 border-b border-slate-200 bg-slate-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center space-y-3 max-w-3xl mx-auto mb-16">
            <span className="text-xs font-bold uppercase tracking-wider text-sky-700 bg-sky-100 border border-sky-200 px-3 py-1 rounded-full">
              Zero-Hallucination RAG Architecture
            </span>
            <h2 className="text-2xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
              Trained on Your Real Estate Documents in Seconds
            </h2>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              Upload brochures, master pricing spreadsheets, or RERA
              certificates. Our pgvector engine chunks, embeds, and serves
              verified facts to eliminate inaccurate pricing commitments.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            {/* Left Document Selector */}
            <div className="lg:col-span-5 space-y-3">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Select a verified knowledge source:
              </p>
              <button
                onClick={() => setActiveKbTab("pricing")}
                className={`w-full text-left p-4 rounded-2xl border transition-all ${
                  activeKbTab === "pricing"
                    ? "bg-white border-sky-500 shadow-md ring-2 ring-sky-100"
                    : "bg-white/80 border-slate-200 hover:bg-white"
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <div className="flex items-center gap-2">
                    <Table className="h-4 w-4 text-emerald-600" />
                    <h4 className="text-sm font-bold text-slate-900">
                      Master Inventory Sheet
                    </h4>
                  </div>
                  <span className="text-[10px] font-mono font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                    Live Sync
                  </span>
                </div>
                <p className="text-xs text-slate-500">
                  Unit pricing, square footage & launch discounts
                </p>
              </button>

              <button
                onClick={() => setActiveKbTab("floorplan")}
                className={`w-full text-left p-4 rounded-2xl border transition-all ${
                  activeKbTab === "floorplan"
                    ? "bg-white border-sky-500 shadow-md ring-2 ring-sky-100"
                    : "bg-white/80 border-slate-200 hover:bg-white"
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <div className="flex items-center gap-2">
                    <FileText className="h-4 w-4 text-sky-600" />
                    <h4 className="text-sm font-bold text-slate-900">
                      Architectural Floor Plans
                    </h4>
                  </div>
                  <span className="text-[10px] font-mono font-semibold text-sky-700 bg-sky-50 px-2 py-0.5 rounded border border-sky-200">
                    PDF Parsing
                  </span>
                </div>
                <p className="text-xs text-slate-500">
                  Room dimensions, balcony orientations & layouts
                </p>
              </button>

              <button
                onClick={() => setActiveKbTab("rera")}
                className={`w-full text-left p-4 rounded-2xl border transition-all ${
                  activeKbTab === "rera"
                    ? "bg-white border-sky-500 shadow-md ring-2 ring-sky-100"
                    : "bg-white/80 border-slate-200 hover:bg-white"
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="h-4 w-4 text-indigo-600" />
                    <h4 className="text-sm font-bold text-slate-900">
                      RERA Legal Compliance
                    </h4>
                  </div>
                  <span className="text-[10px] font-mono font-semibold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded border border-indigo-200">
                    Certificate
                  </span>
                </div>
                <p className="text-xs text-slate-500">
                  Registration numbers, handover dates & approvals
                </p>
              </button>

              <button
                onClick={() => setActiveKbTab("amenities")}
                className={`w-full text-left p-4 rounded-2xl border transition-all ${
                  activeKbTab === "amenities"
                    ? "bg-white border-sky-500 shadow-md ring-2 ring-sky-100"
                    : "bg-white/80 border-slate-200 hover:bg-white"
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <div className="flex items-center gap-2">
                    <Building2 className="h-4 w-4 text-amber-600" />
                    <h4 className="text-sm font-bold text-slate-900">
                      Clubhouse & Amenities Spec
                    </h4>
                  </div>
                  <span className="text-[10px] font-mono font-semibold text-amber-700 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                    DOCX / Text
                  </span>
                </div>
                <p className="text-xs text-slate-500">
                  Pool, gymnasium, EV charging & sports facilities
                </p>
              </button>
            </div>

            {/* Right Vector Representation Card */}
            <div className="lg:col-span-7">
              <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 space-y-6 shadow-md">
                <div className="flex items-center justify-between pb-4 border-b border-slate-200">
                  <div className="space-y-1">
                    <p className="text-[10px] uppercase font-bold text-slate-500">
                      Source Document
                    </p>
                    <p className="text-xs font-mono font-bold text-slate-900">
                      {kbDocs[activeKbTab].source}
                    </p>
                  </div>
                  <span className="px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-xs font-mono font-bold text-emerald-700">
                    {kbDocs[activeKbTab].confidence}
                  </span>
                </div>

                <div className="space-y-2">
                  <p className="text-[10px] uppercase font-bold text-slate-500">
                    Extracted & Vectorized Context Block:
                  </p>
                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 font-mono text-xs text-sky-950 leading-relaxed">
                    &quot;{kbDocs[activeKbTab].matchedFact}&quot;
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 pt-2">
                  <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200">
                    <p className="text-[10px] text-slate-500 uppercase font-bold">
                      Embedding Model
                    </p>
                    <p className="text-xs font-bold text-slate-900 mt-0.5">
                      all-MiniLM-L6-v2
                    </p>
                  </div>
                  <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200">
                    <p className="text-[10px] text-slate-500 uppercase font-bold">
                      Storage Engine
                    </p>
                    <p className="text-xs font-bold text-slate-900 mt-0.5">
                      PostgreSQL + pgvector
                    </p>
                  </div>
                  <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 col-span-2 sm:col-span-1">
                    <p className="text-[10px] text-slate-500 uppercase font-bold">
                      Isolation Level
                    </p>
                    <p className="text-xs font-bold text-emerald-700 mt-0.5">
                      Tenant Sandboxed
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------- */}
      {/* SECTION 5: 6 CORE CAPABILITIES (VERIFIED CODEBASE MATRIX) */}
      {/* ------------------------------------------------------------- */}
      <section
        id="features"
        className="py-20 border-b border-slate-200 bg-white"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center space-y-3 max-w-3xl mx-auto mb-16">
            <span className="text-xs font-bold uppercase tracking-wider text-sky-700 bg-sky-100 border border-sky-200 px-3 py-1 rounded-full">
              Enterprise Feature Matrix
            </span>
            <h2 className="text-2xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
              Engineered for the Entire Property Sales Lifecycle
            </h2>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              Every capability is purpose-built to accelerate lead
              qualification, automate scheduling, and give your brokers total
              visibility.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {/* Capability 1 */}
            <Link
              href="/features/ai-agent"
              className="bg-slate-50 border border-slate-200 hover:border-sky-500/50 hover:bg-white p-7 rounded-2xl transition-all duration-300 space-y-4 group shadow-xs hover:shadow-lg"
            >
              <div className="h-12 w-12 bg-sky-100 border border-sky-200 text-sky-700 group-hover:bg-sky-600 group-hover:text-white rounded-xl flex items-center justify-center transition-colors">
                <Bot className="h-6 w-6" />
              </div>
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-bold text-slate-900 group-hover:text-sky-600 transition-colors">
                    AI Conversational Agent
                  </h3>
                  <ArrowUpRight className="h-4 w-4 text-slate-400 group-hover:text-sky-600 transition-colors" />
                </div>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  Context-aware autonomous WhatsApp agent. Detects intent,
                  negotiates criteria, sends property attachments, and qualifies
                  buyer budgets 24/7.
                </p>
              </div>
            </Link>

            {/* Capability 2 */}
            <Link
              href="/features/knowledge-base"
              className="bg-slate-50 border border-slate-200 hover:border-indigo-500/50 hover:bg-white p-7 rounded-2xl transition-all duration-300 space-y-4 group shadow-xs hover:shadow-lg"
            >
              <div className="h-12 w-12 bg-indigo-100 border border-indigo-200 text-indigo-700 group-hover:bg-indigo-600 group-hover:text-white rounded-xl flex items-center justify-center transition-colors">
                <Sparkles className="h-6 w-6" />
              </div>
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-bold text-slate-900 group-hover:text-indigo-600 transition-colors">
                    RAG Knowledge Base
                  </h3>
                  <ArrowUpRight className="h-4 w-4 text-slate-400 group-hover:text-indigo-600 transition-colors" />
                </div>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  Vectorize brochures, floor plans, and Google Sheets into
                  pgvector embeddings. Strict grounding prevents hallucinated
                  rates or fake availability.
                </p>
              </div>
            </Link>

            {/* Capability 3 */}
            <Link
              href="/features/lead-routing"
              className="bg-slate-50 border border-slate-200 hover:border-emerald-500/50 hover:bg-white p-7 rounded-2xl transition-all duration-300 space-y-4 group shadow-xs hover:shadow-lg"
            >
              <div className="h-12 w-12 bg-emerald-100 border border-emerald-200 text-emerald-700 group-hover:bg-emerald-600 group-hover:text-white rounded-xl flex items-center justify-center transition-colors">
                <Layers className="h-6 w-6" />
              </div>
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-bold text-slate-900 group-hover:text-emerald-600 transition-colors">
                    Smart Lead Routing & Live Inbox
                  </h3>
                  <ArrowUpRight className="h-4 w-4 text-slate-400 group-hover:text-emerald-600 transition-colors" />
                </div>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  Unified multi-agent team inbox with 0ms human takeover
                  toggles, round-robin lead assignment, and real-time
                  conversation synchronization.
                </p>
              </div>
            </Link>

            {/* Capability 4 */}
            <Link
              href="/features/sheets-sync"
              className="bg-slate-50 border border-slate-200 hover:border-amber-500/50 hover:bg-white p-7 rounded-2xl transition-all duration-300 space-y-4 group shadow-xs hover:shadow-lg"
            >
              <div className="h-12 w-12 bg-amber-100 border border-amber-200 text-amber-700 group-hover:bg-amber-600 group-hover:text-white rounded-xl flex items-center justify-center transition-colors">
                <Table className="h-6 w-6" />
              </div>
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-bold text-slate-900 group-hover:text-amber-600 transition-colors">
                    2-Way Google Sheets Sync
                  </h3>
                  <ArrowUpRight className="h-4 w-4 text-slate-400 group-hover:text-amber-600 transition-colors" />
                </div>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  Appends new Meta Ad or portal leads automatically. Writes back
                  conversation summaries, buyer preferences, and status codes
                  with zero manual entry.
                </p>
              </div>
            </Link>

            {/* Capability 5 */}
            <Link
              href="/features/crm-sync"
              className="bg-slate-50 border border-slate-200 hover:border-blue-500/50 hover:bg-white p-7 rounded-2xl transition-all duration-300 space-y-4 group shadow-xs hover:shadow-lg"
            >
              <div className="h-12 w-12 bg-blue-100 border border-blue-200 text-blue-700 group-hover:bg-blue-600 group-hover:text-white rounded-xl flex items-center justify-center transition-colors">
                <Cpu className="h-6 w-6" />
              </div>
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-bold text-slate-900 group-hover:text-blue-600 transition-colors">
                    Multi-Channel CRM Sync
                  </h3>
                  <ArrowUpRight className="h-4 w-4 text-slate-400 group-hover:text-blue-600 transition-colors" />
                </div>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  Log chats, buyer budget tags, and appointment dates directly
                  inside Salesforce, HubSpot, or Zoho timelines to align sales
                  ops.
                </p>
              </div>
            </Link>

            {/* Capability 6 */}
            <Link
              href="/features/developer-api"
              className="bg-slate-50 border border-slate-200 hover:border-cyan-500/50 hover:bg-white p-7 rounded-2xl transition-all duration-300 space-y-4 group shadow-xs hover:shadow-lg"
            >
              <div className="h-12 w-12 bg-cyan-100 border border-cyan-200 text-cyan-700 group-hover:bg-cyan-600 group-hover:text-white rounded-xl flex items-center justify-center transition-colors">
                <Database className="h-6 w-6" />
              </div>
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-bold text-slate-900 group-hover:text-cyan-600 transition-colors">
                    Developer API & Webhooks
                  </h3>
                  <ArrowUpRight className="h-4 w-4 text-slate-400 group-hover:text-cyan-600 transition-colors" />
                </div>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  Scoped API keys, signature verification webhooks, and REST
                  endpoints for enterprise CRM workflows and custom app
                  integrations.
                </p>
              </div>
            </Link>
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------- */}
      {/* SECTION 6: INTERACTIVE ROI & REVENUE CALCULATOR */}
      {/* ------------------------------------------------------------- */}
      <section
        id="roi"
        className="py-20 border-b border-slate-200 bg-slate-50 scroll-mt-16"
      >
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-10 shadow-lg">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
              {/* Slider Inputs */}
              <div className="lg:col-span-7 space-y-6">
                <span className="text-xs font-bold uppercase tracking-wider text-sky-700 bg-sky-100 border border-sky-200 px-3 py-1 rounded-full">
                  ROI & Conversion Estimator
                </span>
                <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                  Calculate Your Monthly Speed-to-Lead Gains
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  Drag the slider to your estimated monthly lead volume to see
                  how instant autonomous WhatsApp qualification recovers lost
                  property sales.
                </p>

                {/* Lead Volume Slider */}
                <div className="space-y-2.5 pt-2">
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-slate-500 uppercase font-bold text-[11px]">
                      Monthly Inbound Property Leads
                    </span>
                    <span className="text-sky-600 font-mono font-bold text-lg">
                      {leadsVolume.toLocaleString()} Leads
                    </span>
                  </div>
                  <input
                    type="range"
                    min="50"
                    max="2000"
                    step="50"
                    value={leadsVolume}
                    onChange={(e) => setLeadsVolume(Number(e.target.value))}
                    className="w-full h-2.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-sky-600"
                  />
                  <div className="flex justify-between text-xs text-slate-400 font-mono">
                    <span>50 Leads</span>
                    <span>1,000 Leads</span>
                    <span>2,000 Leads</span>
                  </div>
                </div>
              </div>

              {/* Output Metrics Panel in Light Styling */}
              <div className="lg:col-span-5 bg-slate-50 border border-slate-200 rounded-2xl p-6 space-y-5 shadow-xs">
                <div className="space-y-1">
                  <p className="text-3xl font-bold font-mono text-slate-900 leading-none">
                    {hoursSavedPerMonth}{" "}
                    <span className="text-xs font-medium text-slate-500">
                      Hours / mo
                    </span>
                  </p>
                  <p className="text-xs text-slate-500 uppercase tracking-wider font-bold">
                    Manual Broker Follow-Up Time Saved
                  </p>
                </div>

                <div className="space-y-1 border-t border-slate-200 pt-4">
                  <p className="text-3xl font-bold font-mono text-emerald-600 leading-none">
                    +{recoveredInquiries}{" "}
                    <span className="text-xs font-medium text-slate-500">
                      Inquiries
                    </span>
                  </p>
                  <p className="text-xs text-slate-500 uppercase tracking-wider font-bold">
                    Engaged Under 3 Seconds (Zero Lead Decay)
                  </p>
                </div>

                <div className="space-y-1 border-t border-slate-200 pt-4">
                  <p className="text-3xl font-bold font-mono text-sky-600 leading-none">
                    +{additionalSiteVisits}{" "}
                    <span className="text-xs font-medium text-slate-500">
                      Tours
                    </span>
                  </p>
                  <p className="text-xs text-slate-500 uppercase tracking-wider font-bold">
                    Estimated Incremental Site Visits Booked
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------- */}
      {/* SECTION 7: 4-STEP PIPELINE (HOW IT WORKS) */}
      {/* ------------------------------------------------------------- */}
      <section className="py-20 border-b border-slate-200 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center space-y-3 max-w-3xl mx-auto mb-16">
            <span className="text-xs font-bold uppercase tracking-wider text-sky-700 bg-sky-100 border border-sky-200 px-3 py-1 rounded-full">
              Automated Architecture
            </span>
            <h2 className="text-2xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
              A Seamless Pipeline from Ad Click to Site Visit
            </h2>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              How Heirview automates lead qualification and passes hot buyers
              directly into your brokers&apos; calendars.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 relative">
            {/* Step 1 */}
            <div className="bg-slate-50 border border-slate-200 p-6 rounded-2xl space-y-3 shadow-xs">
              <div className="flex items-center gap-2.5">
                <span className="h-8 w-8 rounded-xl bg-sky-600 text-white font-bold font-mono text-xs flex items-center justify-center shadow-xs">
                  01
                </span>
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900">
                  Lead Ingestion
                </h4>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                Leads flow in from Meta Ads, Google Sheets, or CSVs. Phone
                deduplication normalizes numbers to E.164.
              </p>
            </div>

            {/* Step 2 */}
            <div className="bg-slate-50 border border-slate-200 p-6 rounded-2xl space-y-3 shadow-xs">
              <div className="flex items-center gap-2.5">
                <span className="h-8 w-8 rounded-xl bg-sky-600 text-white font-bold font-mono text-xs flex items-center justify-center shadow-xs">
                  02
                </span>
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900">
                  RAG Vector Lookup
                </h4>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                Queries your inventory sheets and brochures to pull verified
                pricing, floor plans, and amenities with &gt;98% cosine
                accuracy.
              </p>
            </div>

            {/* Step 3 */}
            <div className="bg-slate-50 border border-slate-200 p-6 rounded-2xl space-y-3 shadow-xs">
              <div className="flex items-center gap-2.5">
                <span className="h-8 w-8 rounded-xl bg-sky-600 text-white font-bold font-mono text-xs flex items-center justify-center shadow-xs">
                  03
                </span>
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900">
                  24/7 AI Qualification
                </h4>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                AI replies in &lt;3s, answers questions, delivers PDF brochures,
                and offers interactive Google Calendar tour slots.
              </p>
            </div>

            {/* Step 4 */}
            <div className="bg-slate-50 border border-slate-200 p-6 rounded-2xl space-y-3 shadow-xs">
              <div className="flex items-center gap-2.5">
                <span className="h-8 w-8 rounded-xl bg-sky-600 text-white font-bold font-mono text-xs flex items-center justify-center shadow-xs">
                  04
                </span>
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900">
                  Live Broker Takeover
                </h4>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                When negotiation begins or a site tour is booked, brokers
                receive instant alerts to step in with 1-click override.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------- */}
      {/* SECTION 8: TRUST, SECURITY & META COMPLIANCE */}
      {/* ------------------------------------------------------------- */}
      <section className="py-20 border-b border-slate-200 bg-slate-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-5 space-y-5 text-left">
              <span className="text-xs font-bold uppercase tracking-wider text-sky-700 bg-sky-100 border border-sky-200 px-3 py-1 rounded-full">
                Enterprise Trust & Security
              </span>
              <h2 className="text-2xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
                Built for Multi-Tenant Brokerage Compliance
              </h2>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                We safeguard your confidential property pricing sheets, buyer
                contact information, and CRM credentials with enterprise-level
                encryption and official Meta protocols.
              </p>
            </div>

            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div className="bg-white border border-slate-200 p-6 rounded-2xl space-y-2.5 shadow-xs">
                <ShieldCheck className="h-6 w-6 text-sky-600" />
                <h4 className="text-xs sm:text-sm font-bold text-slate-900 uppercase tracking-wider">
                  Official Meta Cloud API
                </h4>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Operates through verified Meta Cloud API webhooks. Zero
                  unofficial scrapers and zero risk of phone number blocking.
                </p>
              </div>

              <div className="bg-white border border-slate-200 p-6 rounded-2xl space-y-2.5 shadow-xs">
                <Lock className="h-6 w-6 text-emerald-600" />
                <h4 className="text-xs sm:text-sm font-bold text-slate-900 uppercase tracking-wider">
                  AES-256-GCM Token Encryption
                </h4>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Google Calendar OAuth tokens and WhatsApp access keys are
                  encrypted at rest using AES-256-GCM cryptography.
                </p>
              </div>

              <div className="bg-white border border-slate-200 p-6 rounded-2xl space-y-2.5 shadow-xs">
                <Database className="h-6 w-6 text-indigo-600" />
                <h4 className="text-xs sm:text-sm font-bold text-slate-900 uppercase tracking-wider">
                  Tenant Vector Sandboxing
                </h4>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Knowledge base embeddings and client tables are strictly
                  partitioned. No other brokerage can access your database.
                </p>
              </div>

              <div className="bg-white border border-slate-200 p-6 rounded-2xl space-y-2.5 shadow-xs">
                <UserCheck className="h-6 w-6 text-amber-600" />
                <h4 className="text-xs sm:text-sm font-bold text-slate-900 uppercase tracking-wider">
                  Role-Based Access Control
                </h4>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Super Admin, Client Admin, and Agent role levels ensure
                  brokers only access their assigned conversations and leads.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------- */}
      {/* SECTION 9: FAQ ACCORDION (OBJECTION HANDLING) */}
      {/* ------------------------------------------------------------- */}
      <section id="faq" className="py-20 border-b border-slate-200 bg-white">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center space-y-3 max-w-2xl mx-auto mb-16">
            <span className="text-xs font-bold uppercase tracking-wider text-sky-700 bg-sky-100 border border-sky-200 px-3 py-1 rounded-full">
              Frequently Asked Questions
            </span>
            <h2 className="text-2xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
              Everything You Need to Know
            </h2>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              Clear answers on setup, Meta compliance, RAG document syncing, and
              human takeover.
            </p>
          </div>

          <div className="space-y-3.5">
            {faqs.map((faq, idx) => (
              <div
                key={idx}
                className="bg-slate-50 border border-slate-200 hover:border-slate-300 rounded-2xl p-5 sm:p-6 transition-all cursor-pointer shadow-2xs"
                onClick={() => setActiveFaq(activeFaq === idx ? null : idx)}
              >
                <div className="flex justify-between items-center gap-4">
                  <h4 className="text-sm sm:text-base font-bold text-slate-900 select-none">
                    {faq.q}
                  </h4>
                  <span className="text-slate-500 font-mono text-base shrink-0 select-none">
                    {activeFaq === idx ? "−" : "+"}
                  </span>
                </div>
                {activeFaq === idx && (
                  <p className="text-xs sm:text-sm text-slate-600 mt-3.5 leading-relaxed border-t border-slate-200 pt-3.5 animate-in fade-in duration-200">
                    {faq.a}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------- */}
      {/* SECTION 10: HIGH-IMPACT LIGHT CLOSING CONVERSION CTA */}
      {/* ------------------------------------------------------------- */}
      <section className="py-24 bg-gradient-to-b from-sky-50 via-white to-slate-50 relative overflow-hidden border-b border-slate-200">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 text-center space-y-6">
          <div className="inline-flex h-14 w-14 rounded-2xl bg-white border border-slate-200 p-2.5 items-center justify-center mx-auto shadow-md">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/logo-transparent.png"
              alt="Brand Logo"
              className="h-full w-full object-contain"
            />
          </div>

          <h2 className="text-3xl sm:text-5xl font-extrabold text-slate-900 tracking-tight leading-tight">
            Ready to Stop Losing Real Estate Leads?
          </h2>
          <p className="text-sm sm:text-base text-slate-600 max-w-xl mx-auto leading-relaxed">
            Deploy your 24/7 WhatsApp AI assistant in under 10 minutes. Sync
            your Google Sheet inventory and start engaging buyers in sub-3
            seconds.
          </p>

          <div className="flex flex-col sm:flex-row justify-center gap-3 pt-2">
            <a
              href="mailto:deepakmardi22@gmail.com"
              id="final-primary-cta"
              className="px-8 py-4 bg-sky-600 hover:bg-sky-500 text-white text-sm font-bold rounded-xl transition-all shadow-md hover:shadow-lg hover:shadow-sky-600/25 flex items-center justify-center gap-2"
            >
              Contact Sales
              <ArrowRight className="h-4 w-4" />
            </a>
            <a
              href="#roi"
              className="px-6 py-4 bg-white border border-slate-200 hover:border-slate-300 hover:bg-slate-50 text-slate-700 hover:text-slate-900 text-sm font-semibold rounded-xl transition-all shadow-xs flex items-center justify-center"
            >
              Calculate Your ROI
            </a>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-6 pt-4 text-xs text-slate-500 font-medium">
            <span className="flex items-center gap-1.5">
              <Check className="h-4 w-4 text-emerald-600" /> Dedicated Brokerage
              Setup
            </span>
            <span className="flex items-center gap-1.5">
              <Check className="h-4 w-4 text-emerald-600" /> Official Meta Cloud
              API
            </span>
            <span className="flex items-center gap-1.5">
              <Check className="h-4 w-4 text-emerald-600" /> 10-Minute
              Deployment
            </span>
          </div>
        </div>
      </section>

      {/* Global Footer */}
      <Footer />
    </div>
  );
}
