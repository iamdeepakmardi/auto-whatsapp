import React from "react";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { ArrowLeft, Home, MessageSquare, Bot, Table } from "lucide-react";

export default function NotFound() {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans flex flex-col justify-between">
      <Navbar />

      <main className="max-w-4xl mx-auto px-4 sm:px-6 py-20 text-center space-y-8 my-auto">
        <div className="inline-flex h-16 w-16 rounded-2xl bg-white border border-slate-200 p-3 items-center justify-center mx-auto shadow-md">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/logo-transparent.png"
            alt="Heirview Logo"
            className="h-full w-full object-contain"
          />
        </div>

        <div className="space-y-3">
          <span className="text-xs font-bold uppercase tracking-wider text-sky-700 bg-sky-100 border border-sky-200 px-3 py-1 rounded-full">
            404 • Page Not Found
          </span>
          <h1 className="text-3xl sm:text-5xl font-extrabold text-slate-900 tracking-tight">
            We Couldn&apos;t Find That Page
          </h1>
          <p className="text-base text-slate-600 max-w-md mx-auto leading-relaxed">
            The link you followed may be broken, or the page may have been
            moved.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row justify-center gap-3 pt-2">
          <Link
            href="/"
            className="px-6 py-3 bg-sky-600 hover:bg-sky-500 text-white text-xs sm:text-sm font-semibold rounded-xl transition-all shadow-sm hover:shadow-md flex items-center justify-center gap-2"
          >
            <Home className="h-4 w-4" />
            Back to Home
          </Link>
          <a
            href="mailto:deepakmardi22@gmail.com"
            className="px-6 py-3 bg-white border border-slate-200 hover:border-slate-300 hover:bg-slate-50 text-slate-700 hover:text-slate-900 text-xs sm:text-sm font-semibold rounded-xl transition-all shadow-xs flex items-center justify-center gap-2"
          >
            <MessageSquare className="h-4 w-4 text-sky-600" />
            Contact Support
          </a>
        </div>

        {/* Quick Links */}
        <div className="pt-8 border-t border-slate-200 max-w-lg mx-auto">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-4">
            Popular Destinations
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Link
              href="/features/ai-agent"
              className="p-3 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 hover:text-sky-600 hover:border-sky-300 transition-colors shadow-2xs"
            >
              <Bot className="h-4 w-4 mx-auto mb-1.5 text-sky-600" />
              AI Agent
            </Link>
            <Link
              href="/features/sheets-sync"
              className="p-3 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 hover:text-sky-600 hover:border-sky-300 transition-colors shadow-2xs"
            >
              <Table className="h-4 w-4 mx-auto mb-1.5 text-amber-600" />
              Sheets Sync
            </Link>
            <Link
              href="/login"
              className="p-3 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 hover:text-sky-600 hover:border-sky-300 transition-colors shadow-2xs"
            >
              <ArrowLeft className="h-4 w-4 mx-auto mb-1.5 text-emerald-600" />
              Workspace Login
            </Link>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
