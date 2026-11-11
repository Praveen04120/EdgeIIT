"use client";

import React, { useState, useEffect, useMemo } from "react";
import {
  BrainCircuit,
  Search,
  ExternalLink,
  BookOpen,
  RefreshCw,
  AlertCircle,
} from "lucide-react";

interface MindMapItem {
  id: string;
  title: string;
  description?: string;
  course?: string;
  exam_category?: string;
  subject: string;
  chapter?: string;
  google_drive_url?: string;
  googleDriveUrl?: string;
}

type SubjectFilter = "all" | "physics" | "chemistry" | "maths";

function matchesSubject(itemSubject: string, filter: SubjectFilter): boolean {
  if (filter === "all") return true;
  const sub = (itemSubject || "").trim().toLowerCase();
  if (filter === "physics") return sub === "physics";
  if (filter === "chemistry") return sub === "chemistry";
  if (filter === "maths") return sub === "maths" || sub === "mathematics";
  return sub === filter;
}

function getSubjectPriority(itemSubject: string): number {
  const sub = (itemSubject || "").trim().toLowerCase();
  if (sub === "physics") return 1;
  if (sub === "chemistry") return 2;
  if (sub === "maths" || sub === "mathematics") return 3;
  return 4;
}

function getSubjectBadge(subject: string) {
  const sub = (subject || "").trim().toLowerCase();
  if (sub === "physics") {
    return {
      name: "Physics",
      className: "bg-blue-50 text-blue-700 border-blue-200/80",
    };
  }
  if (sub === "chemistry") {
    return {
      name: "Chemistry",
      className: "bg-emerald-50 text-emerald-700 border-emerald-200/80",
    };
  }
  if (sub === "maths" || sub === "mathematics") {
    return {
      name: "Maths",
      className: "bg-purple-50 text-purple-700 border-purple-200/80",
    };
  }
  return {
    name: subject || "General",
    className: "bg-slate-100 text-slate-700 border-slate-200",
  };
}

function getSafeDriveUrl(url?: string): string | null {
  if (!url || typeof url !== "string") return null;
  const trimmed = url.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "http:" || parsed.protocol === "https:") {
      return trimmed;
    }
  } catch {
    if (trimmed.startsWith("drive.google.com") || trimmed.startsWith("docs.google.com")) {
      return `https://${trimmed}`;
    }
  }
  return null;
}

export default function StudentMindMapsView() {
  const [mindMaps, setMindMaps] = useState<MindMapItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [subjectFilter, setSubjectFilter] = useState<SubjectFilter>("all");

  const fetchResources = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/student/resources");
      const data = await res.json();
      if (data.success) {
        setMindMaps(data.mindMaps || []);
      } else {
        setError(data.error || "Failed to load assigned Mind Maps");
      }
    } catch {
      setError("Network error while loading Mind Maps");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchResources();
  }, []);

  // 1. Group & Order by: 1. Physics, 2. Chemistry, 3. Maths (preserving chapter/entry order within each)
  const orderedMindMaps = useMemo(() => {
    return [...mindMaps].sort((a, b) => {
      const pA = getSubjectPriority(a.subject);
      const pB = getSubjectPriority(b.subject);
      return pA - pB;
    });
  }, [mindMaps]);

  // 2. Filter by search and subject filter combined
  const filteredMindMaps = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orderedMindMaps.filter((m) => {
      const passesSubject = matchesSubject(m.subject, subjectFilter);
      if (!passesSubject) return false;
      if (!q) return true;
      const titleMatch = m.title && m.title.toLowerCase().includes(q);
      const chapterMatch = m.chapter && m.chapter.toLowerCase().includes(q);
      const subjectMatch = m.subject && m.subject.toLowerCase().includes(q);
      return titleMatch || chapterMatch || subjectMatch;
    });
  }, [orderedMindMaps, search, subjectFilter]);

  // Check if current subject filter has no mind maps at all (independent of search)
  const subjectTotalCount = useMemo(() => {
    if (subjectFilter === "all") return mindMaps.length;
    return mindMaps.filter((m) => matchesSubject(m.subject, subjectFilter)).length;
  }, [mindMaps, subjectFilter]);

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#315C96]/20 pb-5">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#173F7A]/10 text-[#173F7A] text-xs font-bold mb-2">
            <BrainCircuit className="w-3.5 h-3.5" />
            <span>Visual Concept Maps</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold font-display text-[#173F7A]">
            Mind Maps
          </h1>
          <p className="text-xs text-slate-600 mt-0.5">
            Access chapter-wise concept mind maps assigned to your batch for rapid visual revision.
          </p>
        </div>

        <button
          onClick={fetchResources}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-bold text-xs shadow-xs transition-colors self-start sm:self-auto cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Refresh</span>
        </button>
      </div>

      {/* Filter and Search Bar Dashboard Area */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 bg-white p-3 rounded-2xl border border-slate-200/80 shadow-xs">
        {/* Subject Filter Options */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0 scrollbar-none">
          {(
            [
              { id: "all", label: "All" },
              { id: "physics", label: "Physics" },
              { id: "chemistry", label: "Chemistry" },
              { id: "maths", label: "Maths" },
            ] as const
          ).map((tab) => {
            const isActive = subjectFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSubjectFilter(tab.id)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                  isActive
                    ? "bg-[#173F7A] text-white shadow-xs"
                    : "bg-slate-50 text-slate-600 hover:text-slate-900 hover:bg-slate-100 border border-slate-200/60"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Search Field */}
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            placeholder="Search Mind Map..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-1.5 rounded-xl border border-slate-200 text-xs text-slate-800 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#173F7A] focus:border-transparent transition-all"
          />
        </div>
      </div>

      {/* Content Area */}
      {loading ? (
        <div className="py-20 text-center space-y-3 bg-white rounded-3xl border border-slate-200/70">
          <div className="w-8 h-8 border-3 border-[#173F7A] border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-xs font-medium text-slate-500">Loading your assigned mind maps...</p>
        </div>
      ) : error ? (
        <div className="p-6 rounded-3xl bg-rose-50 border border-rose-200 text-center space-y-2">
          <AlertCircle className="w-8 h-8 text-rose-600 mx-auto" />
          <p className="text-sm font-bold text-rose-900">{error}</p>
        </div>
      ) : filteredMindMaps.length === 0 ? (
        <div className="p-12 rounded-3xl bg-white border border-slate-200 text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-700 flex items-center justify-center mx-auto">
            <BrainCircuit className="w-6 h-6" />
          </div>
          <h3 className="font-bold text-base font-display text-slate-800">
            {search.trim() !== ""
              ? "No mind maps found. Try another search."
              : subjectTotalCount === 0 && subjectFilter !== "all"
              ? "No mind maps available for this subject yet."
              : "No Mind Maps Assigned Yet"}
          </h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto leading-relaxed">
            {search.trim() !== ""
              ? "Try adjusting your search terms or selecting another subject filter."
              : subjectTotalCount === 0 && subjectFilter !== "all"
              ? "Mind maps for this subject will appear here once published for your batch."
              : "As your batch advances through the syllabus, chapter-wise concept mind maps will appear here."}
          </p>
        </div>
      ) : (
        /* Redesigned Compact Horizontal Row Layout: <Subject Name> | <Mind Map Name> | <Open Mind Map button> */
        <div className="space-y-2.5">
          {filteredMindMaps.map((item) => {
            const rawUrl = item.googleDriveUrl || item.google_drive_url;
            const validUrl = getSafeDriveUrl(rawUrl);
            const badge = getSubjectBadge(item.subject);

            return (
              <div
                key={item.id}
                className="bg-white rounded-2xl border border-slate-200/90 hover:border-[#173F7A]/40 p-3.5 sm:px-5 sm:py-3.5 shadow-2xs hover:shadow-xs transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 group"
              >
                {/* Left & Middle: Subject Name | Mind Map Name */}
                <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 sm:gap-4 flex-1 min-w-0">
                  {/* Left Side: Subject Badge */}
                  <span
                    className={`inline-flex items-center justify-center px-3 py-1 rounded-lg text-[11px] font-bold uppercase tracking-wider border shrink-0 sm:w-24 ${badge.className}`}
                  >
                    {badge.name}
                  </span>

                  {/* Subtle Separator on Desktop */}
                  <div className="hidden sm:block w-px h-5 bg-slate-200 shrink-0" />

                  {/* Middle: Mind Map Name & Chapter */}
                  <div className="flex-1 min-w-0">
                    <h3
                      className="font-bold text-sm text-slate-900 group-hover:text-[#173F7A] transition-colors truncate"
                      title={item.title}
                    >
                      {item.title}
                    </h3>
                    {item.chapter && (
                      <p className="text-[11px] text-slate-500 mt-0.5 flex items-center gap-1.5 truncate">
                        <BookOpen className="w-3 h-3 text-slate-400 shrink-0" />
                        <span className="truncate">{item.chapter}</span>
                      </p>
                    )}
                  </div>
                </div>

                {/* Right Side: Open Mind Map Action */}
                <div className="shrink-0 flex items-center self-end sm:self-center">
                  {validUrl ? (
                    <a
                      href={validUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#173F7A] hover:bg-[#1E4D8F] text-white font-bold text-xs shadow-2xs transition-colors cursor-pointer"
                    >
                      <span>Open Mind Map</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  ) : (
                    <button
                      type="button"
                      disabled
                      className="inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-slate-100 text-slate-400 font-bold text-xs cursor-not-allowed border border-slate-200/60"
                      title="Google Drive link is currently unavailable"
                    >
                      <span>Resource Unavailable</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
