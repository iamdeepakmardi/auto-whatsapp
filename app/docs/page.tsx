import React from "react";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import {
  BookOpen,
  Bot,
  Table,
  Layers,
  Cpu,
  Database,
  ArrowRight,
} from "lucide-react";

export default function DocsPage() {
  const docsList = [
    {
      title: "AI Conversational Agent",
      desc: "How the RAG pipeline processes queries and qualifies property leads.",
      href: "/features/ai-agent",
      icon: Bot,
    },
    {
      title: "RAG Knowledge Base & pgvector",
      desc: "Vector chunking, embedding generation, and inventory synchronization.",
      href: "/features/knowledge-base",
      icon: Database,
    },
    {
      title: "Google Sheets 2-Way Sync",
      desc: "Webhook polling, automated lead row ingestion, and writeback columns.",
      href: "/features/sheets-sync",
      icon: Table,
    },
    {
      title: "Smart Lead Routing & Live Inbox",
      desc: "Agent dispatch, round-robin assignments, and 0ms human broker takeover.",
      href: "/features/lead-routing",
      icon: Layers,
    },
    {
      title: "Developer API & Webhooks",
      desc: "Meta Cloud API webhook verification, scoped keys, and REST payloads.",
      href: "/features/developer-api",
      icon: Cpu,
    },
  ];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans flex flex-col justify-between">
      <Navbar />

      <main className="max-w-4xl mx-auto px-4 sm:px-6 py-16 space-y-10">
        <div className="space-y-4 pb-8 border-b border-slate-200">
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-sky-50 border border-sky-200 rounded-full text-xs font-semibold text-sky-700">
            <BookOpen className="h-3.5 w-3.5" />
            Documentation & Guides
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
            Heirview Documentation
          </h1>
          <p className="text-base text-slate-600 max-w-2xl leading-relaxed">
            Everything you need to connect your Google Sheets, configure the RAG
            Knowledge Base, and launch autonomous WhatsApp lead qualification.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          {docsList.map((doc, idx) => (
            <Link
              key={idx}
              href={doc.href}
              className="p-6 bg-white border border-slate-200 hover:border-sky-400 rounded-2xl space-y-2 transition-all shadow-xs hover:shadow-md group"
            >
              <div className="flex items-center justify-between">
                <div className="h-9 w-9 rounded-xl bg-sky-50 border border-sky-100 flex items-center justify-center text-sky-600 group-hover:bg-sky-600 group-hover:text-white transition-colors">
                  <doc.icon className="h-4 w-4" />
                </div>
                <ArrowRight className="h-4 w-4 text-slate-400 group-hover:text-sky-600 transition-transform group-hover:translate-x-1" />
              </div>
              <h3 className="text-sm font-bold text-slate-900 group-hover:text-sky-600 transition-colors pt-2">
                {doc.title}
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                {doc.desc}
              </p>
            </Link>
          ))}
        </div>

        <div className="p-8 bg-slate-100 border border-slate-200 rounded-3xl text-center space-y-3">
          <h3 className="text-base font-bold text-slate-900">
            Need custom API integration assistance?
          </h3>
          <p className="text-xs text-slate-600">
            Our solutions architects assist with enterprise CRM integrations and
            custom webhook setups.
          </p>
          <a
            href="mailto:deepakmardi22@gmail.com"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-sky-600 hover:text-sky-700"
          >
            Contact Engineering Team →
          </a>
        </div>
      </main>

      <Footer />
    </div>
  );
}
