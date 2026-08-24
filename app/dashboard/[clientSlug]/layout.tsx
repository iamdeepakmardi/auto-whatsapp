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
  ChevronRight,
  Calendar,
  Megaphone,
  ShieldAlert,
  AlertTriangle,
  LifeBuoy,
} from "lucide-react";
import { WorkspaceLayoutSkeleton } from "@/components/Skeleton";
import { cachedFetch } from "@/lib/client-cache";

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
    id?: string;
    name: string;
    primaryColor: string;
    agentName?: string;
    isActive?: boolean;
    expiresAt?: string | null;
  } | null>(null);

  // Fetch client brand configuration on mount (cached across tab navigation)
  useEffect(() => {
    const fetchClientBrand = async () => {
      try {
        const data = await cachedFetch<{
          client: {
            id?: string;
            name: string;
            primaryColor: string;
            agentName?: string;
            isActive?: boolean;
            expiresAt?: string | null;
          };
        }>(`/api/clients/${clientSlug}/brand`, { ttlMs: 120_000 });
        if (data?.client) {
          setClientInfo(data.client);
        } else {
          setClientInfo({
            name: "Broker Workspace",
            primaryColor: "#3b82f6",
            isActive: true,
          });
        }
      } catch {
        setClientInfo({
          name: "Broker Workspace",
          primaryColor: "#3b82f6",
          isActive: true,
        });
      }
    };
    if (clientSlug) fetchClientBrand();
  }, [clientSlug]);

  if (status === "loading") {
    return <WorkspaceLayoutSkeleton />;
  }

  const isSuperAdmin = session?.user?.role === "SUPER_ADMIN";
  const isDeactivated = clientInfo?.isActive === false;
  const isExpired = clientInfo?.expiresAt
    ? new Date(clientInfo.expiresAt) < new Date()
    : false;
  const isLockedOut = (isDeactivated || isExpired) && !isSuperAdmin;

  // Render Lockout Screen for Client Users & Team Members
  if (isLockedOut) {
    return (
      <div className="min-h-screen bg-slate-950 text-white flex flex-col items-center justify-center p-6 relative overflow-hidden">
        {/* Ambient background glow */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-red-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="max-w-md w-full bg-slate-900 border border-slate-800 rounded-3xl p-8 shadow-2xl relative z-10 flex flex-col items-center text-center">
          <div className="w-16 h-16 rounded-2xl bg-red-500/10 border border-red-500/20 text-red-400 flex items-center justify-center mb-6 shadow-inner">
            <ShieldAlert className="h-8 w-8" />
          </div>

          <span className="text-[10px] font-bold uppercase tracking-widest px-3 py-1 rounded-full bg-red-500/10 border border-red-500/30 text-red-400 mb-3">
            {isExpired ? "Subscription Expired" : "Workspace Suspended"}
          </span>

          <h1 className="text-xl font-bold text-white tracking-tight">
            {clientInfo?.name || "Workspace"} is Deactivated
          </h1>

          <p className="text-xs text-slate-400 mt-2.5 leading-relaxed">
            {isExpired
              ? "Your organization's workspace subscription has expired. Access for all team members has been temporarily paused."
              : "This workspace has been deactivated by the system administrator. Inbound WhatsApp automations, AI responses, and team portal access are currently disabled."}
          </p>

          <div className="w-full bg-slate-950/70 border border-slate-800/80 rounded-2xl p-4 mt-6 text-left space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-500">Logged User:</span>
              <span className="font-semibold text-slate-300 truncate max-w-50">
                {session?.user?.email}
              </span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-500">Organization:</span>
              <span className="font-semibold text-slate-300">
                {clientInfo?.name || clientSlug}
              </span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-500">Status:</span>
              <span className="font-bold text-red-400">
                Suspended / Inactive
              </span>
            </div>
          </div>

          <div className="mt-8 flex flex-col sm:flex-row gap-3 w-full">
            <button
              onClick={() => signOut({ callbackUrl: "/login" })}
              className="flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-semibold text-xs transition-all border border-slate-700 shadow-xs cursor-pointer"
            >
              <LogOut className="h-4 w-4 text-slate-400" />
              Sign Out
            </button>
            <a
              href="mailto:support@heirviewhq.com"
              className="flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold text-xs transition-all shadow-md shadow-blue-500/20"
            >
              Contact Support
            </a>
          </div>
        </div>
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
      name: "Support & Help",
      href: `/dashboard/${clientSlug}/tickets`,
      icon: LifeBuoy,
      description: "Help desk & support tickets",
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
              {isDeactivated || isExpired ? (
                <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-red-100 text-red-700 border border-red-300">
                  PAUSED
                </span>
              ) : (
                <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-700 border border-emerald-300">
                  ACTIVE
                </span>
              )}
            </div>

            {/* User Profile bar */}
            <div className="flex items-center justify-between gap-2 p-1">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-full bg-linear-to-tr from-slate-700 to-slate-900 text-white font-bold text-xs flex items-center justify-center shrink-0 border border-slate-300 shadow-xs">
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
                <p className="text-xs text-slate-500">{session?.user?.email}</p>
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
        {/* Super Admin Notice Banner when Workspace is Inactive */}
        {isSuperAdmin && (isDeactivated || isExpired) && (
          <div className="bg-amber-500 text-slate-950 px-6 py-2.5 text-xs font-semibold flex items-center justify-between shadow-xs sticky top-0 z-30 shrink-0">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 shrink-0 text-slate-900" />
              <span>
                <strong>Workspace Inactive (Super Admin View):</strong>{" "}
                {clientInfo?.name || clientSlug} is currently{" "}
                {isExpired ? "expired" : "deactivated"}. Client users and team
                members are locked out, and WhatsApp messaging is paused.
              </span>
            </div>
            {clientInfo?.id && (
              <Link
                href={`/admin/clients/${clientInfo.id}`}
                className="underline hover:opacity-80 text-[11px] shrink-0 font-bold ml-4"
              >
                Configure in Admin →
              </Link>
            )}
          </div>
        )}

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
            {isDeactivated || isExpired ? (
              <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-red-50 border border-red-200 text-red-700 text-xs font-medium shadow-2xs">
                <span className="h-2 w-2 rounded-full bg-red-500" />
                <span>WhatsApp Paused</span>
              </div>
            ) : (
              <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-medium shadow-2xs">
                <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                <span>WhatsApp Live Gateway</span>
              </div>
            )}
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
