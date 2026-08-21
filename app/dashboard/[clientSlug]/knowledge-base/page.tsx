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

  // Create / Edit modal state
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [imageUrls, setImageUrls] = useState<string[]>([]);
  const [videoUrls, setVideoUrls] = useState<string[]>([]);
  const [fileSizeKB, setFileSizeKB] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);

  // Storage Upload state
  const [imageUploading, setImageUploading] = useState(false);
  const [videoUploading, setVideoUploading] = useState(false);

  // Interactive Test Query state (RAG simulator)
  const [testQuery, setTestQuery] = useState("");
  const [matchedDoc, setMatchedDoc] = useState<KBDoc | null>(null);
  const [searchingRAG, setSearchingRAG] = useState(false);

  // Media preview lightbox state
  const [previewMediaUrl, setPreviewMediaUrl] = useState<string | null>(null);

  const fetchDocs = async () => {
    setLoading(true);
    setError(null);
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
        setDocs((prev) => prev.filter((d) => d.id !== id));
      } else {
        alert("Failed to delete document");
      }
    } catch {
      alert("Network error deleting document.");
    }
  };

  const handleOpenAdd = () => {
    setEditingId(null);
    setTitle("");
    setContent("");
    setImageUrls([]);
    setVideoUrls([]);
    setFileSizeKB(null);
    setModalError(null);
    setShowModal(true);
  };

  const handleOpenEdit = (doc: KBDoc) => {
    setEditingId(doc.id);
    setTitle(doc.title);
    setContent(doc.content);
    setImageUrls(doc.imageUrls || []);
    setVideoUrls(doc.videoUrls || []);
    setFileSizeKB(doc.fileSizeKB || null);
    setModalError(null);
    setShowModal(true);
  };

  const handleSaveDoc = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setModalError(null);

    const payload = {
      title,
      content,
      imageUrls,
      videoUrls,
      fileSizeKB,
    };

    try {
      const url = editingId
        ? `/api/clients/${clientSlug}/knowledge-base/${editingId}`
        : `/api/clients/${clientSlug}/knowledge-base`;
      const method = editingId ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (res.ok) {
        setShowModal(false);
        fetchDocs();
      } else {
        setModalError(data.error || "Failed to save document.");
      }
    } catch {
      setModalError("Network error. Failed to save knowledge doc.");
    } finally {
      setSaving(false);
    }
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setImageUploading(true);
    try {
      const ext = file.name.split(".").pop();
      const fileName = `${clientSlug}/images/${Date.now()}-${Math.random().toString(36).substring(2)}.${ext}`;

      const { error: uploadError } = await supabase.storage
        .from("kb-media")
        .upload(fileName, file, { cacheControl: "3600", upsert: true });

      if (uploadError) throw uploadError;

      const { data: publicUrlData } = supabase.storage
        .from("kb-media")
        .getPublicUrl(fileName);

      const sizeKB = Math.round(file.size / 1024);
      setImageUrls((prev) => [...prev, publicUrlData.publicUrl]);
      setFileSizeKB((prev) => (prev || 0) + sizeKB);
    } catch (err) {
      console.error("Upload error:", err);
      alert("Failed to upload image.");
    } finally {
      setImageUploading(false);
      e.target.value = "";
    }
  };

  const handleVideoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setVideoUploading(true);
    try {
      const ext = file.name.split(".").pop();
      const fileName = `${clientSlug}/videos/${Date.now()}-${Math.random().toString(36).substring(2)}.${ext}`;

      const { error: uploadError } = await supabase.storage
        .from("kb-media")
        .upload(fileName, file, { cacheControl: "3600", upsert: true });

      if (uploadError) throw uploadError;

      const { data: publicUrlData } = supabase.storage
        .from("kb-media")
        .getPublicUrl(fileName);

      const sizeKB = Math.round(file.size / 1024);
      setVideoUrls((prev) => [...prev, publicUrlData.publicUrl]);
      setFileSizeKB((prev) => (prev || 0) + sizeKB);
    } catch (err) {
      console.error("Upload error:", err);
      alert("Failed to upload video.");
    } finally {
      setVideoUploading(false);
      e.target.value = "";
    }
  };

  const handleRemoveImage = (urlToRemove: string) => {
    setImageUrls((prev) => prev.filter((u) => u !== urlToRemove));
  };

  const handleRemoveVideo = (urlToRemove: string) => {
    setVideoUrls((prev) => prev.filter((u) => u !== urlToRemove));
  };

  const handleSimulateRAG = (e: React.FormEvent) => {
    e.preventDefault();
    if (!testQuery.trim()) return;
    setSearchingRAG(true);

    const q = testQuery.toLowerCase().trim();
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
      setSearchingRAG(false);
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
      {/* Top Header Card */}
      <div className="bg-white border border-slate-200/90 rounded-2xl p-6 sm:p-7 shadow-xs flex flex-col md:flex-row justify-between items-start md:items-center gap-5">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
              AI Knowledge Base & FAQs
            </h1>
            <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-blue-50 text-blue-600 border border-blue-200">
              RAG Vectorized
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Train your autonomous WhatsApp agent with property specs, brochures, pricing rules, and walkthrough media.
          </p>
        </div>

        <button
          onClick={handleOpenAdd}
          className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-semibold flex items-center gap-2 shadow-sm shadow-blue-500/20 transition-all cursor-pointer shrink-0"
        >
          <Plus className="h-4 w-4" />
          <span>Add FAQ Document</span>
        </button>
      </div>

      {/* Stats Summary Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-4 rounded-xl bg-white border border-slate-200/90 shadow-xs flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-blue-50 text-blue-600 border border-blue-200 flex items-center justify-center">
            <BookOpen className="h-5 w-5" />
          </div>
          <div>
            <div className="text-xl font-extrabold text-slate-900">
              {docs.length}
            </div>
            <div className="text-[11px] text-slate-500 font-medium">
              Active FAQ Knowledge Docs
            </div>
          </div>
        </div>

        <div className="p-4 rounded-xl bg-white border border-slate-200/90 shadow-xs flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-indigo-50 text-indigo-600 border border-indigo-200 flex items-center justify-center">
            <ImageIcon className="h-5 w-5" />
          </div>
          <div>
            <div className="text-xl font-extrabold text-slate-900">
              {totalImages}
            </div>
            <div className="text-[11px] text-slate-500 font-medium">
              Attached Property Images
            </div>
          </div>
        </div>

        <div className="p-4 rounded-xl bg-white border border-slate-200/90 shadow-xs flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-violet-50 text-violet-600 border border-violet-200 flex items-center justify-center">
            <Video className="h-5 w-5" />
          </div>
          <div>
            <div className="text-xl font-extrabold text-slate-900">
              {totalVideos}
            </div>
            <div className="text-[11px] text-slate-500 font-medium">
              Walkthrough Video Assets
            </div>
          </div>
        </div>
      </div>

      {/* Interactive RAG Simulator Sandbox */}
      <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Bot className="h-4 w-4 text-blue-600" />
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900">
              RAG Knowledge Search Simulator
            </h3>
          </div>
          <span className="text-[10px] text-slate-400 font-mono">
            Test how AI matches buyer questions
          </span>
        </div>

        <form onSubmit={handleSimulateRAG} className="flex gap-2">
          <input
            type="text"
            placeholder="Ask test question (e.g. What is the price of 3 BHK in Whitefield?)..."
            value={testQuery}
            onChange={(e) => setTestQuery(e.target.value)}
            className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-4 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:border-blue-500 shadow-2xs"
          />
          <button
            type="submit"
            disabled={searchingRAG || !testQuery.trim()}
            className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-50 transition-colors"
          >
            {searchingRAG ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Zap className="h-3.5 w-3.5 text-blue-400" />
            )}
            <span>Test Match</span>
          </button>
        </form>

        {testQuery && (
          <div className="pt-2 border-t border-slate-100">
            {matchedDoc ? (
              <div className="p-3 rounded-xl bg-blue-50 border border-blue-200 text-xs space-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-blue-950 flex items-center gap-1.5">
                    <CheckCircle2 className="h-3.5 w-3.5 text-blue-600" />
                    Matched Document: {matchedDoc.title}
                  </span>
                  <span className="text-[10px] text-blue-600 font-mono">
                    High Relevance Match
                  </span>
                </div>
                <p className="text-blue-900 line-clamp-2">
                  {matchedDoc.content}
                </p>
                {matchedDoc.imageUrls?.length > 0 && (
                  <span className="text-[10px] text-blue-700 font-semibold block pt-1">
                    Includes {matchedDoc.imageUrls.length} auto-dispatchable media attachment(s)
                  </span>
                )}
              </div>
            ) : (
              <div className="flex items-center gap-1.5 text-amber-700 font-medium text-[11px] bg-amber-50 p-2.5 rounded-xl border border-amber-200">
                <AlertCircle className="h-3.5 w-3.5 text-amber-600 shrink-0" />
                <span>
                  No direct knowledge match found. The AI will use fallback system instructions or request agent assistance.
                </span>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Search Bar & Document Count */}
      <div className="flex flex-col sm:flex-row gap-4 items-center justify-between">
        <div className="relative w-full sm:w-80">
          <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
          <input
            type="text"
            placeholder="Search FAQs by title or content..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-8 pr-8 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-500 shadow-2xs"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch("")}
              className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-600"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
        <div className="text-xs text-slate-500 font-medium">
          Showing{" "}
          <span className="font-bold text-slate-900">
            {filteredDocs.length}
          </span>{" "}
          of {docs.length} documents
        </div>
      </div>

      {/* Documents Grid */}
      {loading ? (
        <div className="flex flex-col justify-center items-center py-28 space-y-3 bg-white rounded-2xl border border-slate-200/90">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-slate-300 border-t-blue-500" />
          <span className="text-xs text-slate-500">
            Loading AI Knowledge Base...
          </span>
        </div>
      ) : error ? (
        <div className="bg-red-50 border border-red-200 p-4 rounded-2xl text-center text-xs text-red-600">
          {error}
        </div>
      ) : filteredDocs.length === 0 ? (
        <div className="text-center py-24 bg-white rounded-2xl border border-slate-200/90 space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-slate-100 flex items-center justify-center mx-auto text-slate-400">
            <BookOpen className="h-6 w-6" />
          </div>
          <h3 className="text-sm font-bold text-slate-900">
            No FAQ Documents Found
          </h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            Click &quot;Add FAQ Document&quot; above to add project descriptions, pricing sheets, or floorplans.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {filteredDocs.map((doc) => (
            <div
              key={doc.id}
              className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs hover:shadow-md transition-all flex flex-col justify-between"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 border border-blue-200 flex items-center justify-center shrink-0">
                      <FileText className="h-4 w-4" />
                    </div>
                    <h3 className="font-bold text-xs text-slate-900 truncate">
                      {doc.title}
                    </h3>
                  </div>

                  {doc.fileSizeKB && (
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-100 text-slate-600 border border-slate-200 shrink-0">
                      {doc.fileSizeKB} KB
                    </span>
                  )}
                </div>

                <p className="text-xs text-slate-600 leading-relaxed line-clamp-4 whitespace-pre-wrap">
                  {doc.content}
                </p>

                {/* Media preview chips */}
                {((doc.imageUrls && doc.imageUrls.length > 0) ||
                  (doc.videoUrls && doc.videoUrls.length > 0)) && (
                  <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
                    {/* Images gallery */}
                    {doc.imageUrls && doc.imageUrls.length > 0 && (
                      <div>
                        <div className="flex items-center gap-2 overflow-x-auto pb-1">
                          {doc.imageUrls.map((url, i) => (
                            <div
                              key={i}
                              className="relative group shrink-0 w-16 h-12 rounded-lg overflow-hidden border border-slate-200 cursor-pointer"
                              onClick={() => setPreviewMediaUrl(url)}
                            >
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img
                                src={url}
                                alt={`Media ${i}`}
                                className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                              />
                              <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                                <Eye className="h-3 w-3 text-white" />
                              </div>
                            </div>
                          ))}
                        </div>
                        <span className="text-[10px] text-slate-500 font-medium mt-1 flex items-center gap-1">
                          <ImageIcon className="h-3 w-3 text-slate-400" />
                          {doc.imageUrls.length} Images attached
                        </span>
                      </div>
                    )}

                    {/* Videos badge */}
                    {doc.videoUrls && doc.videoUrls.length > 0 && (
                      <div className="flex items-center gap-1.5 text-[10px] text-violet-700 font-semibold bg-violet-50 px-2 py-1 rounded-lg border border-violet-200">
                        <Video className="h-3 w-3 text-violet-600" />
                        <span>{doc.videoUrls.length} Walkthrough Video(s) attached</span>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Action Buttons */}
              <div className="pt-4 border-t border-slate-100 mt-4 flex items-center justify-between text-xs">
                <span className="text-[10px] text-slate-400">
                  Updated {new Date(doc.createdAt).toLocaleDateString()}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleOpenEdit(doc)}
                    className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-50 text-xs font-semibold flex items-center gap-1 transition-colors cursor-pointer"
                  >
                    <Edit2 className="h-3.5 w-3.5" />
                    <span>Edit</span>
                  </button>
                  <button
                    onClick={() => handleDelete(doc.id)}
                    className="p-1.5 rounded-lg border border-slate-200 text-slate-400 hover:text-red-600 hover:bg-red-50 text-xs font-semibold flex items-center gap-1 transition-colors cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Delete</span>
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ------------------- MODAL: ADD / EDIT FAQ ------------------- */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-2xl w-full p-6 shadow-xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center border-b border-slate-100 pb-3">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-900 flex items-center gap-2">
                <BookOpen className="h-4 w-4 text-blue-600" />
                {editingId
                  ? "Edit KB FAQ Document"
                  : "Add FAQ Knowledge Document"}
              </h2>
              <button
                onClick={() => setShowModal(false)}
                className="p-1 text-slate-400 hover:text-slate-600"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {modalError && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs">
                {modalError}
              </div>
            )}

            <form onSubmit={handleSaveDoc} className="space-y-4">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  FAQ Title / Property Topic *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Prestige High Fields - Pricing, Floorplans & Amenities"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-blue-500 font-semibold"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Knowledge Body & Details *
                </label>
                <textarea
                  required
                  rows={6}
                  placeholder="Enter detailed facts, prices, floor plans, location benefits, possession dates, or payment plans. This content will be vectorized for AI retrieval."
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-blue-500 font-mono leading-relaxed resize-none"
                />
              </div>

              {/* Upload Media Section */}
              <div className="space-y-3 pt-2 border-t border-slate-100">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    Attached Media Assets
                  </span>
                  <span className="text-[10px] text-slate-400">
                    Dispatched automatically when buyers ask for photos/videos
                  </span>
                </div>

                {/* Upload Buttons */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {/* Image Upload Box */}
                  <div className="border border-dashed border-slate-300 rounded-xl p-4 text-center hover:border-blue-500 transition-colors bg-slate-50/50">
                    <input
                      type="file"
                      id="img-upload"
                      accept="image/*"
                      onChange={handleImageUpload}
                      disabled={imageUploading}
                      className="hidden"
                    />
                    <label
                      htmlFor="img-upload"
                      className="cursor-pointer flex flex-col items-center justify-center"
                    >
                      {imageUploading ? (
                        <Loader2 className="h-5 w-5 animate-spin text-blue-600 mb-1" />
                      ) : (
                        <Upload className="h-5 w-5 text-blue-600 mb-1" />
                      )}
                      <span className="text-xs font-semibold text-slate-700">
                        {imageUploading
                          ? "Uploading Image..."
                          : "Upload Property Image"}
                      </span>
                      <span className="text-[10px] text-slate-400 mt-0.5">
                        PNG, JPG, WebP up to 10MB
                      </span>
                    </label>
                  </div>

                  {/* Video Upload Box */}
                  <div className="border border-dashed border-slate-300 rounded-xl p-4 text-center hover:border-violet-500 transition-colors bg-slate-50/50">
                    <input
                      type="file"
                      id="vid-upload"
                      accept="video/*"
                      onChange={handleVideoUpload}
                      disabled={videoUploading}
                      className="hidden"
                    />
                    <label
                      htmlFor="vid-upload"
                      className="cursor-pointer flex flex-col items-center justify-center"
                    >
                      {videoUploading ? (
                        <Loader2 className="h-5 w-5 animate-spin text-violet-600 mb-1" />
                      ) : (
                        <Upload className="h-5 w-5 text-violet-600 mb-1" />
                      )}
                      <span className="text-xs font-semibold text-slate-700">
                        {videoUploading
                          ? "Uploading Video..."
                          : "Upload Walkthrough Video"}
                      </span>
                      <span className="text-[10px] text-slate-400 mt-0.5">
                        MP4 up to 50MB
                      </span>
                    </label>
                  </div>
                </div>

                {/* Image Previews list */}
                {imageUrls.length > 0 && (
                  <div className="space-y-1.5">
                    <p className="text-[10px] font-bold text-slate-700">
                      Uploaded Images ({imageUrls.length}):
                    </p>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {imageUrls.map((url, i) => (
                        <div
                          key={i}
                          className="relative group rounded-xl overflow-hidden border border-slate-200 h-20 bg-slate-100"
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={url}
                            alt={`Upload ${i}`}
                            className="w-full h-full object-cover"
                          />
                          <button
                            type="button"
                            onClick={() => handleRemoveImage(url)}
                            className="absolute top-1 right-1 p-1 bg-red-600 text-white rounded-lg opacity-0 group-hover:opacity-100 transition-opacity"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Video Previews list */}
                {videoUrls.length > 0 && (
                  <div className="space-y-1.5">
                    <p className="text-[10px] font-bold text-slate-700">
                      Uploaded Videos ({videoUrls.length}):
                    </p>
                    <div className="space-y-1">
                      {videoUrls.map((url, i) => (
                        <div
                          key={i}
                          className="flex items-center justify-between p-2 rounded-xl bg-slate-50 border border-slate-200 text-xs"
                        >
                          <div className="flex items-center gap-2 truncate min-w-0">
                            <Video className="h-4 w-4 text-violet-600 shrink-0" />
                            <span className="truncate text-slate-700 font-mono text-[11px]">
                              {url}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleRemoveVideo(url)}
                            className="p-1 text-slate-400 hover:text-red-600"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div className="pt-3 border-t border-slate-100 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 border border-slate-200 hover:bg-slate-100 rounded-xl text-xs font-semibold text-slate-600 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving || imageUploading || videoUploading}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-semibold disabled:opacity-50 transition-colors shadow-sm shadow-blue-500/20"
                >
                  {saving ? "Saving Document..." : "Save Knowledge Doc"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ------------------- LIGHTBOX MEDIA PREVIEW ------------------- */}
      {previewMediaUrl && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4"
          onClick={() => setPreviewMediaUrl(null)}
        >
          <div className="relative max-w-4xl max-h-[85vh] overflow-hidden rounded-2xl">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={previewMediaUrl}
              alt="Full Preview"
              className="max-h-[80vh] w-auto rounded-xl shadow-2xl"
            />
            <button
              onClick={() => setPreviewMediaUrl(null)}
              className="absolute top-3 right-3 p-2 bg-black/60 hover:bg-black text-white rounded-full transition-colors"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
