// app/dashboard/[clientSlug]/knowledge-base/page.tsx
"use client";

import React, { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import {
  Plus,
  Trash2,
  Edit2,
  Search,
  FileText,
  BookOpen,
  Image as ImageIcon,
  Video,
  Upload,
  X,
  Bot,
  CheckCircle2,
  AlertCircle,
  Eye,
  Loader2,
  Zap,
} from "lucide-react";
import { supabase } from "@/lib/supabase";

interface KBDoc {
  id: string;
  title: string;
  content: string;
  fileUrl?: string | null;
  imageUrls: string[];
  videoUrls: string[];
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
    imageUrls: [] as string[],
    videoUrls: [] as string[],
  });
  const [mediaSizes, setMediaSizes] = useState<Record<string, number>>({});
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const [imageUploading, setImageUploading] = useState(false);
  const [videoUploading, setVideoUploading] = useState(false);

  // RAG Simulator
  const [simulatorQuery, setSimulatorQuery] = useState("");
  const [simulating, setSimulating] = useState(false);
  const [matchedDoc, setMatchedDoc] = useState<KBDoc | null>(null);

  const fetchMediaSizes = async (urls: string[]) => {
    const sizes: Record<string, number> = {};
    await Promise.all(
      urls.map(async (url) => {
        if (!url || sizes[url] !== undefined) return;
        try {
          const res = await fetch(url, { method: "HEAD" });
          const size = res.headers.get("content-length");
          sizes[url] = size ? Math.round(parseInt(size) / 1024) : 500;
        } catch {
          sizes[url] = 500; // fallback to 500 KB
        }
      }),
    );
    setMediaSizes((prev) => ({ ...prev, ...sizes }));
  };

  const handleFileUpload = async (file: File, type: "image" | "video") => {
    const isImage = type === "image";
    if (isImage) {
      setImageUploading(true);
    } else {
      setVideoUploading(true);
    }
    setSaveError(null);

    try {
      const fileExt = file.name.split(".").pop();
      const fileName = `${clientSlug}-${type}-${Date.now()}-${Math.random().toString(36).substring(2, 9)}.${fileExt}`;
      const filePath = `${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from("kb-media")
        .upload(filePath, file, {
          cacheControl: "3600",
          upsert: true,
        });

      if (uploadError) {
        throw uploadError;
      }

      const { data: urlData } = supabase.storage
        .from("kb-media")
        .getPublicUrl(filePath);

      const publicUrl = urlData.publicUrl;

      const sizeKB = Math.round(file.size / 1024) || 1;
      setMediaSizes((prev) => ({ ...prev, [publicUrl]: sizeKB }));

      setDocForm((prev) => ({
        ...prev,
        [isImage ? "imageUrls" : "videoUrls"]: [
          ...(isImage ? prev.imageUrls : prev.videoUrls),
          publicUrl,
        ],
      }));
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : String(err);
      setSaveError(`Failed to upload ${type}: ${errorMsg}`);
    } finally {
      if (isImage) {
        setImageUploading(false);
      } else {
        setVideoUploading(false);
      }
    }
  };

  const fetchDocs = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/clients/${clientSlug}/knowledge-base`);
      const data = await res.json();
      if (res.ok) {
        setDocs(data.docs || []);
      } else {
        setError(data.error || "Failed to fetch documents");
      }
    } catch {
      setError("Network error. Failed to load documents.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchDocs();
    // eslint-disable-next-line react-hooks/exhaustive-deps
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
    } catch {
      alert("Network error. Failed to delete.");
    }
  };

  const handleEditClick = (doc: KBDoc) => {
    setEditingId(doc.id);
    const imgs = doc.imageUrls || [];
    const vids = doc.videoUrls || [];
    setDocForm({
      title: doc.title,
      content: doc.content,
      imageUrls: imgs,
      videoUrls: vids,
    });
    fetchMediaSizes([...imgs, ...vids]);
    setShowModal(true);
  };

  const handleCreateClick = () => {
    setEditingId(null);
    setDocForm({ title: "", content: "", imageUrls: [], videoUrls: [] });
    setMediaSizes({});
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

    const textKB = Math.round(new Blob([docForm.content]).size / 1024) || 1;
    const mediaKB = [...docForm.imageUrls, ...docForm.videoUrls].reduce(
      (acc, url) => acc + (mediaSizes[url] || 0),
      0,
    );
    const customFileSizeKB = textKB + mediaKB;

    try {
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...docForm,
          customFileSizeKB,
        }),
      });
      const data = await res.json();

      if (res.ok) {
        setShowModal(false);
        fetchDocs();
      } else {
        setSaveError(data.error || "Failed to save document");
      }
    } catch {
      setSaveError("Network error. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const handleSimulateRAG = (e: React.FormEvent) => {
    e.preventDefault();
    if (!simulatorQuery.trim()) return;
    setSimulating(true);
    // Simple local match simulation
    const q = simulatorQuery.toLowerCase();
    const match = docs.find(
      (d) =>
        d.title.toLowerCase().includes(q) ||
        d.content.toLowerCase().includes(q) ||
        q
          .split(" ")
          .some((w) => w.length > 3 && d.content.toLowerCase().includes(w)),
    );
    setTimeout(() => {
      setMatchedDoc(match || null);
      setSimulating(false);
    }, 300);
  };

  const filteredDocs = docs.filter(
    (doc) =>
      doc.title.toLowerCase().includes(search.toLowerCase()) ||
      doc.content.toLowerCase().includes(search.toLowerCase()),
  );

  const totalImages = docs.reduce(
    (acc, d) => acc + (d.imageUrls?.length || 0),
    0,
  );
  const totalVideos = docs.reduce(
    (acc, d) => acc + (d.videoUrls?.length || 0),
    0,
  );

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header Row */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white dark:bg-zinc-900/60 p-6 rounded-2xl border border-slate-200/90 dark:border-zinc-800/80 shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl md:text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              AI Knowledge Base & FAQs
            </h1>
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-800">
              RAG VECTORIZED
            </span>
          </div>
          <p className="text-xs text-slate-500 dark:text-zinc-400 mt-1">
            Train your autonomous WhatsApp agent with property specs, brochures,
            pricing rules, and walkthrough media.
          </p>
        </div>

        <button
          onClick={handleCreateClick}
          className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-semibold flex items-center gap-2 shadow-md shadow-blue-500/20 transition-all cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          <span>Add FAQ Document</span>
        </button>
      </div>

      {/* Stats Summary Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white dark:bg-zinc-900/60 border border-slate-200/90 dark:border-zinc-800/80 rounded-2xl p-4 flex items-center gap-3.5 shadow-2xs">
          <div className="p-2.5 rounded-xl bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 border border-blue-200 dark:border-blue-900/40">
            <BookOpen className="h-5 w-5" />
          </div>
          <div>
            <p className="text-2xl font-bold text-slate-900 dark:text-white font-mono">
              {docs.length}
            </p>
            <p className="text-[11px] text-slate-500 dark:text-zinc-400">
              Active FAQ Knowledge Docs
            </p>
          </div>
        </div>

        <div className="bg-white dark:bg-zinc-900/60 border border-slate-200/90 dark:border-zinc-800/80 rounded-2xl p-4 flex items-center gap-3.5 shadow-2xs">
          <div className="p-2.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-900/40">
            <ImageIcon className="h-5 w-5" />
          </div>
          <div>
            <p className="text-2xl font-bold text-slate-900 dark:text-white font-mono">
              {totalImages}
            </p>
            <p className="text-[11px] text-slate-500 dark:text-zinc-400">
              Attached Property Images
            </p>
          </div>
        </div>

        <div className="bg-white dark:bg-zinc-900/60 border border-slate-200/90 dark:border-zinc-800/80 rounded-2xl p-4 flex items-center gap-3.5 shadow-2xs">
          <div className="p-2.5 rounded-xl bg-violet-50 dark:bg-violet-950/50 text-violet-600 dark:text-violet-400 border border-violet-200 dark:border-violet-900/40">
            <Video className="h-5 w-5" />
          </div>
          <div>
            <p className="text-2xl font-bold text-slate-900 dark:text-white font-mono">
              {totalVideos}
            </p>
            <p className="text-[11px] text-slate-500 dark:text-zinc-400">
              Walkthrough Video Assets
            </p>
          </div>
        </div>
      </div>

      {/* RAG Query Simulator Sandbox */}
      <div className="bg-gradient-to-r from-blue-50/70 via-indigo-50/50 to-slate-50 dark:from-zinc-900/90 dark:via-zinc-900/60 dark:to-zinc-950 p-5 rounded-2xl border border-blue-200/80 dark:border-blue-900/40 shadow-xs space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Bot className="h-4 w-4 text-blue-600 dark:text-blue-400" />
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white">
              RAG Knowledge Search Simulator
            </h3>
          </div>
          <span className="text-[10px] text-blue-600 dark:text-blue-400 font-semibold">
            Test how AI matches buyer questions
          </span>
        </div>

        <form onSubmit={handleSimulateRAG} className="flex gap-2">
          <input
            type="text"
            placeholder="Ask test question (e.g. What is the price of 3 BHK in Whitefield?)..."
            value={simulatorQuery}
            onChange={(e) => setSimulatorQuery(e.target.value)}
            className="flex-1 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl px-3.5 py-2 text-xs focus:outline-none focus:border-blue-500 text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-zinc-500"
          />
          <button
            type="submit"
            disabled={simulating || !simulatorQuery.trim()}
            className="px-4 py-2 bg-slate-900 dark:bg-zinc-800 hover:bg-slate-800 dark:hover:bg-zinc-700 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
          >
            {simulating ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Zap className="h-3.5 w-3.5 text-amber-400" />
            )}
            <span>Test Match</span>
          </button>
        </form>

        {matchedDoc !== null && (
          <div className="p-3 bg-white dark:bg-zinc-900 rounded-xl border border-slate-200 dark:border-zinc-800 text-xs animate-in fade-in duration-150">
            {matchedDoc ? (
              <div className="space-y-1">
                <div className="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400 font-bold">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>Matched Document: &quot;{matchedDoc.title}&quot;</span>
                </div>
                <p className="text-slate-600 dark:text-zinc-400 line-clamp-2 text-[11px]">
                  {matchedDoc.content}
                </p>
              </div>
            ) : (
              <div className="flex items-center gap-1.5 text-amber-600 dark:text-amber-400 font-medium text-[11px]">
                <AlertCircle className="h-3.5 w-3.5" />
                <span>
                  No direct knowledge match found. The AI will use fallback
                  system instructions or request agent assistance.
                </span>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white dark:bg-zinc-900/60 border border-slate-200/90 dark:border-zinc-800/80 rounded-2xl p-4 flex items-center justify-between gap-4 shadow-xs">
        <div className="relative w-full md:w-88">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400 dark:text-zinc-500" />
          <input
            type="text"
            placeholder="Search FAQs by title or content..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-slate-100/80 dark:bg-zinc-900/80 border border-slate-200 dark:border-zinc-800 rounded-xl py-2 pl-9 pr-8 text-xs focus:outline-none focus:border-blue-500 text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-zinc-500 transition-colors"
          />
          {search && (
            <button
              onClick={() => setSearch("")}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
        <div className="text-xs text-slate-500 dark:text-zinc-400 font-medium">
          Showing{" "}
          <span className="font-bold text-slate-900 dark:text-white">
            {filteredDocs.length}
          </span>{" "}
          of {docs.length} documents
        </div>
      </div>

      {/* Main Grid list */}
      {loading ? (
        <div className="flex flex-col justify-center items-center py-28 space-y-3 bg-white dark:bg-zinc-900/40 rounded-2xl border border-slate-200/90 dark:border-zinc-800/80">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-slate-300 dark:border-zinc-700 border-t-blue-500" />
          <span className="text-xs text-slate-500 dark:text-zinc-400">
            Loading AI Knowledge Base...
          </span>
        </div>
      ) : error ? (
        <div className="bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-900/30 p-4 rounded-2xl text-center text-xs text-red-600 dark:text-red-400">
          {error}
        </div>
      ) : filteredDocs.length === 0 ? (
        <div className="text-center py-24 border border-dashed border-slate-200 dark:border-zinc-800 rounded-2xl bg-white dark:bg-zinc-900/20 space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-zinc-800 flex items-center justify-center mx-auto text-slate-400 dark:text-zinc-500">
            <BookOpen className="h-6 w-6" />
          </div>
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
            No FAQ Documents Found
          </h3>
          <p className="text-xs text-slate-500 dark:text-zinc-400 max-w-sm mx-auto">
            Click &quot;Add FAQ Document&quot; above to add project
            descriptions, pricing sheets, or floorplans.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredDocs.map((doc) => (
            <div
              key={doc.id}
              className="bg-white dark:bg-zinc-900/60 border border-slate-200/90 dark:border-zinc-800/80 rounded-2xl p-5 flex flex-col justify-between shadow-xs hover:shadow-md transition-all duration-200 group"
            >
              <div>
                <div className="flex items-start justify-between gap-4 mb-3 pb-3 border-b border-slate-100 dark:border-zinc-800/80">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="p-2 rounded-xl bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 border border-blue-200 dark:border-blue-900/40 shrink-0">
                      <FileText className="h-4 w-4" />
                    </div>
                    <h3 className="font-bold text-xs text-slate-900 dark:text-white truncate">
                      {doc.title}
                    </h3>
                  </div>
                  <span className="text-[10px] text-slate-400 dark:text-zinc-500 font-mono shrink-0 bg-slate-100 dark:bg-zinc-800 px-2 py-0.5 rounded-md">
                    {doc.fileSizeKB || 1} KB
                  </span>
                </div>

                <p className="text-xs text-slate-600 dark:text-zinc-300 line-clamp-4 leading-relaxed mb-4 whitespace-pre-wrap">
                  {doc.content}
                </p>

                {((doc.imageUrls && doc.imageUrls.length > 0) ||
                  (doc.videoUrls && doc.videoUrls.length > 0)) && (
                  <div className="flex flex-col gap-2 mb-4 bg-slate-50 dark:bg-zinc-950/60 p-3 rounded-xl border border-slate-200/80 dark:border-zinc-850">
                    {/* Render Image Grid */}
                    {doc.imageUrls && doc.imageUrls.length > 0 && (
                      <div className="flex flex-wrap gap-2">
                        {doc.imageUrls.map((url, i) => (
                          <a
                            key={i}
                            href={url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="relative h-14 w-20 rounded-lg border border-slate-200 dark:border-zinc-700 overflow-hidden shrink-0 bg-slate-100 dark:bg-zinc-900 group/img block"
                          >
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={url}
                              alt={`Property ${i + 1}`}
                              className="h-full w-full object-cover group-hover/img:scale-105 transition-transform"
                            />
                            <div className="absolute inset-0 bg-black/40 opacity-0 group-hover/img:opacity-100 transition-opacity flex items-center justify-center text-white">
                              <Eye className="h-3.5 w-3.5" />
                            </div>
                          </a>
                        ))}
                      </div>
                    )}

                    {/* Render Video Indicators */}
                    {doc.videoUrls && doc.videoUrls.length > 0 && (
                      <div className="flex flex-wrap gap-2">
                        {doc.videoUrls.map((url, i) => (
                          <a
                            key={i}
                            href={url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="h-12 w-20 rounded-lg border border-slate-200 dark:border-zinc-700 bg-slate-100 dark:bg-zinc-900 flex items-center justify-center shrink-0 text-xs relative hover:bg-slate-200 transition-colors"
                            title={url}
                          >
                            <Video className="h-4 w-4 text-violet-500" />
                            <span className="absolute bottom-0 right-0 bg-black/75 px-1 py-0.5 text-[8px] text-white font-mono rounded-tl">
                              V-{i + 1}
                            </span>
                          </a>
                        ))}
                      </div>
                    )}

                    <div className="text-[10px] text-slate-500 dark:text-zinc-400 font-medium flex gap-3 pt-1 border-t border-slate-200/60 dark:border-zinc-800/60">
                      {doc.imageUrls && doc.imageUrls.length > 0 && (
                        <span className="flex items-center gap-1">
                          <ImageIcon className="h-3 w-3 text-blue-500" />
                          {doc.imageUrls.length} images attached
                        </span>
                      )}
                      {doc.videoUrls && doc.videoUrls.length > 0 && (
                        <span className="flex items-center gap-1">
                          <Video className="h-3 w-3 text-violet-500" />
                          {doc.videoUrls.length} videos attached
                        </span>
                      )}
                    </div>
                  </div>
                )}
              </div>

              <div className="flex justify-between items-center border-t border-slate-100 dark:border-zinc-800/80 pt-3 mt-auto">
                <span className="text-[10px] text-slate-400 dark:text-zinc-500">
                  Added {new Date(doc.createdAt).toLocaleDateString()}
                </span>
                <div className="flex gap-1.5">
                  <button
                    onClick={() => handleEditClick(doc)}
                    className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-zinc-800 text-slate-700 dark:text-zinc-300 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950/30 text-xs font-semibold flex items-center gap-1 transition-colors cursor-pointer"
                    title="Edit document"
                  >
                    <Edit2 className="h-3 w-3" />
                    <span>Edit</span>
                  </button>
                  <button
                    onClick={() => handleDelete(doc.id)}
                    className="px-2.5 py-1 rounded-lg border border-red-200 dark:border-red-900/50 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 text-xs font-semibold flex items-center gap-1 transition-colors cursor-pointer"
                    title="Delete document"
                  >
                    <Trash2 className="h-3 w-3" />
                    <span>Delete</span>
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Editor Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#0c0c0e] border border-slate-200 dark:border-zinc-800 rounded-3xl w-full max-w-xl max-h-[90vh] overflow-y-auto shadow-2xl animate-in fade-in zoom-in-95 duration-150">
            <div className="px-6 py-4 border-b border-slate-100 dark:border-zinc-800 flex justify-between items-center bg-slate-50/70 dark:bg-zinc-900/60 sticky top-0 z-10">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-white flex items-center gap-2">
                <BookOpen className="h-4 w-4 text-blue-500" />
                {editingId
                  ? "Edit KB FAQ Document"
                  : "Add FAQ Knowledge Document"}
              </h2>
              <button
                onClick={() => setShowModal(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              {saveError && (
                <div className="bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-900/30 text-red-600 dark:text-red-400 p-3 rounded-xl text-xs text-center font-medium">
                  {saveError}
                </div>
              )}

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-zinc-400 mb-1">
                  Document Title / Topic *
                </label>
                <input
                  type="text"
                  required
                  value={docForm.title}
                  onChange={(e) =>
                    setDocForm({ ...docForm, title: e.target.value })
                  }
                  placeholder="e.g. Orchid Heights - 3 BHK Pricing & Amenities"
                  className="w-full bg-slate-100/80 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl p-2.5 text-xs focus:outline-none focus:border-blue-500 text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-zinc-400 mb-1">
                  FAQ Content & AI Instructions (RAG Embeddings) *
                </label>
                <textarea
                  rows={6}
                  required
                  value={docForm.content}
                  onChange={(e) =>
                    setDocForm({ ...docForm, content: e.target.value })
                  }
                  placeholder="Enter detailed facts, prices, payment plans, possession dates, and property specs..."
                  className="w-full bg-slate-100/80 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl p-3 text-xs focus:outline-none focus:border-blue-500 text-slate-900 dark:text-white leading-relaxed resize-none font-mono"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Image Upload Area */}
                <div className="space-y-2">
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-zinc-400">
                    Property Images (Supabase CDN)
                  </label>

                  {docForm.imageUrls && docForm.imageUrls.length > 0 && (
                    <div className="grid grid-cols-2 gap-2 mb-2">
                      {docForm.imageUrls.map((url, i) => (
                        <div
                          key={i}
                          className="flex items-center justify-between gap-1.5 bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl p-1.5"
                        >
                          <div className="relative h-10 w-14 rounded-lg overflow-hidden shrink-0 bg-slate-200 dark:bg-zinc-800">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={url}
                              alt={`Preview ${i}`}
                              className="h-full w-full object-cover"
                            />
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-[9px] text-slate-500 dark:text-zinc-400 truncate font-mono">
                              {mediaSizes[url]
                                ? `${mediaSizes[url]} KB`
                                : "..."}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              setDocForm((prev) => ({
                                ...prev,
                                imageUrls: prev.imageUrls.filter(
                                  (_, idx) => idx !== i,
                                ),
                              }));
                            }}
                            className="text-red-500 p-1 hover:bg-red-50 dark:hover:bg-red-950/40 rounded-md"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}

                  <label className="flex flex-col items-center justify-center border-2 border-dashed border-slate-200 dark:border-zinc-800 hover:border-blue-500 bg-slate-50/50 dark:bg-zinc-900/40 rounded-2xl p-4 cursor-pointer transition-colors text-center">
                    {imageUploading ? (
                      <Loader2 className="h-5 w-5 animate-spin text-blue-500" />
                    ) : (
                      <Upload className="h-5 w-5 text-blue-500 mb-1" />
                    )}
                    <span className="text-xs font-semibold text-slate-700 dark:text-zinc-300">
                      {imageUploading
                        ? "Uploading Image..."
                        : "Upload Property Image"}
                    </span>
                    <span className="text-[10px] text-slate-400 dark:text-zinc-500 mt-0.5">
                      PNG, JPG, WebP up to 10MB
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) handleFileUpload(file, "image");
                      }}
                      className="hidden"
                      disabled={imageUploading}
                    />
                  </label>
                </div>

                {/* Video Upload Area */}
                <div className="space-y-2">
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-zinc-400">
                    Walkthrough Videos (Supabase CDN)
                  </label>

                  {docForm.videoUrls && docForm.videoUrls.length > 0 && (
                    <div className="grid grid-cols-2 gap-2 mb-2">
                      {docForm.videoUrls.map((url, i) => (
                        <div
                          key={i}
                          className="flex items-center justify-between gap-1.5 bg-slate-50 dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl p-1.5"
                        >
                          <div className="h-10 w-14 rounded-lg bg-slate-200 dark:bg-zinc-800 flex items-center justify-center shrink-0">
                            <Video className="h-4 w-4 text-violet-500" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-[9px] text-slate-500 dark:text-zinc-400 truncate font-mono">
                              {mediaSizes[url]
                                ? `${mediaSizes[url]} KB`
                                : "..."}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              setDocForm((prev) => ({
                                ...prev,
                                videoUrls: prev.videoUrls.filter(
                                  (_, idx) => idx !== i,
                                ),
                              }));
                            }}
                            className="text-red-500 p-1 hover:bg-red-50 dark:hover:bg-red-950/40 rounded-md"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}

                  <label className="flex flex-col items-center justify-center border-2 border-dashed border-slate-200 dark:border-zinc-800 hover:border-violet-500 bg-slate-50/50 dark:bg-zinc-900/40 rounded-2xl p-4 cursor-pointer transition-colors text-center">
                    {videoUploading ? (
                      <Loader2 className="h-5 w-5 animate-spin text-violet-500" />
                    ) : (
                      <Upload className="h-5 w-5 text-violet-500 mb-1" />
                    )}
                    <span className="text-xs font-semibold text-slate-700 dark:text-zinc-300">
                      {videoUploading
                        ? "Uploading Video..."
                        : "Upload Walkthrough Video"}
                    </span>
                    <span className="text-[10px] text-slate-400 dark:text-zinc-500 mt-0.5">
                      MP4 up to 50MB
                    </span>
                    <input
                      type="file"
                      accept="video/*"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) handleFileUpload(file, "video");
                      }}
                      className="hidden"
                      disabled={videoUploading}
                    />
                  </label>
                </div>
              </div>

              <div className="flex justify-end gap-2.5 pt-4 border-t border-slate-100 dark:border-zinc-800">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 border border-slate-200 dark:border-zinc-800 hover:bg-slate-100 dark:hover:bg-zinc-800 rounded-xl text-xs font-semibold text-slate-600 dark:text-zinc-400 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-semibold disabled:opacity-50 transition-colors shadow-md shadow-blue-500/20"
                >
                  {saving ? "Indexing into Vector DB..." : "Save & Index FAQ"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
