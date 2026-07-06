// app/admin/page.tsx
"use client";

import React, { useEffect, useState } from "react";
import { signOut } from "next-auth/react";
import Link from "next/link";
import ThemeToggle from "@/components/ThemeToggle";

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
    <div className="min-h-screen bg-zinc-950 text-zinc-150 relative font-sans">
      {/* Header */}
      <nav className="border-b border-zinc-900 bg-zinc-950 sticky top-0 z-40">
        <div className="max-w-6xl mx-auto px-6">
          <div className="flex justify-between h-16 items-center">
            <div className="flex items-center gap-2">
              <div className="h-7 w-7 bg-zinc-100 rounded-lg flex items-center justify-center font-bold text-xs text-zinc-950">
                AW
              </div>
              <span className="text-sm font-semibold tracking-tight text-white">
                AutoWhatsApp Admin Panel
              </span>
            </div>
            <div className="flex items-center gap-4">
              <span className="text-[10px] uppercase font-bold text-zinc-500 tracking-wider">
                Super Admin
              </span>
              <ThemeToggle />
              <button
                onClick={() => signOut({ callbackUrl: "/login" })}
                className="px-3 py-1.5 rounded-lg border border-zinc-800 hover:bg-zinc-900 text-xs font-semibold text-zinc-300 hover:text-white transition-colors"
              >
                Logout
              </button>
            </div>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <div className="max-w-6xl mx-auto px-6 py-8">
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-xl font-bold tracking-tight text-white">
              Broker Client Tenants
            </h1>
            <p className="text-xs text-zinc-450 mt-1">
              Manage client organizations, quotas, and service profiles.
            </p>
          </div>
          <button
            onClick={() => setShowModal(true)}
            className="px-3.5 py-1.5 bg-zinc-100 hover:bg-zinc-200 text-zinc-950 rounded-lg text-xs font-semibold transition-colors"
          >
            Create Client
          </button>
        </div>

        {loading ? (
          <div className="flex justify-center items-center py-20">
            <div className="animate-spin rounded-full h-6 w-6 border-t-2 border-b-2 border-zinc-500" />
          </div>
        ) : error ? (
          <div className="bg-red-955/20 border border-red-900/30 text-red-400 p-4 rounded-xl text-center text-xs">
            {error}
          </div>
        ) : clients.length === 0 ? (
          <div className="text-center py-20 border border-dashed border-zinc-800 rounded-xl bg-zinc-900/10">
            <p className="text-zinc-550 text-xs">
              No broker clients configured yet.
            </p>
            <button
              onClick={() => setShowModal(true)}
              className="mt-4 px-3.5 py-1.5 bg-zinc-100 hover:bg-zinc-200 text-zinc-950 rounded-lg text-xs font-semibold"
            >
              Add Client
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {clients.map((client) => (
              <div
                key={client.id}
                className="bg-zinc-900/30 border border-zinc-900 rounded-xl overflow-hidden hover:border-zinc-850 transition-colors flex flex-col justify-between"
              >
                <div className="p-5">
                  <div className="flex justify-between items-start mb-3.5">
                    <div>
                      <h3 className="text-xs font-bold uppercase tracking-wider text-white">
                        {client.name}
                      </h3>
                      <p className="text-[10px] text-zinc-500 mt-1 font-mono">
                        slug: {client.slug}
                      </p>
                    </div>
                    <span
                      className={`inline-flex px-2 py-0.5 rounded text-[8px] font-bold border ${
                        client.isActive
                          ? "bg-zinc-950 border-zinc-800 text-zinc-350"
                          : "bg-red-955/20 border-red-900/30 text-red-400"
                      }`}
                    >
                      {client.isActive ? "Active" : "Disabled"}
                    </span>
                  </div>

                  {/* Limits summary */}
                  <div className="space-y-2.5 border-t border-zinc-900 pt-3.5 my-3.5 text-xs text-zinc-400 font-sans">
                    <div className="flex justify-between items-center">
                      <span className="text-zinc-500">Plan Status:</span>
                      <span className="font-semibold uppercase tracking-wider text-[9px] bg-zinc-900 border border-zinc-850 px-2 py-0.5 rounded text-zinc-300">
                        {client.plan}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-zinc-500">Leads Sync:</span>
                      <span className="font-semibold text-white font-mono">
                        {client._count.leads} / {client.maxLeads || "∞"}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-zinc-500">Agent Seats:</span>
                      <span className="font-semibold text-white font-mono">
                        {client._count.users} / {client.maxAgents || "∞"}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-zinc-500">Knowledge FAQs:</span>
                      <span className="font-semibold text-white font-mono">
                        {client._count.knowledgeBaseDocs}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="px-5 py-3.5 bg-zinc-950/60 border-t border-zinc-900 flex justify-between gap-3">
                  <button
                    onClick={() =>
                      toggleClientStatus(client.id, client.isActive)
                    }
                    className={`flex-1 py-1.5 px-3 rounded-lg border text-[10px] font-semibold transition-colors ${
                      client.isActive
                        ? "border-red-900/40 text-red-400 hover:bg-red-950/20"
                        : "border-zinc-800 text-zinc-300 hover:bg-zinc-900"
                    }`}
                  >
                    {client.isActive ? "Disable" : "Enable"}
                  </button>
                  <Link
                    href={`/admin/clients/${client.id}`}
                    className="flex-1 py-1.5 px-3 rounded-lg border border-zinc-800 hover:bg-zinc-900 text-center text-[10px] font-semibold text-zinc-300 hover:text-white transition-colors bg-zinc-950"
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
        <div className="fixed inset-0 bg-zinc-950/80 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-zinc-900 border border-zinc-800 rounded-xl w-full max-w-lg overflow-hidden shadow-xl animate-in fade-in zoom-in-95 duration-200">
            <div className="px-6 py-4 border-b border-zinc-800 flex justify-between items-center bg-zinc-950">
              <h2 className="text-xs font-bold uppercase tracking-wider text-white">
                Create Client Workspace
              </h2>
              <button
                onClick={() => setShowModal(false)}
                className="text-zinc-400 hover:text-white"
              >
                ✕
              </button>
            </div>

            <form
              onSubmit={handleCreateClient}
              className="p-6 space-y-4 max-h-[80vh] overflow-y-auto"
            >
              {submitError && (
                <div className="bg-red-955/20 border border-red-900/30 text-red-400 p-2.5 rounded-lg text-xs text-center font-medium">
                  {submitError}
                </div>
              )}

              {/* Client Info */}
              <div className="space-y-3">
                <h3 className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                  Workspace Profile
                </h3>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[10px] font-medium text-zinc-500 mb-1">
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
                      className="w-full bg-zinc-950 border border-zinc-850 rounded-lg p-2 text-xs text-white focus:outline-none focus:border-zinc-550"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-medium text-zinc-500 mb-1">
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
                      className="w-full bg-zinc-950 border border-zinc-850 rounded-lg p-2 text-xs text-white focus:outline-none focus:border-zinc-550"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <label className="block text-[10px] font-medium text-zinc-500 mb-1">
                      Plan
                    </label>
                    <select
                      value={newClient.plan}
                      onChange={(e) =>
                        setNewClient({ ...newClient, plan: e.target.value })
                      }
                      className="w-full bg-zinc-950 border border-zinc-850 rounded-lg p-2 text-xs text-white focus:outline-none focus:border-zinc-550"
                    >
                      <option value="starter">Starter</option>
                      <option value="growth">Growth</option>
                      <option value="pro">Pro</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] font-medium text-zinc-500 mb-1">
                      Max Leads
                    </label>
                    <input
                      type="number"
                      value={newClient.maxLeads}
                      onChange={(e) =>
                        setNewClient({ ...newClient, maxLeads: e.target.value })
                      }
                      className="w-full bg-zinc-950 border border-zinc-855 rounded-lg p-2 text-xs text-white focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-medium text-zinc-500 mb-1">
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
                      className="w-full bg-zinc-950 border border-zinc-855 rounded-lg p-2 text-xs text-white focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              {/* Admin User Details */}
              <div className="space-y-3 pt-4 border-t border-zinc-800">
                <h3 className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">
                  Admin Account Details
                </h3>
                <div>
                  <label className="block text-[10px] font-medium text-zinc-500 mb-1">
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
                    className="w-full bg-zinc-950 border border-zinc-850 rounded-lg p-2 text-xs text-white focus:outline-none"
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[10px] font-medium text-zinc-500 mb-1">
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
                      className="w-full bg-zinc-950 border border-zinc-850 rounded-lg p-2 text-xs text-white focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-medium text-zinc-500 mb-1">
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
                      className="w-full bg-zinc-950 border border-zinc-850 rounded-lg p-2 text-xs text-white focus:outline-none font-mono"
                    />
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-2.5 pt-5 border-t border-zinc-800">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-3.5 py-2 border border-zinc-800 hover:bg-zinc-800 rounded-lg text-xs text-zinc-350 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-3.5 py-2 bg-zinc-100 hover:bg-zinc-200 text-zinc-950 rounded-lg text-xs font-semibold disabled:opacity-50 transition-colors"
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
