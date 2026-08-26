import React from "react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { FileText } from "lucide-react";

export default function TermsOfServicePage() {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans flex flex-col justify-between">
      <Navbar />

      <main className="max-w-4xl mx-auto px-4 sm:px-6 py-16">
        <div className="space-y-4 pb-8 border-b border-slate-200">
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-sky-50 border border-sky-200 rounded-full text-xs font-semibold text-sky-700">
            <FileText className="h-3.5 w-3.5" />
            Terms of Service
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
            Terms of Service
          </h1>
          <p className="text-sm text-slate-600">
            Last updated: August 2026 • Heirview Inc.
          </p>
        </div>

        <div className="prose prose-slate max-w-none py-10 space-y-8 text-sm text-slate-600 leading-relaxed">
          <section className="space-y-3">
            <h2 className="text-lg font-bold text-slate-900">
              1. Acceptance of Terms
            </h2>
            <p>
              By accessing or utilizing Heirview services, you agree to be bound
              by these Terms of Service. If you are entering into this agreement
              on behalf of a real estate brokerage or property development
              company, you represent that you possess the necessary authority.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-bold text-slate-900">
              2. Usage & Messaging Responsibilities
            </h2>
            <p>
              Clients agree to comply with Meta WhatsApp Cloud API policies,
              anti-spam regulations, and applicable telecommunication standards.
              You may not use Heirview to send unsolicited broadcast spam or
              deceptive marketing materials.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-bold text-slate-900">
              3. Contact & Support
            </h2>
            <p>
              Questions regarding service terms can be addressed directly to{" "}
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
