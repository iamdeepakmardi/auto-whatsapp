// app/admin/page.tsx
"use client";

import React, { useEffect, useState } from "react";
import { signOut } from "next-auth/react";
import Link from "next/link";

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
        setClients(data.clients);
      } else {
        setError(data.error || "Failed to fetch clients");
      }
    } catch (err) {
      setError("Network error. Failed to load clients.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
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
    } catch (err) {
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
    <div className="min-h-screen bg-slate-950 text-white relative">
      {/* Decorative gradient blur background */}
      <div className="absolute top-0 right-0 w-[600px] h-[600px] bg-blue-500/5 rounded-full blur-[150px] pointer-events-none" />
      <div className="absolute bottom-0 left-0 w-[600px] h-[600px] bg-indigo-500/5 rounded-full blur-[150px] pointer-events-none" />

      {/* Header */}
      <nav className="border-b border-slate-800 bg-slate-900/50 backdrop-blur-md sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex items-center">
              <span className="text-xl font-bold bg-clip-text text-transparent bg-linear-to-r from-blue-400 to-indigo-400">
                AutoWhatsApp Admin Panel
              </span>
            </div>
            <div className="flex items-center space-x-4">
              <span className="text-sm text-gray-400">Super Admin Mode</span>
              <button
                onClick={() => signOut({ callbackUrl: "/login" })}
                className="px-3 py-1.5 rounded-lg border border-slate-800 hover:bg-slate-800 text-sm font-medium transition-all"
              >
                Logout
              </button>
            </div>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight">
              Broker Client Tenants
            </h1>
            <p className="text-sm text-gray-400 mt-1">
              Manage broker organizations, limits, and configurations.
            </p>
          </div>
          <button
            onClick={() => setShowModal(true)}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium text-sm transition-all shadow-lg shadow-blue-550/20"
          >
            Create Client
          </button>
        </div>

        {loading ? (
          <div className="flex justify-center items-center py-20">
            <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-b-2 border-blue-500" />
          </div>
        ) : error ? (
          <div className="bg-red-500/10 border border-red-500/20 text-red-400 p-4 rounded-xl text-center">
            {error}
          </div>
        ) : clients.length === 0 ? (
          <div className="text-center py-20 border border-dashed border-slate-800 rounded-2xl bg-slate-900/20">
            <p className="text-gray-400">No broker clients configured yet.</p>
            <button
              onClick={() => setShowModal(true)}
              className="mt-4 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium text-sm"
            >
              Add your first client
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {clients.map((client) => (
              <div
                key={client.id}
                className="bg-slate-900/60 border border-slate-800 rounded-2xl overflow-hidden hover:border-slate-700 transition-all group flex flex-col justify-between"
              >
                <div className="p-6">
                  <div className="flex justify-between items-start mb-4">
                    <div>
                      <h3 className="text-lg font-bold group-hover:text-blue-400 transition-colors">
                        {client.name}
                      </h3>
                      <p className="text-xs text-gray-400 mt-0.5">
                        slug: {client.slug}
                      </p>
                    </div>
                    <span
                      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${
                        client.isActive
                          ? "bg-green-500/10 border-green-500/30 text-green-400"
                          : "bg-red-500/10 border-red-500/30 text-red-400"
                      }`}
                    >
                      {client.isActive ? "Active" : "Disabled"}
                    </span>
                  </div>

                  {/* Limits summary */}
                  <div className="space-y-3 border-t border-b border-slate-800/80 py-4 my-4 text-sm text-gray-300">
                    <div className="flex justify-between">
                      <span className="text-gray-500">Plan:</span>
                      <span className="font-medium uppercase tracking-wide text-xs bg-slate-800 px-2 py-0.5 rounded text-gray-300">
                        {client.plan}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-500">Leads:</span>
                      <span className="font-semibold text-white">
                        {client._count.leads} / {client.maxLeads || "∞"}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-500">Agents:</span>
                      <span className="font-semibold text-white">
                        {client._count.users} / {client.maxAgents || "∞"}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-500">KB Docs:</span>
                      <span className="font-semibold text-white">
                        {client._count.knowledgeBaseDocs}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="px-6 py-4 bg-slate-950 border-t border-slate-800 flex justify-between gap-4">
                  <button
                    onClick={() =>
                      toggleClientStatus(client.id, client.isActive)
                    }
                    className={`flex-1 py-1.5 px-3 rounded-lg border text-xs font-medium transition-all ${
                      client.isActive
                        ? "border-red-900/50 text-red-400 hover:bg-red-950/20"
                        : "border-green-900/50 text-green-400 hover:bg-green-950/20"
                    }`}
                  >
                    {client.isActive ? "Disable" : "Enable"}
                  </button>
                  <Link
                    href={`/admin/clients/${client.id}`}
                    className="flex-1 py-1.5 px-3 rounded-lg border border-slate-800 hover:border-slate-700 text-center text-xs font-medium text-gray-300 hover:text-white transition-all bg-slate-900/50"
                  >
                    Configure
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Creation Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl animate-in fade-in zoom-in-95 duration-200">
            <div className="px-6 py-4 border-b border-slate-800 flex justify-between items-center bg-slate-950/40">
              <h2 className="text-lg font-bold text-white">
                Create New Client Workspace
              </h2>
              <button
                onClick={() => setShowModal(false)}
                className="text-gray-400 hover:text-white text-sm"
              >
                ✕
              </button>
            </div>

            <form
              onSubmit={handleCreateClient}
              className="p-6 space-y-4 max-h-[80vh] overflow-y-auto"
            >
              {submitError && (
                <div className="bg-red-500/10 border border-red-500/30 text-red-400 p-3 rounded-lg text-xs text-center">
                  {submitError}
                </div>
              )}

              {/* Client Info */}
              <div className="space-y-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-blue-400">
                  Workspace Profile
                </h3>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-gray-400 mb-1">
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
                      className="w-full bg-slate-950 border border-slate-850 rounded-lg p-2 text-sm text-white focus:outline-none focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-400 mb-1">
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
                      className="w-full bg-slate-950 border border-slate-850 rounded-lg p-2 text-sm text-white focus:outline-none focus:border-blue-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-gray-400 mb-1">
                      Plan
                    </label>
                    <select
                      value={newClient.plan}
                      onChange={(e) =>
                        setNewClient({ ...newClient, plan: e.target.value })
                      }
                      className="w-full bg-slate-950 border border-slate-850 rounded-lg p-2 text-sm text-white focus:outline-none focus:border-blue-500"
                    >
                      <option value="starter">Starter</option>
                      <option value="growth">Growth</option>
                      <option value="pro">Pro</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-400 mb-1">
                      Max Leads
                    </label>
                    <input
                      type="number"
                      value={newClient.maxLeads}
                      onChange={(e) =>
                        setNewClient({ ...newClient, maxLeads: e.target.value })
                      }
                      className="w-full bg-slate-950 border border-slate-850 rounded-lg p-2 text-sm text-white focus:outline-none focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-400 mb-1">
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
                      className="w-full bg-slate-950 border border-slate-850 rounded-lg p-2 text-sm text-white focus:outline-none focus:border-blue-500"
                    />
                  </div>
                </div>
              </div>

              {/* Admin User Details */}
              <div className="space-y-3 pt-4 border-t border-slate-800">
                <h3 className="text-xs font-bold uppercase tracking-wider text-indigo-400">
                  Admin Account details
                </h3>
                <div>
                  <label className="block text-xs font-medium text-gray-400 mb-1">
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
                    className="w-full bg-slate-950 border border-slate-850 rounded-lg p-2 text-sm text-white focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-gray-400 mb-1">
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
                      className="w-full bg-slate-950 border border-slate-850 rounded-lg p-2 text-sm text-white focus:outline-none focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-gray-400 mb-1">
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
                      className="w-full bg-slate-950 border border-slate-850 rounded-lg p-2 text-sm text-white focus:outline-none focus:border-blue-500"
                    />
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-6 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 border border-slate-800 hover:bg-slate-800 rounded-lg text-sm"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium disabled:opacity-50"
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
