"use client";

import React, { useState } from "react";
import Image from "next/image";
import { Lock, Eye, EyeOff, ShieldAlert, ArrowRight, Loader2, KeyRound } from "lucide-react";

interface AdminLoginGateProps {
  onSuccess?: () => void;
}

export default function AdminLoginGate({ onSuccess }: AdminLoginGateProps) {
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!password.trim()) {
      setError("Please enter the admin password.");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        setError(data.error || "Access denied. Invalid admin password.");
        setLoading(false);
        return;
      }

      // Authentication successful -> navigate to tests if test_manager, else reload dashboard
      if (onSuccess) {
        onSuccess();
      } else if (data.role === "test_manager") {
        window.location.href = "/AB/BC/CD/admin/tests";
      } else {
        window.location.reload();
      }
    } catch {
      setError("Network or authentication error. Please try again.");
      setLoading(false);
    }
  };

  return (
    <div className="relative overflow-hidden min-h-screen bg-gradient-to-br from-[#102A54] via-[#173F7A] to-[#0A192F] flex items-center justify-center p-4 sm:p-6 select-none">
      {/* Background ambient lighting */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-[#315C96]/30 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 w-80 h-80 bg-[#E5CBA9]/10 rounded-full blur-3xl pointer-events-none" />

      <main className="relative w-full max-w-md bg-[#FFFDF9] rounded-3xl shadow-2xl border-2 border-[#E5CBA9]/40 overflow-hidden">
        {/* Top header accent */}
        <div className="bg-[#173F7A] px-6 py-8 text-center relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/5 to-transparent pointer-events-none" />

          {/* EdgeIIT Logo */}
          <div className="inline-flex items-center justify-center mb-3">
            <Image
              src="/images/logo-footer-transparent.png"
              alt="EdgeIIT Logo"
              width={160}
              height={48}
              className="h-10 w-auto object-contain"
              priority
            />
          </div>

          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#E5CBA9]/20 border border-[#E5CBA9]/40 text-[#E5CBA9] text-xs font-bold uppercase tracking-wider">
            <Lock className="w-3.5 h-3.5" />
            <span>Internal Admin Console</span>
          </div>

          <p className="text-xs text-slate-300 mt-2">
            Restricted access. Authorized personnel only.
          </p>
        </div>

        {/* Password Entry Form */}
        <div className="p-6 sm:p-8">
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label
                htmlFor="admin-password"
                className="block text-xs font-bold uppercase tracking-wider text-[#173F7A] mb-2"
              >
                Admin Password
              </label>

              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                  <KeyRound className="w-4 h-4 text-[#173F7A]" />
                </div>

                <input
                  id="admin-password"
                  name="adminPassword"
                  type={showPassword ? "text" : "password"}
                  autoFocus
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (error) setError(null);
                  }}
                  placeholder="Enter administrator password"
                  className={`w-full pl-10 pr-11 py-3 text-sm text-[#202124] bg-white rounded-xl border focus:outline-none transition-all ${
                    error
                      ? "border-red-400 bg-red-50/20 focus:ring-2 focus:ring-red-400"
                      : "border-slate-300 focus:border-[#173F7A] focus:ring-2 focus:ring-[#173F7A]/20"
                  }`}
                />

                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-slate-600 transition-colors"
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            {/* Error Message */}
            {error && (
              <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 flex items-start gap-2.5 text-xs text-red-700 animate-fadeIn">
                <ShieldAlert className="w-4 h-4 text-red-600 flex-shrink-0 mt-0.5" />
                <span className="font-medium leading-relaxed">{error}</span>
              </div>
            )}

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 px-4 rounded-xl bg-[#173F7A] hover:bg-[#1E4D8F] active:scale-[0.99] text-[#FFFDF9] text-sm font-bold flex items-center justify-center gap-2 transition-all shadow-md hover:shadow-lg disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin text-[#E5CBA9]" />
                  <span>Verifying Credentials...</span>
                </>
              ) : (
                <>
                  <span>Access Dashboard</span>
                  <ArrowRight className="w-4 h-4 text-[#E5CBA9]" />
                </>
              )}
            </button>
          </form>

          {/* Security Notice */}
          <div className="mt-6 pt-5 border-t border-slate-200/80 text-center">
            <p className="text-[11px] text-slate-500 leading-relaxed">
              Sessions are cryptographically protected via secure server-side HTTP cookies.
              Brute-force attempts are monitored and rate-limited.
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
