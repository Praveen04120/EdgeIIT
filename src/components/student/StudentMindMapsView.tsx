"use client";

import React, { useState, useEffect } from "react";
import {
  BrainCircuit,
  Search,
  ExternalLink,
  BookOpen,
  FolderOpen,
  RefreshCw,
  AlertCircle,
  Sparkles,
} from "lucide-react";

interface MindMapItem {
  id: string;
  title: string;
  description?: string;
  course: string;
  subject: string;
  chapter: string;
  googleDriveUrl: string;
  assignmentSource: "batch" | "student";
}

export default function StudentMindMapsView() {
  const [mindMaps, setMindMaps] = useState<MindMapItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [subjectFilter, setSubjectFilter] = useState("all");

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

  const subjects = React.useMemo(() => {
    const set = new Set<string>();
    mindMaps.forEach((m) => {
      if (m.subject) set.add(m.subject);
    });
    return Array.from(set);
  }, [mindMaps]);

  const filteredMindMaps = mindMaps.filter((m) => {
    const matchesSearch =
      m.title.toLowerCase().includes(search.toLowerCase()) ||
      (m.chapter && m.chapter.toLowerCase().includes(search.toLowerCase()));
    const matchesSubject = subjectFilter === "all" || m.subject === subjectFilter;
    return matchesSearch && matchesSubject;
  });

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
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-bold text-xs shadow-xs transition-colors self-start sm:self-auto"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Refresh</span>
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row items-center gap-3">
        <div className="relative flex-1 w-full">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search mind maps by chapter or topic..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-xs text-slate-800 bg-white focus:outline-none focus:ring-2 focus:ring-[#173F7A] focus:border-transparent"
          />
        </div>

        {subjects.length > 1 && (
          <select
            value={subjectFilter}
            onChange={(e) => setSubjectFilter(e.target.value)}
            className="w-full sm:w-auto px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 bg-white focus:outline-none focus:ring-2 focus:ring-[#173F7A]"
          >
            <option value="all">All Subjects</option>
            {subjects.map((sub) => (
              <option key={sub} value={sub}>
                {sub}
              </option>
            ))}
          </select>
        )}
      </div>

      {/* Content Area */}
      {loading ? (
        <div className="py-20 text-center space-y-3">
          <div className="w-8 h-8 border-3 border-[#173F7A] border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-xs text-slate-500">Loading your assigned mind maps...</p>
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
            {search || subjectFilter !== "all"
              ? "No mind maps match your search"
              : "No Mind Maps Assigned Yet"}
          </h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto leading-relaxed">
            {search || subjectFilter !== "all"
              ? "Try adjusting your search terms or subject filter."
              : "As your batch advances through the syllabus, chapter-wise concept mind maps will appear here."}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredMindMaps.map((item) => (
            <div
              key={item.id}
              className="bg-white rounded-3xl border border-slate-200 p-5 shadow-xs hover:shadow-md hover:border-[#173F7A]/30 transition-all flex flex-col justify-between group"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="px-2.5 py-1 rounded-md bg-[#173F7A]/10 text-[#173F7A] font-bold text-[10px] uppercase tracking-wider">
                    {item.subject}
                  </span>
                  <span className="text-[10px] text-slate-400 font-mono">
                    {item.course}
                  </span>
                </div>

                <div>
                  <h3 className="font-bold text-sm text-slate-900 group-hover:text-[#173F7A] transition-colors line-clamp-2">
                    {item.title}
                  </h3>
                  {item.chapter && (
                    <p className="text-xs text-slate-500 mt-1 flex items-center gap-1.5">
                      <BookOpen className="w-3.5 h-3.5 text-slate-400" />
                      <span>{item.chapter}</span>
                    </p>
                  )}
                  {item.description && (
                    <p className="text-xs text-slate-600 mt-2 line-clamp-2 leading-relaxed">
                      {item.description}
                    </p>
                  )}
                </div>
              </div>

              <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between">
                <span className="text-[10px] text-slate-400 uppercase tracking-wider font-semibold">
                  Google Drive Resource
                </span>
                <a
                  href={item.googleDriveUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#173F7A] hover:bg-[#1E4D8F] text-white font-bold text-xs shadow-xs transition-colors"
                >
                  <span>Open Mind Map</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
