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
  CheckCircle2,
  Database,
  Smartphone,
  Check,
  Zap
} from "lucide-react";

export default function LandingPage() {
  const { data: session, status } = useSession();

  const authenticatedLink = session
    ? session.user.role === "SUPER_ADMIN"
      ? "/admin"
      : `/dashboard/${session.user.clientSlug}`
    : "/login";

  const authenticatedText = session ? "Go to Workspace" : "Sign In to Console";

  return (
    <div className="min-h-screen bg-slate-950 text-white selection:bg-indigo-500 selection:text-white relative overflow-hidden">
      {/* Background gradients */}
      <div className="absolute top-[-10%] left-[-10%] w-[600px] h-[600px] rounded-full bg-blue-500/10 blur-[130px] pointer-events-none" />
      <div className="absolute bottom-[20%] right-[-10%] w-[600px] h-[600px] rounded-full bg-indigo-500/10 blur-[130px] pointer-events-none" />
      <div className="absolute top-[40%] left-[20%] w-[400px] h-[400px] rounded-full bg-emerald-500/5 blur-[120px] pointer-events-none" />

      {/* Navigation Header */}
      <nav className="border-b border-slate-900 bg-slate-950/70 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="h-9 w-9 bg-linear-to-tr from-blue-600 to-indigo-650 rounded-xl flex items-center justify-center font-black text-sm text-white shadow-lg shadow-blue-500/20">
              AW
            </div>
            <span className="text-md font-bold tracking-tight bg-clip-text text-transparent bg-linear-to-r from-white to-gray-300">
              AutoWhatsApp
            </span>
          </div>

          <div className="hidden md:flex items-center gap-8 text-xs font-semibold text-gray-400">
            <a href="#features" className="hover:text-white transition-all">Features</a>
            <a href="#demo" className="hover:text-white transition-all">How it Works</a>
            <a href="#pricing" className="hover:text-white transition-all">Pricing Plans</a>
          </div>

          <div>
            <Link
              href={authenticatedLink}
              className="px-4 py-2 border border-slate-800 hover:border-slate-700 bg-slate-900/30 hover:bg-slate-900/80 text-xs font-bold rounded-xl transition-all inline-flex items-center gap-2"
            >
              {authenticatedText}
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="relative pt-20 pb-16 md:pt-32 md:pb-24 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 z-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          {/* Hero text */}
          <div className="lg:col-span-7 space-y-6 text-center lg:text-left">
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-blue-500/10 border border-blue-500/20 rounded-full text-blue-400 text-[10px] font-bold uppercase tracking-wider">
              <Zap className="h-3 w-3 animate-pulse" />
              Tailored for Real Estate Brokers
            </div>
            <h1 className="text-4xl sm:text-5xl md:text-6xl font-black tracking-tight leading-tight bg-clip-text text-transparent bg-linear-to-b from-white to-gray-200">
              Convert Property Leads <br className="hidden sm:inline" />
              <span className="bg-clip-text text-transparent bg-linear-to-r from-blue-400 via-indigo-400 to-indigo-500">
                10x Faster on WhatsApp
              </span>
            </h1>
            <p className="text-sm sm:text-base text-gray-400 max-w-2xl leading-relaxed mx-auto lg:mx-0">
              Instantly ingest leads from Google Sheets or CSVs. Send automated personalized greetings, answer complex questions with a secure local AI agent trained on your property sheets, and step in with one-click human takeover.
            </p>

            <div className="flex flex-col sm:flex-row justify-center lg:justify-start gap-4 pt-4">
              <Link
                href={authenticatedLink}
                className="px-6 py-3.5 bg-blue-600 hover:bg-blue-700 text-sm font-bold rounded-xl transition-all shadow-lg shadow-blue-500/20 flex items-center justify-center gap-2 transform active:scale-95"
              >
                {session ? "Enter Console Dashboard" : "Start Automating Free"}
                <ArrowRight className="h-4 w-4" />
              </Link>
              <a
                href="#demo"
                className="px-6 py-3.5 bg-slate-900 border border-slate-800 hover:bg-slate-850 hover:border-slate-700 text-sm font-bold rounded-xl transition-all flex items-center justify-center gap-2"
              >
                Watch Flow Demo
              </a>
            </div>

            {/* Quick trust metrics */}
            <div className="grid grid-cols-3 gap-6 pt-12 border-t border-slate-900 max-w-md mx-auto lg:mx-0">
              <div>
                <p className="text-2xl font-black text-white">100%</p>
                <p className="text-[10px] text-gray-500 font-bold uppercase mt-0.5">Automated RAG AI</p>
              </div>
              <div>
                <p className="text-2xl font-black text-white">&lt; 3s</p>
                <p className="text-[10px] text-gray-500 font-bold uppercase mt-0.5">Initial Response</p>
              </div>
              <div>
                <p className="text-2xl font-black text-white">0$</p>
                <p className="text-[10px] text-gray-500 font-bold uppercase mt-0.5">Setup / Free Tier</p>
              </div>
            </div>
          </div>

          {/* Interactive Mockup Phone */}
          <div className="lg:col-span-5 flex justify-center">
            <div className="w-80 bg-slate-950 border border-slate-800/80 rounded-[40px] p-3 shadow-2xl relative">
              <div className="absolute top-6 left-1/2 -translate-x-1/2 w-32 h-4 bg-slate-950 rounded-full z-20" />
              <div className="bg-slate-900 rounded-[32px] overflow-hidden border border-slate-800 flex flex-col h-[500px]">
                {/* Header */}
                <div className="bg-slate-950 px-4 pt-6 pb-3 border-b border-slate-850 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="h-8 w-8 rounded-full bg-blue-600/20 border border-blue-500/40 flex items-center justify-center text-blue-400 font-black text-xs">
                      P
                    </div>
                    <div>
                      <h4 className="text-[11px] font-bold text-white">Priya (AI Assistant)</h4>
                      <p className="text-[8px] text-emerald-400 flex items-center gap-1 font-semibold">
                        <span className="h-1.5 w-1.5 bg-emerald-500 rounded-full animate-ping" />
                        Online
                      </p>
                    </div>
                  </div>
                  <div className="px-2 py-0.5 bg-blue-500/10 border border-blue-500/20 text-blue-400 rounded text-[7px] font-black uppercase">
                    AI Auto
                  </div>
                </div>

                {/* Messages feed */}
                <div className="flex-1 p-3 space-y-3 overflow-y-auto text-[10px] bg-slate-950/20">
                  <div className="flex justify-start">
                    <div className="bg-slate-900 border border-slate-850 rounded-2xl rounded-bl-none px-3 py-2 text-gray-300 max-w-[80%]">
                      <p className="font-bold text-[8px] text-blue-400 uppercase tracking-wide mb-0.5">Suresh (Lead)</p>
                      Hello, is the 3 BHK layout available for Acme Green Heights? What is the booking fee?
                    </div>
                  </div>
                  <div className="flex justify-end">
                    <div className="bg-blue-600 text-white rounded-2xl rounded-br-none px-3 py-2 max-w-[80%] shadow-md">
                      <p className="font-bold text-[8px] text-blue-200 uppercase tracking-wide mb-0.5">Priya (AI)</p>
                      Hi Suresh! Yes, the 3 BHK configurations are 1800 sqft in size. Pricing starts at ₹1.8 Crores. The booking amount is 10% under a construction-linked plan. 
                    </div>
                  </div>
                  <div className="flex justify-start">
                    <div className="bg-slate-900 border border-slate-850 rounded-2xl rounded-bl-none px-3 py-2 text-gray-300 max-w-[80%]">
                      <p className="font-bold text-[8px] text-blue-400 uppercase tracking-wide mb-0.5">Suresh (Lead)</p>
                      Can I book a site visit tomorrow at 4 PM?
                    </div>
                  </div>
                  <div className="flex justify-end">
                    <div className="bg-blue-600 text-white rounded-2xl rounded-br-none px-3 py-2 max-w-[80%] shadow-md">
                      <p className="font-bold text-[8px] text-blue-200 uppercase tracking-wide mb-0.5">Priya (AI)</p>
                      I will connect you with a representative to coordinate the site visit. Standing by...
                    </div>
                  </div>
                  {/* System log */}
                  <div className="text-center">
                    <span className="px-2 py-0.5 bg-yellow-500/10 border border-yellow-500/20 text-yellow-400 rounded text-[7px] font-bold inline-block">
                      🚨 Human Takeover Switched (AI Paused)
                    </span>
                  </div>
                </div>

                {/* Keyboard placeholder */}
                <div className="p-2.5 bg-slate-950 border-t border-slate-850 text-gray-500 text-[9px] flex items-center justify-between">
                  <span>Type message to send...</span>
                  <div className="h-5 w-5 bg-blue-600 rounded-lg flex items-center justify-center text-white font-bold text-xs">
                    →
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Grid */}
      <section id="features" className="py-20 border-t border-slate-900 bg-slate-950/20 relative z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center space-y-4 max-w-3xl mx-auto mb-16">
            <h2 className="text-3xl sm:text-4xl font-extrabold text-white">
              Smarter Lead Conversations, Fully Automated
            </h2>
            <p className="text-sm text-gray-400">
              Everything real estate brokers need to follow up, engage, and close properties on WhatsApp.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="bg-slate-900/40 border border-slate-850 rounded-2xl p-6 hover:border-slate-800 hover:bg-slate-900/60 transition-all space-y-4 shadow-lg">
              <div className="h-10 w-10 bg-emerald-500/10 border border-emerald-500/20 rounded-xl flex items-center justify-center text-emerald-400">
                <Database className="h-5 w-5" />
              </div>
              <h3 className="text-md font-bold text-white">Google Sheets / CSV Sync</h3>
              <p className="text-xs text-gray-400 leading-relaxed">
                Connect sheets or paste CSV fields. Columns map dynamically in seconds. Automatic duplicate checker prevents spamming the same client twice.
              </p>
            </div>

            <div className="bg-slate-900/40 border border-slate-850 rounded-2xl p-6 hover:border-slate-800 hover:bg-slate-900/60 transition-all space-y-4 shadow-lg">
              <div className="h-10 w-10 bg-blue-500/10 border border-blue-500/20 rounded-xl flex items-center justify-center text-blue-400">
                <Bot className="h-5 w-5" />
              </div>
              <h3 className="text-md font-bold text-white">Free Localized RAG AI</h3>
              <p className="text-xs text-gray-400 leading-relaxed">
                Utilizes Groq Llama 3.3 70B and HuggingFace vector models to search property data and respond instantly with high accuracy.
              </p>
            </div>

            <div className="bg-slate-900/40 border border-slate-850 rounded-2xl p-6 hover:border-slate-800 hover:bg-slate-900/60 transition-all space-y-4 shadow-lg">
              <div className="h-10 w-10 bg-yellow-500/10 border border-yellow-500/20 rounded-xl flex items-center justify-center text-yellow-400">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <h3 className="text-md font-bold text-white">Human Handoff Control</h3>
              <p className="text-xs text-gray-400 leading-relaxed">
                A gorgeous split-pane conversation view inbox refreshes dynamically via Supabase replication. Switch from AI to human mode instantly.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Pricing Section */}
      <section id="pricing" className="py-20 border-t border-slate-900 relative z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center space-y-4 max-w-3xl mx-auto mb-16">
            <h2 className="text-3xl sm:text-4xl font-extrabold text-white">
              SaaS Admin-Control Pricing
            </h2>
            <p className="text-sm text-gray-400">
              Admin manages client allocations and billing cycles offline, adjusting features dynamically.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-5xl mx-auto">
            {/* Starter Plan */}
            <div className="bg-slate-900/30 border border-slate-850/80 rounded-3xl p-8 flex flex-col justify-between hover:border-slate-800 transition-all shadow-md">
              <div className="space-y-4">
                <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">Starter</p>
                <div className="flex items-baseline text-white">
                  <span className="text-4xl font-black">₹1999</span>
                  <span className="text-xs text-gray-500 font-bold ml-2">/ month</span>
                </div>
                <p className="text-[11px] text-gray-500 leading-relaxed">Great for individual brokers beginning properties launch.</p>
                <div className="border-t border-slate-850 my-6" />
                <ul className="space-y-3 text-xs text-gray-400">
                  <li className="flex items-center gap-2"><Check className="h-4 w-4 text-blue-400" /> Max 100 leads</li>
                  <li className="flex items-center gap-2"><Check className="h-4 w-4 text-blue-400" /> 1 Agent Seats</li>
                  <li className="flex items-center gap-2"><Check className="h-4 w-4 text-blue-400" /> 5 KB Documents</li>
                  <li className="flex items-center gap-2"><Check className="h-4 w-4 text-blue-400" /> WhatsApp Integration</li>
                </ul>
              </div>
              <Link href="/login" className="w-full text-center mt-8 py-2.5 bg-slate-950 border border-slate-850 hover:bg-slate-900 text-xs font-bold rounded-xl transition-all block">
                Get Workspace
              </Link>
            </div>

            {/* Growth Plan */}
            <div className="bg-slate-900/60 border border-blue-600/50 rounded-3xl p-8 flex flex-col justify-between hover:border-blue-500 transition-all shadow-xl relative scale-105">
              <div className="absolute top-[-12px] right-6 px-3 py-0.5 bg-blue-600 border border-blue-500 rounded-full text-white text-[8px] font-bold uppercase tracking-widest">
                Popular
              </div>
              <div className="space-y-4">
                <p className="text-xs font-bold text-blue-400 uppercase tracking-widest">Growth</p>
                <div className="flex items-baseline text-white">
                  <span className="text-4xl font-black">₹3999</span>
                  <span className="text-xs text-gray-500 font-bold ml-2">/ month</span>
                </div>
                <p className="text-[11px] text-gray-500 leading-relaxed">Perfect for boutique realty agencies expanding portfolios.</p>
                <div className="border-t border-slate-850 my-6" />
                <ul className="space-y-3 text-xs text-gray-350">
                  <li className="flex items-center gap-2"><Check className="h-4 w-4 text-blue-400" /> Max 500 leads</li>
                  <li className="flex items-center gap-2"><Check className="h-4 w-4 text-blue-400" /> 3 Agent Seats</li>
                  <li className="flex items-center gap-2"><Check className="h-4 w-4 text-blue-400" /> 20 KB Documents</li>
                  <li className="flex items-center gap-2"><Check className="h-4 w-4 text-blue-400" /> Realtime Takeover</li>
                  <li className="flex items-center gap-2"><Check className="h-4 w-4 text-blue-400" /> Auto-Sheets sync</li>
                </ul>
              </div>
              <Link href="/login" className="w-full text-center mt-8 py-2.5 bg-blue-600 hover:bg-blue-700 text-xs font-bold rounded-xl transition-all block text-white shadow-lg shadow-blue-500/20">
                Get Workspace
              </Link>
            </div>

            {/* Pro Plan */}
            <div className="bg-slate-900/30 border border-slate-850/80 rounded-3xl p-8 flex flex-col justify-between hover:border-slate-800 transition-all shadow-md">
              <div className="space-y-4">
                <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">Pro / Custom</p>
                <div className="flex items-baseline text-white">
                  <span className="text-4xl font-black">Custom</span>
                </div>
                <p className="text-[11px] text-gray-500 leading-relaxed">Dedicated allocations for enterprise developers and sales networks.</p>
                <div className="border-t border-slate-850 my-6" />
                <ul className="space-y-3 text-xs text-gray-400">
                  <li className="flex items-center gap-2"><Check className="h-4 w-4 text-blue-400" /> Unlimited leads</li>
                  <li className="flex items-center gap-2"><Check className="h-4 w-4 text-blue-400" /> Unlimited Agents</li>
                  <li className="flex items-center gap-2"><Check className="h-4 w-4 text-blue-400" /> Custom system prompts</li>
                  <li className="flex items-center gap-2"><Check className="h-4 w-4 text-blue-400" /> Direct database export</li>
                </ul>
              </div>
              <Link href="/login" className="w-full text-center mt-8 py-2.5 bg-slate-950 border border-slate-850 hover:bg-slate-900 text-xs font-bold rounded-xl transition-all block">
                Contact Admin
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-900 py-8 bg-slate-950 text-center text-xs text-gray-600">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <p>© {new Date().getFullYear()} AutoWhatsApp. All rights reserved. Created for premium real estate management.</p>
        </div>
      </footer>
    </div>
  );
}

