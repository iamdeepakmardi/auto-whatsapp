import React from "react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { ShieldCheck, Lock, Database, UserCheck } from "lucide-react";

export default function SecurityPortalPage() {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans flex flex-col justify-between">
      <Navbar />

      <main className="max-w-4xl mx-auto px-4 sm:px-6 py-16">
        <div className="space-y-4 pb-8 border-b border-slate-200">
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-emerald-50 border border-emerald-200 rounded-full text-xs font-semibold text-emerald-800">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
            Security & Compliance Architecture
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
            Security & Enterprise Compliance
          </h1>
          <p className="text-base text-slate-600">
            How Heirview safeguards multi-tenant brokerage databases, encryption
            keys, and buyer records.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 py-10">
          <div className="p-6 bg-white border border-slate-200 rounded-2xl space-y-3 shadow-xs">
            <Lock className="h-6 w-6 text-sky-600" />
            <h3 className="text-base font-bold text-slate-900">
              AES-256-GCM Token Encryption
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Google OAuth tokens and Meta WhatsApp Cloud API credentials are
              encrypted at rest using AES-256-GCM with PBKDF2 key derivation.
            </p>
          </div>

          <div className="p-6 bg-white border border-slate-200 rounded-2xl space-y-3 shadow-xs">
            <Database className="h-6 w-6 text-emerald-600" />
            <h3 className="text-base font-bold text-slate-900">
              Tenant Vector Sandboxing
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              All PostgreSQL pgvector embeddings and customer conversation
              histories are partitioned strictly by client slug to eliminate
              cross-tenant data visibility.
            </p>
          </div>

          <div className="p-6 bg-white border border-slate-200 rounded-2xl space-y-3 shadow-xs">
            <ShieldCheck className="h-6 w-6 text-indigo-600" />
            <h3 className="text-base font-bold text-slate-900">
              Official Meta Cloud API
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Operates exclusively via authenticated Graph API webhooks with
              HMAC SHA-256 challenge signatures, eliminating unofficial scraper
              risks.
            </p>
          </div>

          <div className="p-6 bg-white border border-slate-200 rounded-2xl space-y-3 shadow-xs">
            <UserCheck className="h-6 w-6 text-amber-600" />
            <h3 className="text-base font-bold text-slate-900">
              Role-Based Access Control
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Granular permissions for Super Admins, Client Admins, and Sales
              Agents ensure brokers only view their assigned leads and chats.
            </p>
          </div>
        </div>

        <div className="p-8 bg-sky-50 border border-sky-200 rounded-2xl space-y-3 text-center">
          <h3 className="text-lg font-bold text-slate-900">
            Have specific security or audit requirements?
          </h3>
          <p className="text-xs text-slate-600 max-w-lg mx-auto">
            Our engineering team provides custom data retention, dedicated
            database isolation, and security review packages.
          </p>
          <a
            href="mailto:deepakmardi22@gmail.com"
            className="inline-flex items-center gap-2 px-6 py-2.5 bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold rounded-xl transition-colors shadow-xs"
          >
            Contact Security Team
          </a>
        </div>
      </main>

      <Footer />
    </div>
  );
}
