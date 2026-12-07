"use client";

import React, { useState, useEffect } from "react";
import { Calendar, Upload, Trash2, X, CheckCircle2, AlertCircle, FileText, ExternalLink } from "lucide-react";

interface BatchAitsScheduleModalProps {
  isOpen: boolean;
  onClose: () => void;
  batch: { id: string; name: string } | null;
  onSuccess: (message: string) => void;
}

export default function BatchAitsScheduleModal({
  isOpen,
  onClose,
  batch,
  onSuccess,
}: BatchAitsScheduleModalProps) {
  const [currentSchedule, setCurrentSchedule] = useState<any | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen || !batch) return;
    setSelectedFile(null);
    setError(null);
    setIsLoading(true);
    fetch("/api/admin/batches/aits-schedule")
      .then((res) => res.json())
      .then((data) => {
        if (data.success && data.schedules) {
          setCurrentSchedule(data.schedules[batch.id] || null);
        } else {
          setCurrentSchedule(null);
        }
      })
      .catch(() => setError("Failed loading existing AITS schedule."))
      .finally(() => setIsLoading(false));
  }, [isOpen, batch]);

  if (!isOpen || !batch) return null;

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile) {
      setError("Please select a PDF or PNG/JPG/WebP file.");
      return;
    }
    setIsSaving(true);
    setError(null);
    try {
      const fd = new FormData();
      fd.append("batchId", batch.id);
      fd.append("file", selectedFile);

      const res = await fetch("/api/admin/batches/aits-schedule", {
        method: "POST",
        body: fd,
      });
      const data = await res.json();
      if (!data.success) {
        setError(data.error || "Upload failed.");
      } else {
        setCurrentSchedule(data.schedule);
        setSelectedFile(null);
        onSuccess(data.message || `Uploaded AITS schedule for ${batch.name}`);
        onClose();
      }
    } catch {
      setError("Network error uploading schedule.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleRemove = async () => {
    if (!confirm(`Remove the AITS Schedule from ${batch.name}?`)) return;
    setIsSaving(true);
    setError(null);
    try {
      const res = await fetch(
        `/api/admin/batches/aits-schedule?batchId=${encodeURIComponent(batch.id)}`,
        { method: "DELETE" }
      );
      const data = await res.json();
      if (!data.success) {
        setError(data.error || "Failed removing schedule.");
      } else {
        setCurrentSchedule(null);
        onSuccess(`Removed AITS schedule from ${batch.name}.`);
        onClose();
      }
    } catch {
      setError("Network error removing schedule.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-md max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <Calendar className="w-5 h-5 text-[#173F7A]" />
            <div>
              <h3 className="text-base font-extrabold text-slate-900">AITS Schedule — {batch.name}</h3>
              <p className="text-[11px] text-slate-500">
                Upload PDF or image schedule displayed on batch page &amp; Student AITS portal
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleUpload} className="p-5 space-y-4">
          {error && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {isLoading ? (
            <div className="text-xs text-slate-500 py-4 text-center">Loading schedule status...</div>
          ) : currentSchedule ? (
            <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 space-y-2">
              <div className="flex items-center justify-between text-xs font-bold text-emerald-950">
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  Current AITS Schedule Uploaded
                </span>
                <a
                  href={currentSchedule.fileUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[#173F7A] underline"
                >
                  <span>Preview</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
              <div className="text-[11px] text-emerald-900 flex items-center gap-1.5 truncate">
                <FileText className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{currentSchedule.fileName}</span>
              </div>
            </div>
          ) : (
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600">
              No AITS schedule uploaded for {batch.name} yet. The public AITS Schedule section remains hidden until uploaded.
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              {currentSchedule ? "Replace AITS Schedule (PDF / PNG / JPG / WebP)" : "Upload AITS Schedule (PDF / PNG / JPG / WebP)"}
            </label>
            <input
              type="file"
              accept="application/pdf,image/png,image/jpeg,image/webp"
              onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
              className="w-full text-xs text-slate-700 file:mr-3 file:py-2 file:px-3 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-[#173F7A]/10 file:text-[#173F7A] hover:file:bg-[#173F7A]/20"
            />
          </div>

          <div className="flex items-center justify-between pt-3 border-t border-slate-100 gap-2">
            {currentSchedule ? (
              <button
                type="button"
                disabled={isSaving}
                onClick={handleRemove}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-red-50 text-red-700 hover:bg-red-100 text-xs font-bold disabled:opacity-50"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Remove
              </button>
            ) : (
              <div />
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSaving || !selectedFile}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#173F7A] text-white text-xs font-bold hover:bg-[#1E4D8F] disabled:opacity-50"
              >
                <Upload className="w-3.5 h-3.5" />
                {isSaving ? "Uploading..." : currentSchedule ? "Replace Schedule" : "Upload Schedule"}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
