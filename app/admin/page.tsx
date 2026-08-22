// app/admin/page.tsx
"use client";

import React, { useEffect, useState } from "react";
import { signOut } from "next-auth/react";
import Link from "next/link";
import {
  Building2,
  Plus,
  LogOut,
  Settings,
  X,
} from "lucide-react";

interface ClientCount {
  users: number;
  leads: number;
  knowledgeBaseDocs: number;
}

interface ClientConfig {
  id: string;
  name: string;
  slug: string;
  plan: string;
  isActive: boolean;
  expiresAt: string | null;
  maxLeads: number | null;
  maxAgents: number | null;
  createdAt: string;
  _count: ClientCount;
}

export default function AdminDashboard() {
  const [clients, setClients] = useState<ClientConfig[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Form states for creating a new client
  const [showModal, setShowModal] = useState(false);
  const [newClient, setNewClient] = useState({
    name: "",
    slug: "",
    plan: "starter",
    maxLeads: "500",
    maxAgents: "3",
    adminEmail: "",
    adminPassword: "",
    adminName: "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const fetchClients = async () => {
    try {
      const res = await fetch("/api/admin/clients");
      const data = await res.json();
      if (res.ok) {
        setClients(data.clients || []);
      } else {
        setError(data.error || "Failed to fetch clients");
      }
    } catch {
      setError("Network error. Failed to load clients.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchClients();
  }, []);

  const handleCreateClient = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setSubmitError(null);

    try {
      const res = await fetch("/api/admin/clients", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newClient),
      });
      const data = await res.json();
      if (res.ok) {
        setShowModal(false);
        setNewClient({
          name: "",
          slug: "",
          plan: "starter",
          maxLeads: "500",
          maxAgents: "3",
          adminEmail: "",
          adminPassword: "",
          adminName: "",
        });
        fetchClients();
      } else {
        setSubmitError(data.error || "Failed to create client");
      }
    } catch {
      setSubmitError("Network error. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const toggleClientStatus = async (id: string, currentStatus: boolean) => {
    try {
      const res = await fetch(`/api/admin/clients/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !currentStatus }),
      });
      if (res.ok) {
        fetchClients();
      }
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-900 font-sans antialiased">
      {/* Header */}
      <nav className="border-b border-slate-200 bg-white sticky top-0 z-40 shadow-2xs">
        <div className="max-w-6xl mx-auto px-6">
          <div className="flex justify-between h-16 items-center">
            <div className="flex items-center gap-3">
              <div className="h-8 w-8 bg-blue-600 rounded-xl flex items-center justify-center font-bold text-xs text-white shadow-xs">
                AW
              </div>
              <div>
                <span className="text-sm font-bold tracking-tight text-slate-900">
                  AutoWhatsApp Admin Panel
                </span>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200 tracking-wider">
                Super Admin
              </span>
              <button
                onClick={() => signOut({ callbackUrl: "/login" })}
                className="px-3 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-600 hover:text-slate-900 transition-colors flex items-center gap-1.5 cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Logout</span>
              </button>
            </div>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <div className="max-w-6xl mx-auto px-6 py-8 space-y-6">
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-xl font-bold tracking-tight text-slate-900">
              Broker Client Tenants
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              Manage client organizations, quotas, feature sets, and service profiles.
            </p>
          </div>
          <button
            onClick={() => setShowModal(true)}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 shadow-sm shadow-blue-500/20 transition-all cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>Create Client</span>
          </button>
        </div>

        {loading ? (
          <div className="flex justify-center items-center py-24">
            <div className="relative flex items-center justify-center">
              <div className="h-8 w-8 animate-spin rounded-full border-2 border-slate-300 border-t-blue-500" />
            </div>
          </div>
        ) : error ? (
          <div className="bg-red-50 border border-red-200 text-red-700 p-4 rounded-2xl text-center text-xs">
            {error}
          </div>
        ) : clients.length === 0 ? (
          <div className="text-center py-20 border border-dashed border-slate-200 rounded-2xl bg-white space-y-3">
            <Building2 className="h-10 w-10 text-slate-400 mx-auto" />
            <p className="text-slate-500 text-xs">
              No broker clients configured yet.
            </p>
            <button
              onClick={() => setShowModal(true)}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-semibold cursor-pointer"
            >
              Add Client
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {clients.map((client) => (
              <div
                key={client.id}
                className="bg-white border border-slate-200 rounded-2xl overflow-hidden hover:shadow-md transition-all flex flex-col justify-between"
              >
                <div className="p-5">
                  <div className="flex justify-between items-start mb-3.5">
                    <div>
                      <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900">
                        {client.name}
                      </h3>
                      <p className="text-[10px] text-slate-400 mt-0.5 font-mono">
                        slug: {client.slug}
                      </p>
                    </div>
                    <span
                      className={`inline-flex px-2 py-0.5 rounded-full text-[9px] font-bold border ${
                        client.isActive
                          ? "bg-emerald-50 border-emerald-200 text-emerald-700"
                          : "bg-red-50 border-red-200 text-red-700"
                      }`}
                    >
                      {client.isActive ? "Active" : "Disabled"}
                    </span>
                  </div>

                  {/* Limits summary */}
                  <div className="space-y-2.5 border-t border-slate-100 pt-3.5 my-3.5 text-xs text-slate-600 font-sans">
                    <div className="flex justify-between items-center">
                      <span className="text-slate-400">Plan Status:</span>
                      <span className="font-semibold uppercase tracking-wider text-[9px] bg-slate-100 border border-slate-200 px-2 py-0.5 rounded text-slate-700">
                        {client.plan}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Leads Sync:</span>
                      <span className="font-semibold text-slate-900 font-mono">
                        {client._count.leads} / {client.maxLeads || "∞"}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Agent Seats:</span>
                      <span className="font-semibold text-slate-900 font-mono">
                        {client._count.users} / {client.maxAgents || "∞"}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Knowledge FAQs:</span>
                      <span className="font-semibold text-slate-900 font-mono">
                        {client._count.knowledgeBaseDocs}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="px-5 py-3 bg-slate-50 border-t border-slate-100 flex flex-col gap-2">
                  <div className="flex justify-between gap-2">
                    <button
                      onClick={() =>
                        toggleClientStatus(client.id, client.isActive)
                      }
                      className={`flex-1 py-1.5 px-3 rounded-xl border text-[11px] font-semibold transition-colors cursor-pointer ${
                        client.isActive
                          ? "border-red-200 text-red-600 hover:bg-red-50 bg-white"
                          : "border-slate-200 text-slate-700 hover:bg-white bg-white"
                      }`}
                    >
                      {client.isActive ? "Disable" : "Enable"}
                    </button>
                    <Link
                      href={`/admin/clients/${client.id}`}
                      className="flex-1 py-1.5 px-3 rounded-xl border border-slate-200 hover:bg-slate-100 text-center text-[11px] font-semibold text-slate-900 transition-colors bg-white flex items-center justify-center gap-1 shadow-2xs"
                    >
                      <Settings className="h-3 w-3 text-slate-500" />
                      <span>Configure</span>
                    </Link>
                  </div>
                  <div className="flex text-[10px] font-semibold text-slate-600">
                    <Link
                      href={`/dashboard/${client.slug}`}
                      target="_blank"
                      className="flex-1 text-center py-1 bg-white hover:bg-blue-50 hover:text-blue-700 border border-slate-200 rounded-lg transition-colors"
                    >
                      Client CRM & Inbox ↗
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Creation Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl animate-in fade-in zoom-in-95 duration-200">
            <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-900">
                Create Client Workspace
              </h2>
              <button
                onClick={() => setShowModal(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form
              onSubmit={handleCreateClient}
              className="p-6 space-y-4 max-h-[80vh] overflow-y-auto"
            >
              {submitError && (
                <div className="bg-red-50 border border-red-200 text-red-700 p-2.5 rounded-xl text-xs text-center font-medium">
                  {submitError}
                </div>
              )}

              {/* Client Info */}
              <div className="space-y-3">
                <h3 className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  Workspace Profile
                </h3>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-700 mb-1">
                      Broker Name
                    </label>
                    <input
                      type="text"
                      required
                      value={newClient.name}
                      onChange={(e) => {
                        const name = e.target.value;
                        const slug = name
                          .toLowerCase()
                          .replace(/[^a-z0-9]+/g, "-")
                          .replace(/(^-|-$)/g, "");
                        setNewClient({ ...newClient, name, slug });
                      }}
                      placeholder="e.g. Acme Realty"
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-700 mb-1">
                      URL Slug
                    </label>
                    <input
                      type="text"
                      required
                      value={newClient.slug}
                      onChange={(e) =>
                        setNewClient({
                          ...newClient,
                          slug: e.target.value
                            .toLowerCase()
                            .replace(/\s+/g, "-"),
                        })
                      }
                      placeholder="acme-realty"
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-blue-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-700 mb-1">
                      Plan
                    </label>
                    <select
                      value={newClient.plan}
                      onChange={(e) =>
                        setNewClient({ ...newClient, plan: e.target.value })
                      }
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-blue-500 cursor-pointer"
                    >
                      <option value="starter">Starter</option>
                      <option value="growth">Growth</option>
                      <option value="pro">Pro</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-700 mb-1">
                      Max Leads
                    </label>
                    <input
                      type="number"
                      value={newClient.maxLeads}
                      onChange={(e) =>
                        setNewClient({ ...newClient, maxLeads: e.target.value })
                      }
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-blue-500 font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-700 mb-1">
                      Max Agents
                    </label>
                    <input
                      type="number"
                      value={newClient.maxAgents}
                      onChange={(e) =>
                        setNewClient({
                          ...newClient,
                          maxAgents: e.target.value,
                        })
                      }
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-blue-500 font-mono"
                    />
                  </div>
                </div>
              </div>

              {/* Admin User Details */}
              <div className="space-y-3 pt-4 border-t border-slate-100">
                <h3 className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  Admin Account Details
                </h3>
                <div>
                  <label className="block text-[10px] font-bold text-slate-700 mb-1">
                    Admin Full Name
                  </label>
                  <input
                    type="text"
                    required
                    value={newClient.adminName}
                    onChange={(e) =>
                      setNewClient({ ...newClient, adminName: e.target.value })
                    }
                    placeholder="John Doe"
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-700 mb-1">
                      Admin Email
                    </label>
                    <input
                      type="email"
                      required
                      value={newClient.adminEmail}
                      onChange={(e) =>
                        setNewClient({
                          ...newClient,
                          adminEmail: e.target.value,
                        })
                      }
                      placeholder="admin@acme.com"
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-700 mb-1">
                      Admin Password
                    </label>
                    <input
                      type="password"
                      required
                      value={newClient.adminPassword}
                      onChange={(e) =>
                        setNewClient({
                          ...newClient,
                          adminPassword: e.target.value,
                        })
                      }
                      placeholder="••••••••"
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-blue-500 font-mono"
                    />
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-2.5 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 border border-slate-200 hover:bg-slate-100 rounded-xl text-xs text-slate-600 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-semibold disabled:opacity-50 transition-colors shadow-sm shadow-blue-500/20"
                >
                  {submitting ? "Creating..." : "Create Workspace"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
