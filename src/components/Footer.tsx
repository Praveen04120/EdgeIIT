"use client";

import React from "react";
import Link from "next/link";
import { LogIn, Phone, ArrowRight, ShieldCheck } from "lucide-react";
import ScoreGradeLogo from "./ScoreGradeLogo";

interface FooterProps {
  onOpenLogin: () => void;
  onOpenInquiry: (program?: string) => void;
}

export default function Footer({ onOpenLogin, onOpenInquiry }: FooterProps) {
  return (
    <footer className="bg-score-navy-950 text-slate-300 pt-16 pb-12 border-t border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10 lg:gap-12 pb-14 border-b border-slate-800/80">
          
          {/* Brand Info (4 cols) */}
          <div className="lg:col-span-4 space-y-4">
            <ScoreGradeLogo variant="footer" />
            <p className="text-xs sm:text-sm text-slate-400 leading-relaxed pt-2">
              An education and exam-preparation platform dedicated to JEE and NEET aspirants. Built
              around unlimited 1-on-1 IITian mentorship, structured mock test series, and chapter-wise visual mind maps.
            </p>
            <div className="pt-2 flex flex-col gap-2">
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <ShieldCheck className="w-4 h-4 text-score-cyan-400" />
                <span>Mentored by IITians &middot; Focused on Exam Rigor</span>
              </div>
              <a
                href="tel:+917836829289"
                className="inline-flex items-center gap-2 text-xs font-semibold text-score-cyan-300 hover:text-white transition-colors pt-1"
              >
                <Phone className="w-3.5 h-3.5" />
                <span>Call Admissions: +91 78368 29289</span>
              </a>
            </div>
          </div>

          {/* Quick Navigation (2 cols) */}
          <div className="lg:col-span-2 space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-white">
              Navigation
            </h4>
            <ul className="space-y-2.5 text-xs">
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
                  FAQ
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
              Student Portal & Contact
            </h4>
            <p className="text-xs text-slate-400 leading-relaxed">
              Enrolled students can log in with their Student ID and password to access scheduled test series and mind maps.
            </p>
            <div className="space-y-2.5 pt-1">
              <button
                onClick={onOpenLogin}
                className="w-full py-2.5 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold flex items-center justify-center gap-2 transition-colors border border-slate-700 shadow-xs"
              >
                <LogIn className="w-3.5 h-3.5 text-score-cyan-300" />
                <span>Student Portal Login</span>
              </button>
              <button
                onClick={() => onOpenInquiry("General Guidance Inquiry")}
                className="w-full py-2.5 px-4 rounded-xl bg-score-royal-700 hover:bg-score-royal-600 text-white text-xs font-semibold flex items-center justify-center gap-2 transition-colors shadow-xs"
              >
                <span>Submit Program Inquiry</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
              <a
                href="tel:+917836829289"
                className="w-full py-2 px-3 rounded-xl bg-transparent hover:bg-white/5 text-slate-300 hover:text-white text-xs font-medium flex items-center justify-center gap-2 transition-colors border border-slate-800"
              >
                <Phone className="w-3.5 h-3.5 text-emerald-400" />
                <span>+91 78368 29289</span>
              </a>
            </div>
          </div>

        </div>

        {/* Bottom Legal Bar with Direct Page Links */}
        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <div>
            &copy; {new Date().getFullYear()} ScoreGrade. All rights reserved.
          </div>

          <div className="flex items-center gap-6">
            <Link
              href="/privacy-policy"
              className="hover:text-slate-300 transition-colors"
            >
              Privacy Policy
            </Link>
            <Link
              href="/terms-and-conditions"
              className="hover:text-slate-300 transition-colors"
            >
              Terms & Conditions
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
