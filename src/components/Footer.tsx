"use client";

import React, { useState } from "react";
import Link from "next/link";
import { School, LogIn, Mail, Shield, FileText, ArrowRight, X } from "lucide-react";
import ScoreGradeLogo from "./ScoreGradeLogo";

interface FooterProps {
  onOpenLogin: () => void;
  onOpenInquiry: (program?: string) => void;
}

export default function Footer({ onOpenLogin, onOpenInquiry }: FooterProps) {
  const [legalModalContent, setLegalModalContent] = useState<{
    title: string;
    body: string;
  } | null>(null);

  const openLegalModal = (type: "privacy" | "terms") => {
    if (type === "privacy") {
      setLegalModalContent({
        title: "ScoreGrade Privacy Policy",
        body: "ScoreGrade prioritizes the privacy and security of student data. Personal information collected through school partnerships and inquiry forms (including student names, grade level, and affiliated school contact details) is strictly utilized for batch scheduling, portal credential issuance, and academic progress reporting. Student data is never sold or shared with unapproved third parties.",
      });
    } else {
      setLegalModalContent({
        title: "Terms and Conditions",
        body: "ScoreGrade programs and test series are administered in collaboration with affiliated partner schools. Access to full-syllabus mock tests and chapter-wise mind maps is provided during designated 24-hour testing windows. Portal access credentials are non-transferable and issued following confirmed school enrollment and administrative approval.",
      });
    }
  };

  return (
    <footer className="bg-score-navy-950 text-slate-300 pt-16 pb-12 border-t border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10 lg:gap-12 pb-14 border-b border-slate-800/80">
          
          {/* Brand Info (4 cols) */}
          <div className="lg:col-span-4 space-y-4">
            <ScoreGradeLogo variant="footer" />
            <p className="text-xs sm:text-sm text-slate-400 leading-relaxed pt-2">
              An education and exam-preparation platform initially focused on JEE and NEET. Built
              around school partnerships, structured mock tests, chapter-wise mind maps, and mentor guidance.
            </p>
            <div className="pt-2">
              <button
                onClick={() => onOpenInquiry("School Partnership Inquiry")}
                className="inline-flex items-center gap-2 text-xs font-semibold text-score-cyan-300 hover:text-white transition-colors"
              >
                <School className="w-4 h-4" />
                <span>Partner with ScoreGrade for your school &rarr;</span>
              </button>
            </div>
          </div>

          {/* Quick Navigation (2 cols) */}
          <div className="lg:col-span-2 space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-white">
              Navigation
            </h4>
            <ul className="space-y-2 text-xs">
              <li>
                <a href="#programs" className="hover:text-white transition-colors">
                  Programs
                </a>
              </li>
              <li>
                <a href="#how-it-works" className="hover:text-white transition-colors">
                  How It Works
                </a>
              </li>
              <li>
                <a href="#mentorship" className="hover:text-white transition-colors">
                  Mentorship
                </a>
              </li>
              <li>
                <a href="#why-scoregrade" className="hover:text-white transition-colors">
                  Why ScoreGrade
                </a>
              </li>
              <li>
                <a href="#about" className="hover:text-white transition-colors">
                  About Us
                </a>
              </li>
              <li>
                <a href="#faq" className="hover:text-white transition-colors">
                  Frequently Asked Questions
                </a>
              </li>
            </ul>
          </div>

          {/* Programs (3 cols) */}
          <div className="lg:col-span-3 space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-white">
              Our Programs
            </h4>
            <ul className="space-y-2 text-xs text-slate-400">
              <li>
                <button
                  onClick={() => onOpenInquiry("JEE — Class 11")}
                  className="hover:text-white text-left transition-colors"
                >
                  JEE &mdash; Class 11 Batch
                </button>
              </li>
              <li>
                <button
                  onClick={() => onOpenInquiry("JEE — Class 12")}
                  className="hover:text-white text-left transition-colors"
                >
                  JEE &mdash; Class 12 Batch
                </button>
              </li>
              <li>
                <button
                  onClick={() => onOpenInquiry("JEE — Dropper")}
                  className="hover:text-white text-left transition-colors"
                >
                  JEE &mdash; Dropper Batch
                </button>
              </li>
              <li>
                <button
                  onClick={() => onOpenInquiry("NEET — Class 11")}
                  className="hover:text-white text-left transition-colors"
                >
                  NEET &mdash; Class 11 Batch
                </button>
              </li>
              <li>
                <button
                  onClick={() => onOpenInquiry("NEET — Class 12")}
                  className="hover:text-white text-left transition-colors"
                >
                  NEET &mdash; Class 12 Batch
                </button>
              </li>
              <li>
                <button
                  onClick={() => onOpenInquiry("NEET — Dropper")}
                  className="hover:text-white text-left transition-colors"
                >
                  NEET &mdash; Dropper Batch
                </button>
              </li>
            </ul>
          </div>

          {/* Portal & Contact (3 cols) */}
          <div className="lg:col-span-3 space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-white">
              School Inquiries & Portal
            </h4>
            <p className="text-xs text-slate-400 leading-relaxed">
              ScoreGrade conducts programs in coordination with registered schools and approved student batches.
            </p>
            <div className="space-y-2 pt-1">
              <button
                onClick={onOpenLogin}
                className="w-full py-2 px-3 rounded-lg bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold flex items-center justify-center gap-2 transition-colors border border-slate-700"
              >
                <LogIn className="w-3.5 h-3.5 text-score-cyan-300" />
                <span>Student Portal Login</span>
              </button>
              <button
                onClick={() => onOpenInquiry("School Partnership Inquiry")}
                className="w-full py-2 px-3 rounded-lg bg-score-royal-700 hover:bg-score-royal-600 text-white text-xs font-semibold flex items-center justify-center gap-2 transition-colors"
              >
                <Mail className="w-3.5 h-3.5" />
                <span>Contact Admissions Desk</span>
              </button>
            </div>
          </div>

        </div>

        {/* Bottom Legal Bar */}
        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <div>
            &copy; {new Date().getFullYear()} ScoreGrade. All rights reserved.
          </div>

          <div className="flex items-center gap-6">
            <button
              onClick={() => openLegalModal("privacy")}
              className="hover:text-slate-300 transition-colors"
            >
              Privacy Policy
            </button>
            <button
              onClick={() => openLegalModal("terms")}
              className="hover:text-slate-300 transition-colors"
            >
              Terms & Conditions
            </button>
          </div>
        </div>
      </div>

      {/* Legal Information Modal */}
      {legalModalContent && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fadeIn"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white text-slate-900 rounded-2xl max-w-lg w-full p-6 shadow-2xl relative">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="font-bold font-display text-lg text-score-navy-950">
                {legalModalContent.title}
              </h3>
              <button
                onClick={() => setLegalModalContent(null)}
                className="p-1 rounded-full text-slate-400 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="py-4 text-xs sm:text-sm text-slate-600 leading-relaxed">
              {legalModalContent.body}
            </p>
            <div className="text-right pt-2 border-t border-slate-100">
              <button
                onClick={() => setLegalModalContent(null)}
                className="px-4 py-2 bg-score-navy-900 text-white text-xs font-semibold rounded-lg hover:bg-score-royal-700 transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </footer>
  );
}
