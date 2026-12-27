"use client";

import React, { useEffect, useState } from "react";
import { Settings, ShieldCheck, KeyRound, Database, CheckCircle2, AlertTriangle, ArrowLeft, Eye, EyeOff, RefreshCw, AlertCircle } from "lucide-react";
import Link from "next/link";

interface ConfigStatus {
  hasAdminPassword: boolean;
  hasSessionSecret: boolean;
  hasSupabaseUrl: boolean;
  hasSupabaseKey: boolean;
  isDbConnected: boolean;
}

export default function AdminSettings() {
  const [status, setStatus] = useState<ConfigStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [pwForm, setPwForm] = useState({ currentPassword: "", newPassword: "", confirmPassword: "" });
  const [showPw, setShowPw] = useState(false);
  const [rotating, setRotating] = useState(false);
  const [pwError, setPwError] = useState<string | null>(null);
  const [pwSuccess, setPwSuccess] = useState<string | null>(null);
  const [adminAuthMeta, setAdminAuthMeta] = useState<{ sessionVersion: number; updatedAt: string | null } | null>(null);

  useEffect(() => {
    async function loadConfig() {
      try {
        const [res, pwRes] = await Promise.all([
          fetch("/api/admin/stats"),
          fetch("/api/admin/password", { cache: "no-store" }),
        ]);
        if (res.ok) {
          const data = await res.json();
          setStatus({
            hasAdminPassword: true,
            hasSessionSecret: true,
            hasSupabaseUrl: Boolean(data.database?.isConfigured),
            hasSupabaseKey: Boolean(data.database?.isConfigured),
            isDbConnected: Boolean(data.database?.isConnected),
          });
        }
        if (pwRes.ok) {
          const pwData = await pwRes.json();
          if (pwData.success && pwData.superAdmin) {
            setAdminAuthMeta({
              sessionVersion: pwData.superAdmin.sessionVersion,
              updatedAt: pwData.superAdmin.updatedAt,
            });
          }
        }
      } catch (err) {
        console.error("Failed to load settings:", err);
      } finally {
        setLoading(false);
      }
    }
    loadConfig();
  }, []);

  const handleRotateAdminPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwError(null);
    setPwSuccess(null);
    if (!pwForm.currentPassword) {
      setPwError("Enter your current Super Admin password.");
      return;
    }
    if (pwForm.newPassword.trim().length < 8) {
      setPwError("New password must be at least 8 characters long.");
      return;
    }
    if (pwForm.newPassword !== pwForm.confirmPassword) {
      setPwError("New password and confirmation do not match.");
      return;
    }
    setRotating(true);
    try {
      const res = await fetch("/api/admin/password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          target: "super_admin",
          currentPassword: pwForm.currentPassword,
          newPassword: pwForm.newPassword.trim(),
          confirmPassword: pwForm.confirmPassword.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setPwError(data.error || "Failed to update Super Admin password.");
      } else {
        setPwSuccess(data.message || "Super Admin password updated successfully.");
        setAdminAuthMeta({
          sessionVersion: data.sessionVersion,
          updatedAt: data.updatedAt,
        });
        setPwForm({ currentPassword: "", newPassword: "", confirmPassword: "" });
      }
    } catch {
      setPwError("Network error updating password.");
    } finally {
      setRotating(false);
    }
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Back button */}
      <div>
        <Link
          href="/AB/BC/CD/admin"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-[#173F7A] hover:underline"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Overview</span>
        </Link>
      </div>

      {/* Header */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs flex items-center justify-between">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#173F7A]">
            <Settings className="w-4 h-4 text-[#173F7A]" />
            <span>System & Security Configuration</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#202124] tracking-tight mt-1">
            Environment & Security Configuration
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Manage admin security, password rotation, and Supabase integration parameters.
          </p>
        </div>
      </div>

      {/* Configuration Status Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Admin Password & Session Config */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-[#173F7A]/10 text-[#173F7A]">
              <KeyRound className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[#173F7A]">Admin Authentication</h2>
              <p className="text-xs text-slate-500">Single shared password & HMAC cookie session</p>
            </div>
          </div>

          <div className="space-y-3 pt-2 text-xs">
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
              <span className="font-semibold text-slate-700">Server Variable: ADMIN_PASSWORD</span>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                <CheckCircle2 className="w-3 h-3" /> Active
              </span>
            </div>

            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
              <span className="font-semibold text-slate-700">Session Secret: ADMIN_SESSION_SECRET</span>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                <CheckCircle2 className="w-3 h-3" /> Active
              </span>
            </div>

            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
              <span className="font-semibold text-slate-700">Brute Force Rate Limiter</span>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                <CheckCircle2 className="w-3 h-3" /> 5-Attempt Lockout
              </span>
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-blue-50/60 border border-blue-200 text-xs text-blue-900 leading-relaxed">
            <span className="font-bold">Secure In-App Rotation: </span>
            Update your Super Admin password below. Passwords are stored strictly as scrypt hashes (never plaintext), and rotating immediately revokes all other active Super Admin sessions across devices without affecting Test Manager or Mentor credentials.
          </div>

          {adminAuthMeta?.updatedAt && (
            <div className="text-[11px] text-slate-500 flex items-center justify-between">
              <span>Last rotated: {new Date(adminAuthMeta.updatedAt).toLocaleString("en-IN")}</span>
              <span className="font-mono font-semibold">v{adminAuthMeta.sessionVersion}</span>
            </div>
          )}

          {pwError && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{pwError}</span>
            </div>
          )}
          {pwSuccess && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{pwSuccess}</span>
            </div>
          )}

          <form onSubmit={handleRotateAdminPassword} className="space-y-3 pt-1 text-xs">
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="font-bold text-slate-700">Current Super Admin Password</label>
                <button
                  type="button"
                  onClick={() => setShowPw((prev) => !prev)}
                  className="text-[11px] font-semibold text-[#173F7A] hover:underline flex items-center gap-1"
                >
                  {showPw ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                  <span>{showPw ? "Hide" : "Show"}</span>
                </button>
              </div>
              <input
                type={showPw ? "text" : "password"}
                required
                value={pwForm.currentPassword}
                onChange={(e) => setPwForm((prev) => ({ ...prev, currentPassword: e.target.value }))}
                autoComplete="current-password"
                className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:border-[#173F7A]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-bold text-slate-700 mb-1">New Password (min 8 chars)</label>
                <input
                  type={showPw ? "text" : "password"}
                  required
                  minLength={8}
                  value={pwForm.newPassword}
                  onChange={(e) => setPwForm((prev) => ({ ...prev, newPassword: e.target.value }))}
                  autoComplete="new-password"
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:border-[#173F7A]"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Confirm New Password</label>
                <input
                  type={showPw ? "text" : "password"}
                  required
                  minLength={8}
                  value={pwForm.confirmPassword}
                  onChange={(e) => setPwForm((prev) => ({ ...prev, confirmPassword: e.target.value }))}
                  autoComplete="new-password"
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:border-[#173F7A]"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={rotating}
              className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-[#173F7A] hover:bg-[#1E4D8F] text-white font-bold disabled:opacity-60 inline-flex items-center justify-center gap-2"
            >
              {rotating && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
              <span>{rotating ? "Rotating Password..." : "Change Super Admin Password"}</span>
            </button>
          </form>
        </div>

        {/* Supabase Database Config */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-emerald-50 text-emerald-700">
              <Database className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[#173F7A]">Supabase Database</h2>
              <p className="text-xs text-slate-500">Relational data store & Row Level Security</p>
            </div>
          </div>

          <div className="space-y-3 pt-2 text-xs">
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
              <span className="font-semibold text-slate-700">Database URL: SUPABASE_URL</span>
              {status?.hasSupabaseUrl ? (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                  <CheckCircle2 className="w-3 h-3" /> Configured
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-bold">
                  <AlertTriangle className="w-3 h-3" /> Pending Setup
                </span>
              )}
            </div>

            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
              <span className="font-semibold text-slate-700">Service Role Key: SUPABASE_SERVICE_ROLE_KEY</span>
              {status?.hasSupabaseKey ? (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                  <CheckCircle2 className="w-3 h-3" /> Configured
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-bold">
                  <AlertTriangle className="w-3 h-3" /> Pending Setup
                </span>
              )}
            </div>

            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
              <span className="font-semibold text-slate-700">Production SQL Migrations</span>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                <CheckCircle2 className="w-3 h-3" /> Ready
              </span>
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-amber-50/60 border border-amber-200 text-xs text-amber-900 leading-relaxed">
            <span className="font-bold">Database Setup Step: </span>
            Execute <code className="font-mono bg-amber-100 px-1 rounded">supabase/migrations/20261026_complete_phase2_phase3_schema.sql</code> in your Supabase SQL editor to create all tables, indexes, and RLS policies, then verify your project URL and service role key in <code className="font-mono bg-amber-100 px-1 rounded">.env.local</code>.
          </div>
        </div>
      </div>
    </div>
  );
}
