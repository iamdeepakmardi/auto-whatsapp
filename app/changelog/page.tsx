import React from "react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { Sparkles, Check } from "lucide-react";

export default function ChangelogPage() {
  const releases = [
    {
      version: "v2.4.0",
      date: "August 2026",
      title: "Interactive Light Theme & Google Calendar 1-Tap Booking Slots",
      highlights: [
        "Brand-wide conversion redesign with high-contrast light theme and official logo.",
        "Interactive 1-tap Google Calendar site visit slot buttons delivered over WhatsApp.",
        "Optimistic UI updates across live broker shared inbox and knowledge base manager.",
        "Enhanced pgvector RAG similarity threshold filter (>0.40) to eliminate out-of-context replies.",
      ],
    },
    {
      version: "v2.2.0",
      date: "July 2026",
      title: "2-Way Google Sheets Lead Synchronization",
      highlights: [
        "Real-time webhook polling for instant lead ingestion upon new spreadsheet rows.",
        "Automatic writeback of conversation status and qualification tags into target columns.",
        "E.164 phone normalization and deduplication safeguards.",
      ],
    },
    {
      version: "v2.0.0",
      date: "June 2026",
      title: "Multi-Tenant Architecture & 0ms Broker Takeover",
      highlights: [
        "Multi-tenant client workspaces with custom sub-slug routing and brand themes.",
        "1-Click Human Broker takeover with zero latency state switching.",
        "Meta WhatsApp Cloud API integration with HMAC SHA-256 signature verification.",
      ],
    },
  ];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans flex flex-col justify-between">
      <Navbar />

      <main className="max-w-4xl mx-auto px-4 sm:px-6 py-16 space-y-12">
        <div className="space-y-4 pb-8 border-b border-slate-200">
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-sky-50 border border-sky-200 rounded-full text-xs font-semibold text-sky-700">
            <Sparkles className="h-3.5 w-3.5" />
            Product Updates & Releases
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
            Changelog
          </h1>
          <p className="text-base text-slate-600 max-w-2xl leading-relaxed">
            Track product enhancements, new integrations, and RAG improvements
            shipped to Heirview.
          </p>
        </div>

        <div className="space-y-8">
          {releases.map((release, idx) => (
            <div
              key={idx}
              className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 space-y-4 shadow-xs"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-4">
                <div>
                  <span className="text-xs font-mono font-bold text-sky-700 bg-sky-50 px-2.5 py-1 rounded-lg border border-sky-200">
                    {release.version}
                  </span>
                  <h2 className="text-lg font-bold text-slate-900 mt-2">
                    {release.title}
                  </h2>
                </div>
                <span className="text-xs text-slate-400 font-medium">
                  {release.date}
                </span>
              </div>

              <ul className="space-y-2.5 pt-2">
                {release.highlights.map((h, i) => (
                  <li
                    key={i}
                    className="flex items-start gap-2.5 text-xs sm:text-sm text-slate-600"
                  >
                    <Check className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                    <span>{h}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </main>

      <Footer />
    </div>
  );
}
