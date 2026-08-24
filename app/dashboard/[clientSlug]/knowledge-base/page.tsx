// app/dashboard/[clientSlug]/knowledge-base/page.tsx
"use client";

import React, { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import {
  Plus,
  Trash2,
  Edit2,
  Search,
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
  Play,
  QrCode,
  Copy,
  Download,
  Building2,
  MapPin,
  Bed,
  Maximize,
  ShieldCheck,
} from "lucide-react";
import { KnowledgeBaseSkeleton } from "@/components/Skeleton";
import { supabase } from "@/lib/supabase";

interface KBDoc {
  id: string;
  propertyCode?: string | null;
  title: string;
  content: string;
  propertyType?: string | null;
  location?: string | null;
  city?: string | null;
  bhk?: number[];
  carpetAreaSqFt?: number | null;
  reraId?: string | null;
  priceDisplay?: string | null;
  priceMin?: number | null;
  priceMax?: number | null;
  status?: string | null;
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
  const [clientPhone, setClientPhone] = useState("+91 98765 43210");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");

  // Create / Edit modal state
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [propertyCode, setPropertyCode] = useState("");
  const [content, setContent] = useState("");
  const [propertyType, setPropertyType] = useState("APARTMENT");
  const [location, setLocation] = useState("");
  const [city, setCity] = useState("Kolkata");
  const [bhk, setBhk] = useState<number[]>([2, 3]);
  const [carpetAreaSqFt, setCarpetAreaSqFt] = useState<string>("");
  const [reraId, setReraId] = useState("");
  const [priceDisplay, setPriceDisplay] = useState("");
  const [status, setStatus] = useState("UNDER_CONSTRUCTION");
  const [imageUrls, setImageUrls] = useState<string[]>([]);
  const [videoUrls, setVideoUrls] = useState<string[]>([]);
  const [fileSizeKB, setFileSizeKB] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);

  // Campaign & QR Share Modal State
  const [shareDoc, setShareDoc] = useState<KBDoc | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Storage Upload state
  const [imageUploadingCount, setImageUploadingCount] = useState(0);
  const [videoUploadingCount, setVideoUploadingCount] = useState(0);
  const [isDraggingImage, setIsDraggingImage] = useState(false);
  const [isDraggingVideo, setIsDraggingVideo] = useState(false);

  // Interactive Test Query state (RAG simulator)
  const [testQuery, setTestQuery] = useState("");
  const [matchedDoc, setMatchedDoc] = useState<KBDoc | null>(null);
  const [searchingRAG, setSearchingRAG] = useState(false);

  // Media preview lightbox state (supports both images and videos)
  const [previewMedia, setPreviewMedia] = useState<{
    type: "image" | "video";
    url: string;
  } | null>(null);

  const fetchDocs = async () => {
    setLoading(true);
    setError(null);
    try {
      const [kbRes, settingsRes] = await Promise.all([
        fetch(`/api/clients/${clientSlug}/knowledge-base`),
        fetch(`/api/clients/${clientSlug}/settings`),
      ]);

      const kbData = await kbRes.json();
      if (kbRes.ok) {
        setDocs(kbData.docs || []);
      } else {
        setError(kbData.error || "Failed to fetch documents");
      }

      const settingsData = await settingsRes.json();
      if (settingsRes.ok && settingsData.client?.whatsAppConfig?.displayPhone) {
        setClientPhone(settingsData.client.whatsAppConfig.displayPhone);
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
        "Are you sure you want to delete this property document? This will remove it from vector search immediately.",
      )
    ) {
      return;
    }

    const prevDocs = docs;

    // Optimistically remove
    setDocs((prev) => prev.filter((d) => d.id !== id));

    try {
      const res = await fetch(
        `/api/clients/${clientSlug}/knowledge-base/${id}`,
        {
          method: "DELETE",
        },
      );
      if (!res.ok) {
        setDocs(prevDocs);
        const data = await res.json().catch(() => null);
        alert(data?.error || "Failed to delete document. Restoring.");
      }
    } catch {
      setDocs(prevDocs);
      alert("Network error deleting document. Restoring.");
    }
  };

  const handleOpenAdd = () => {
    setEditingId(null);
    setTitle("");
    setPropertyCode(`PROP-${Math.floor(100 + Math.random() * 900)}`);
    setContent("");
    setPropertyType("APARTMENT");
    setLocation("New Town, Kolkata");
    setCity("Kolkata");
    setBhk([2, 3]);
    setCarpetAreaSqFt("");
    setReraId("WBRERA/P/KOL/");
    setPriceDisplay("₹75 Lakhs - ₹1.4 Cr");
    setStatus("UNDER_CONSTRUCTION");
    setImageUrls([]);
    setVideoUrls([]);
    setFileSizeKB(null);
    setModalError(null);
    setShowModal(true);
  };

  const handleOpenEdit = (doc: KBDoc) => {
    setEditingId(doc.id);
    setTitle(doc.title);
    setPropertyCode(doc.propertyCode || "");
    setContent(doc.content);
    setPropertyType(doc.propertyType || "APARTMENT");
    setLocation(doc.location || "");
    setCity(doc.city || "Kolkata");
    setBhk(doc.bhk || [2, 3]);
    setCarpetAreaSqFt(doc.carpetAreaSqFt ? String(doc.carpetAreaSqFt) : "");
    setReraId(doc.reraId || "");
    setPriceDisplay(doc.priceDisplay || "");
    setStatus(doc.status || "UNDER_CONSTRUCTION");
    setImageUrls(doc.imageUrls || []);
    setVideoUrls(doc.videoUrls || []);
    setFileSizeKB(doc.fileSizeKB || null);
    setModalError(null);
    setShowModal(true);
  };

  const handleSaveDoc = async (e: React.FormEvent) => {
    e.preventDefault();
    const prevDocs = docs;

    const payload = {
      title,
      propertyCode: propertyCode.trim() || null,
      content,
      propertyType,
      location,
      city,
      bhk,
      carpetAreaSqFt: carpetAreaSqFt ? Number(carpetAreaSqFt) : null,
      reraId: reraId.trim() || null,
      priceDisplay: priceDisplay.trim() || null,
      status,
      imageUrls,
      videoUrls,
      fileSizeKB,
    };

    const isEdit = Boolean(editingId);
    const targetId = editingId;
    const optimisticId = `opt-kb-${Date.now()}`;

    if (isEdit && targetId) {
      // Optimistically update in place
      setDocs((prev) =>
        prev.map((d) => (d.id === targetId ? { ...d, ...payload } : d)),
      );
    } else {
      // Optimistically prepend new doc
      const optimisticDoc: KBDoc = {
        id: optimisticId,
        ...payload,
        createdAt: new Date().toISOString(),
      };
      setDocs((prev) => [optimisticDoc, ...prev]);
    }

    // Close modal immediately for instant responsiveness
    setShowModal(false);
    setSaving(true);
    setModalError(null);

    try {
      const url = isEdit
        ? `/api/clients/${clientSlug}/knowledge-base/${targetId}`
        : `/api/clients/${clientSlug}/knowledge-base`;
      const method = isEdit ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json().catch(() => null);

      if (res.ok) {
        if (!isEdit && data?.doc?.id) {
          // Reconcile optimistic ID
          setDocs((prev) =>
            prev.map((d) =>
              d.id === optimisticId ? { ...d, ...data.doc } : d,
            ),
          );
        }
      } else {
        // Rollback
        setDocs(prevDocs);
        alert(data?.error || "Failed to save knowledge document. Reverting.");
      }
    } catch {
      setDocs(prevDocs);
      alert("Network error saving knowledge doc. Reverting.");
    } finally {
      setSaving(false);
    }
  };

  // Multi-upload handler for Images
  const processImageFiles = async (files: FileList | File[]) => {
    const fileArray = Array.from(files).filter(
      (f) =>
        f.type.startsWith("image/") ||
        /\.(jpg|jpeg|png|webp|gif|svg|avif)$/i.test(f.name),
    );

    if (fileArray.length === 0) return;

    setImageUploadingCount((prev) => prev + fileArray.length);

    try {
      const uploadPromises = fileArray.map(async (file) => {
        const ext = file.name.split(".").pop() || "png";
        const fileName = `${clientSlug}/images/${Date.now()}-${Math.random().toString(36).substring(2, 9)}.${ext}`;

        const { error: uploadError } = await supabase.storage
          .from("kb-media")
          .upload(fileName, file, { cacheControl: "3600", upsert: true });

        if (uploadError) throw uploadError;

        const { data: publicUrlData } = supabase.storage
          .from("kb-media")
          .getPublicUrl(fileName);

        const sizeKB = Math.round(file.size / 1024);
        return { url: publicUrlData.publicUrl, sizeKB };
      });

      const results = await Promise.allSettled(uploadPromises);
      const successfulUploads: Array<{ url: string; sizeKB: number }> = [];
      let failureCount = 0;

      results.forEach((res) => {
        if (res.status === "fulfilled") {
          successfulUploads.push(res.value);
        } else {
          console.error("Single image upload failed:", res.reason);
          failureCount++;
        }
      });

      if (successfulUploads.length > 0) {
        const newUrls = successfulUploads.map((u) => u.url);
        const addedSizeKB = successfulUploads.reduce(
          (sum, u) => sum + u.sizeKB,
          0,
        );

        setImageUrls((prev) => [...prev, ...newUrls]);
        setFileSizeKB((prev) => (prev || 0) + addedSizeKB);
      }

      if (failureCount > 0) {
        alert(
          `${failureCount} image(s) failed to upload. ${successfulUploads.length} uploaded successfully.`,
        );
      }
    } catch (err) {
      console.error("Batch image upload error:", err);
      alert("Failed to upload selected images.");
    } finally {
      setImageUploadingCount(0);
    }
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      await processImageFiles(e.target.files);
      e.target.value = "";
    }
  };

  // Multi-upload handler for Videos
  const processVideoFiles = async (files: FileList | File[]) => {
    const fileArray = Array.from(files).filter(
      (f) =>
        f.type.startsWith("video/") ||
        /\.(mp4|mov|webm|mkv|avi|m4v)$/i.test(f.name),
    );

    if (fileArray.length === 0) return;

    setVideoUploadingCount((prev) => prev + fileArray.length);

    try {
      const uploadPromises = fileArray.map(async (file) => {
        const ext = file.name.split(".").pop() || "mp4";
        const fileName = `${clientSlug}/videos/${Date.now()}-${Math.random().toString(36).substring(2, 9)}.${ext}`;

        const { error: uploadError } = await supabase.storage
          .from("kb-media")
          .upload(fileName, file, { cacheControl: "3600", upsert: true });

        if (uploadError) throw uploadError;

        const { data: publicUrlData } = supabase.storage
          .from("kb-media")
          .getPublicUrl(fileName);

        const sizeKB = Math.round(file.size / 1024);
        return { url: publicUrlData.publicUrl, sizeKB };
      });

      const results = await Promise.allSettled(uploadPromises);
      const successfulUploads: Array<{ url: string; sizeKB: number }> = [];
      let failureCount = 0;

      results.forEach((res) => {
        if (res.status === "fulfilled") {
          successfulUploads.push(res.value);
        } else {
          console.error("Single video upload failed:", res.reason);
          failureCount++;
        }
      });

      if (successfulUploads.length > 0) {
        const newUrls = successfulUploads.map((u) => u.url);
        const addedSizeKB = successfulUploads.reduce(
          (sum, u) => sum + u.sizeKB,
          0,
        );

        setVideoUrls((prev) => [...prev, ...newUrls]);
        setFileSizeKB((prev) => (prev || 0) + addedSizeKB);
      }

      if (failureCount > 0) {
        alert(
          `${failureCount} video(s) failed to upload. ${successfulUploads.length} uploaded successfully.`,
        );
      }
    } catch (err) {
      console.error("Batch video upload error:", err);
      alert("Failed to upload selected videos.");
    } finally {
      setVideoUploadingCount(0);
    }
  };

  const handleVideoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      await processVideoFiles(e.target.files);
      e.target.value = "";
    }
  };

  const handleRemoveImage = (urlToRemove: string) => {
    setImageUrls((prev) => prev.filter((u) => u !== urlToRemove));
  };

  const handleRemoveVideo = (urlToRemove: string) => {
    setVideoUrls((prev) => prev.filter((u) => u !== urlToRemove));
  };

  const handleClearAllImages = () => {
    setImageUrls([]);
  };

  const handleClearAllVideos = () => {
    setVideoUrls([]);
  };

  const handleCopyLink = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2500);
  };

  const handleSimulateRAG = (e: React.FormEvent) => {
    e.preventDefault();
    if (!testQuery.trim()) return;
    setSearchingRAG(true);

    const q = testQuery.toLowerCase().trim();
    const match = docs.find(
      (d) =>
        (d.propertyCode && d.propertyCode.toLowerCase().includes(q)) ||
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
      (doc.propertyCode &&
        doc.propertyCode.toLowerCase().includes(search.toLowerCase())) ||
      doc.title.toLowerCase().includes(search.toLowerCase()) ||
      doc.content.toLowerCase().includes(search.toLowerCase()) ||
      (doc.location &&
        doc.location.toLowerCase().includes(search.toLowerCase())),
  );

  const totalImages = docs.reduce(
    (acc, d) => acc + (d.imageUrls?.length || 0),
    0,
  );
  const totalVideos = docs.reduce(
    (acc, d) => acc + (d.videoUrls?.length || 0),
    0,
  );

  const cleanPhone = clientPhone.replace(/[^0-9]/g, "");

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Top Header Card */}
      <div className="bg-white border border-slate-200/90 rounded-2xl p-6 sm:p-7 shadow-xs flex flex-col md:flex-row justify-between items-start md:items-center gap-5">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
              Property Inventory & AI Knowledge Base
            </h1>
            <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-600 border border-blue-200">
              RAG Vectorized
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Manage property listings, auto-generate Click-to-WhatsApp Facebook
            ad links, and train your AI sales bot.
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            onClick={handleOpenAdd}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-semibold flex items-center gap-2 shadow-sm shadow-blue-500/20 transition-all cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>Add Property Listing</span>
          </button>
        </div>
      </div>

      {/* Stats Summary Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-4 rounded-xl bg-white border border-slate-200/90 shadow-xs flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-blue-50 text-blue-600 border border-blue-200 flex items-center justify-center">
            <Building2 className="h-5 w-5" />
          </div>
          <div>
            <div className="text-xl font-extrabold text-slate-900">
              {docs.length}
            </div>
            <div className="text-[11px] text-slate-500 font-medium">
              Active Property Listings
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
              Attached High-Res Photos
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
              Virtual Walkthrough Videos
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
              RAG Knowledge & Property Match Simulator
            </h3>
          </div>
          <span className="text-[10px] text-slate-400 font-mono">
            Test how AI matches buyer queries or Property Ref codes
          </span>
        </div>

        <form onSubmit={handleSimulateRAG} className="flex gap-2">
          <input
            type="text"
            placeholder="Ask test query or enter code (e.g. PROP-101 or 3 BHK near New Town)..."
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
                    Matched: {matchedDoc.title}{" "}
                    {matchedDoc.propertyCode
                      ? `(${matchedDoc.propertyCode})`
                      : ""}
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
                    Includes {matchedDoc.imageUrls.length} auto-dispatchable
                    image attachment(s)
                  </span>
                )}
              </div>
            ) : (
              <div className="flex items-center gap-1.5 text-amber-700 font-medium text-[11px] bg-amber-50 p-2.5 rounded-xl border border-amber-200">
                <AlertCircle className="h-3.5 w-3.5 text-amber-600 shrink-0" />
                <span>
                  No direct knowledge match found. The AI will use broad catalog
                  discovery mode.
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
            placeholder="Search by code, project, or location..."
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
          of {docs.length} properties
        </div>
      </div>

      {/* Documents Grid */}
      {loading ? (
        <KnowledgeBaseSkeleton count={6} />
      ) : error ? (
        <div className="bg-red-50 border border-red-200 p-4 rounded-2xl text-center text-xs text-red-600">
          {error}
        </div>
      ) : filteredDocs.length === 0 ? (
        <div className="text-center py-24 bg-white rounded-2xl border border-slate-200/90 space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-slate-100 flex items-center justify-center mx-auto text-slate-400">
            <Building2 className="h-6 w-6" />
          </div>
          <h3 className="text-sm font-bold text-slate-900">
            No Properties Found
          </h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            Click &quot;Add Property Listing&quot; to publish your first
            property and generate WhatsApp marketing links.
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
                {/* Header with Title and Property Code */}
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      {doc.propertyCode && (
                        <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200">
                          {doc.propertyCode}
                        </span>
                      )}
                      {doc.status && (
                        <span className="text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 border border-slate-200">
                          {doc.status.replace(/_/g, " ")}
                        </span>
                      )}
                      {doc.reraId && (
                        <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-purple-50 text-purple-700 border border-purple-200 flex items-center gap-0.5">
                          <ShieldCheck className="h-2.5 w-2.5" />
                          {doc.reraId}
                        </span>
                      )}
                    </div>
                    <h3 className="font-bold text-sm text-slate-900 truncate">
                      {doc.title}
                    </h3>
                  </div>

                  {doc.priceDisplay && (
                    <span className="text-xs font-extrabold text-emerald-600 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-xl shrink-0">
                      {doc.priceDisplay}
                    </span>
                  )}
                </div>

                {/* Property Specs Pill Bar */}
                <div className="flex items-center gap-3 text-[11px] text-slate-600 bg-slate-50 border border-slate-200/80 p-2 rounded-xl">
                  {(doc.location || doc.city) && (
                    <div className="flex items-center gap-1 truncate">
                      <MapPin className="h-3.5 w-3.5 text-rose-500 shrink-0" />
                      <span className="truncate">
                        {[doc.location, doc.city].filter(Boolean).join(", ")}
                      </span>
                    </div>
                  )}
                  {doc.bhk && doc.bhk.length > 0 && (
                    <div className="flex items-center gap-1 shrink-0">
                      <Bed className="h-3.5 w-3.5 text-blue-500 shrink-0" />
                      <span>{doc.bhk.join(", ")} BHK</span>
                    </div>
                  )}
                  {doc.carpetAreaSqFt && (
                    <div className="flex items-center gap-1 shrink-0">
                      <Maximize className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
                      <span>{doc.carpetAreaSqFt} sq.ft</span>
                    </div>
                  )}
                </div>

                <p className="text-xs text-slate-600 leading-relaxed line-clamp-3 whitespace-pre-wrap">
                  {doc.content}
                </p>

                {/* Media preview chips */}
                {((doc.imageUrls && doc.imageUrls.length > 0) ||
                  (doc.videoUrls && doc.videoUrls.length > 0)) && (
                  <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-2.5">
                    {/* Images gallery */}
                    {doc.imageUrls && doc.imageUrls.length > 0 && (
                      <div>
                        <div className="flex items-center gap-2 overflow-x-auto pb-1">
                          {doc.imageUrls.map((url, i) => (
                            <div
                              key={i}
                              className="relative group shrink-0 w-16 h-12 rounded-lg overflow-hidden border border-slate-200 cursor-pointer bg-slate-100"
                              onClick={() =>
                                setPreviewMedia({ type: "image", url })
                              }
                            >
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img
                                src={url}
                                alt={`Media ${i}`}
                                className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                              />
                              <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                                <Eye className="h-3.5 w-3.5 text-white" />
                              </div>
                            </div>
                          ))}
                        </div>
                        <span className="text-[10px] text-slate-500 font-medium mt-1 flex items-center gap-1">
                          <ImageIcon className="h-3 w-3 text-slate-400" />
                          {doc.imageUrls.length} Photo
                          {doc.imageUrls.length > 1 ? "s" : ""} attached
                        </span>
                      </div>
                    )}

                    {/* Videos list / gallery */}
                    {doc.videoUrls && doc.videoUrls.length > 0 && (
                      <div className="space-y-1.5">
                        <div className="flex items-center flex-wrap gap-1.5">
                          {doc.videoUrls.map((url, i) => (
                            <button
                              key={i}
                              type="button"
                              onClick={() =>
                                setPreviewMedia({ type: "video", url })
                              }
                              className="flex items-center gap-1.5 text-[10px] text-violet-700 font-semibold bg-violet-50 hover:bg-violet-100 px-2 py-1 rounded-lg border border-violet-200 transition-colors cursor-pointer"
                            >
                              <Play className="h-2.5 w-2.5 fill-violet-600 text-violet-600" />
                              <span>Video {i + 1}</span>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Action Buttons */}
              <div className="pt-4 border-t border-slate-100 mt-4 flex items-center justify-between text-xs">
                <button
                  onClick={() => setShareDoc(doc)}
                  className="px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <QrCode className="h-3.5 w-3.5 text-emerald-600" />
                  <span>Ad & QR Links</span>
                </button>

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
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ------------------- MODAL: CAMPAIGN & QR SHARE ------------------- */}
      {shareDoc && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-3xl max-w-xl w-full p-6 shadow-2xl space-y-5 animate-in fade-in zoom-in-95 duration-150 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center border-b border-slate-100 pb-3">
              <div>
                <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <QrCode className="h-4 w-4 text-emerald-600" />
                  <span>Ad Campaign Links & QR Generator</span>
                </h2>
                <p className="text-[11px] text-slate-500">
                  {shareDoc.title} ({shareDoc.propertyCode || shareDoc.id})
                </p>
              </div>
              <button
                onClick={() => setShareDoc(null)}
                className="p-1 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {(() => {
              const refCode = shareDoc.propertyCode || shareDoc.id;
              const waText = encodeURIComponent(
                `Hi! I am interested in ${shareDoc.title} (Ref: ${refCode}). Please send details.`,
              );
              const waDirectUrl = `https://wa.me/${cleanPhone}?text=${waText}`;
              const qrImageUrl = `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(
                waDirectUrl,
              )}`;

              return (
                <div className="space-y-4">
                  {/* 1. Click-to-WhatsApp (wa.me) URL */}
                  <div className="space-y-1">
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-700">
                      WhatsApp Direct Chat Link (For Facebook & Instagram Ads)
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        readOnly
                        value={waDirectUrl}
                        className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-mono text-slate-800 select-all"
                      />
                      <button
                        type="button"
                        onClick={() => handleCopyLink(waDirectUrl, "wa")}
                        className="px-3 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-semibold flex items-center gap-1 shrink-0 transition-colors cursor-pointer"
                      >
                        {copiedKey === "wa" ? (
                          <CheckCircle2 className="h-3.5 w-3.5" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                        <span>
                          {copiedKey === "wa" ? "Copied!" : "Copy Link"}
                        </span>
                      </button>
                    </div>
                  </div>

                  {/* QR Code Preview Box */}
                  <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 flex flex-col sm:flex-row items-center gap-4">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={qrImageUrl}
                      alt="Property QR Code"
                      className="w-32 h-32 rounded-xl bg-white p-2 border border-slate-200 shadow-sm shrink-0"
                    />
                    <div className="space-y-2 text-center sm:text-left">
                      <span className="text-xs font-bold text-slate-900 block">
                        Printable WhatsApp Direct QR Code
                      </span>
                      <p className="text-[11px] text-slate-500 leading-relaxed">
                        Place this QR code on site office hoardings, newspaper
                        ads, and marketing flyers. Scanning opens WhatsApp
                        directly with the property reference.
                      </p>
                      <a
                        href={qrImageUrl}
                        target="_blank"
                        download={`QR_${refCode}.png`}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 text-xs font-semibold shadow-2xs transition-colors"
                      >
                        <Download className="h-3 w-3" />
                        <span>Open / Save High-Res QR</span>
                      </a>
                    </div>
                  </div>
                </div>
              );
            })()}
          </div>
        </div>
      )}

      {/* ------------------- MODAL: ADD / EDIT PROPERTY ------------------- */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-3xl max-w-2xl w-full p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center border-b border-slate-100 pb-3">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-900 flex items-center gap-2">
                <Building2 className="h-4 w-4 text-blue-600" />
                {editingId
                  ? "Edit Property Listing"
                  : "Add New Property Listing"}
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
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Property / Project Title *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Acme Green Heights"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-blue-500 font-semibold"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Property Ref Code
                  </label>
                  <input
                    type="text"
                    placeholder="PROP-101"
                    value={propertyCode}
                    onChange={(e) => setPropertyCode(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-blue-500 font-mono uppercase"
                  />
                </div>
              </div>

              {/* Property Specs Row */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-[10px] font-bold text-slate-700 mb-1">
                    Property Type
                  </label>
                  <select
                    value={propertyType}
                    onChange={(e) => setPropertyType(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2 text-xs text-slate-900 focus:bg-white focus:outline-none"
                  >
                    <option value="APARTMENT">Apartment</option>
                    <option value="VILLA">Villa / Bungalow</option>
                    <option value="PENTHOUSE">Penthouse</option>
                    <option value="COMMERCIAL">Commercial</option>
                    <option value="PLOT">Plot / Land</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-700 mb-1">
                    Price Display
                  </label>
                  <input
                    type="text"
                    placeholder="₹75L - ₹1.4 Cr"
                    value={priceDisplay}
                    onChange={(e) => setPriceDisplay(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2 text-xs focus:bg-white focus:outline-none font-semibold text-emerald-700"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-700 mb-1">
                    Carpet Area (sq ft)
                  </label>
                  <input
                    type="number"
                    placeholder="1250"
                    value={carpetAreaSqFt}
                    onChange={(e) => setCarpetAreaSqFt(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2 text-xs text-slate-900 focus:bg-white focus:outline-none font-mono"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-700 mb-1">
                    Status
                  </label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2 text-xs text-slate-900 focus:bg-white focus:outline-none"
                  >
                    <option value="UNDER_CONSTRUCTION">
                      Under Construction
                    </option>
                    <option value="READY_TO_MOVE">Ready to Move</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-bold text-slate-700 mb-1">
                    Location & Landmark
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Action Area II, New Town"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2 text-xs text-slate-900 focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-700 mb-1">
                    WBRERA Registration Number
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. WBRERA/P/KOL/2023/000123"
                    value={reraId}
                    onChange={(e) => setReraId(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2 text-xs focus:bg-white focus:outline-none font-mono text-purple-700"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Full Project Specifications & Highlights *
                </label>
                <textarea
                  required
                  rows={5}
                  placeholder="Enter detailed facts, prices, payment plans, floor plans, amenities, and possession schedules. This content is vectorized for AI responses."
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-blue-500 font-mono leading-relaxed resize-none"
                />
              </div>

              {/* Upload Media Section */}
              <div className="space-y-3 pt-2 border-t border-slate-100">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    Attached Photos & Walkthrough Videos
                  </span>
                  <span className="text-[10px] text-slate-400">
                    Dispatched automatically on WhatsApp
                  </span>
                </div>

                {/* Upload Boxes with Drag & Drop */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {/* Image Multi-Upload Drop Box */}
                  <div
                    onDragOver={(e) => {
                      e.preventDefault();
                      setIsDraggingImage(true);
                    }}
                    onDragLeave={() => setIsDraggingImage(false)}
                    onDrop={async (e) => {
                      e.preventDefault();
                      setIsDraggingImage(false);
                      if (
                        e.dataTransfer.files &&
                        e.dataTransfer.files.length > 0
                      ) {
                        await processImageFiles(e.dataTransfer.files);
                      }
                    }}
                    className={`border-2 border-dashed rounded-xl p-4 text-center transition-all ${
                      isDraggingImage
                        ? "border-blue-500 bg-blue-50/70"
                        : "border-slate-300 hover:border-blue-500 bg-slate-50/50"
                    }`}
                  >
                    <input
                      type="file"
                      id="img-upload"
                      accept="image/*"
                      multiple
                      onChange={handleImageUpload}
                      disabled={imageUploadingCount > 0}
                      className="hidden"
                    />
                    <label
                      htmlFor="img-upload"
                      className="cursor-pointer flex flex-col items-center justify-center"
                    >
                      {imageUploadingCount > 0 ? (
                        <Loader2 className="h-5 w-5 animate-spin text-blue-600 mb-1" />
                      ) : (
                        <Upload className="h-5 w-5 text-blue-600 mb-1" />
                      )}
                      <span className="text-xs font-semibold text-slate-700">
                        {imageUploadingCount > 0
                          ? `Uploading ${imageUploadingCount} Image(s)...`
                          : "Upload Photos (Multi-select)"}
                      </span>
                      <span className="text-[10px] text-slate-400 mt-0.5">
                        PNG, JPG, WebP (up to 15MB each)
                      </span>
                    </label>
                  </div>

                  {/* Video Multi-Upload Drop Box */}
                  <div
                    onDragOver={(e) => {
                      e.preventDefault();
                      setIsDraggingVideo(true);
                    }}
                    onDragLeave={() => setIsDraggingVideo(false)}
                    onDrop={async (e) => {
                      e.preventDefault();
                      setIsDraggingVideo(false);
                      if (
                        e.dataTransfer.files &&
                        e.dataTransfer.files.length > 0
                      ) {
                        await processVideoFiles(e.dataTransfer.files);
                      }
                    }}
                    className={`border-2 border-dashed rounded-xl p-4 text-center transition-all ${
                      isDraggingVideo
                        ? "border-violet-500 bg-violet-50/70"
                        : "border-slate-300 hover:border-violet-500 bg-slate-50/50"
                    }`}
                  >
                    <input
                      type="file"
                      id="vid-upload"
                      accept="video/*"
                      multiple
                      onChange={handleVideoUpload}
                      disabled={videoUploadingCount > 0}
                      className="hidden"
                    />
                    <label
                      htmlFor="vid-upload"
                      className="cursor-pointer flex flex-col items-center justify-center"
                    >
                      {videoUploadingCount > 0 ? (
                        <Loader2 className="h-5 w-5 animate-spin text-violet-600 mb-1" />
                      ) : (
                        <Upload className="h-5 w-5 text-violet-600 mb-1" />
                      )}
                      <span className="text-xs font-semibold text-slate-700">
                        {videoUploadingCount > 0
                          ? `Uploading ${videoUploadingCount} Video(s)...`
                          : "Upload Walkthrough Videos"}
                      </span>
                      <span className="text-[10px] text-slate-400 mt-0.5">
                        MP4, MOV, WebM (up to 60MB each)
                      </span>
                    </label>
                  </div>
                </div>

                {/* Image Previews list */}
                {imageUrls.length > 0 && (
                  <div className="space-y-1.5 bg-slate-50/80 p-3 rounded-xl border border-slate-200">
                    <div className="flex items-center justify-between">
                      <p className="text-[10px] font-bold text-slate-700 flex items-center gap-1.5">
                        <ImageIcon className="h-3 w-3 text-blue-600" />
                        Uploaded Photos ({imageUrls.length}):
                      </p>
                      {imageUrls.length > 1 && (
                        <button
                          type="button"
                          onClick={handleClearAllImages}
                          className="text-[10px] font-semibold text-red-600 hover:text-red-700 transition-colors"
                        >
                          Clear All
                        </button>
                      )}
                    </div>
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
                          <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center gap-2 transition-opacity">
                            <button
                              type="button"
                              onClick={() =>
                                setPreviewMedia({ type: "image", url })
                              }
                              className="p-1 bg-white/90 text-slate-900 rounded-lg hover:bg-white transition-colors cursor-pointer"
                            >
                              <Eye className="h-3 w-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleRemoveImage(url)}
                              className="p-1 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors cursor-pointer"
                            >
                              <X className="h-3 w-3" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Video Previews list */}
                {videoUrls.length > 0 && (
                  <div className="space-y-1.5 bg-slate-50/80 p-3 rounded-xl border border-slate-200">
                    <div className="flex items-center justify-between">
                      <p className="text-[10px] font-bold text-slate-700 flex items-center gap-1.5">
                        <Video className="h-3 w-3 text-violet-600" />
                        Uploaded Videos ({videoUrls.length}):
                      </p>
                      {videoUrls.length > 1 && (
                        <button
                          type="button"
                          onClick={handleClearAllVideos}
                          className="text-[10px] font-semibold text-red-600 hover:text-red-700 transition-colors"
                        >
                          Clear All Videos
                        </button>
                      )}
                    </div>
                    <div className="space-y-1">
                      {videoUrls.map((url, i) => (
                        <div
                          key={i}
                          className="flex items-center justify-between p-2 rounded-xl bg-white border border-slate-200 text-xs hover:border-violet-300 transition-colors"
                        >
                          <div className="flex items-center gap-2 truncate min-w-0">
                            <div className="w-6 h-6 rounded-md bg-violet-100 text-violet-600 flex items-center justify-center shrink-0">
                              <Video className="h-3 w-3" />
                            </div>
                            <span className="truncate text-slate-700 font-mono text-[11px]">
                              {url.split("/").pop() || `video-${i + 1}.mp4`}
                            </span>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() =>
                                setPreviewMedia({ type: "video", url })
                              }
                              className="p-1 text-violet-600 hover:bg-violet-50 rounded-md transition-colors"
                              title="Play Video"
                            >
                              <Play className="h-3.5 w-3.5 fill-violet-600 text-violet-600" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleRemoveVideo(url)}
                              className="p-1 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-md transition-colors"
                              title="Remove video"
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          </div>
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
                  disabled={
                    saving || imageUploadingCount > 0 || videoUploadingCount > 0
                  }
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-semibold disabled:opacity-50 transition-colors shadow-sm shadow-blue-500/20 flex items-center gap-2 cursor-pointer"
                >
                  {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  <span>{saving ? "Saving Property..." : "Save Property"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ------------------- UNIFIED LIGHTBOX MEDIA PREVIEW ------------------- */}
      {previewMedia && (
        <div
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4"
          onClick={() => setPreviewMedia(null)}
        >
          <div
            className="relative max-w-4xl max-h-[85vh] overflow-hidden rounded-2xl flex items-center justify-center bg-black/60 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {previewMedia.type === "image" ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={previewMedia.url}
                alt="Full Preview"
                className="max-h-[80vh] w-auto rounded-xl object-contain shadow-2xl"
              />
            ) : (
              <video
                src={previewMedia.url}
                controls
                autoPlay
                className="max-h-[80vh] max-w-full rounded-xl shadow-2xl bg-black"
              />
            )}
            <button
              onClick={() => setPreviewMedia(null)}
              className="absolute top-3 right-3 p-2 bg-black/60 hover:bg-black text-white rounded-full transition-colors cursor-pointer z-10"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
