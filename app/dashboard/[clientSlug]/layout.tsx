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
      <div className="min-h-screen bg-zinc-950 text-zinc-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-zinc-500" />
      </div>
    );
  }

  const primaryColor = clientInfo?.primaryColor || "#3b82f6";

  const navigation = [
    {
      name: "Overview",
      href: `/dashboard/${clientSlug}`,
      icon: LayoutDashboard,
    },
    {
      name: "Conversations",
      href: `/dashboard/${clientSlug}/conversations`,
      icon: MessageSquare,
    },
    { name: "Leads", href: `/dashboard/${clientSlug}/leads`, icon: Users },
    {
      name: "Knowledge Base",
      href: `/dashboard/${clientSlug}/knowledge-base`,
      icon: BookOpen,
    },
    {
      name: "Settings",
      href: `/dashboard/${clientSlug}/settings`,
      icon: SettingsIcon,
    },
  ];

  const isActive = (href: string) => {
    if (href === `/dashboard/${clientSlug}`) {
      return pathname === href;
    }
    return pathname.startsWith(href);
  };

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-zinc-950 text-zinc-50 relative">
      {/* Sidebar Desktop */}
      <aside className="hidden md:flex flex-col w-60 bg-zinc-950 border-r border-zinc-900 z-30">
        <div className="p-5 flex flex-col justify-between h-full">
          <div>
            <div className="flex items-center gap-3 mb-6">
              <div
                className="w-9 h-9 rounded-lg flex items-center justify-center font-bold text-white text-sm select-none"
                style={{ backgroundColor: primaryColor }}
              >
                {clientInfo?.name?.substring(0, 2).toUpperCase() || "BW"}
              </div>
              <div className="truncate">
                <h2 className="font-semibold text-xs tracking-tight text-white line-clamp-1">
                  {clientInfo?.name || "Workspace"}
                </h2>
                <span className="text-[9px] text-zinc-400 capitalize bg-zinc-900 border border-zinc-800 px-1.5 py-0.5 rounded-md mt-1 inline-block">
                  {session?.user?.role?.replace("_", " ").toLowerCase() ||
                    "Agent"}
                </span>
              </div>
            </div>

            <nav className="space-y-1">
              {navigation.map((item) => {
                const active = isActive(item.href);
                return (
                  <Link
                    key={item.name}
                    href={item.href}
                    className={`flex items-center px-3 py-2 text-xs font-semibold rounded-lg transition-colors group ${
                      active
                        ? "bg-zinc-900 text-white"
                        : "text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900/40"
                    }`}
                  >
                    <item.icon
                      className={`mr-2.5 h-4 w-4 ${active ? "text-zinc-100" : "text-zinc-500 group-hover:text-zinc-350"}`}
                    />
                    {item.name}
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="mt-auto border-t border-zinc-900 pt-4">
            <div className="flex items-center justify-between gap-1.5">
              <div className="truncate pr-2 flex-1">
                <p className="text-xs font-semibold truncate text-white">
                  {session?.user?.name}
                </p>
                <p className="text-[9px] text-zinc-500 truncate">
                  {session?.user?.email}
                </p>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <ThemeToggle />
                <button
                  onClick={() => signOut({ callbackUrl: "/login" })}
                  title="Logout"
                  className="p-1.5 rounded-lg text-zinc-500 hover:text-zinc-300 hover:bg-zinc-900 transition-colors"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </aside>

      {/* Mobile Nav Header */}
      <header className="md:hidden flex items-center justify-between px-6 py-4 bg-zinc-950 border-b border-zinc-900 sticky top-0 z-40">
        <span className="font-semibold text-xs text-white uppercase tracking-wider">
          {clientInfo?.name || "Workspace"}
        </span>
        <div className="flex items-center gap-3">
          <ThemeToggle />
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="p-1 rounded-md text-zinc-400 hover:text-white focus:outline-none"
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
        <div className="md:hidden fixed inset-0 z-30 bg-zinc-950/98 flex flex-col p-6 animate-in fade-in duration-200">
          <div className="flex justify-between items-center mb-6">
            <span className="font-bold text-sm text-white">
              {clientInfo?.name}
            </span>
            <button
              onClick={() => setMobileMenuOpen(false)}
              className="text-zinc-450 hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <nav className="flex-1 space-y-3">
            {navigation.map((item) => {
              const active = isActive(item.href);
              return (
                <Link
                  key={item.name}
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center px-4 py-3.5 text-xs font-semibold rounded-lg ${
                    active
                      ? "bg-zinc-900 text-white"
                      : "text-zinc-400 hover:text-white"
                  }`}
                >
                  <item.icon className="mr-3.5 h-5 w-5" />
                  {item.name}
                </Link>
              );
            })}
          </nav>

          <div className="border-t border-zinc-900 pt-6 flex justify-between items-center">
            <div>
              <p className="text-xs font-semibold text-white">
                {session?.user?.name}
              </p>
              <p className="text-[10px] text-zinc-555">
                {session?.user?.email}
              </p>
            </div>
            <button
              onClick={() => signOut({ callbackUrl: "/login" })}
              className="flex items-center px-3 py-1.5 rounded-lg border border-zinc-800 text-[10px] font-semibold text-red-400 hover:bg-zinc-900 transition-colors"
            >
              <LogOut className="mr-2 h-3.5 w-3.5" /> Logout
            </button>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <main className="flex-1 p-6 md:p-8 overflow-y-auto z-10 bg-zinc-950">
        {children}
      </main>
    </div>
  );
}
