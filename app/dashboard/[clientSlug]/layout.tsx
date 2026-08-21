// app/dashboard/[clientSlug]/layout.tsx
"use client";

import React, { useEffect, useState } from "react";
import { useSession, signOut } from "next-auth/react";
import { usePathname, useParams } from "next/navigation";
import Link from "next/link";
import {
  Users,
  MessageSquare,
  BookOpen,
  Settings as SettingsIcon,
  LayoutDashboard,
  LogOut,
  Menu,
  X,
  Sparkles,
  Bot,
  ChevronRight,
} from "lucide-react";
import ThemeToggle from "@/components/ThemeToggle";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { data: session, status } = useSession();
  const pathname = usePathname();
  const params = useParams();
  const clientSlug = params.clientSlug as string;

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [clientInfo, setClientInfo] = useState<{
    name: string;
    primaryColor: string;
    agentName?: string;
  } | null>(null);

  // Fetch client brand configuration on mount
  useEffect(() => {
    const fetchClientBrand = async () => {
      try {
        const res = await fetch(`/api/clients/${clientSlug}/brand`);
        if (res.ok) {
          const data = await res.json();
          setClientInfo(data.client);
        } else {
          setClientInfo({ name: "Broker Workspace", primaryColor: "#3b82f6" });
        }
      } catch {
        setClientInfo({ name: "Broker Workspace", primaryColor: "#3b82f6" });
      }
    };
    if (clientSlug) fetchClientBrand();
  }, [clientSlug]);

  if (status === "loading") {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-zinc-950 text-slate-900 dark:text-zinc-50 flex flex-col items-center justify-center gap-3">
        <div className="relative flex items-center justify-center">
          <div className="h-10 w-10 animate-spin rounded-full border-2 border-zinc-300 dark:border-zinc-700 border-t-blue-500" />
          <Bot className="h-4 w-4 text-blue-500 absolute" />
        </div>
        <p className="text-xs font-semibold text-zinc-500 uppercase tracking-widest animate-pulse">
          Loading Workspace...
        </p>
      </div>
    );
  }

  const primaryColor = clientInfo?.primaryColor || "#3b82f6";

  const navigation = [
    {
      name: "Overview",
      href: `/dashboard/${clientSlug}`,
      icon: LayoutDashboard,
      description: "Metrics & activity funnel",
    },
    {
      name: "Conversations",
      href: `/dashboard/${clientSlug}/conversations`,
      icon: MessageSquare,
      description: "Live WhatsApp chats",
    },
    {
      name: "Leads CRM",
      href: `/dashboard/${clientSlug}/leads`,
      icon: Users,
      description: "Lead pipelines & contacts",
    },
    {
      name: "Knowledge Base",
      href: `/dashboard/${clientSlug}/knowledge-base`,
      icon: BookOpen,
      description: "AI FAQs & media vector hub",
    },
    {
      name: "Settings",
      href: `/dashboard/${clientSlug}/settings`,
      icon: SettingsIcon,
      description: "WhatsApp, Prompts & Team",
    },
  ];

  const isActive = (href: string) => {
    if (href === `/dashboard/${clientSlug}`) {
      return pathname === href;
    }
    return pathname.startsWith(href);
  };

  const getPageTitle = () => {
    const current = navigation.find((n) => isActive(n.href));
    return current ? current.name : "Dashboard";
  };

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-slate-50 dark:bg-[#09090b] text-slate-900 dark:text-zinc-100 antialiased selection:bg-blue-500 selection:text-white">
      {/* Sidebar Desktop */}
      <aside className="hidden md:flex flex-col w-64 bg-white/95 dark:bg-[#0c0c0e]/95 backdrop-blur-xl border-r border-slate-200/80 dark:border-zinc-800/80 z-30 shrink-0">
        <div className="p-5 flex flex-col justify-between h-full">
          <div>
            {/* Workspace Brand Box */}
            <div className="flex items-center gap-3 p-2.5 rounded-xl bg-slate-100/70 dark:bg-zinc-900/70 border border-slate-200/60 dark:border-zinc-800/60 mb-6 shadow-xs">
              <div
                className="w-10 h-10 rounded-lg flex items-center justify-center font-bold text-white text-sm select-none shadow-md shadow-blue-500/10 shrink-0"
                style={{ backgroundColor: primaryColor }}
              >
                {clientInfo?.name?.substring(0, 2).toUpperCase() || "BW"}
              </div>
              <div className="truncate flex-1 min-w-0">
                <h2 className="font-bold text-xs tracking-tight text-slate-900 dark:text-white truncate">
                  {clientInfo?.name || "Workspace"}
                </h2>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <span className="flex h-1.5 w-1.5 relative">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-emerald-500"></span>
                  </span>
                  <span className="text-[10px] font-medium text-slate-500 dark:text-zinc-400 truncate">
                    AI Online
                  </span>
                </div>
              </div>
            </div>

            {/* Navigation Category Label */}
            <div className="px-2 mb-2 flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-zinc-500">
                Workspace Menu
              </span>
              <span className="text-[9px] px-1.5 py-0.5 rounded-md font-semibold bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 border border-blue-200 dark:border-blue-900/60">
                PRO
              </span>
            </div>

            {/* Nav links */}
            <nav className="space-y-1">
              {navigation.map((item) => {
                const active = isActive(item.href);
                return (
                  <Link
                    key={item.name}
                    href={item.href}
                    className={`flex items-center justify-between px-3 py-2.5 text-xs font-semibold rounded-xl transition-all duration-150 group relative ${
                      active
                        ? "bg-slate-900 text-white dark:bg-zinc-800/90 dark:text-white shadow-sm"
                        : "text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-zinc-100 hover:bg-slate-100 dark:hover:bg-zinc-900/60"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <item.icon
                        className={`h-4 w-4 transition-colors ${
                          active
                            ? "text-blue-400"
                            : "text-slate-400 dark:text-zinc-500 group-hover:text-slate-700 dark:group-hover:text-zinc-300"
                        }`}
                      />
                      <span>{item.name}</span>
                    </div>
                    {active && (
                      <ChevronRight className="h-3.5 w-3.5 text-slate-400 dark:text-zinc-400" />
                    )}
                  </Link>
                );
              })}
            </nav>
          </div>

          {/* Bottom section: User Info & Controls */}
          <div className="mt-auto border-t border-slate-200 dark:border-zinc-850 pt-4 space-y-3">
            {/* Quick Status / AI Engine badge */}
            <div className="p-2.5 rounded-xl bg-gradient-to-r from-blue-500/10 via-indigo-500/10 to-violet-500/10 border border-blue-500/20 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Sparkles className="h-3.5 w-3.5 text-blue-500 animate-pulse" />
                <span className="text-[11px] font-semibold text-slate-700 dark:text-zinc-300">
                  Auto WhatsApp AI
                </span>
              </div>
              <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30">
                ACTIVE
              </span>
            </div>

            {/* User Profile bar */}
            <div className="flex items-center justify-between gap-2 p-1">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-slate-700 to-slate-900 text-white font-bold text-xs flex items-center justify-center shrink-0 border border-slate-300 dark:border-zinc-700 shadow-xs">
                  {session?.user?.name?.charAt(0).toUpperCase() || "A"}
                </div>
                <div className="truncate flex-1 min-w-0">
                  <p className="text-xs font-semibold text-slate-900 dark:text-zinc-200 truncate">
                    {session?.user?.name || "Agent"}
                  </p>
                  <p className="text-[10px] text-slate-500 dark:text-zinc-500 truncate">
                    {session?.user?.email || "agent@workspace"}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <ThemeToggle />
                <button
                  onClick={() => signOut({ callbackUrl: "/login" })}
                  title="Sign out of workspace"
                  className="p-2 rounded-lg border border-slate-200 dark:border-zinc-800 bg-white/80 dark:bg-zinc-900/80 text-slate-500 dark:text-zinc-400 hover:text-red-500 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 hover:border-red-200 dark:hover:border-red-900/40 transition-all cursor-pointer"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </aside>

      {/* Mobile Nav Header */}
      <header className="md:hidden flex items-center justify-between px-5 py-3.5 bg-white/95 dark:bg-[#0c0c0e]/95 backdrop-blur-xl border-b border-slate-200 dark:border-zinc-800 sticky top-0 z-40">
        <div className="flex items-center gap-2.5">
          <div
            className="w-7 h-7 rounded-lg flex items-center justify-center font-bold text-white text-xs"
            style={{ backgroundColor: primaryColor }}
          >
            {clientInfo?.name?.substring(0, 2).toUpperCase() || "BW"}
          </div>
          <span className="font-bold text-xs text-slate-900 dark:text-white uppercase tracking-wider">
            {clientInfo?.name || "Workspace"}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="p-2 rounded-lg border border-slate-200 dark:border-zinc-800 text-slate-600 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-zinc-900 transition-colors"
          >
            {mobileMenuOpen ? (
              <X className="h-5 w-5" />
            ) : (
              <Menu className="h-5 w-5" />
            )}
          </button>
        </div>
      </header>

      {/* Mobile Drawer Menu */}
      {mobileMenuOpen && (
        <div className="md:hidden fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-md flex flex-col justify-end">
          <div className="bg-white dark:bg-[#0c0c0e] border-t border-slate-200 dark:border-zinc-800 p-6 rounded-t-3xl shadow-2xl space-y-4 max-h-[85vh] overflow-y-auto">
            <div className="flex justify-between items-center pb-2 border-b border-slate-100 dark:border-zinc-850">
              <div>
                <span className="font-bold text-sm text-slate-900 dark:text-white">
                  {clientInfo?.name}
                </span>
                <p className="text-xs text-slate-500 dark:text-zinc-400">
                  {session?.user?.email}
                </p>
              </div>
              <button
                onClick={() => setMobileMenuOpen(false)}
                className="p-1.5 rounded-lg border border-slate-200 dark:border-zinc-800 text-slate-500 hover:text-slate-900 dark:hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <nav className="space-y-1.5">
              {navigation.map((item) => {
                const active = isActive(item.href);
                return (
                  <Link
                    key={item.name}
                    href={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`flex items-center px-4 py-3 text-xs font-semibold rounded-xl transition-colors ${
                      active
                        ? "bg-slate-900 text-white dark:bg-zinc-800 dark:text-white"
                        : "text-slate-600 dark:text-zinc-400 hover:bg-slate-100 dark:hover:bg-zinc-900"
                    }`}
                  >
                    <item.icon className="mr-3 h-4 w-4 text-blue-500" />
                    <div>
                      <div>{item.name}</div>
                      <div className="text-[10px] text-slate-400 dark:text-zinc-500 font-normal">
                        {item.description}
                      </div>
                    </div>
                  </Link>
                );
              })}
            </nav>

            <div className="pt-3 border-t border-slate-100 dark:border-zinc-850 flex justify-between items-center">
              <span className="text-xs text-slate-500 dark:text-zinc-500">
                Logged in as {session?.user?.name}
              </span>
              <button
                onClick={() => signOut({ callbackUrl: "/login" })}
                className="flex items-center px-3 py-2 rounded-lg border border-red-200 dark:border-red-900/50 text-xs font-semibold text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors"
              >
                <LogOut className="mr-2 h-3.5 w-3.5" /> Logout
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content Viewport */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Top Header Bar for Desktop */}
        <header className="hidden md:flex items-center justify-between px-8 py-3.5 border-b border-slate-200/80 dark:border-zinc-850/80 bg-white/70 dark:bg-[#09090b]/70 backdrop-blur-md sticky top-0 z-20">
          <div className="flex items-center gap-3">
            <span className="text-xs font-semibold text-slate-400 dark:text-zinc-500">
              Dashboard
            </span>
            <span className="text-slate-300 dark:text-zinc-700">/</span>
            <span className="text-xs font-bold text-slate-900 dark:text-white">
              {getPageTitle()}
            </span>
          </div>

          <div className="flex items-center gap-3">
            {/* Live WhatsApp Status Badge */}
            <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900/50 text-emerald-700 dark:text-emerald-400 text-xs font-medium">
              <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
              <span>WhatsApp Live Gateway</span>
            </div>
          </div>
        </header>

        {/* Dynamic Page Content */}
        <main className="flex-1 p-6 md:p-8 overflow-y-auto min-h-0 bg-slate-50/50 dark:bg-[#09090b]">
          {children}
        </main>
      </div>
    </div>
  );
}
