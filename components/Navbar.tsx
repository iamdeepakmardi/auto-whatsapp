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
import ThemeToggle from "./ThemeToggle";

export interface FeatureItem {
  name: string;
  description: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
}

export const capabilitiesList: FeatureItem[] = [
  {
    name: "AI Conversational Agent",
    description: "Autopilot leads with context-aware, localized answers.",
    href: "/features/ai-agent",
    icon: Bot,
  },
  {
    name: "RAG Knowledge Base",
    description: "Train your agent on custom PDFs, documents & website links.",
    href: "/features/knowledge-base",
    icon: Sparkles,
  },
  {
    name: "Smart Lead Routing",
    description: "Intelligent agent assignments and instant human takeover.",
    href: "/features/lead-routing",
    icon: GitBranch,
  },
];

export const integrationsList: FeatureItem[] = [
  {
    name: "Google Sheets Sync",
    description: "Sync rows in real time to ingest leads automatically.",
    href: "/features/sheets-sync",
    icon: Table,
  },
  {
    name: "Multi-Channel CRM Sync",
    description: "Keep Salesforce, HubSpot & custom CRMs fully updated.",
    href: "/features/crm-sync",
    icon: Layers,
  },
  {
    name: "Developer API & Webhooks",
    description: "Integrate custom workflows using standard JSON payloads.",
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

  // Close menus on path change asynchronously to prevent cascading renders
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

  const authenticatedText = session ? "Go to Workspace" : "Login";

  return (
    <nav className="sticky top-0 z-50 border-b border-zinc-900 bg-zinc-950/80 backdrop-blur-md">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between">
          {/* Logo */}
          <div className="flex items-center gap-8">
            <Link href="/" className="flex items-center gap-2.5 group">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-zinc-100 font-bold text-sm text-zinc-950 transition-all duration-300 group-hover:scale-105 group-hover:bg-violet-450 group-hover:text-white">
                AW
              </div>
              <span className="text-base font-semibold tracking-tight text-zinc-100 transition-colors group-hover:text-white">
                AutoWhatsApp
              </span>
            </Link>

            {/* Desktop Navigation */}
            <div className="hidden lg:flex items-center gap-1">
              {/* Capabilities Dropdown */}
              <div
                className="relative"
                onMouseEnter={() => setActiveDropdown("capabilities")}
                onMouseLeave={() => setActiveDropdown(null)}
              >
                <button className="flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-zinc-400 hover:text-zinc-200 transition-colors rounded-md hover:bg-zinc-900/40">
                  Capabilities
                  <ChevronDown
                    className={`h-3 w-3 transition-transform duration-200 ${activeDropdown === "capabilities" ? "rotate-180" : ""}`}
                  />
                </button>

                {activeDropdown === "capabilities" && (
                  <div className="absolute top-full left-0 w-80 pt-2 z-50">
                    <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-3 shadow-2xl ring-1 ring-black/5 animate-in fade-in duration-100">
                      <div className="grid gap-2">
                        {capabilitiesList.map((item) => (
                          <Link
                            key={item.name}
                            href={item.href}
                            className="flex items-start gap-3 rounded-lg p-2 hover:bg-zinc-900/60 transition-colors group"
                          >
                            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-zinc-900 border border-zinc-800 text-zinc-400 group-hover:text-violet-400 group-hover:border-violet-500/30 transition-colors">
                              <item.icon className="h-4 w-4" />
                            </div>
                            <div>
                              <div className="text-xs font-semibold text-zinc-250 group-hover:text-zinc-100 transition-colors">
                                {item.name}
                              </div>
                              <p className="text-[10px] text-zinc-500 leading-snug mt-0.5">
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
                <button className="flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-zinc-400 hover:text-zinc-200 transition-colors rounded-md hover:bg-zinc-900/40">
                  Integrations
                  <ChevronDown
                    className={`h-3 w-3 transition-transform duration-200 ${activeDropdown === "integrations" ? "rotate-180" : ""}`}
                  />
                </button>

                {activeDropdown === "integrations" && (
                  <div className="absolute top-full left-0 w-80 pt-2 z-50">
                    <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-3 shadow-2xl ring-1 ring-black/5 animate-in fade-in duration-100">
                      <div className="grid gap-2">
                        {integrationsList.map((item) => (
                          <Link
                            key={item.name}
                            href={item.href}
                            className="flex items-start gap-3 rounded-lg p-2 hover:bg-zinc-900/60 transition-colors group"
                          >
                            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-zinc-900 border border-zinc-800 text-zinc-400 group-hover:text-violet-400 group-hover:border-violet-500/30 transition-colors">
                              <item.icon className="h-4 w-4" />
                            </div>
                            <div>
                              <div className="text-xs font-semibold text-zinc-250 group-hover:text-zinc-100 transition-colors">
                                {item.name}
                              </div>
                              <p className="text-[10px] text-zinc-500 leading-snug mt-0.5">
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

              <Link
                href="/#faq"
                className="px-3 py-2 text-xs font-medium text-zinc-400 hover:text-zinc-200 transition-colors rounded-md hover:bg-zinc-900/40"
              >
                FAQs
              </Link>
            </div>
          </div>

          {/* Right Action buttons */}
          <div className="hidden lg:flex items-center gap-3">
            <ThemeToggle />
            <Link
              href={authenticatedLink}
              id="nav-signin-btn"
              className="px-3.5 py-1.5 border border-zinc-800 hover:border-zinc-700 bg-zinc-900 text-xs font-semibold rounded-lg transition-colors inline-flex items-center gap-1.5 text-zinc-200 hover:text-white"
            >
              {authenticatedText}
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>

            {/* <Link
              href="/login?signup=true"
              id="nav-signup-btn"
              className="px-3.5 py-1.5 bg-zinc-100 hover:bg-zinc-200 text-zinc-950 text-xs font-semibold rounded-lg transition-colors inline-flex items-center gap-1"
            >
              Start Free
            </Link> */}
          </div>

          {/* Mobile Menu button */}
          <div className="flex lg:hidden">
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="inline-flex items-center justify-center rounded-md p-2 text-zinc-450 hover:bg-zinc-900 hover:text-zinc-200 focus:outline-none"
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
        <div className="lg:hidden border-t border-zinc-900 bg-zinc-950 px-4 py-4 space-y-4">
          <div className="space-y-1">
            <p className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 px-3 mb-2">
              Capabilities
            </p>
            {capabilitiesList.map((item) => (
              <Link
                key={item.name}
                href={item.href}
                className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-zinc-400 hover:bg-zinc-900 hover:text-zinc-100"
              >
                <item.icon className="h-4 w-4 shrink-0 text-zinc-500" />
                {item.name}
              </Link>
            ))}
          </div>

          <div className="space-y-1 pt-2 border-t border-zinc-900/60">
            <p className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 px-3 mb-2">
              Integrations
            </p>
            {integrationsList.map((item) => (
              <Link
                key={item.name}
                href={item.href}
                className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-zinc-400 hover:bg-zinc-900 hover:text-zinc-100"
              >
                <item.icon className="h-4 w-4 shrink-0 text-zinc-500" />
                {item.name}
              </Link>
            ))}
          </div>

          <div className="space-y-1 pt-2 border-t border-zinc-900/60">
            <Link
              href="/#faq"
              className="block rounded-lg px-3 py-2 text-xs font-medium text-zinc-400 hover:bg-zinc-900 hover:text-zinc-100"
            >
              FAQs
            </Link>
          </div>

          <div className="flex flex-col gap-2 pt-4 border-t border-zinc-900">
            <div className="flex justify-between items-center px-3 mb-2">
              <span className="text-xs text-zinc-400 font-medium">
                Theme option
              </span>
              <ThemeToggle />
            </div>
            <Link
              href={authenticatedLink}
              className="w-full text-center px-4 py-2 border border-zinc-800 bg-zinc-900 text-xs font-semibold rounded-lg text-zinc-200 hover:text-white"
            >
              {authenticatedText}
            </Link>
            {/* <Link
              href="/login?signup=true"
              className="w-full text-center px-4 py-2 bg-zinc-100 text-zinc-950 text-xs font-semibold rounded-lg hover:bg-zinc-200"
            >
              Start Free
            </Link> */}
          </div>
        </div>
      )}
    </nav>
  );
}
