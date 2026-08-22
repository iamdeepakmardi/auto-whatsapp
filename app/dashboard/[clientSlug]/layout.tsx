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
  Calendar,
  Megaphone,
} from "lucide-react";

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
      <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col items-center justify-center gap-3">
        <div className="relative flex items-center justify-center">
          <div className="h-10 w-10 animate-spin rounded-full border-2 border-slate-200 border-t-blue-500" />
          <Bot className="h-4 w-4 text-blue-500 absolute" />
        </div>
        <p className="text-xs font-semibold text-slate-500 uppercase tracking-widest animate-pulse">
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
      name: "Meetings",
      href: `/dashboard/${clientSlug}/meetings`,
      icon: Calendar,
      description: "Scheduled site visits",
    },
    {
      name: "Campaigns",
      href: `/dashboard/${clientSlug}/campaigns`,
      icon: Megaphone,
      description: "Outbound message blasts",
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
    <div className="h-screen flex flex-col md:flex-row bg-[#f8fafc] text-slate-900 antialiased selection:bg-blue-500 selection:text-white overflow-hidden">
      {/* Sidebar Desktop */}
      <aside className="hidden md:flex flex-col w-64 bg-white border-r border-slate-200/90 z-30 shrink-0 shadow-xs h-full">
        <div className="p-5 flex flex-col justify-between h-full overflow-y-auto">
          <div>
            {/* Workspace Brand Box */}
            <div className="flex items-center gap-3 p-2.5 rounded-xl bg-slate-50 border border-slate-200/80 mb-6 shadow-xs">
              <div
                className="w-10 h-10 rounded-lg flex items-center justify-center font-bold text-white text-sm select-none shadow-md shadow-blue-500/10 shrink-0"
                style={{ backgroundColor: primaryColor }}
              >
                {clientInfo?.name?.substring(0, 2).toUpperCase() || "BW"}
              </div>
              <div className="truncate flex-1 min-w-0">
                <h2 className="font-bold text-xs tracking-tight text-slate-900 truncate">
                  {clientInfo?.name || "Workspace"}
                </h2>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <span className="flex h-1.5 w-1.5 relative">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-emerald-500"></span>
                  </span>
                  <span className="text-[10px] font-medium text-slate-500 truncate">
                    AI Online
                  </span>
                </div>
              </div>
            </div>

            {/* Navigation Category Label */}
            <div className="px-2 mb-2 flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Workspace Menu
              </span>
              <span className="text-[9px] px-1.5 py-0.5 rounded-md font-semibold bg-blue-50 text-blue-600 border border-blue-200">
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
                        ? "bg-slate-900 text-white shadow-xs"
                        : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <item.icon
                        className={`h-4 w-4 transition-colors ${
                          active
                            ? "text-blue-400"
                            : "text-slate-400 group-hover:text-slate-700"
                        }`}
                      />
                      <span>{item.name}</span>
                    </div>
                    {active && (
                      <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
                    )}
                  </Link>
                );
              })}
            </nav>
          </div>

          {/* Bottom section: User Info & Controls */}
          <div className="mt-auto border-t border-slate-200 pt-4 space-y-3">
            {/* Quick Status / AI Engine badge */}
            <div className="p-2.5 rounded-xl bg-blue-50/80 border border-blue-200/70 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Sparkles className="h-3.5 w-3.5 text-blue-600 animate-pulse" />
                <span className="text-[11px] font-semibold text-slate-700">
                  Auto WhatsApp AI
                </span>
              </div>
              <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-700 border border-emerald-300">
                ACTIVE
              </span>
            </div>

            {/* User Profile bar */}
            <div className="flex items-center justify-between gap-2 p-1">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-slate-700 to-slate-900 text-white font-bold text-xs flex items-center justify-center shrink-0 border border-slate-300 shadow-xs">
                  {session?.user?.name?.charAt(0).toUpperCase() || "A"}
                </div>
                <div className="truncate flex-1 min-w-0">
                  <p className="text-xs font-semibold text-slate-900 truncate">
                    {session?.user?.name || "Agent"}
                  </p>
                  <p className="text-[10px] text-slate-500 truncate">
                    {session?.user?.email || "agent@workspace"}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  onClick={() => signOut({ callbackUrl: "/login" })}
                  title="Sign out of workspace"
                  className="p-2 rounded-lg border border-slate-200 bg-white text-slate-500 hover:text-red-600 hover:bg-red-50 hover:border-red-200 transition-all cursor-pointer shadow-2xs"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </aside>

      {/* Mobile Nav Header */}
      <header className="md:hidden flex items-center justify-between px-5 py-3.5 bg-white border-b border-slate-200 sticky top-0 z-40 shadow-2xs">
        <div className="flex items-center gap-2.5">
          <div
            className="w-7 h-7 rounded-lg flex items-center justify-center font-bold text-white text-xs"
            style={{ backgroundColor: primaryColor }}
          >
            {clientInfo?.name?.substring(0, 2).toUpperCase() || "BW"}
          </div>
          <span className="font-bold text-xs text-slate-900 uppercase tracking-wider">
            {clientInfo?.name || "Workspace"}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="p-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 transition-colors"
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
        <div className="md:hidden fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex flex-col justify-end">
          <div className="bg-white border-t border-slate-200 p-6 rounded-t-3xl shadow-2xl space-y-4 max-h-[85vh] overflow-y-auto">
            <div className="flex justify-between items-center pb-2 border-b border-slate-100">
              <div>
                <span className="font-bold text-sm text-slate-900">
                  {clientInfo?.name}
                </span>
                <p className="text-xs text-slate-500">
                  {session?.user?.email}
                </p>
              </div>
              <button
                onClick={() => setMobileMenuOpen(false)}
                className="p-1.5 rounded-lg border border-slate-200 text-slate-500 hover:text-slate-900"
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
                        ? "bg-slate-900 text-white"
                        : "text-slate-600 hover:bg-slate-100"
                    }`}
                  >
                    <item.icon className="mr-3 h-4 w-4 text-blue-500" />
                    <div>
                      <div>{item.name}</div>
                      <div className="text-[10px] text-slate-400 font-normal">
                        {item.description}
                      </div>
                    </div>
                  </Link>
                );
              })}
            </nav>

            <div className="pt-3 border-t border-slate-100 flex justify-between items-center">
              <span className="text-xs text-slate-500">
                Logged in as {session?.user?.name}
              </span>
              <button
                onClick={() => signOut({ callbackUrl: "/login" })}
                className="flex items-center px-3 py-2 rounded-lg border border-red-200 text-xs font-semibold text-red-600 hover:bg-red-50 transition-colors"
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
        <header className="hidden md:flex items-center justify-between px-8 py-3.5 border-b border-slate-200/90 bg-white/90 backdrop-blur-md sticky top-0 z-20 shadow-2xs">
          <div className="flex items-center gap-3">
            <span className="text-xs font-semibold text-slate-400">
              Dashboard
            </span>
            <span className="text-slate-300">/</span>
            <span className="text-xs font-bold text-slate-900">
              {getPageTitle()}
            </span>
          </div>

          <div className="flex items-center gap-3">
            {/* Live WhatsApp Status Badge */}
            <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-medium shadow-2xs">
              <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
              <span>WhatsApp Live Gateway</span>
            </div>
          </div>
        </header>

        {/* Dynamic Page Content */}
        <main className="flex-1 p-6 md:p-8 overflow-y-auto min-h-0 bg-[#f8fafc]">
          {children}
        </main>
      </div>
    </div>
  );
}
