"use client";

import React, { useState, useEffect } from "react";
import { KeyRound, X, CheckCircle2, AlertCircle, Eye, EyeOff, RefreshCw, ShieldCheck } from "lucide-react";

interface TestManagerPasswordModalProps {
  open: boolean;
  onClose: () => void;
}

export default function TestManagerPasswordModal({ open, onClose }: TestManagerPasswordModalProps) {
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [meta, setMeta] = useState<{ sessionVersion: number; updatedAt: string | null } | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setSuccess(null);
    setNewPassword("");
    setConfirmPassword("");
    fetch("/api/admin/password", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        if (d.success && d.testManager) {
          setMeta({
            sessionVersion: d.testManager.sessionVersion,
            updatedAt: d.testManager.updatedAt,
          });
        }
      })
      .catch(() => {});
  }, [open]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (newPassword.trim().length < 8) {
      setError("Password must be at least 8 characters long.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("New password and confirmation do not match.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/admin/password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          target: "test_manager",
          newPassword: newPassword.trim(),
          confirmPassword: confirmPassword.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setError(data.error || "Failed to update Test Manager password.");
      } else {
        setSuccess(data.message || "Test Manager password rotated. All active Test Manager sessions invalidated.");
        setMeta({
          sessionVersion: data.sessionVersion,
          updatedAt: data.updatedAt,
        });
        setNewPassword("");
        setConfirmPassword("");
      }
    } catch {
      setError("Network error while updating password.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-3xl shadow-2xl border border-slate-200 p-6 space-y-4 text-slate-800">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-[#173F7A]/10 text-[#173F7A]">
              <KeyRound className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-[#173F7A]">Test Manager Password</h3>
              <p className="text-[11px] text-slate-500">Super Admin only • Invalidates all active sessions</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-[11px] text-amber-900 flex items-start gap-2">
          <ShieldCheck className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
          <span>
            Updating this password stores a new scrypt hash on the server and immediately logs out every existing Test Management Portal session across all devices. Super Admin login is unaffected.
          </span>
        </div>

        {meta?.updatedAt && (
          <div className="text-[11px] text-slate-500 flex items-center justify-between px-1">
            <span>Last rotated: {new Date(meta.updatedAt).toLocaleString("en-IN")}</span>
            <span className="font-mono font-semibold text-slate-600">v{meta.sessionVersion}</span>
          </div>
        )}

        {error && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}
        {success && (
          <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{success}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3 text-xs">
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="font-bold text-slate-700">New Password (min 8 chars)</label>
              <button
                type="button"
                onClick={() => setShowPass((prev) => !prev)}
                className="text-[11px] font-semibold text-[#173F7A] hover:underline flex items-center gap-1"
              >
                {showPass ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                <span>{showPass ? "Hide" : "Show"}</span>
              </button>
            </div>
            <input
              type={showPass ? "text" : "password"}
              required
              minLength={8}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Enter new Test Manager password"
              autoComplete="new-password"
              className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-[#173F7A]/20 focus:border-[#173F7A] outline-none"
            />
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">Confirm New Password</label>
            <input
              type={showPass ? "text" : "password"}
              required
              minLength={8}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Re-enter new password"
              autoComplete="new-password"
              className="w-full px-3.5 py-2.5 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-[#173F7A]/20 focus:border-[#173F7A] outline-none"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-slate-200 rounded-xl text-slate-600 hover:bg-slate-50 font-semibold"
            >
              Close
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 bg-[#173F7A] hover:bg-[#1E4D8F] text-white font-bold rounded-xl disabled:opacity-60 flex items-center gap-1.5"
            >
              {submitting && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
              <span>{submitting ? "Updating..." : "Update Password"}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
