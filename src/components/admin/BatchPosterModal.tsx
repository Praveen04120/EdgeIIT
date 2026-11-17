"use client";

import React, { useState, useEffect, useRef } from "react";
import Image from "next/image";
import {
  X,
  Upload,
  CheckCircle2,
  AlertCircle,
  Trash2,
  RefreshCw,
  ImageIcon,
  Maximize2,
  Info,
  ShieldCheck,
  Check,
} from "lucide-react";
import { BatchPosterData } from "@/lib/batchPosters";
import { ALL_BATCHES } from "@/lib/batchData";

interface BatchPosterModalProps {
  isOpen: boolean;
  onClose: () => void;
  batch: {
    id: string;
    name: string;
    academic_year?: string;
    courses?: {
      code: string;
      name: string;
      exam_category: string;
    };
  } | null;
  onSuccess?: (posterUrl: string | null) => void;
}

export default function BatchPosterModal({
  isOpen,
  onClose,
  batch,
  onSuccess,
}: BatchPosterModalProps) {
  const [currentPoster, setCurrentPoster] = useState<BatchPosterData | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [isRemoving, setIsRemoving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Staged file state
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [detectedDimensions, setDetectedDimensions] = useState<{ width: number; height: number } | null>(null);
  const [fitMode, setFitMode] = useState<"cover" | "contain">("cover");
  const [positionMode, setPositionMode] = useState<string>("center");

  // Confirmation dialog for poster removal
  const [showRemoveConfirm, setShowRemoveConfirm] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Identify fallback image from ALL_BATCHES
  const fallbackPoster = React.useMemo(() => {
    if (!batch) return "/images/posters/poster-jee-11.webp";
    const found = ALL_BATCHES.find(
      (b) =>
        b.batchUuid === batch.id ||
        b.courseKey.toUpperCase() === (batch.courses?.code || "").toUpperCase() ||
        b.name.toLowerCase() === batch.name.toLowerCase()
    );
    return found?.posterUrl || "/images/posters/poster-jee-11.webp";
  }, [batch]);

  // Fetch current poster status from server
  const fetchCurrentPoster = React.useCallback(async () => {
    if (!batch?.id) return;
    setIsLoading(true);
    setError(null);

    try {
      const res = await fetch(`/api/admin/batches/poster?batchId=${encodeURIComponent(batch.id)}`);
      const data = await res.json();
      if (data.success) {
        setCurrentPoster(data.poster || null);
        if (data.poster?.fit) {
          setFitMode(data.poster.fit);
        }
        if (data.poster?.position) {
          setPositionMode(data.poster.position);
        }
      } else {
        setError(data.error || "Failed to load current poster");
      }
    } catch {
      setError("Network error fetching poster status");
    } finally {
      setIsLoading(false);
    }
  }, [batch?.id]);

  useEffect(() => {
    if (isOpen && batch?.id) {
      setError(null);
      setSuccessMessage(null);
      setSelectedFile(null);
      setPreviewUrl(null);
      setDetectedDimensions(null);
      setShowRemoveConfirm(false);
      fetchCurrentPoster();
    }
  }, [isOpen, batch?.id, fetchCurrentPoster]);

  // Clean up object URL when component unmounts or file changes
  useEffect(() => {
    return () => {
      if (previewUrl && previewUrl.startsWith("blob:")) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  if (!isOpen || !batch) return null;

  const handleFileSelect = (file: File) => {
    setError(null);
    setSuccessMessage(null);

    const allowed = ["image/png", "image/jpeg", "image/webp", "image/jpg"];
    if (!allowed.includes(file.type)) {
      setError("Invalid file format. Please choose a PNG, WebP, or JPEG image.");
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      setError("File exceeds 10MB limit. Please choose an image smaller than 10MB.");
      return;
    }

    // Revoke previous blob URL
    if (previewUrl && previewUrl.startsWith("blob:")) {
      URL.revokeObjectURL(previewUrl);
    }

    const objectUrl = URL.createObjectURL(file);
    setSelectedFile(file);
    setPreviewUrl(objectUrl);

    // Read natural dimensions
    const img = new window.Image();
    img.onload = () => {
      setDetectedDimensions({ width: img.naturalWidth, height: img.naturalHeight });
      // If image is far from 16:9 (e.g. portrait or square), default to contain to prevent accidental cropping
      const aspect = img.naturalWidth / img.naturalHeight;
      if (Math.abs(aspect - 16 / 9) > 0.15) {
        setFitMode("contain");
      } else {
        setFitMode("cover");
      }
    };
    img.src = objectUrl;
  };

  const handleUploadAndSave = async () => {
    if (!selectedFile) {
      setError("Please select a poster image file first.");
      return;
    }

    setIsUploading(true);
    setError(null);
    setSuccessMessage(null);

    try {
      const formData = new FormData();
      formData.append("file", selectedFile);
      formData.append("batchId", batch.id);
      formData.append("fit", fitMode);
      formData.append("position", positionMode);

      const res = await fetch("/api/admin/batches/poster", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();
      if (data.success && data.poster) {
        setCurrentPoster(data.poster);
        setSelectedFile(null);
        setSuccessMessage(`Poster for "${batch.name}" saved successfully!`);
        if (onSuccess) onSuccess(data.poster.posterUrl);
      } else {
        setError(data.error || "Failed to save poster.");
      }
    } catch {
      setError("Network error occurred during poster upload.");
    } finally {
      setIsUploading(false);
    }
  };

  const handleRemovePoster = async () => {
    setIsRemoving(true);
    setError(null);
    setSuccessMessage(null);

    try {
      const res = await fetch("/api/admin/batches/poster", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ batchId: batch.id }),
      });

      const data = await res.json();
      if (data.success) {
        setCurrentPoster(null);
        setSelectedFile(null);
        setPreviewUrl(null);
        setShowRemoveConfirm(false);
        setSuccessMessage("Custom poster removed. Default approved poster restored.");
        if (onSuccess) onSuccess(null);
      } else {
        setError(data.error || "Failed to remove poster.");
      }
    } catch {
      setError("Network error occurred while removing poster.");
    } finally {
      setIsRemoving(false);
    }
  };

  // Determine what image is currently visible in preview
  const displayImageSrc = previewUrl || currentPoster?.posterUrl || fallbackPoster;
  const isCustomActive = Boolean(currentPoster?.posterUrl);
  const isPreviewingNewUpload = Boolean(previewUrl && selectedFile);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/75 backdrop-blur-sm animate-fadeIn">
      <div className="relative w-full max-w-2xl bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[92vh]">
        
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-blue-500/10 text-[#173F7A]">
              <ImageIcon className="w-5 h-5 text-[#173F7A]" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base sm:text-lg font-bold text-slate-900 leading-tight">
                  Upload / Manage Poster
                </h2>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#173F7A]/10 text-[#173F7A] border border-[#173F7A]/20">
                  {batch.name}
                </span>
              </div>
              <p className="text-xs text-slate-500">
                1920 × 1080 px (16:9 Landscape) promotional poster for public batch cards
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-5 flex-1">
          {/* Notifications */}
          {error && (
            <div className="flex items-center gap-2.5 p-3 rounded-xl bg-destructive/10 border border-destructive/20 text-destructive text-xs">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span className="flex-1">{error}</span>
              <button onClick={() => setError(null)} className="font-bold hover:underline">
                ✕
              </button>
            </div>
          )}

          {successMessage && (
            <div className="flex items-center gap-2.5 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs">
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
              <span className="flex-1 font-medium">{successMessage}</span>
              <button onClick={() => setSuccessMessage(null)} className="font-bold hover:underline">
                ✕
              </button>
            </div>
          )}

          {/* Status Badge Row */}
          <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-2xl bg-slate-50 border border-slate-200/80 text-xs">
            <div className="flex items-center gap-2">
              <span className="text-slate-500 font-medium">Current Status:</span>
              {isCustomActive ? (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full font-bold text-[11px] bg-emerald-100 text-emerald-800 border border-emerald-300">
                  <Check className="w-3 h-3 text-emerald-700" />
                  <span>Custom Poster Active</span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full font-medium text-[11px] bg-blue-50 text-[#173F7A] border border-blue-200">
                  <ShieldCheck className="w-3 h-3 text-[#173F7A]" />
                  <span>Using Default Approved Poster</span>
                </span>
              )}
            </div>

            {currentPoster?.updatedAt && (
              <span className="text-[11px] text-slate-400">
                Last updated: {new Date(currentPoster.updatedAt).toLocaleDateString()}
              </span>
            )}
          </div>

          {/* 16:9 Live Preview Box (Matches Public Batch Card) */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                <Maximize2 className="w-3.5 h-3.5 text-[#173F7A]" />
                <span>16:9 Public Card Live Preview</span>
              </label>

              {detectedDimensions && (
                <span className="text-[11px] font-semibold text-slate-600">
                  Detected: {detectedDimensions.width} × {detectedDimensions.height} px
                  {Math.abs(detectedDimensions.width / detectedDimensions.height - 16 / 9) < 0.05 ? (
                    <span className="text-emerald-600 font-bold ml-1">(Exact 16:9)</span>
                  ) : (
                    <span className="text-amber-600 font-bold ml-1">(Adjust fit below)</span>
                  )}
                </span>
              )}
            </div>

            {/* Container locked strictly to 16:9 aspect-video */}
            <div className="relative aspect-video w-full rounded-2xl overflow-hidden bg-[#070D18] border-2 border-slate-200 shadow-inner group">
              {isLoading ? (
                <div className="absolute inset-0 flex flex-col items-center justify-center text-slate-400">
                  <RefreshCw className="w-6 h-6 animate-spin text-white mb-2" />
                  <span className="text-xs">Loading poster...</span>
                </div>
              ) : (
                <>
                  <Image
                    src={displayImageSrc}
                    alt={batch.name}
                    fill
                    unoptimized
                    className={`transition-all duration-300 ${
                      fitMode === "contain" ? "object-contain" : "object-cover"
                    }`}
                    style={{ objectPosition: positionMode }}
                  />

                  {/* Watermark/Preview Indicator */}
                  <div className="absolute bottom-2 right-2 px-2.5 py-1 rounded-lg bg-black/70 backdrop-blur-xs text-[10px] font-bold text-white uppercase tracking-wider border border-white/20 pointer-events-none">
                    {isPreviewingNewUpload
                      ? "New Upload Preview (Unsaved)"
                      : isCustomActive
                      ? "Active Live Poster"
                      : "Default Approved Poster"}
                  </div>
                </>
              )}
            </div>

            <p className="text-[11px] text-slate-500 flex items-center gap-1 mt-1">
              <Info className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span>This preview reflects the exact 16:9 dimensions of EdgeIIT homepage and catalogue cards.</span>
            </p>
          </div>

          {/* Positioning & Fit Controls */}
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-3">
            <span className="text-xs font-bold text-slate-800 block">
              Image Fitting Mode:
            </span>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <button
                type="button"
                onClick={() => setFitMode("cover")}
                className={`p-2.5 rounded-xl border text-left transition-all ${
                  fitMode === "cover"
                    ? "bg-[#173F7A] text-white border-[#173F7A] shadow-sm font-bold"
                    : "bg-white text-slate-700 border-slate-200 hover:border-slate-300"
                }`}
              >
                <div className="font-semibold mb-0.5">Cover (Edge-to-Edge)</div>
                <div className={`text-[10px] leading-tight ${fitMode === "cover" ? "text-blue-100" : "text-slate-500"}`}>
                  Fills the 16:9 card completely. Ideal for 1920 × 1080 px images.
                </div>
              </button>

              <button
                type="button"
                onClick={() => setFitMode("contain")}
                className={`p-2.5 rounded-xl border text-left transition-all ${
                  fitMode === "contain"
                    ? "bg-[#173F7A] text-white border-[#173F7A] shadow-sm font-bold"
                    : "bg-white text-slate-700 border-slate-200 hover:border-slate-300"
                }`}
              >
                <div className="font-semibold mb-0.5">Contain (Zero Crop)</div>
                <div className={`text-[10px] leading-tight ${fitMode === "contain" ? "text-blue-100" : "text-slate-500"}`}>
                  Shows 100% of image with neutral dark framing. Prevents any edge cutoff.
                </div>
              </button>
            </div>
          </div>

          {/* File Upload Zone */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-700 block">
              Select 1920 × 1080 px Poster Image:
            </label>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleFileSelect(file);
              }}
              className="hidden"
            />

            <div
              onClick={() => fileInputRef.current?.click()}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                const file = e.dataTransfer.files?.[0];
                if (file) handleFileSelect(file);
              }}
              className="border-2 border-dashed border-slate-300 hover:border-[#173F7A] hover:bg-blue-50/30 transition-all rounded-2xl p-6 text-center cursor-pointer group"
            >
              <div className="w-10 h-10 rounded-full bg-blue-50 text-[#173F7A] group-hover:bg-[#173F7A] group-hover:text-white transition-colors flex items-center justify-center mx-auto mb-2">
                <Upload className="w-5 h-5" />
              </div>
              <p className="text-xs font-bold text-slate-800">
                {selectedFile ? selectedFile.name : "Click to select or drag & drop poster"}
              </p>
              <p className="text-[11px] text-slate-500 mt-1">
                Recommended: <strong>1920 × 1080 px</strong> • Formats: PNG, WebP, JPEG • Max 10MB
              </p>
            </div>
          </div>

          {/* Remove Confirmation Dialog */}
          {showRemoveConfirm && (
            <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-900 space-y-3">
              <div className="flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                <div>
                  <strong className="block text-amber-900">Confirm Poster Removal</strong>
                  <span>
                    Are you sure you want to remove the custom poster for <strong>{batch.name}</strong>?
                    The batch card will automatically revert to displaying the approved default system poster.
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setShowRemoveConfirm(false)}
                  disabled={isRemoving}
                  className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-slate-700 font-semibold hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleRemovePoster}
                  disabled={isRemoving}
                  className="px-3 py-1.5 rounded-xl bg-destructive text-white font-bold hover:bg-destructive/90 flex items-center gap-1.5"
                >
                  {isRemoving && <RefreshCw className="w-3 h-3 animate-spin" />}
                  <span>Yes, Remove Poster</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer Actions */}
        <div className="px-6 py-4 border-t border-slate-100 bg-slate-50/50 flex flex-wrap items-center justify-between gap-3">
          <div>
            {isCustomActive && !showRemoveConfirm && (
              <button
                type="button"
                onClick={() => setShowRemoveConfirm(true)}
                disabled={isUploading || isRemoving}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold text-destructive hover:bg-destructive/10 transition-colors"
                title="Remove custom poster and restore default"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Remove Poster</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              disabled={isUploading || isRemoving}
              className="px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 hover:bg-slate-50 transition-colors"
            >
              Close
            </button>

            {selectedFile && (
              <button
                type="button"
                onClick={handleUploadAndSave}
                disabled={isUploading || isRemoving}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold bg-[#173F7A] text-white hover:bg-[#1E4D8F] transition-all shadow-md shadow-[#173F7A]/20 disabled:opacity-60"
              >
                {isUploading ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>Saving Poster...</span>
                  </>
                ) : (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    <span>Save Poster</span>
                  </>
                )}
              </button>
            )}
          </div>
        </div>

      </div>
    </div>
  );
}
