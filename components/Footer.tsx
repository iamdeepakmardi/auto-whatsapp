import React from "react";
import Link from "next/link";

export default function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="border-t border-slate-200 bg-slate-900 text-slate-400 text-xs py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 md:grid-cols-5 gap-8 md:gap-6 pb-12 border-b border-slate-800">
          {/* Column 1: Capabilities */}
          <div>
            <h4 className="text-[11px] font-bold uppercase tracking-wider text-white mb-4">
              Capabilities
            </h4>
            <ul className="space-y-2.5">
              <li>
                <Link
                  href="/features/ai-agent"
                  className="hover:text-white transition-colors"
                >
                  AI Conversational Agent
                </Link>
              </li>
              <li>
                <Link
                  href="/features/knowledge-base"
                  className="hover:text-white transition-colors"
                >
                  RAG Knowledge Base
                </Link>
              </li>
              <li>
                <Link
                  href="/features/lead-routing"
                  className="hover:text-white transition-colors"
                >
                  Smart Lead Routing
                </Link>
              </li>
              <li>
                <Link
                  href="/#simulator"
                  className="hover:text-white transition-colors"
                >
                  Live Broker Takeover
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 2: Integrations */}
          <div>
            <h4 className="text-[11px] font-bold uppercase tracking-wider text-white mb-4">
              Integrations
            </h4>
            <ul className="space-y-2.5">
              <li>
                <Link
                  href="/features/sheets-sync"
                  className="hover:text-white transition-colors"
                >
                  Google Sheets Sync
                </Link>
              </li>
              <li>
                <Link
                  href="/features/crm-sync"
                  className="hover:text-white transition-colors"
                >
                  Multi-Channel CRM Sync
                </Link>
              </li>
              <li>
                <Link
                  href="/features/developer-api"
                  className="hover:text-white transition-colors"
                >
                  Developer API & Webhooks
                </Link>
              </li>
              <li>
                <Link
                  href="/#features"
                  className="hover:text-white transition-colors"
                >
                  Google Calendar OAuth
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 3: Resources */}
          {/* <div>
            <h4 className="text-[11px] font-bold uppercase tracking-wider text-white mb-4">
              Resources
            </h4>
            <ul className="space-y-2.5">
              <li>
                <Link
                  href="/docs"
                  className="hover:text-white transition-colors"
                >
                  Documentation
                </Link>
              </li>
              <li>
                <Link
                  href="/docs/api"
                  className="hover:text-white transition-colors"
                >
                  API Reference
                </Link>
              </li>
              <li>
                <Link
                  href="/#faq"
                  className="hover:text-white transition-colors"
                >
                  Knowledge Base FAQs
                </Link>
              </li>
              <li>
                <Link
                  href="/security"
                  className="hover:text-white transition-colors"
                >
                  Security & Compliance
                </Link>
              </li>
            </ul>
          </div> */}

          {/* Column 4: Company */}
          {/* <div>
            <h4 className="text-[11px] font-bold uppercase tracking-wider text-white mb-4">
              Company
            </h4>
            <ul className="space-y-2.5">
              <li>
                <Link
                  href="/about"
                  className="hover:text-white transition-colors"
                >
                  About Us
                </Link>
              </li>
              <li>
                <Link
                  href="/careers"
                  className="hover:text-white transition-colors"
                >
                  Careers
                </Link>
              </li>
              <li>
                <a
                  href="mailto:deepakmardi22@gmail.com"
                  className="hover:text-white transition-colors"
                >
                  Contact Sales
                </a>
              </li>
              <li>
                <Link
                  href="/privacy"
                  className="hover:text-white transition-colors"
                >
                  Privacy Policy
                </Link>
              </li>
            </ul>
          </div> */}

          {/* Column 5: Connect */}
          <div>
            <h4 className="text-[11px] font-bold uppercase tracking-wider text-white mb-4">
              Meta Protocol
            </h4>
            <div className="space-y-3">
              <p className="text-[11px] text-slate-400 leading-relaxed">
                Official Meta WhatsApp Cloud API Provider. 100% SLA uptime &
                enterprise data security.
              </p>
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-800 text-[10px] text-emerald-400 border border-slate-700">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                Cloud API Systems Operational
              </div>
            </div>
          </div>
        </div>

        {/* Footer Bottom */}
        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400 font-medium">
          <div className="flex items-center gap-3">
            <div className="h-8 w-8 rounded-xl bg-slate-800 border border-slate-700 p-1 flex items-center justify-center">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/logo-transparent.png"
                alt="Heirview Logo"
                className="h-full w-full object-contain"
              />
            </div>
            <span className="font-semibold text-white">Heirview</span>
            <span className="text-slate-600">|</span>
            <span>© {currentYear} Heirview Inc. All rights reserved.</span>
          </div>

          <div className="flex gap-4">
            <Link
              href="/privacy"
              className="hover:text-white transition-colors"
            >
              Privacy Policy
            </Link>
            <span>•</span>
            <Link href="/terms" className="hover:text-white transition-colors">
              Terms of Service
            </Link>
            <span>•</span>
            <Link
              href="/security"
              className="hover:text-white transition-colors"
            >
              Security
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
