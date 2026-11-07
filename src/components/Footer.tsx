"use client";

import React from "react";
import Link from "next/link";
import { LogIn, Phone, ShieldCheck, Calendar, Mail } from "lucide-react";
import ScoreGradeLogo from "./ScoreGradeLogo";
import { BOOKING_URL, CONTACT_PHONE, CONTACT_PHONE_TEL, CONTACT_EMAIL } from "@/data/config";

interface FooterProps {
  onOpenLogin?: () => void;
}

export default function Footer({ onOpenLogin }: FooterProps) {
  return (
    <footer className="bg-[#0C1E38] text-slate-300 pt-16 pb-12 border-t border-[#315C96]/30">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10 lg:gap-12 pb-14 border-b border-[#315C96]/30">
          
          {/* Brand Info (4 cols) */}
          <div className="lg:col-span-4 space-y-4">
            <ScoreGradeLogo variant="footer" />
            <p className="text-xs sm:text-sm text-slate-300/80 leading-relaxed pt-2">
              EdgeIIT (Edge IIT) is an education and exam-preparation platform dedicated to JEE and NEET aspirants. Built
              around 1-on-1 mentorship from an IITian, structured mock test series, and chapter-wise visual mind maps.
            </p>
            <div className="pt-2 flex flex-col gap-2.5">
              <div className="flex items-center gap-2 text-xs text-[#E5CBA9]">
                <ShieldCheck className="w-4 h-4 text-[#E5CBA9]" />
                <span>Mentored by IITians &middot; Exam Rigor</span>
              </div>
              <a
                href={`tel:${CONTACT_PHONE_TEL}`}
                className="inline-flex items-center gap-2 text-xs font-semibold text-slate-200 hover:text-white transition-colors pt-0.5"
              >
                <Phone className="w-3.5 h-3.5 text-[#E5CBA9]" />
                <span>Call Admissions: {CONTACT_PHONE}</span>
              </a>
              <a
                href={`mailto:${CONTACT_EMAIL}`}
                className="inline-flex items-center gap-2 text-xs font-semibold text-slate-200 hover:text-[#E5CBA9] transition-colors"
              >
                <Mail className="w-3.5 h-3.5 text-[#E5CBA9]" />
                <span>Email: {CONTACT_EMAIL}</span>
              </a>
            </div>
          </div>

          {/* Quick Navigation (2 cols) */}
          <div className="lg:col-span-2 space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-white">
              Navigation
            </h4>
            <ul className="space-y-2 text-xs text-slate-300">
              <li>
                <Link href="/jee-preparation" className="hover:text-[#E5CBA9] transition-colors">
                  JEE Preparation
                </Link>
              </li>
              <li>
                <Link href="/neet-preparation" className="hover:text-[#E5CBA9] transition-colors">
                  NEET Preparation
                </Link>
              </li>
              <li>
                <Link href="/jee-test-series" className="hover:text-[#E5CBA9] transition-colors">
                  JEE CBT Mock Tests
                </Link>
              </li>
              <li>
                <Link href="/neet-test-series" className="hover:text-[#E5CBA9] transition-colors">
                  NEET Mock Test Series
                </Link>
              </li>
              <li>
                <Link href="/iitian-mentorship" className="hover:text-[#E5CBA9] transition-colors">
                  1-on-1 IITian Mentorship
                </Link>
              </li>
              <li>
                <Link href="/mind-maps-formula-sheets" className="hover:text-[#E5CBA9] transition-colors">
                  Mind Maps & Formula Sheets
                </Link>
              </li>
              <li>
                <Link href="/#why-edgeiit" className="hover:text-[#E5CBA9] transition-colors">
                  Why EdgeIIT
                </Link>
              </li>
              <li>
                <Link href="/#faq" className="hover:text-[#E5CBA9] transition-colors">
                  Frequently Asked Questions
                </Link>
              </li>
            </ul>
          </div>

          {/* Programs (3 cols) */}
          <div className="lg:col-span-3 space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-white">
              Our Programs
            </h4>
            <ul className="space-y-2 text-xs text-slate-300">
              <li>
                <Link
                  href="/#jee-11"
                  onClick={() => {
                    if (typeof window !== "undefined") {
                      window.dispatchEvent(new CustomEvent("scoregrade:select-program", { detail: { exam: "JEE", batchId: "jee-11" } }));
                    }
                  }}
                  className="hover:text-[#E5CBA9] block transition-colors"
                >
                  JEE Class 11th Batch
                </Link>
              </li>
              <li>
                <Link
                  href="/#jee-12"
                  onClick={() => {
                    if (typeof window !== "undefined") {
                      window.dispatchEvent(new CustomEvent("scoregrade:select-program", { detail: { exam: "JEE", batchId: "jee-12" } }));
                    }
                  }}
                  className="hover:text-[#E5CBA9] block transition-colors"
                >
                  JEE Class 12th Batch
                </Link>
              </li>
              <li>
                <Link
                  href="/#jee-dropper"
                  onClick={() => {
                    if (typeof window !== "undefined") {
                      window.dispatchEvent(new CustomEvent("scoregrade:select-program", { detail: { exam: "JEE", batchId: "jee-dropper" } }));
                    }
                  }}
                  className="hover:text-[#E5CBA9] block transition-colors"
                >
                  JEE Dropper Batch
                </Link>
              </li>
              <li>
                <Link
                  href="/#neet-11"
                  onClick={() => {
                    if (typeof window !== "undefined") {
                      window.dispatchEvent(new CustomEvent("scoregrade:select-program", { detail: { exam: "NEET", batchId: "neet-11" } }));
                    }
                  }}
                  className="hover:text-[#E5CBA9] block transition-colors"
                >
                  NEET Class 11th Batch
                </Link>
              </li>
              <li>
                <Link
                  href="/#neet-12"
                  onClick={() => {
                    if (typeof window !== "undefined") {
                      window.dispatchEvent(new CustomEvent("scoregrade:select-program", { detail: { exam: "NEET", batchId: "neet-12" } }));
                    }
                  }}
                  className="hover:text-[#E5CBA9] block transition-colors"
                >
                  NEET Class 12th Batch
                </Link>
              </li>
              <li>
                <Link
                  href="/#neet-dropper"
                  onClick={() => {
                    if (typeof window !== "undefined") {
                      window.dispatchEvent(new CustomEvent("scoregrade:select-program", { detail: { exam: "NEET", batchId: "neet-dropper" } }));
                    }
                  }}
                  className="hover:text-[#E5CBA9] block transition-colors"
                >
                  NEET Dropper Batch
                </Link>
              </li>
            </ul>
          </div>

          {/* Portal & Contact (3 cols) */}
          <div className="lg:col-span-3 space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-white">
              Student Portal & Free Counselling
            </h4>
            <p className="text-xs text-slate-300/80 leading-relaxed">
              Book a free counselling session or log in to access scheduled test series and mind maps.
            </p>
            <div className="space-y-2.5 pt-1">
              <a
                href={BOOKING_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full py-2.5 px-4 rounded-xl bg-[#E5CBA9] hover:bg-[#F1E4D2] text-[#173F7A] text-xs font-bold flex items-center justify-center gap-2 transition-colors shadow-xs"
              >
                <Calendar className="w-3.5 h-3.5" />
                <span>Book Free Counselling</span>
              </a>

              {onOpenLogin ? (
                <button
                  type="button"
                  onClick={onOpenLogin}
                  className="w-full py-2.5 px-4 rounded-xl bg-[#173F7A] hover:bg-[#315C96] text-white text-xs font-semibold flex items-center justify-center gap-2 transition-colors border border-[#315C96]/50 shadow-xs"
                >
                  <LogIn className="w-3.5 h-3.5 text-[#E5CBA9]" />
                  <span>Student Portal Login</span>
                </button>
              ) : (
                <Link
                  href="/student"
                  className="w-full py-2.5 px-4 rounded-xl bg-[#173F7A] hover:bg-[#315C96] text-white text-xs font-semibold flex items-center justify-center gap-2 transition-colors border border-[#315C96]/50 shadow-xs"
                >
                  <LogIn className="w-3.5 h-3.5 text-[#E5CBA9]" />
                  <span>Student Portal Login</span>
                </Link>
              )}
            </div>
          </div>

        </div>

        {/* Bottom Legal Bar with Direct Page Links */}
        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400">
          <div>
            &copy; {new Date().getFullYear()} EdgeIIT. All rights reserved.
          </div>

          <div className="flex flex-wrap items-center gap-5 sm:gap-6">
            <a
              href={`mailto:${CONTACT_EMAIL}`}
              className="text-[#E5CBA9] hover:underline transition-colors"
            >
              {CONTACT_EMAIL}
            </a>
            <Link
              href="/privacy-policy"
              className="hover:text-white transition-colors"
            >
              Privacy Policy
            </Link>
            <Link
              href="/terms-and-conditions"
              className="hover:text-white transition-colors"
            >
              Terms & Conditions
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
