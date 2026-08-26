import React from "react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { ShieldCheck } from "lucide-react";

export default function PrivacyPolicyPage() {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans flex flex-col justify-between">
      <Navbar />

      <main className="max-w-4xl mx-auto px-4 sm:px-6 py-16">
        <div className="space-y-4 pb-8 border-b border-slate-200">
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-sky-50 border border-sky-200 rounded-full text-xs font-semibold text-sky-700">
            <ShieldCheck className="h-3.5 w-3.5" />
            Privacy & Data Protection
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
            Privacy Policy
          </h1>
          <p className="text-sm text-slate-600">
            Last updated: August 2026 • Heirview Inc.
          </p>
        </div>

        <div className="prose prose-slate max-w-none py-10 space-y-8 text-sm text-slate-600 leading-relaxed">
          <section className="space-y-3">
            <h2 className="text-lg font-bold text-slate-900">
              1. Information We Process
            </h2>
            <p>
              Heirview operates as a multi-tenant real estate lead automation
              platform. When you connect your WhatsApp Cloud API credentials or
              Google Sheets, we process lead telephone numbers (in E.164
              format), buyer inquiry transcripts, and property inventory
              documents solely to provide autonomous RAG conversational
              responses.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-bold text-slate-900">
              2. Meta WhatsApp Cloud API Compliance
            </h2>
            <p>
              All message transmission complies strictly with Meta Business
              Terms of Service. Inbound and outbound message payloads are
              validated via HMAC SHA-256 webhook challenge signatures.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-bold text-slate-900">
              3. Data Sandboxing & Encryption
            </h2>
            <p>
              Tenant data, vector embeddings, and OAuth tokens are strictly
              isolated. Sensitive API keys and Google OAuth refresh tokens are
              encrypted at rest using industry-standard AES-256-GCM
              cryptography. We never sell lead data or share your confidential
              inventory files across tenants.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-bold text-slate-900">
              4. Contact & Inquiries
            </h2>
            <p>
              For data protection questions or deletion requests, please email
              us directly at{" "}
              <a
                href="mailto:deepakmardi22@gmail.com"
                className="text-sky-600 font-semibold underline"
              >
                deepakmardi22@gmail.com
              </a>
              .
            </p>
          </section>
        </div>
      </main>

      <Footer />
    </div>
  );
}
