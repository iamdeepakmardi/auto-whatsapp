"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession } from "next-auth/react";
import {
  ChevronDown,
  Menu,
  X,
  Bot,
  ArrowRight,
  GitBranch,
  Table,
  Cpu,
  Layers,
  Sparkles,
} from "lucide-react";

export interface FeatureItem {
  name: string;
  description: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
}

export const capabilitiesList: FeatureItem[] = [
  {
    name: "AI Conversational Agent",
    description:
      "Autopilot real estate leads with context-aware, localized answers.",
    href: "/features/ai-agent",
    icon: Bot,
  },
  {
    name: "RAG Knowledge Base",
    description:
      "Train your agent on custom PDFs, spreadsheets & property brochures.",
    href: "/features/knowledge-base",
    icon: Sparkles,
  },
  {
    name: "Smart Lead Routing",
    description:
      "Intelligent agent assignments and instant 0ms human broker takeover.",
    href: "/features/lead-routing",
    icon: GitBranch,
  },
];

export const integrationsList: FeatureItem[] = [
  {
    name: "Google Sheets Sync",
    description:
      "2-way live sync to ingest new leads and writeback chat status.",
    href: "/features/sheets-sync",
    icon: Table,
  },
  {
    name: "Multi-Channel CRM Sync",
    description:
      "Keep Salesforce, HubSpot & Zoho timelines fully synchronized.",
    href: "/features/crm-sync",
    icon: Layers,
  },
  {
    name: "Developer API & Webhooks",
    description:
      "Integrate custom backend workflows using authenticated JSON payloads.",
    href: "/features/developer-api",
    icon: Cpu,
  },
];

export default function Navbar() {
  const { data: session } = useSession();
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeDropdown, setActiveDropdown] = useState<
    "capabilities" | "integrations" | null
  >(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setMobileMenuOpen(false);
      setActiveDropdown(null);
    }, 0);
    return () => clearTimeout(timer);
  }, [pathname]);

  const authenticatedLink = session
    ? session.user.role === "SUPER_ADMIN"
      ? "/admin"
      : `/dashboard/${session.user.clientSlug}`
    : "/login";

  const authenticatedText = session ? "Go to Workspace" : "Log In";

  return (
    <nav className="sticky top-0 z-50 border-b border-slate-200/80 bg-white/90 backdrop-blur-md transition-colors">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between">
          {/* Logo & Brand Wordmark */}
          <div className="flex items-center gap-8">
            <Link href="/" className="flex items-center gap-3 group">
              <div className="relative flex h-10 w-10 items-center justify-center rounded-xl bg-slate-50 border border-slate-200 p-1.5 transition-all duration-300 group-hover:scale-105 group-hover:border-sky-500 group-hover:shadow-[0_0_12px_rgba(2,132,199,0.2)]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/logo-transparent.png"
                  alt="Heirview"
                  className="h-full w-full object-contain"
                />
              </div>
              <div className="flex items-center gap-2">
                <span className="text-base font-bold tracking-tight text-slate-900 transition-colors group-hover:text-sky-600">
                  Heirview
                </span>
                {/* <span className="hidden sm:inline-block px-2 py-0.5 text-[10px] font-semibold tracking-wide uppercase bg-sky-50 text-sky-700 border border-sky-200 rounded-full">
                  AI CRM
                </span> */}
              </div>
            </Link>

            {/* Desktop Navigation */}
            <div className="hidden lg:flex items-center gap-1">
              {/* Capabilities Dropdown */}
              <div
                className="relative"
                onMouseEnter={() => setActiveDropdown("capabilities")}
                onMouseLeave={() => setActiveDropdown(null)}
              >
                <button className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900 transition-colors rounded-lg hover:bg-slate-100">
                  Capabilities
                  <ChevronDown
                    className={`h-3.5 w-3.5 text-slate-400 transition-transform duration-200 ${
                      activeDropdown === "capabilities"
                        ? "rotate-180 text-slate-700"
                        : ""
                    }`}
                  />
                </button>

                {activeDropdown === "capabilities" && (
                  <div className="absolute top-full left-0 w-80 pt-2 z-50">
                    <div className="rounded-2xl border border-slate-200 bg-white p-3 shadow-2xl ring-1 ring-black/5 animate-in fade-in zoom-in-95 duration-150">
                      <div className="grid gap-1.5">
                        {capabilitiesList.map((item) => (
                          <Link
                            key={item.name}
                            href={item.href}
                            className="flex items-start gap-3 rounded-xl p-2.5 hover:bg-slate-50 transition-colors group"
                          >
                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-sky-50 border border-sky-100 text-sky-600 group-hover:bg-sky-600 group-hover:text-white transition-colors">
                              <item.icon className="h-4 w-4" />
                            </div>
                            <div>
                              <div className="text-xs font-semibold text-slate-900 group-hover:text-sky-600 transition-colors">
                                {item.name}
                              </div>
                              <p className="text-[11px] text-slate-500 leading-snug mt-0.5">
                                {item.description}
                              </p>
                            </div>
                          </Link>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Integrations Dropdown */}
              <div
                className="relative"
                onMouseEnter={() => setActiveDropdown("integrations")}
                onMouseLeave={() => setActiveDropdown(null)}
              >
                <button className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900 transition-colors rounded-lg hover:bg-slate-100">
                  Integrations
                  <ChevronDown
                    className={`h-3.5 w-3.5 text-slate-400 transition-transform duration-200 ${
                      activeDropdown === "integrations"
                        ? "rotate-180 text-slate-700"
                        : ""
                    }`}
                  />
                </button>

                {activeDropdown === "integrations" && (
                  <div className="absolute top-full left-0 w-80 pt-2 z-50">
                    <div className="rounded-2xl border border-slate-200 bg-white p-3 shadow-2xl ring-1 ring-black/5 animate-in fade-in zoom-in-95 duration-150">
                      <div className="grid gap-1.5">
                        {integrationsList.map((item) => (
                          <Link
                            key={item.name}
                            href={item.href}
                            className="flex items-start gap-3 rounded-xl p-2.5 hover:bg-slate-50 transition-colors group"
                          >
                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 border border-slate-200 text-slate-700 group-hover:bg-sky-600 group-hover:border-sky-600 group-hover:text-white transition-colors">
                              <item.icon className="h-4 w-4" />
                            </div>
                            <div>
                              <div className="text-xs font-semibold text-slate-900 group-hover:text-sky-600 transition-colors">
                                {item.name}
                              </div>
                              <p className="text-[11px] text-slate-500 leading-snug mt-0.5">
                                {item.description}
                              </p>
                            </div>
                          </Link>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* <Link
                href="/#simulator"
                className="px-3 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900 transition-colors rounded-lg hover:bg-slate-100"
              >
                Live Demo
              </Link> */}

              <Link
                href="/#faq"
                className="px-3 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900 transition-colors rounded-lg hover:bg-slate-100"
              >
                FAQs
              </Link>
            </div>
          </div>

          {/* Right Action buttons */}
          <div className="hidden lg:flex items-center gap-3">
            <Link
              href={authenticatedLink}
              id="nav-signin-btn"
              className="px-4 py-2 border border-slate-200 hover:border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold rounded-xl text-slate-700 transition-colors inline-flex items-center gap-1.5 shadow-xs"
            >
              {authenticatedText}
            </Link>

            <a
              href="mailto:deepakmardi22@gmail.com"
              id="nav-signup-btn"
              className="px-4 py-2 bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold rounded-xl transition-all shadow-sm hover:shadow-md inline-flex items-center gap-1.5 group"
            >
              Contact Sales
              <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
            </a>
          </div>

          {/* Mobile Menu button */}
          <div className="flex lg:hidden">
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="inline-flex items-center justify-center rounded-lg p-2 text-slate-600 hover:bg-slate-100 hover:text-slate-900 focus:outline-none"
            >
              <span className="sr-only">Open main menu</span>
              {mobileMenuOpen ? (
                <X className="h-5 w-5" />
              ) : (
                <Menu className="h-5 w-5" />
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Menu panel */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-4 shadow-xl">
          <div className="space-y-1">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 px-3 mb-2">
              Capabilities
            </p>
            {capabilitiesList.map((item) => (
              <Link
                key={item.name}
                href={item.href}
                className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 hover:text-sky-600"
              >
                <item.icon className="h-4 w-4 shrink-0 text-slate-400" />
                {item.name}
              </Link>
            ))}
          </div>

          <div className="space-y-1 pt-2 border-t border-slate-100">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 px-3 mb-2">
              Integrations
            </p>
            {integrationsList.map((item) => (
              <Link
                key={item.name}
                href={item.href}
                className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 hover:text-sky-600"
              >
                <item.icon className="h-4 w-4 shrink-0 text-slate-400" />
                {item.name}
              </Link>
            ))}
          </div>

          <div className="space-y-1 pt-2 border-t border-slate-100">
            <Link
              href="/#simulator"
              className="block rounded-lg px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 hover:text-sky-600"
            >
              Live Demo
            </Link>
            <Link
              href="/#faq"
              className="block rounded-lg px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 hover:text-sky-600"
            >
              FAQs
            </Link>
          </div>

          <div className="flex flex-col gap-2 pt-4 border-t border-slate-100">
            <Link
              href={authenticatedLink}
              className="w-full text-center px-4 py-2.5 border border-slate-200 bg-white text-xs font-semibold rounded-xl text-slate-700 hover:bg-slate-50"
            >
              {authenticatedText}
            </Link>
            <a
              href="mailto:deepakmardi22@gmail.com"
              className="w-full text-center px-4 py-2.5 bg-sky-600 text-white text-xs font-semibold rounded-xl hover:bg-sky-500 shadow-sm"
            >
              Contact Sales
            </a>
          </div>
        </div>
      )}
    </nav>
  );
}
