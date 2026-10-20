"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { Menu, X, LogIn, ChevronRight, Phone } from "lucide-react";
import ScoreGradeLogo from "./ScoreGradeLogo";

interface NavbarProps {
  onOpenLogin: () => void;
  onOpenInquiry: () => void;
}

export default function Navbar({ onOpenLogin, onOpenInquiry }: NavbarProps) {
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const navLinks = [
    { name: "Programs", href: "#programs" },
    { name: "How It Works", href: "#how-it-works" },
    { name: "Mentorship", href: "#mentorship" },
    { name: "Why ScoreGrade", href: "#why-scoregrade" },
    { name: "About Us", href: "#about" },
    { name: "FAQ", href: "#faq" },
  ];

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-40 transition-all duration-300 ${
        isScrolled
          ? "bg-white/95 backdrop-blur-md shadow-sm border-b border-slate-100 py-2.5 sm:py-3"
          : "bg-white/90 backdrop-blur-sm py-3 sm:py-4"
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between">
          {/* Logo */}
          <Link href="/" className="group flex items-center py-1">
            <ScoreGradeLogo variant="header" />
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden lg:flex items-center gap-7 text-sm font-medium text-slate-700">
            {navLinks.map((link) => (
              <a
                key={link.name}
                href={link.href}
                className="hover:text-score-royal-600 transition-colors duration-200"
              >
                {link.name}
              </a>
            ))}
          </nav>

          {/* Action CTAs */}
          <div className="hidden sm:flex items-center gap-2.5 sm:gap-3">
            <a
              href="tel:+917836829289"
              className="px-3 py-1.5 text-xs font-semibold text-slate-600 hover:text-score-royal-600 transition-colors flex items-center gap-1.5"
            >
              <Phone className="w-3.5 h-3.5 text-emerald-600" />
              <span>+91 78368 29289</span>
            </a>

            <button
              onClick={onOpenLogin}
              className="px-3.5 py-2 text-xs sm:text-sm font-semibold text-score-navy-900 hover:text-score-royal-600 transition-colors flex items-center gap-1.5 min-h-[40px]"
            >
              <LogIn className="w-4 h-4 text-score-royal-600" />
              <span>Login</span>
            </button>

            <button
              onClick={onOpenInquiry}
              className="px-4 sm:px-5 py-2 sm:py-2.5 rounded-full bg-score-navy-900 hover:bg-score-royal-700 text-white text-xs sm:text-sm font-semibold transition-all shadow-sm hover:shadow flex items-center gap-1.5 group min-h-[40px]"
            >
              <span>Program Inquiry</span>
              <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
            </button>
          </div>

          {/* Mobile Menu & Quick Login Buttons */}
          <div className="flex sm:hidden items-center gap-2">
            <button
              onClick={onOpenLogin}
              className="px-2.5 py-1.5 text-xs font-semibold text-score-navy-900 border border-slate-200 rounded-lg min-h-[38px] flex items-center gap-1"
            >
              <LogIn className="w-3.5 h-3.5 text-score-royal-600" />
              <span>Login</span>
            </button>
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              aria-label="Toggle navigation menu"
              className="p-2 rounded-lg text-slate-700 hover:bg-slate-100 transition-colors min-h-[38px] min-w-[38px] flex items-center justify-center"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden bg-white border-b border-slate-200 shadow-xl px-4 pt-3 pb-6 animate-fadeIn">
          <nav className="flex flex-col space-y-2">
            {navLinks.map((link) => (
              <a
                key={link.name}
                href={link.href}
                onClick={() => setMobileMenuOpen(false)}
                className="px-3 py-2 text-base font-medium text-slate-700 hover:text-score-royal-600 hover:bg-slate-50 rounded-lg transition-colors"
              >
                {link.name}
              </a>
            ))}
            <div className="pt-3 border-t border-slate-100 flex flex-col gap-2.5">
              <a
                href="tel:+917836829289"
                className="w-full py-2.5 px-4 rounded-xl bg-slate-50 border border-slate-200 text-slate-800 font-semibold text-sm flex items-center justify-center gap-2"
              >
                <Phone className="w-4 h-4 text-emerald-600" />
                <span>Call Us: +91 78368 29289</span>
              </a>

              <button
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenLogin();
                }}
                className="w-full py-2.5 px-4 rounded-xl border border-slate-200 text-slate-800 font-semibold text-sm flex items-center justify-center gap-2"
              >
                <LogIn className="w-4 h-4 text-score-royal-600" />
                <span>Student Portal Login</span>
              </button>

              <button
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenInquiry();
                }}
                className="w-full py-2.5 px-4 rounded-xl bg-score-navy-900 text-white font-semibold text-sm flex items-center justify-center gap-2"
              >
                <span>Submit Program Inquiry</span>
              </button>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
