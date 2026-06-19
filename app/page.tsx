"use client";

import React from "react";
import { useSession } from "next-auth/react";
import Link from "next/link";
import {
  Users,
  MessageSquare,
  Bot,
  AlertTriangle,
  ArrowRight,
  Database,
  Check,
  Zap,
} from "lucide-react";

export default function LandingPage() {
  const { data: session } = useSession();

  const authenticatedLink = session
    ? session.user.role === "SUPER_ADMIN"
      ? "/admin"
      : `/dashboard/${session.user.clientSlug}`
    : "/login";

  const authenticatedText = session ? "Go to Workspace" : "Sign In";

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-50 font-sans selection:bg-zinc-850 selection:text-white relative">
      {/* Navigation Header */}
      <nav className="border-b border-zinc-900 bg-zinc-950 sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="h-8 w-8 bg-zinc-100 rounded-lg flex items-center justify-center font-bold text-sm text-zinc-950">
              AW
            </div>
            <span className="text-sm font-semibold tracking-tight text-zinc-100">
              AutoWhatsApp
            </span>
          </div>

          <div className="hidden md:flex items-center gap-8 text-xs font-medium text-zinc-400">
            <a
              href="#features"
              className="hover:text-zinc-200 transition-colors"
            >
              Features
            </a>
            <a href="#demo" className="hover:text-zinc-200 transition-colors">
              Demo
            </a>
            <a
              href="#pricing"
              className="hover:text-zinc-200 transition-colors"
            >
              Pricing
            </a>
          </div>

          <div>
            <Link
              href={authenticatedLink}
              className="px-3.5 py-1.5 border border-zinc-800 hover:border-zinc-700 bg-zinc-900 text-xs font-semibold rounded-lg transition-colors inline-flex items-center gap-1.5 text-zinc-200 hover:text-white"
            >
              {authenticatedText}
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="pt-20 pb-16 md:pt-28 md:pb-20 max-w-6xl mx-auto px-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          {/* Hero text */}
          <div className="lg:col-span-7 space-y-6 text-left">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 bg-zinc-900 border border-zinc-800 rounded-md text-zinc-300 text-[10px] font-semibold uppercase tracking-wider">
              <Zap className="h-3 w-3 text-zinc-400" />
              Real Estate Leads Automation
            </div>
            <h1 className="text-3xl sm:text-4xl md:text-5xl font-semibold tracking-tight text-white leading-tight">
              Convert Property Leads <br />
              <span className="text-zinc-400">Instantly on WhatsApp.</span>
            </h1>
            <p className="text-xs sm:text-sm text-zinc-400 max-w-xl leading-relaxed">
              Ingest leads from Google Sheets or CSVs automatically. Send
              localized greetings, answer questions via AI trained on property
              sheets, and switch to agent override with one-click human
              takeover.
            </p>

            <div className="flex flex-row gap-3 pt-2">
              <Link
                href={authenticatedLink}
                className="px-4 py-2.5 bg-zinc-100 hover:bg-zinc-200 text-zinc-950 text-xs font-semibold rounded-lg transition-colors flex items-center justify-center gap-1.5"
              >
                {session ? "Enter Workspace" : "Start Automating Free"}
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <a
                href="#demo"
                className="px-4 py-2.5 bg-zinc-900 border border-zinc-800 hover:bg-zinc-850 text-zinc-300 hover:text-white text-xs font-semibold rounded-lg transition-colors flex items-center justify-center"
              >
                Watch Flow Demo
              </a>
            </div>

            {/* Quick metrics */}
            <div className="grid grid-cols-3 gap-6 pt-10 border-t border-zinc-900 max-w-md">
              <div>
                <p className="text-xl font-bold text-white font-mono">100%</p>
                <p className="text-[9px] text-zinc-500 font-semibold uppercase tracking-wider mt-0.5">
                  Automated RAG
                </p>
              </div>
              <div>
                <p className="text-xl font-bold text-white font-mono">
                  &lt; 3s
                </p>
                <p className="text-[9px] text-zinc-500 font-semibold uppercase tracking-wider mt-0.5">
                  Response Time
                </p>
              </div>
              <div>
                <p className="text-xl font-bold text-white font-mono">Free</p>
                <p className="text-[9px] text-zinc-500 font-semibold uppercase tracking-wider mt-0.5">
                  Developer Tier
                </p>
              </div>
            </div>
          </div>

          {/* Interactive Mockup Phone */}
          <div
            id="demo"
            className="lg:col-span-5 flex justify-center lg:justify-end"
          >
            <div className="w-80 bg-zinc-950 border border-zinc-800 rounded-3xl p-3 shadow-2xl">
              <div className="bg-zinc-900 rounded-2xl overflow-hidden border border-zinc-800 flex flex-col h-[420px]">
                {/* Header */}
                <div className="bg-zinc-950 px-4 py-3 border-b border-zinc-850 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="h-7 w-7 rounded-full bg-zinc-800 border border-zinc-700 flex items-center justify-center text-zinc-300 font-bold text-xs">
                      P
                    </div>
                    <div>
                      <h4 className="text-[10px] font-semibold text-white">
                        Priya (AI Assistant)
                      </h4>
                      <p className="text-[8px] text-zinc-400 flex items-center gap-1 font-medium">
                        Online
                      </p>
                    </div>
                  </div>
                  <div className="px-1.5 py-0.5 bg-zinc-800 border border-zinc-700 text-zinc-400 rounded text-[7px] font-medium uppercase tracking-wider">
                    AI Auto
                  </div>
                </div>

                {/* Messages feed */}
                <div className="flex-1 p-3 space-y-3 overflow-y-auto text-[10px] bg-zinc-950/20 font-sans">
                  <div className="flex justify-start">
                    <div className="bg-zinc-950 border border-zinc-850 rounded-lg px-3 py-2 text-zinc-300 max-w-[85%]">
                      <p className="font-semibold text-[7px] text-zinc-500 uppercase tracking-wide mb-0.5">
                        Suresh (Lead)
                      </p>
                      Hello, is the 3 BHK layout available for Acme Green
                      Heights? What is the booking fee?
                    </div>
                  </div>
                  <div className="flex justify-end">
                    <div className="bg-zinc-800 text-zinc-100 border border-zinc-700 rounded-lg px-3 py-2 max-w-[85%]">
                      <p className="font-semibold text-[7px] text-zinc-400 uppercase tracking-wide mb-0.5">
                        Priya (AI)
                      </p>
                      Hi Suresh! Yes, the 3 BHK units are 1800 sqft. Booking
                      amount is 10% under our construction plan.
                    </div>
                  </div>
                  <div className="flex justify-start">
                    <div className="bg-zinc-950 border border-zinc-850 rounded-lg px-3 py-2 text-zinc-300 max-w-[85%]">
                      <p className="font-semibold text-[7px] text-zinc-500 uppercase tracking-wide mb-0.5">
                        Suresh (Lead)
                      </p>
                      Can I book a site visit tomorrow at 4 PM?
                    </div>
                  </div>
                  {/* System log */}
                  <div className="text-center py-1">
                    <span className="px-2 py-0.5 bg-zinc-900 border border-zinc-800 text-zinc-400 rounded text-[7px] font-medium inline-block uppercase tracking-wider">
                      🚨 Human Takeover Switched
                    </span>
                  </div>
                </div>

                {/* Input placeholder */}
                <div className="p-2.5 bg-zinc-950 border-t border-zinc-850 text-zinc-500 text-[8px] flex items-center justify-between">
                  <span>Type message...</span>
                  <div className="h-5 w-5 bg-zinc-100 rounded flex items-center justify-center text-zinc-950 font-bold text-xs cursor-pointer">
                    →
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Grid */}
      <section
        id="features"
        className="py-16 border-t border-zinc-900 bg-zinc-950/40"
      >
        <div className="max-w-6xl mx-auto px-6">
          <div className="text-left space-y-3 max-w-2xl mb-12">
            <h2 className="text-2xl font-semibold text-white tracking-tight">
              Smarter Lead Conversations, Fully Automated
            </h2>
            <p className="text-xs text-zinc-400 leading-relaxed">
              Everything real estate brokers need to follow up, engage, and
              close properties on WhatsApp.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-zinc-900/30 border border-zinc-900 rounded-xl p-5 space-y-3 hover:border-zinc-800 transition-colors">
              <div className="h-8 w-8 bg-zinc-900 border border-zinc-800 rounded-lg flex items-center justify-center text-zinc-300">
                <Database className="h-4 w-4" />
              </div>
              <h3 className="text-xs font-semibold text-white uppercase tracking-wider">
                Sheets & CSV Sync
              </h3>
              <p className="text-xs text-zinc-450 leading-relaxed">
                Connect templates or copy CSV cells. Columns map dynamically in
                seconds. Duplicate checker prevents repeating outreach.
              </p>
            </div>

            <div className="bg-zinc-900/30 border border-zinc-900 rounded-xl p-5 space-y-3 hover:border-zinc-800 transition-colors">
              <div className="h-8 w-8 bg-zinc-900 border border-zinc-800 rounded-lg flex items-center justify-center text-zinc-300">
                <Bot className="h-4 w-4" />
              </div>
              <h3 className="text-xs font-semibold text-white uppercase tracking-wider">
                Free RAG AI Engine
              </h3>
              <p className="text-xs text-zinc-450 leading-relaxed">
                Utilizes Groq Llama 3.3 70B and HuggingFace vectors to parse
                property sheets and return answers with high accuracy.
              </p>
            </div>

            <div className="bg-zinc-900/30 border border-zinc-900 rounded-xl p-5 space-y-3 hover:border-zinc-800 transition-colors">
              <div className="h-8 w-8 bg-zinc-900 border border-zinc-800 rounded-lg flex items-center justify-center text-zinc-300">
                <AlertTriangle className="h-4 w-4" />
              </div>
              <h3 className="text-xs font-semibold text-white uppercase tracking-wider">
                One-Click Handoff
              </h3>
              <p className="text-xs text-zinc-450 leading-relaxed">
                A simple split-pane realtime inbox connected to Supabase allows
                quick takeover, pausing the automated AI immediately.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Pricing Section */}
      <section id="pricing" className="py-16 border-t border-zinc-900">
        <div className="max-w-6xl mx-auto px-6">
          <div className="text-left space-y-3 max-w-2xl mb-12">
            <h2 className="text-2xl font-semibold text-white tracking-tight">
              Admin-Managed SaaS Allocations
            </h2>
            <p className="text-xs text-zinc-400 leading-relaxed">
              Super Admin manually configures client quotas, plans, and API
              accesses. No payment gateways needed.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-4xl">
            {/* Starter Plan */}
            <div className="bg-zinc-900/20 border border-zinc-900 rounded-2xl p-6 flex flex-col justify-between hover:border-zinc-850 transition-colors">
              <div className="space-y-4">
                <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">
                  Starter
                </p>
                <div className="flex items-baseline text-white">
                  <span className="text-2xl font-bold font-mono">₹1999</span>
                  <span className="text-[10px] text-zinc-500 ml-1.5">/ mo</span>
                </div>
                <div className="border-t border-zinc-900 pt-4" />
                <ul className="space-y-2.5 text-xs text-zinc-400">
                  <li className="flex items-center gap-2">
                    <Check className="h-3.5 w-3.5 text-zinc-500" /> Max 100
                    leads
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="h-3.5 w-3.5 text-zinc-500" /> 1 Agent
                    Seats
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="h-3.5 w-3.5 text-zinc-500" /> 5 KB
                    Documents
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="h-3.5 w-3.5 text-zinc-500" /> WhatsApp
                    Channel
                  </li>
                </ul>
              </div>
              <Link
                href="/login"
                className="w-full text-center mt-6 py-2 bg-zinc-900 border border-zinc-800 hover:bg-zinc-800 text-xs font-semibold rounded-lg text-zinc-200 transition-colors block"
              >
                Get Started
              </Link>
            </div>

            {/* Growth Plan */}
            <div className="bg-zinc-900/40 border border-zinc-800 rounded-2xl p-6 flex flex-col justify-between hover:border-zinc-700 transition-colors relative">
              <div className="absolute top-[-10px] right-4 px-2 py-0.5 bg-zinc-100 rounded text-zinc-950 text-[7px] font-bold uppercase tracking-wider">
                Popular
              </div>
              <div className="space-y-4">
                <p className="text-[10px] font-bold text-zinc-300 uppercase tracking-widest">
                  Growth
                </p>
                <div className="flex items-baseline text-white">
                  <span className="text-2xl font-bold font-mono">₹3999</span>
                  <span className="text-[10px] text-zinc-500 ml-1.5">/ mo</span>
                </div>
                <div className="border-t border-zinc-900 pt-4" />
                <ul className="space-y-2.5 text-xs text-zinc-350">
                  <li className="flex items-center gap-2">
                    <Check className="h-3.5 w-3.5 text-zinc-350" /> Max 500
                    leads
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="h-3.5 w-3.5 text-zinc-350" /> 3 Agent
                    Seats
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="h-3.5 w-3.5 text-zinc-350" /> 20 KB
                    Documents
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="h-3.5 w-3.5 text-zinc-350" /> Realtime
                    Takeover
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="h-3.5 w-3.5 text-zinc-350" /> Sheets sync
                  </li>
                </ul>
              </div>
              <Link
                href="/login"
                className="w-full text-center mt-6 py-2 bg-zinc-100 hover:bg-zinc-200 text-xs font-semibold rounded-lg text-zinc-950 transition-colors block"
              >
                Get Started
              </Link>
            </div>

            {/* Custom Plan */}
            <div className="bg-zinc-900/20 border border-zinc-900 rounded-2xl p-6 flex flex-col justify-between hover:border-zinc-850 transition-colors">
              <div className="space-y-4">
                <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">
                  Pro / Custom
                </p>
                <div className="flex items-baseline text-white">
                  <span className="text-2xl font-bold font-mono">Custom</span>
                </div>
                <div className="border-t border-zinc-900 pt-4" />
                <ul className="space-y-2.5 text-xs text-zinc-400">
                  <li className="flex items-center gap-2">
                    <Check className="h-3.5 w-3.5 text-zinc-500" /> Unlimited
                    leads
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="h-3.5 w-3.5 text-zinc-500" /> Unlimited
                    Agents
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="h-3.5 w-3.5 text-zinc-500" /> Custom
                    system prompts
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="h-3.5 w-3.5 text-zinc-500" /> API Database
                    export
                  </li>
                </ul>
              </div>
              <Link
                href="/login"
                className="w-full text-center mt-6 py-2 bg-zinc-900 border border-zinc-800 hover:bg-zinc-800 text-xs font-semibold rounded-lg text-zinc-200 transition-colors block"
              >
                Contact Admin
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-zinc-900 py-10 bg-zinc-950 text-center text-[10px] text-zinc-500">
        <div className="max-w-6xl mx-auto px-6">
          <p>
            © {new Date().getFullYear()} AutoWhatsApp. Built with raw minimalist
            design guidelines.
          </p>
        </div>
      </footer>
    </div>
  );
}
