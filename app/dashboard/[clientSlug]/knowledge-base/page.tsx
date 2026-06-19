// app/dashboard/[clientSlug]/knowledge-base/page.tsx
"use client";

import React, { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { Plus, Trash2, Edit2, Search, FileText } from "lucide-react";
import { supabase } from "@/lib/supabase";

interface KBDoc {
  id: string;
  title: string;
  content: string;
  fileUrl?: string | null;
  imageUrl?: string | null;
  videoUrl?: string | null;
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
    imageUrl: "",
    videoUrl: "",
  });
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const [imageUploading, setImageUploading] = useState(false);
  const [videoUploading, setVideoUploading] = useState(false);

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

      // Upload file to Supabase storage bucket "kb-media"
      const { error: uploadError } = await supabase.storage
        .from("kb-media")
        .upload(filePath, file, {
          cacheControl: "3600",
          upsert: true,
        });

      if (uploadError) {
        throw uploadError;
      }

      // Get public URL
      const { data: urlData } = supabase.storage
        .from("kb-media")
        .getPublicUrl(filePath);

      const publicUrl = urlData.publicUrl;

      setDocForm((prev) => ({
        ...prev,
        [isImage ? "imageUrl" : "videoUrl"]: publicUrl,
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
        setDocs(data.docs);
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
    setDocForm({
      title: doc.title,
      content: doc.content,
      imageUrl: doc.imageUrl || "",
      videoUrl: doc.videoUrl || "",
    });
    setShowModal(true);
  };

  const handleCreateClick = () => {
    setEditingId(null);
    setDocForm({ title: "", content: "", imageUrl: "", videoUrl: "" });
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
    } catch {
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
          <h1 className="text-xl font-bold tracking-tight text-white">
            AI Knowledge Base
          </h1>
          <p className="text-xs text-zinc-450 mt-1">
            Upload FAQs, project files, and pricing rules to train your WhatsApp
            assistant.
          </p>
        </div>
        <button
          onClick={handleCreateClick}
          className="px-3.5 py-1.5 bg-zinc-100 hover:bg-zinc-200 text-zinc-950 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors"
        >
          <Plus className="h-3.5 w-3.5" />
          Add FAQ Document
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-zinc-900/10 border border-zinc-900 rounded-xl p-4 flex items-center justify-between gap-4">
        <div className="relative w-full md:w-80">
          <input
            type="text"
            placeholder="Search documents..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-zinc-950 border border-zinc-900 rounded-lg py-2 pl-9 pr-4 text-xs focus:outline-none focus:border-zinc-550 text-white placeholder-zinc-600"
          />
          <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-zinc-550" />
        </div>
        <div className="text-xs text-zinc-500 font-medium">
          Total: <span className="text-white font-semibold">{docs.length}</span>{" "}
          documents
        </div>
      </div>

      {/* Main Grid list */}
      {loading ? (
        <div className="flex justify-center items-center py-20">
          <div className="animate-spin rounded-full h-6 w-6 border-t-2 border-b-2 border-zinc-500" />
        </div>
      ) : error ? (
        <div className="bg-red-955/20 border border-red-900/30 p-4 rounded-xl text-center text-xs text-red-400">
          {error}
        </div>
      ) : filteredDocs.length === 0 ? (
        <div className="text-center py-20 border border-dashed border-zinc-800 rounded-xl bg-zinc-950/20">
          <p className="text-zinc-500 text-xs">No knowledge documents found.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredDocs.map((doc) => (
            <div
              key={doc.id}
              className="bg-zinc-900/30 border border-zinc-900 rounded-xl p-5 flex flex-col justify-between hover:border-zinc-800 transition-colors"
            >
              <div>
                <div className="flex items-start justify-between gap-4 mb-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <FileText className="h-4 w-4 text-zinc-450 shrink-0" />
                    <h3 className="font-semibold text-xs text-white truncate">
                      {doc.title}
                    </h3>
                  </div>
                  <span className="text-[9px] text-zinc-500 font-mono">
                    {doc.fileSizeKB || 1} KB
                  </span>
                </div>
                <p className="text-xs text-zinc-400 line-clamp-4 leading-relaxed mb-4 font-sans">
                  {doc.content}
                </p>
                {(doc.imageUrl || doc.videoUrl) && (
                  <div className="flex gap-3 mb-4 items-center bg-zinc-950/45 p-2.5 rounded-lg border border-zinc-900/60">
                    {doc.imageUrl && (
                      <div className="relative h-12 w-20 rounded border border-zinc-800 overflow-hidden shrink-0 bg-zinc-950">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={doc.imageUrl}
                          alt="Property Thumbnail"
                          className="h-full w-full object-cover"
                        />
                      </div>
                    )}
                    <div className="flex flex-col gap-0.5 min-w-0">
                      {doc.imageUrl && (
                        <span
                          className="text-[9px] text-zinc-400 font-sans truncate max-w-[150px]"
                          title={doc.imageUrl}
                        >
                          🖼️ Image Attached
                        </span>
                      )}
                      {doc.videoUrl && (
                        <span
                          className="text-[9px] text-zinc-400 font-sans truncate max-w-[150px]"
                          title={doc.videoUrl}
                        >
                          🎥 Video Attached
                        </span>
                      )}
                    </div>
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-2 border-t border-zinc-900/80 pt-3.5 mt-auto">
                <button
                  onClick={() => handleEditClick(doc)}
                  className="px-2.5 py-1.5 rounded-lg border border-zinc-800 text-zinc-350 hover:text-white hover:bg-zinc-900 text-[10px] font-semibold flex items-center gap-1 transition-colors"
                  title="Edit document"
                >
                  <Edit2 className="h-3 w-3" />
                  Edit
                </button>
                <button
                  onClick={() => handleDelete(doc.id)}
                  className="px-2.5 py-1.5 rounded-lg border border-zinc-800 text-red-400 hover:text-red-300 hover:bg-zinc-900 text-[10px] font-semibold flex items-center gap-1 transition-colors"
                  title="Delete document"
                >
                  <Trash2 className="h-3 w-3" />
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Editor Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-zinc-950/80 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-zinc-900 border border-zinc-800 rounded-xl w-full max-w-lg overflow-hidden shadow-xl animate-in fade-in zoom-in-95 duration-200">
            <div className="px-6 py-4 border-b border-zinc-800 flex justify-between items-center bg-zinc-950">
              <h2 className="text-xs font-bold uppercase tracking-wider text-white">
                {editingId ? "Edit KB FAQ Document" : "Add FAQ Document"}
              </h2>
              <button
                onClick={() => setShowModal(false)}
                className="text-zinc-400 hover:text-white"
              >
                ✕
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              {saveError && (
                <div className="bg-red-955/20 border border-red-900/30 text-red-400 p-2.5 rounded-lg text-xs text-center font-medium">
                  {saveError}
                </div>
              )}
              <div>
                <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-400 mb-1">
                  Document Title / Category
                </label>
                <input
                  type="text"
                  required
                  value={docForm.title}
                  onChange={(e) =>
                    setDocForm({ ...docForm, title: e.target.value })
                  }
                  placeholder="e.g. Project Green Heights FAQ"
                  className="w-full bg-zinc-950 border border-zinc-850 rounded-lg p-2 text-xs focus:outline-none focus:border-zinc-550 text-white"
                />
              </div>
              <div>
                <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-400 mb-1">
                  FAQ Content (For AI Vector Embeddings)
                </label>
                <textarea
                  rows={8}
                  required
                  value={docForm.content}
                  onChange={(e) =>
                    setDocForm({ ...docForm, content: e.target.value })
                  }
                  placeholder="Paste rules, floor layouts, property pricing details..."
                  className="w-full bg-zinc-950 border border-zinc-850 rounded-lg p-3 text-xs focus:outline-none focus:border-zinc-550 text-white font-mono leading-relaxed"
                />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Image Upload Area */}
                <div>
                  <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-400 mb-1.5">
                    Property Image (Supabase Storage)
                  </label>
                  {docForm.imageUrl ? (
                    <div className="flex items-center gap-3 bg-zinc-950 border border-zinc-850 rounded-lg p-2.5">
                      <div className="relative h-12 w-20 rounded border border-zinc-800 overflow-hidden shrink-0 bg-zinc-900">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={docForm.imageUrl}
                          alt="Uploaded Preview"
                          className="h-full w-full object-cover"
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-[10px] text-green-400 font-semibold">✓ Uploaded successfully</p>
                        <button
                          type="button"
                          onClick={() => setDocForm((prev) => ({ ...prev, imageUrl: "" }))}
                          className="text-[10px] text-red-400 hover:text-red-300 font-medium mt-0.5 underline transition-colors"
                        >
                          Remove image
                        </button>
                      </div>
                    </div>
                  ) : (
                    <label className="flex flex-col items-center justify-center border border-dashed border-zinc-800 hover:border-zinc-700 bg-zinc-950 rounded-lg p-5 cursor-pointer transition-colors text-center">
                      <span className="text-[11px] font-semibold text-zinc-300">
                        {imageUploading ? "Uploading image..." : "Upload Property Image"}
                      </span>
                      <span className="text-[9px] text-zinc-500 mt-1">PNG, JPG, WebP up to 10MB</span>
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
                  )}
                </div>

                {/* Video Upload Area */}
                <div>
                  <label className="block text-[10px] font-semibold uppercase tracking-wider text-zinc-400 mb-1.5">
                    Property Walkthrough Video (Supabase Storage)
                  </label>
                  {docForm.videoUrl ? (
                    <div className="flex items-center gap-3 bg-zinc-950 border border-zinc-850 rounded-lg p-2.5">
                      <div className="h-12 w-20 rounded border border-zinc-800 bg-zinc-900 flex items-center justify-center shrink-0 text-lg">
                        🎥
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-[10px] text-green-400 font-semibold">✓ Video uploaded</p>
                        <button
                          type="button"
                          onClick={() => setDocForm((prev) => ({ ...prev, videoUrl: "" }))}
                          className="text-[10px] text-red-400 hover:text-red-300 font-medium mt-0.5 underline transition-colors"
                        >
                          Remove video
                        </button>
                      </div>
                    </div>
                  ) : (
                    <label className="flex flex-col items-center justify-center border border-dashed border-zinc-800 hover:border-zinc-700 bg-zinc-950 rounded-lg p-5 cursor-pointer transition-colors text-center">
                      <span className="text-[11px] font-semibold text-zinc-300">
                        {videoUploading ? "Uploading video..." : "Upload Walkthrough Video"}
                      </span>
                      <span className="text-[9px] text-zinc-550 mt-1">MP4 up to 50MB</span>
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
                  )}
                </div>
              </div>
              <div className="flex justify-end gap-2.5 pt-4 border-t border-zinc-800">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-3.5 py-2 border border-zinc-800 hover:bg-zinc-800 rounded-lg text-xs text-zinc-300 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-3.5 py-2 bg-zinc-100 hover:bg-zinc-200 text-zinc-950 rounded-lg text-xs font-semibold disabled:opacity-50 transition-colors"
                >
                  {saving ? "Indexing..." : "Save & Index"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
