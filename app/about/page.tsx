import React from "react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { Building2, Users, Bot, Zap, ArrowRight } from "lucide-react";

export default function AboutPage() {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans flex flex-col justify-between">
      <Navbar />

      <main className="max-w-4xl mx-auto px-4 sm:px-6 py-16 space-y-12">
        <div className="space-y-4 pb-8 border-b border-slate-200">
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-sky-50 border border-sky-200 rounded-full text-xs font-semibold text-sky-700">
            <Building2 className="h-3.5 w-3.5" />
            About Heirview
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
            Automating Speed-to-Lead for Real Estate
          </h1>
          <p className="text-base text-slate-600 leading-relaxed max-w-2xl">
            We build enterprise 24/7 AI conversational engines and WhatsApp CRM
            workflows specifically engineered for property developers,
            brokerages, and high-velocity sales agencies.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="p-6 bg-white border border-slate-200 rounded-2xl space-y-2.5 shadow-xs">
            <Zap className="h-6 w-6 text-sky-600" />
            <h3 className="text-sm font-bold text-slate-900">
              Sub-3s Response Speed
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Eliminating the 70% lead decay that happens when property buyers
              wait hours for a manual broker reply.
            </p>
          </div>

          <div className="p-6 bg-white border border-slate-200 rounded-2xl space-y-2.5 shadow-xs">
            <Bot className="h-6 w-6 text-indigo-600" />
            <h3 className="text-sm font-bold text-slate-900">
              Zero-Hallucination RAG
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Grounding every response in verified pricing sheets, brochures,
              and architectural floor plan documents.
            </p>
          </div>

          <div className="p-6 bg-white border border-slate-200 rounded-2xl space-y-2.5 shadow-xs">
            <Users className="h-6 w-6 text-emerald-600" />
            <h3 className="text-sm font-bold text-slate-900">
              Human-in-the-Loop
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Allowing real human brokers to step into conversations seamlessly
              with 0ms takeover latency.
            </p>
          </div>
        </div>

        <div className="p-8 bg-white border border-slate-200 rounded-3xl text-center space-y-4 shadow-sm">
          <h2 className="text-xl font-bold text-slate-900">
            Want to partner or see a live walkthrough?
          </h2>
          <p className="text-xs text-slate-600 max-w-md mx-auto">
            Reach out to our leadership team for custom brokerage deployments
            and integrations.
          </p>
          <a
            href="mailto:deepakmardi22@gmail.com"
            className="inline-flex items-center gap-2 px-6 py-3 bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold rounded-xl transition-all shadow-xs"
          >
            Contact Sales
            <ArrowRight className="h-3.5 w-3.5" />
          </a>
        </div>
      </main>

      <Footer />
    </div>
  );
}
