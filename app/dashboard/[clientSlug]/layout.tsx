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
        // We will create this simple API route next, but it is safe to fetch
        if (res.ok) {
          const data = await res.json();
          setClientInfo(data.client);
        } else {
          // Fallback
          setClientInfo({ name: "Broker Workspace", primaryColor: "#2563EB" });
        }
      } catch (err) {
        setClientInfo({ name: "Broker Workspace", primaryColor: "#2563EB" });
      }
    };
    if (clientSlug) fetchClientBrand();
  }, [clientSlug]);

  if (status === "loading") {
    return (
      <div className="min-h-screen bg-slate-900 text-white flex items-center justify-center">
        <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-b-2 border-blue-500" />
      </div>
    );
  }

  const primaryColor = clientInfo?.primaryColor || "#2563EB";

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
    <div className="min-h-screen flex flex-col md:flex-row bg-slate-950 text-white relative">
      {/* Background blurs */}
      <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-blue-500/5 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute bottom-0 left-0 w-[500px] h-[500px] bg-indigo-500/5 rounded-full blur-[120px] pointer-events-none" />

      {/* Sidebar Desktop */}
      <aside className="hidden md:flex flex-col w-64 bg-slate-900/60 backdrop-blur-xl border-r border-slate-800/80 z-30">
        <div className="p-6 flex flex-col justify-between h-full">
          <div>
            <div className="flex items-center gap-3 mb-8">
              <div
                className="w-10 h-10 rounded-xl flex items-center justify-center font-bold text-white text-lg shadow-md"
                style={{ backgroundColor: primaryColor }}
              >
                {clientInfo?.name?.substring(0, 2).toUpperCase() || "BW"}
              </div>
              <div>
                <h2 className="font-bold text-sm tracking-wide line-clamp-1">
                  {clientInfo?.name || "Workspace"}
                </h2>
                <span className="text-[10px] text-gray-400 capitalize bg-slate-850 px-1.5 py-0.5 rounded">
                  {session?.user?.role?.replace("_", " ").toLowerCase() ||
                    "Agent"}
                </span>
              </div>
            </div>

            <nav className="space-y-1.5">
              {navigation.map((item) => {
                const active = isActive(item.href);
                return (
                  <Link
                    key={item.name}
                    href={item.href}
                    className={`flex items-center px-4 py-3 text-sm font-medium rounded-xl transition-all group ${
                      active
                        ? "bg-slate-800 text-white border-l-4 border-blue-500 pl-3"
                        : "text-gray-400 hover:text-white hover:bg-slate-800/40"
                    }`}
                  >
                    <item.icon
                      className={`mr-3 h-5 w-5 ${active ? "text-blue-400" : "text-gray-500 group-hover:text-gray-300"}`}
                    />
                    {item.name}
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="mt-auto border-t border-slate-800/60 pt-4">
            <div className="flex items-center justify-between mb-4">
              <div className="truncate pr-2">
                <p className="text-xs font-semibold truncate text-white">
                  {session?.user?.name}
                </p>
                <p className="text-[10px] text-gray-500 truncate">
                  {session?.user?.email}
                </p>
              </div>
              <button
                onClick={() => signOut({ callbackUrl: "/login" })}
                title="Logout"
                className="p-2 rounded-lg text-gray-500 hover:text-white hover:bg-slate-800/50 transition-all"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </aside>

      {/* Mobile Nav Header */}
      <header className="md:hidden flex items-center justify-between px-6 py-4 bg-slate-900/80 border-b border-slate-800/80 sticky top-0 z-40 backdrop-blur-md">
        <span className="font-bold text-md text-white">
          {clientInfo?.name || "Workspace"}
        </span>
        <button
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          className="p-1 rounded-md text-gray-400 hover:text-white focus:outline-none"
        >
          {mobileMenuOpen ? (
            <X className="h-6 w-6" />
          ) : (
            <Menu className="h-6 w-6" />
          )}
        </button>
      </header>

      {/* Mobile Drawer Menu */}
      {mobileMenuOpen && (
        <div className="md:hidden fixed inset-0 z-30 bg-slate-950/95 backdrop-blur-lg flex flex-col p-6 animate-in fade-in slide-in-from-right duration-250">
          <div className="flex justify-between items-center mb-8">
            <span className="font-bold text-lg">{clientInfo?.name}</span>
            <button
              onClick={() => setMobileMenuOpen(false)}
              className="text-gray-400 hover:text-white"
            >
              <X className="h-6 w-6" />
            </button>
          </div>

          <nav className="flex-1 space-y-4">
            {navigation.map((item) => {
              const active = isActive(item.href);
              return (
                <Link
                  key={item.name}
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center px-4 py-3 text-md font-medium rounded-xl ${
                    active
                      ? "bg-slate-800 text-white"
                      : "text-gray-400 hover:text-white"
                  }`}
                >
                  <item.icon className="mr-4 h-6 w-6" />
                  {item.name}
                </Link>
              );
            })}
          </nav>

          <div className="border-t border-slate-800 pt-6 flex justify-between items-center">
            <div>
              <p className="text-sm font-semibold">{session?.user?.name}</p>
              <p className="text-xs text-gray-500">{session?.user?.email}</p>
            </div>
            <button
              onClick={() => signOut({ callbackUrl: "/login" })}
              className="flex items-center px-3 py-1.5 rounded-lg border border-slate-800 text-xs font-semibold text-red-400 hover:bg-slate-900"
            >
              <LogOut className="mr-2 h-4 w-4" /> Logout
            </button>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <main className="flex-1 p-6 md:p-10 overflow-y-auto z-10">
        {children}
      </main>
    </div>
  );
}
