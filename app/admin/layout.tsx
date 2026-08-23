// app/admin/layout.tsx
"use client";

import React, { useEffect, useState } from "react";
import { useSession, signOut } from "next-auth/react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import {
  Building2,
  LifeBuoy,
  LogOut,
  Menu,
  X,
  Shield,
  Layers,
  ChevronRight,
  Bot,
} from "lucide-react";

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { data: session, status } = useSession();
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [urgentTicketCount, setUrgentTicketCount] = useState<number>(0);
  const [openTicketCount, setOpenTicketCount] = useState<number>(0);

  // Poll or fetch ticket counts for sidebar badge
  const fetchBadgeCounts = async () => {
    try {
      const res = await fetch("/api/admin/tickets?limit=1");
      if (res.ok) {
        const data = await res.json();
        if (data.metrics) {
          setOpenTicketCount((data.metrics.OPEN || 0) + (data.metrics.IN_PROGRESS || 0));
          setUrgentTicketCount(data.metrics.urgentCount || 0);
        }
      }
    } catch {
      // Non-critical badge fetch
    }
  };

  useEffect(() => {
    if (session?.user?.role === "SUPER_ADMIN") {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      fetchBadgeCounts();
      const interval = setInterval(fetchBadgeCounts, 30000);
      return () => clearInterval(interval);
    }
  }, [session]);

  if (status === "loading") {
    return (
      <div className="min-h-screen bg-[#f8fafc] text-slate-900 flex flex-col items-center justify-center gap-3">
        <div className="relative flex items-center justify-center">
          <div className="h-10 w-10 animate-spin rounded-full border-2 border-slate-200 border-t-blue-600" />
          <Bot className="h-4 w-4 text-blue-600 absolute" />
        </div>
        <p className="text-xs font-semibold text-slate-500 uppercase tracking-widest animate-pulse">
          Loading Super Admin Console...
        </p>
      </div>
    );
  }

  const navigation = [
    {
      name: "Client Workspaces",
      href: "/admin",
      exact: true,
      icon: Building2,
      description: "Manage client accounts & limits",
      badge: null,
    },
    {
      name: "Support Desk",
      href: "/admin/tickets",
      exact: false,
      icon: LifeBuoy,
      description: "Multi-tenant ticket management",
      badge: openTicketCount > 0 ? (
        <span
          className={`px-1.5 py-0.5 text-[10px] font-bold rounded-full border ${
            urgentTicketCount > 0
              ? "bg-red-50 text-red-600 border-red-200 animate-pulse"
              : "bg-blue-50 text-blue-600 border-blue-200"
          }`}
        >
          {openTicketCount}
        </span>
      ) : null,
    },
  ];

  const isActive = (href: string, exact: boolean) => {
    if (exact) {
      return pathname === href;
    }
    return pathname.startsWith(href);
  };

  return (
    <div className="h-screen flex flex-col md:flex-row bg-[#f8fafc] text-slate-900 antialiased selection:bg-blue-500 selection:text-white overflow-hidden font-sans">
      {/* Sidebar Desktop */}
      <aside className="hidden md:flex flex-col w-64 bg-white border-r border-slate-200/90 z-30 shrink-0 shadow-xs h-full">
        <div className="p-5 flex flex-col justify-between h-full overflow-y-auto">
          <div>
            {/* Super Admin Brand Box */}
            <div className="flex items-center gap-3 p-3 rounded-2xl bg-slate-50 border border-slate-200/80 mb-6 shadow-2xs">
              <div className="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center font-bold text-white text-sm select-none shadow-md shadow-blue-500/20 shrink-0">
                <Shield className="h-5 w-5" />
              </div>
              <div className="truncate flex-1 min-w-0">
                <div className="flex items-center gap-1.5">
                  <h2 className="font-bold text-xs tracking-tight text-slate-900 truncate">
                    AutoWhatsApp
                  </h2>
                  <span className="text-[9px] px-1.5 py-0.2 rounded font-black tracking-wider bg-blue-50 text-blue-700 border border-blue-200">
                    SUPER
                  </span>
                </div>
                <p className="text-[10px] font-medium text-slate-500 truncate mt-0.5">
                  Global Administration
                </p>
              </div>
            </div>

            {/* Navigation Category Label */}
            <div className="px-2 mb-2 flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Platform Control
              </span>
              <span className="flex h-1.5 w-1.5 relative">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-emerald-500"></span>
              </span>
            </div>

            {/* Nav links */}
            <nav className="space-y-1">
              {navigation.map((item) => {
                const active = isActive(item.href, item.exact);
                return (
                  <Link
                    key={item.name}
                    href={item.href}
                    className={`group flex items-center justify-between px-3.5 py-2.5 rounded-xl font-medium text-xs transition-all duration-150 border ${
                      active
                        ? "bg-blue-50 text-blue-700 font-semibold border-blue-200 shadow-2xs"
                        : "text-slate-600 hover:text-slate-900 hover:bg-slate-50 border-transparent"
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <item.icon
                        className={`h-4 w-4 shrink-0 transition-transform group-hover:scale-110 ${
                          active ? "text-blue-600" : "text-slate-400 group-hover:text-slate-600"
                        }`}
                      />
                      <div className="truncate">
                        <div className="truncate">{item.name}</div>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      {item.badge}
                      <ChevronRight
                        className={`h-3.5 w-3.5 transition-transform ${
                          active
                            ? "text-blue-600 translate-x-0.5"
                            : "text-slate-400 group-hover:text-slate-600"
                        }`}
                      />
                    </div>
                  </Link>
                );
              })}
            </nav>

            {/* Quick Stats Widget */}
            <div className="mt-8 p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 text-xs">
              <div className="flex items-center justify-between text-[11px] font-semibold text-slate-700 mb-1.5">
                <span className="flex items-center gap-1.5">
                  <Layers className="h-3.5 w-3.5 text-blue-600" />
                  Live System Health
                </span>
                <span className="text-[10px] text-emerald-600 font-mono font-bold">100% OK</span>
              </div>
              <p className="text-[10px] text-slate-500 leading-relaxed">
                PostgreSQL pool & AI Edge workers active.
              </p>
            </div>
          </div>

          {/* User profile & Logout */}
          <div className="pt-4 border-t border-slate-200/80 mt-auto">
            <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200/80 mb-3 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-lg bg-blue-100 border border-blue-200 text-blue-700 flex items-center justify-center font-bold text-xs shrink-0">
                  {session?.user?.name?.[0]?.toUpperCase() || "A"}
                </div>
                <div className="truncate">
                  <p className="text-xs font-semibold text-slate-900 truncate">
                    {session?.user?.name || "Super Admin"}
                  </p>
                  <p className="text-[10px] text-slate-500 truncate">
                    {session?.user?.email}
                  </p>
                </div>
              </div>
            </div>

            <button
              onClick={() => signOut({ callbackUrl: "/login" })}
              className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-xs font-medium text-slate-600 hover:text-red-600 hover:bg-red-50 border border-slate-200 hover:border-red-200 transition-all cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Top Header */}
      <div className="md:hidden flex items-center justify-between p-4 bg-white border-b border-slate-200 sticky top-0 z-40">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-blue-600 text-white flex items-center justify-center font-bold text-xs shadow-xs">
            <Shield className="h-4 w-4" />
          </div>
          <div>
            <h2 className="font-bold text-xs text-slate-900">AutoWhatsApp Admin</h2>
            <p className="text-[10px] text-slate-500">Super Admin Portal</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {openTicketCount > 0 && (
            <Link
              href="/admin/tickets"
              className="px-2 py-1 rounded-full bg-blue-50 border border-blue-200 text-blue-700 text-[10px] font-bold"
            >
              {openTicketCount} Open
            </Link>
          )}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="p-2 rounded-lg bg-slate-100 text-slate-600 hover:text-slate-900"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer Menu */}
      {mobileMenuOpen && (
        <div className="md:hidden fixed inset-0 top-[61px] z-50 bg-slate-900/40 backdrop-blur-xs flex flex-col justify-between p-4 bg-white border-b border-slate-200 animate-in fade-in">
          <div className="space-y-2">
            {navigation.map((item) => {
              const active = isActive(item.href, item.exact);
              return (
                <Link
                  key={item.name}
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center justify-between px-4 py-3 rounded-xl text-xs font-semibold border ${
                    active
                      ? "bg-blue-50 text-blue-700 border-blue-200"
                      : "bg-slate-50 text-slate-700 border-slate-200"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <item.icon className="h-4 w-4" />
                    <span>{item.name}</span>
                  </div>
                  {item.badge}
                </Link>
              );
            })}
          </div>

          <div className="pt-4 border-t border-slate-200">
            <button
              onClick={() => signOut({ callbackUrl: "/login" })}
              className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold bg-red-50 text-red-600 border border-red-200"
            >
              <LogOut className="h-4 w-4" />
              Sign Out
            </button>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col h-full min-w-0 bg-[#f8fafc] overflow-y-auto">
        {children}
      </main>
    </div>
  );
}
