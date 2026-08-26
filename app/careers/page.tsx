import React from "react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { Users, Sparkles, ArrowRight } from "lucide-react";

export default function CareersPage() {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans flex flex-col justify-between">
      <Navbar />

      <main className="max-w-4xl mx-auto px-4 sm:px-6 py-16 space-y-12">
        <div className="space-y-4 pb-8 border-b border-slate-200">
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-sky-50 border border-sky-200 rounded-full text-xs font-semibold text-sky-700">
            <Users className="h-3.5 w-3.5" />
            Join Our Team
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
            Build the Future of Real Estate AI
          </h1>
          <p className="text-base text-slate-600 max-w-2xl leading-relaxed">
            We are a high-velocity team of engineers and product designers
            solving real estate lead decay through autonomous agentic workflows.
          </p>
        </div>

        <div className="p-8 bg-white border border-slate-200 rounded-3xl space-y-4 shadow-sm text-center">
          <div className="inline-flex h-12 w-12 rounded-xl bg-sky-50 text-sky-600 items-center justify-center mx-auto">
            <Sparkles className="h-6 w-6" />
          </div>
          <h2 className="text-xl font-bold text-slate-900">
            Open Opportunities
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 max-w-md mx-auto leading-relaxed">
            We are always interested in speaking with talented full-stack
            engineers, AI/RAG specialists, and enterprise sales leaders.
          </p>
          <div className="pt-2">
            <a
              href="mailto:deepakmardi22@gmail.com?subject=Careers%20at%20Heirview"
              className="inline-flex items-center gap-2 px-6 py-3 bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold rounded-xl transition-all shadow-xs"
            >
              Email Your Resume
              <ArrowRight className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
