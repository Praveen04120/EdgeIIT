"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { ArrowLeft, BookOpen, CheckCircle2, AlertCircle, Calendar, Award } from "lucide-react";

interface SolutionQuestion {
  questionOrder: number;
  sectionName: string;
  positiveMarks: number;
  negativeMarks: number;
  questionId: string;
  subject: string;
  chapter: string;
  questionType: "MCQ_SINGLE" | "MCQ_MULTIPLE" | "NUMERICAL";
  questionText?: string;
  questionImageUrl?: string;
  correctNumericalValue?: number | null;
  numericalTolerance?: number | null;
  detailedSolutionText?: string;
  detailedSolutionImageUrl?: string;
  options: Array<{
    id: string;
    letter: string;
    text?: string;
    imageUrl?: string;
    isCorrect: boolean;
  }>;
}

export default function StudentAitsSolutionsView({ testId }: { testId: string }) {
  const [data, setData] = useState<{
    mode: string;
    attemptId: string | null;
    test: any;
    questions: SolutionQuestion[];
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [subjectFilter, setSubjectFilter] = useState("ALL");

  useEffect(() => {
    setLoading(true);
    fetch(`/api/student/aits/solutions?testId=${encodeURIComponent(testId)}`, {
      cache: "no-store",
    })
      .then((res) => res.json())
      .then((resData) => {
        if (!resData.success) {
          setError(resData.error || "Unable to load solutions.");
        } else {
          setData(resData);
        }
      })
      .catch(() => setError("Network error while loading AITS solutions."))
      .finally(() => setLoading(false));
  }, [testId]);

  if (loading) {
    return (
      <div className="p-12 rounded-3xl bg-[#FFFDF9] border border-slate-200 text-center text-sm text-slate-500">
        Loading AITS Questions &amp; Official Solutions...
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="p-8 rounded-3xl bg-[#FFFDF9] border border-red-200 text-center space-y-4">
        <AlertCircle className="w-8 h-8 text-red-600 mx-auto" />
        <h2 className="text-base font-bold text-red-900">Solutions Unavailable</h2>
        <p className="text-xs text-red-700 max-w-md mx-auto">{error}</p>
        <Link
          href="/student/aits"
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#173F7A] text-white text-xs font-bold"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to AITS
        </Link>
      </div>
    );
  }

  const subjects = ["ALL", ...Array.from(new Set(data.questions.map((q) => q.subject)))];
  const filtered = data.questions.filter(
    (q) => subjectFilter === "ALL" || q.subject === subjectFilter
  );

  return (
    <div className="space-y-6 animate-fadeIn">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/student/aits"
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to AITS Series
        </Link>

        {data.attemptId && (
          <Link
            href={`/student/results/${data.attemptId}`}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#173F7A] text-white text-xs font-bold"
          >
            View Attempted Scorecard &rarr;
          </Link>
        )}
      </div>

      <div className="p-6 sm:p-8 rounded-3xl bg-gradient-to-br from-[#173F7A] to-[#265294] text-white shadow-md space-y-2">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 text-[#E5CBA9] text-xs font-bold">
          <BookOpen className="w-3.5 h-3.5" />
          <span>
            {data.mode === "missed_solutions_only"
              ? "Missed Window — Solutions Review Only (Not Attempted)"
              : "Official AITS Question & Solution Review"}
          </span>
        </div>
        <h1 className="text-xl sm:text-2xl font-extrabold text-white !text-white">
          AITS #{data.test.sequenceNumber}: {data.test.title}
        </h1>
        <div className="flex flex-wrap items-center gap-4 text-xs text-white/85 pt-1">
          <span className="inline-flex items-center gap-1">
            <Award className="w-3.5 h-3.5" />
            {data.test.folderName}
          </span>
          <span className="inline-flex items-center gap-1">
            <Calendar className="w-3.5 h-3.5" />
            {data.test.formattedDate}
          </span>
          <span>{data.questions.length} Questions</span>
        </div>
      </div>

      {/* Subject Filter */}
      <div className="flex flex-wrap items-center gap-2">
        {subjects.map((sub) => (
          <button
            key={sub}
            type="button"
            onClick={() => setSubjectFilter(sub)}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold border transition-colors ${
              subjectFilter === sub
                ? "bg-[#173F7A] text-white border-[#173F7A]"
                : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
            }`}
          >
            {sub}
          </button>
        ))}
      </div>

      {/* Questions + Official Solutions Only (zero fabricated scores/responses) */}
      <div className="space-y-4">
        {filtered.map((q) => (
          <div
            key={q.questionId}
            className="p-5 sm:p-6 rounded-3xl bg-[#FFFDF9] border border-slate-200 shadow-xs space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-1 rounded-lg bg-[#173F7A] text-white text-xs font-extrabold">
                  Q.{q.questionOrder}
                </span>
                <span className="text-xs font-bold text-[#173F7A]">{q.subject}</span>
                {q.chapter && (
                  <span className="text-xs text-slate-500">&bull; {q.chapter}</span>
                )}
              </div>
              <span className="text-[11px] font-semibold text-slate-500">
                +{q.positiveMarks} / -{q.negativeMarks}
              </span>
            </div>

            {q.questionText && (
              <div className="text-sm text-slate-900 whitespace-pre-wrap leading-relaxed break-words">
                {q.questionText}
              </div>
            )}

            {q.questionImageUrl && (
              <div className="rounded-xl overflow-hidden border border-slate-200 bg-white max-w-full sm:max-w-xl">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={q.questionImageUrl}
                  alt={`Question ${q.questionOrder}`}
                  className="max-h-80 max-w-full w-auto object-contain mx-auto"
                />
              </div>
            )}

            {q.questionType === "NUMERICAL" ? (
              <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-900">
                Official Correct Answer:{" "}
                <span className="text-sm font-extrabold">{q.correctNumericalValue ?? "—"}</span>
                {q.numericalTolerance !== null && q.numericalTolerance !== undefined
                  ? ` (±${q.numericalTolerance})`
                  : ""}
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {q.options.map((opt) => (
                  <div
                    key={opt.id}
                    className={`p-3 rounded-xl border text-xs flex items-start gap-2.5 ${
                      opt.isCorrect
                        ? "bg-emerald-50 border-emerald-400 text-emerald-950 font-semibold"
                        : "bg-white border-slate-200 text-slate-700"
                    }`}
                  >
                    <span
                      className={`w-6 h-6 rounded-lg flex items-center justify-center font-extrabold shrink-0 ${
                        opt.isCorrect
                          ? "bg-emerald-600 text-white"
                          : "bg-slate-100 text-slate-700"
                      }`}
                    >
                      {opt.letter}
                    </span>
                    <div className="flex-1 min-w-0 space-y-1.5">
                      {opt.text && <div className="whitespace-pre-wrap break-words">{opt.text}</div>}
                      {opt.imageUrl && (
                        /* eslint-disable-next-line @next/next/no-img-element */
                        <img
                          src={opt.imageUrl}
                          alt={`Option ${opt.letter}`}
                          className="max-h-36 max-w-full w-auto object-contain"
                        />
                      )}
                      {opt.isCorrect && (
                        <div className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Correct Answer</span>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {(q.detailedSolutionText || q.detailedSolutionImageUrl) && (
              <div className="p-4 rounded-2xl bg-blue-50/70 border border-blue-200 space-y-2">
                <div className="text-xs font-extrabold uppercase tracking-wider text-[#173F7A]">
                  Detailed Solution
                </div>
                {q.detailedSolutionText && (
                  <p className="text-xs sm:text-sm text-slate-800 whitespace-pre-wrap leading-relaxed break-words">
                    {q.detailedSolutionText}
                  </p>
                )}
                {q.detailedSolutionImageUrl && (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={q.detailedSolutionImageUrl}
                    alt={`Solution ${q.questionOrder}`}
                    className="max-h-80 max-w-full w-auto object-contain rounded-lg border border-blue-200 bg-white"
                  />
                )}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
