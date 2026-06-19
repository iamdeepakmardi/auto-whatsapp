// app/dashboard/[clientSlug]/knowledge-base/page.tsx
"use client";

import React, { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { BookOpen, Plus, Trash2, Edit2, Search, FileText } from "lucide-react";

interface KBDoc {
  id: string;
  title: string;
  content: string;
  fileSizeKB: number | null;
  createdAt: string;
}

export default function KnowledgeBasePage() {
  const params = useParams();
  const clientSlug = params.clientSlug as string;

  const [docs, setDocs] = useState<KBDoc[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");

  // Editor states
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [docForm, setDocForm] = useState({
    title: "",
    content: "",
  });
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const fetchDocs = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/clients/${clientSlug}/knowledge-base`);
      const data = await res.json();
      if (res.ok) {
        setDocs(data.docs);
      } else {
        setError(data.error || "Failed to fetch documents");
      }
    } catch (err) {
      setError("Network error. Failed to load documents.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDocs();
  }, [clientSlug]);

  const handleDelete = async (id: string) => {
    if (
      !confirm(
        "Are you sure you want to delete this FAQ document? This will remove it from vector search immediately.",
      )
    ) {
      return;
    }

    try {
      const res = await fetch(
        `/api/clients/${clientSlug}/knowledge-base/${id}`,
        {
          method: "DELETE",
        },
      );
      if (res.ok) {
        fetchDocs();
      } else {
        const data = await res.json();
        alert(data.error || "Failed to delete");
      }
    } catch (err) {
      alert("Network error. Failed to delete.");
    }
  };

  const handleEditClick = (doc: KBDoc) => {
    setEditingId(doc.id);
    setDocForm({
      title: doc.title,
      content: doc.content,
    });
    setShowModal(true);
  };

  const handleCreateClick = () => {
    setEditingId(null);
    setDocForm({ title: "", content: "" });
    setShowModal(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSaveError(null);

    const method = editingId ? "PUT" : "POST";
    const url = editingId
      ? `/api/clients/${clientSlug}/knowledge-base/${editingId}`
      : `/api/clients/${clientSlug}/knowledge-base`;

    try {
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(docForm),
      });
      const data = await res.json();

      if (res.ok) {
        setShowModal(false);
        fetchDocs();
      } else {
        setSaveError(data.error || "Failed to save document");
      }
    } catch (err) {
      setSaveError("Network error. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const filteredDocs = docs.filter(
    (doc) =>
      doc.title.toLowerCase().includes(search.toLowerCase()) ||
      doc.content.toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <div className="space-y-6">
      {/* Header Row */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">
            AI Knowledge Base
          </h1>
          <p className="text-xs text-gray-400 mt-1">
            Upload FAQs, project files, and pricing rules to feed your WhatsApp
            bot.
          </p>
        </div>
        <button
          onClick={handleCreateClick}
          className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold flex items-center gap-2 transition-all shadow-lg shadow-blue-550/10"
        >
          <Plus className="h-4 w-4" />
          Add FAQ Document
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-slate-900/40 border border-slate-800 rounded-2xl p-4 flex items-center justify-between gap-4">
        <div className="relative w-full md:w-80">
          <input
            type="text"
            placeholder="Search documents by title or text..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-slate-950 border border-slate-850 rounded-xl py-2 pl-9 pr-4 text-xs focus:outline-none focus:border-blue-500"
          />
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-gray-500" />
        </div>
        <div className="text-xs text-gray-500">
          Total: <span className="text-white font-semibold">{docs.length}</span>{" "}
          documents
        </div>
      </div>

      {/* Main Grid list */}
      {loading ? (
        <div className="flex justify-center items-center py-20">
          <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-blue-500" />
        </div>
      ) : error ? (
        <div className="bg-red-500/10 border border-red-500/20 p-4 rounded-xl text-center text-xs text-red-400">
          {error}
        </div>
      ) : filteredDocs.length === 0 ? (
        <div className="text-center py-20 border border-dashed border-slate-800 rounded-2xl bg-slate-900/10">
          <p className="text-gray-400 text-sm">No knowledge documents found.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {filteredDocs.map((doc) => (
            <div
              key={doc.id}
              className="bg-slate-900/40 border border-slate-800 rounded-2xl p-6 flex flex-col justify-between hover:border-slate-700 transition-all group"
            >
              <div>
                <div className="flex items-start justify-between gap-4 mb-3">
                  <div className="flex items-center gap-2">
                    <FileText className="h-5 w-5 text-blue-400 shrink-0" />
                    <h3 className="font-bold text-sm text-white line-clamp-1 group-hover:text-blue-400 transition-colors">
                      {doc.title}
                    </h3>
                  </div>
                  <span className="text-[10px] text-gray-500 whitespace-nowrap">
                    {doc.fileSizeKB || 1} KB
                  </span>
                </div>
                <p className="text-xs text-gray-400 line-clamp-4 leading-relaxed mb-6">
                  {doc.content}
                </p>
              </div>

              <div className="flex justify-end gap-3 border-t border-slate-800/80 pt-4 mt-auto">
                <button
                  onClick={() => handleEditClick(doc)}
                  className="p-2 rounded-lg border border-slate-800 text-gray-400 hover:text-white hover:bg-slate-850 text-xs flex items-center gap-1.5 transition-all"
                  title="Edit document"
                >
                  <Edit2 className="h-3.5 w-3.5" />
                  Edit
                </button>
                <button
                  onClick={() => handleDelete(doc.id)}
                  className="p-2 rounded-lg border border-slate-800 text-red-400 hover:text-red-300 hover:bg-slate-850 text-xs flex items-center gap-1.5 transition-all"
                  title="Delete document"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Editor Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl animate-in fade-in zoom-in-95 duration-200">
            <div className="px-6 py-4 border-b border-slate-800 flex justify-between items-center bg-slate-950/40">
              <h2 className="text-sm font-bold text-white">
                {editingId ? "Edit Knowledge Base FAQ" : "Add FAQ Document"}
              </h2>
              <button
                onClick={() => setShowModal(false)}
                className="text-gray-400 hover:text-white"
              >
                ✕
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              {saveError && (
                <div className="bg-red-500/10 border border-red-500/30 text-red-400 p-2.5 rounded-lg text-xs text-center">
                  {saveError}
                </div>
              )}
              <div>
                <label className="block text-xs font-medium text-gray-400 mb-1">
                  Document Title / FAQ Category
                </label>
                <input
                  type="text"
                  required
                  value={docForm.title}
                  onChange={(e) =>
                    setDocForm({ ...docForm, title: e.target.value })
                  }
                  placeholder="e.g. Acme Green Heights Project Details"
                  className="w-full bg-slate-950 border border-slate-850 rounded-lg p-2 text-xs focus:outline-none focus:border-blue-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-400 mb-1">
                  Content (Full Text segment for RAG matching)
                </label>
                <textarea
                  rows={8}
                  required
                  value={docForm.content}
                  onChange={(e) =>
                    setDocForm({ ...docForm, content: e.target.value })
                  }
                  placeholder="Paste details about pricing plans, floor layouts, location descriptions, down-payment milestones..."
                  className="w-full bg-slate-950 border border-slate-850 rounded-lg p-3 text-xs focus:outline-none focus:border-blue-500 font-mono leading-relaxed"
                />
              </div>
              <div className="flex justify-end gap-3 pt-4 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 border border-slate-800 hover:bg-slate-800 rounded-lg text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold disabled:opacity-50"
                >
                  {saving ? "Indexing Vector..." : "Save & Index"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
