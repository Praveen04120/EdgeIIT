import React from "react";
import { Clock, ShieldCheck, Database, CheckCircle2, ArrowLeft } from "lucide-react";
import Link from "next/link";

interface AdminPlaceholderSectionProps {
  title: string;
  subtitle: string;
  phase: string;
  icon: React.ComponentType<{ className?: string }>;
  plannedFeatures: string[];
  databaseTable?: string;
}

export default function AdminPlaceholderSection({
  title,
  subtitle,
  phase,
  icon: Icon,
  plannedFeatures,
  databaseTable,
}: AdminPlaceholderSectionProps) {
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

      {/* Main Feature Container */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-6 sm:p-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-100">
          <div className="flex items-center gap-4">
            <div className="p-3.5 rounded-2xl bg-[#173F7A]/10 text-[#173F7A]">
              <Icon className="w-7 h-7" />
            </div>

            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Management Section
                </span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-100 text-blue-800">
                  Coming in {phase}
                </span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-[#202124] tracking-tight mt-0.5">
                {title}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-xs font-bold">
              <Clock className="w-3.5 h-3.5" /> Scheduled for {phase}
            </span>
          </div>
        </div>

        <p className="text-sm text-slate-600 mt-5 leading-relaxed max-w-2xl">
          {subtitle}
        </p>

        {/* Database Readiness Notice */}
        {databaseTable && (
          <div className="mt-5 p-4 rounded-xl bg-slate-50 border border-slate-200 flex items-start gap-3">
            <Database className="w-4 h-4 text-[#173F7A] mt-0.5 flex-shrink-0" />
            <div className="text-xs text-slate-600">
              <span className="font-bold text-[#173F7A]">Database Schema Ready: </span>
              The underlying Supabase table <code className="px-1.5 py-0.5 bg-slate-200/80 rounded font-mono text-[#173F7A]">{databaseTable}</code> has been prepared in the Phase 1 schema with Row Level Security. Operational controls and UI management forms will activate in {phase}.
            </div>
          </div>
        )}

        {/* Planned Features List */}
        <div className="mt-6 pt-6 border-t border-slate-100">
          <h2 className="text-xs font-bold uppercase tracking-wider text-[#173F7A] mb-3">
            Features Planned for {phase}
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {plannedFeatures.map((feat, idx) => (
              <div
                key={idx}
                className="p-3.5 rounded-xl border border-slate-100 bg-[#FFFDF9] flex items-start gap-2.5 text-xs text-slate-700 font-medium"
              >
                <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0 mt-0.5" />
                <span>{feat}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
