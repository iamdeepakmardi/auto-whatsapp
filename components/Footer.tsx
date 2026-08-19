import React from "react";
import Link from "next/link";

export default function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="border-t border-zinc-900 bg-zinc-950 text-zinc-400 text-xs py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 md:grid-cols-5 gap-8 md:gap-4 pb-12 border-b border-zinc-900">
          {/* Column 1: Capabilities */}
          <div>
            <h4 className="text-[10px] font-bold uppercase tracking-wider text-zinc-200 mb-4">
              Capabilities
            </h4>
            <ul className="space-y-2.5">
              <li>
                <Link
                  href="/features/ai-agent"
                  className="hover:text-zinc-200 transition-colors"
                >
                  AI Conversational Agent
                </Link>
              </li>
              <li>
                <Link
                  href="/features/knowledge-base"
                  className="hover:text-zinc-200 transition-colors"
                >
                  RAG Knowledge Base
                </Link>
              </li>
              <li>
                <Link
                  href="/features/lead-routing"
                  className="hover:text-zinc-200 transition-colors"
                >
                  Smart Lead Routing
                </Link>
              </li>
              <li>
                <Link
                  href="/#features"
                  className="hover:text-zinc-200 transition-colors"
                >
                  Live Overrides
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 2: Integrations */}
          <div>
            <h4 className="text-[10px] font-bold uppercase tracking-wider text-zinc-200 mb-4">
              Integrations
            </h4>
            <ul className="space-y-2.5">
              <li>
                <Link
                  href="/features/sheets-sync"
                  className="hover:text-zinc-200 transition-colors"
                >
                  Google Sheets Sync
                </Link>
              </li>
              <li>
                <Link
                  href="/features/crm-sync"
                  className="hover:text-zinc-200 transition-colors"
                >
                  Multi-Channel CRM Sync
                </Link>
              </li>
              <li>
                <Link
                  href="/features/developer-api"
                  className="hover:text-zinc-200 transition-colors"
                >
                  Developer API & Webhooks
                </Link>
              </li>
              <li>
                <Link
                  href="/#integrations"
                  className="hover:text-zinc-200 transition-colors"
                >
                  Custom Connectors
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 3: Resources */}
          <div>
            <h4 className="text-[10px] font-bold uppercase tracking-wider text-zinc-200 mb-4">
              Resources
            </h4>
            <ul className="space-y-2.5">
              <li>
                <Link
                  href="/docs"
                  className="hover:text-zinc-200 transition-colors"
                >
                  Documentation
                </Link>
              </li>
              <li>
                <Link
                  href="/docs/api"
                  className="hover:text-zinc-200 transition-colors"
                >
                  API Reference
                </Link>
              </li>
              <li>
                <a
                  href="https://status.autowhatsapp.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-zinc-200 transition-colors"
                >
                  System Status
                </a>
              </li>
              <li>
                <Link
                  href="/security"
                  className="hover:text-zinc-200 transition-colors"
                >
                  Security Portal
                </Link>
              </li>
              <li>
                <Link
                  href="/changelog"
                  className="hover:text-zinc-200 transition-colors"
                >
                  Changelog
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 4: Company */}
          <div>
            <h4 className="text-[10px] font-bold uppercase tracking-wider text-zinc-200 mb-4">
              Company
            </h4>
            <ul className="space-y-2.5">
              <li>
                <Link
                  href="/about"
                  className="hover:text-zinc-200 transition-colors"
                >
                  About Us
                </Link>
              </li>
              <li>
                <Link
                  href="/careers"
                  className="hover:text-zinc-200 transition-colors"
                >
                  Careers
                </Link>
              </li>
              <li>
                <a
                  href="mailto:deepakmardi22@gmail.com"
                  className="hover:text-zinc-200 transition-colors"
                >
                  Contact Sales
                </a>
              </li>
              <li>
                <Link
                  href="/privacy"
                  className="hover:text-zinc-200 transition-colors"
                >
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link
                  href="/terms"
                  className="hover:text-zinc-200 transition-colors"
                >
                  Terms of Service
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 5: Connect */}
          <div>
            <h4 className="text-[10px] font-bold uppercase tracking-wider text-zinc-200 mb-4">
              Connect
            </h4>
            <ul className="space-y-2.5">
              <li>
                <a
                  href="https://github.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-zinc-200 transition-colors"
                >
                  GitHub
                </a>
              </li>
              <li>
                <a
                  href="https://twitter.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-zinc-200 transition-colors"
                >
                  Twitter / X
                </a>
              </li>
              <li>
                <a
                  href="https://linkedin.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-zinc-200 transition-colors"
                >
                  LinkedIn
                </a>
              </li>
              <li>
                <a
                  href="https://discord.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-zinc-200 transition-colors"
                >
                  Discord Community
                </a>
              </li>
            </ul>
          </div>
        </div>

        {/* Footer Bottom */}
        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-[10px] text-zinc-500 font-medium">
          <div className="flex items-center gap-2">
            <div className="h-6 w-6 rounded bg-zinc-900 border border-zinc-800 flex items-center justify-center font-bold text-[10px] text-zinc-200">
              AW
            </div>
            <span>© {currentYear} AutoWhatsApp Inc. All rights reserved.</span>
          </div>

          <div className="flex gap-4">
            <Link
              href="/privacy"
              className="hover:text-zinc-400 transition-colors"
            >
              Privacy
            </Link>
            <span>•</span>
            <Link
              href="/terms"
              className="hover:text-zinc-400 transition-colors"
            >
              Terms
            </Link>
            <span>•</span>
            <Link
              href="/security"
              className="hover:text-zinc-400 transition-colors"
            >
              Security
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
