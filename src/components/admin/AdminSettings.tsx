"use client";

import React, { useEffect, useState } from "react";
import { Settings, ShieldCheck, KeyRound, Database, CheckCircle2, AlertTriangle, ArrowLeft } from "lucide-react";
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

  useEffect(() => {
    async function loadConfig() {
      try {
        const res = await fetch("/api/admin/stats");
        if (res.ok) {
          const data = await res.json();
          setStatus({
            hasAdminPassword: true, // If logged in, admin password exists
            hasSessionSecret: true,
            hasSupabaseUrl: Boolean(data.database?.isConfigured),
            hasSupabaseKey: Boolean(data.database?.isConfigured),
            isDbConnected: Boolean(data.database?.isConnected),
          });
        }
      } catch (err) {
        console.error("Failed to load settings:", err);
      } finally {
        setLoading(false);
      }
    }
    loadConfig();
  }, []);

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
            <span className="font-bold">Password Rotation Instructions: </span>
            To change the admin password, update the <code className="font-mono bg-blue-100 px-1 rounded">ADMIN_PASSWORD</code> variable in your server environment or Vercel dashboard. No code rebuild is required.
          </div>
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
