"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { Menu, X, LogIn, ChevronRight, Phone, Mail } from "lucide-react";
import ScoreGradeLogo from "./ScoreGradeLogo";
import { CONTACT_PHONE, CONTACT_PHONE_TEL, CONTACT_EMAIL } from "@/data/config";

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
    { name: "Programs", href: "/#programs" },
    { name: "Mentorship", href: "/#mentorship" },
    { name: "How It Works", href: "/#how-it-works" },
    { name: "Why EdgeIIT", href: "/#why-edgeiit" },
    { name: "About Us", href: "/#about" },
    { name: "FAQ", href: "/#faq" },
  ];

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-40 transition-all duration-300 ${
        isScrolled
          ? "bg-[#FFFDF9]/95 backdrop-blur-md shadow-sm border-b border-[#315C96]/20 py-2.5 sm:py-3"
          : "bg-[#FFFDF9]/90 backdrop-blur-sm py-3 sm:py-4 border-b border-[#315C96]/10"
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between gap-4">
          {/* Logo */}
          <Link
            href="/"
            className="group flex items-center py-1 flex-shrink-0"
            title="EdgeIIT (Edge IIT) — Official Website"
            aria-label="EdgeIIT (Edge IIT) Homepage"
          >
            <ScoreGradeLogo variant="header" />
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden lg:flex items-center gap-5 xl:gap-7 text-sm font-semibold text-[#202124] flex-shrink-0">
            {navLinks.map((link) => (
              <a
                key={link.name}
                href={link.href}
                className="hover:text-[#173F7A] transition-colors duration-200"
              >
                {link.name}
              </a>
            ))}
          </nav>

          {/* Action CTAs */}
          <div className="hidden sm:flex items-center gap-2 sm:gap-2.5 lg:gap-3 flex-shrink-0">
            <a
              href={`tel:${CONTACT_PHONE_TEL}`}
              className="px-3 py-1.5 text-xs font-semibold text-[#202124] hover:text-[#173F7A] transition-colors flex items-center gap-1.5"
            >
              <Phone className="w-3.5 h-3.5 text-[#315C96]" />
              <span>{CONTACT_PHONE}</span>
            </a>

            <button
              onClick={onOpenLogin}
              className="px-3.5 py-2 text-xs sm:text-sm font-semibold text-[#173F7A] hover:bg-[#F1E4D2]/60 rounded-xl transition-colors flex items-center gap-1.5 min-h-[40px]"
            >
              <LogIn className="w-4 h-4 text-[#315C96]" />
              <span>Login</span>
            </button>

            <button
              onClick={onOpenInquiry}
              className="px-4 sm:px-5 py-2 sm:py-2.5 rounded-full bg-[#173F7A] hover:bg-[#1E4D8F] text-[#FFFDF9] text-xs sm:text-sm font-semibold transition-all shadow-sm hover:shadow flex items-center gap-1.5 group min-h-[40px] border border-[#315C96]/40"
            >
              <span>Program Inquiry</span>
              <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
            </button>
          </div>

          {/* Mobile Menu & Quick Login Buttons */}
          <div className="flex sm:hidden items-center gap-2">
            <button
              onClick={onOpenLogin}
              className="px-2.5 py-1.5 text-xs font-semibold text-[#173F7A] border border-[#315C96]/30 bg-[#FFFDF9] rounded-lg min-h-[38px] flex items-center gap-1"
            >
              <LogIn className="w-3.5 h-3.5 text-[#315C96]" />
              <span>Login</span>
            </button>
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              aria-label="Toggle navigation menu"
              className="p-2 rounded-lg text-[#173F7A] hover:bg-[#F1E4D2] transition-colors min-h-[38px] min-w-[38px] flex items-center justify-center border border-[#315C96]/20"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden bg-[#FFFDF9] border-b border-[#315C96]/20 shadow-xl px-4 pt-3 pb-6 animate-fadeIn">
          <nav className="flex flex-col space-y-2">
            {navLinks.map((link) => (
              <a
                key={link.name}
                href={link.href}
                onClick={() => setMobileMenuOpen(false)}
                className="px-3 py-2 text-base font-semibold text-[#202124] hover:text-[#173F7A] hover:bg-[#F1E4D2]/60 rounded-lg transition-colors"
              >
                {link.name}
              </a>
            ))}
            <div className="pt-3 border-t border-[#315C96]/20 flex flex-col gap-2.5">
              <a
                href={`tel:${CONTACT_PHONE_TEL}`}
                className="w-full py-2.5 px-4 rounded-xl bg-[#F1E4D2] border border-[#315C96]/30 text-[#173F7A] font-bold text-sm flex items-center justify-center gap-2"
              >
                <Phone className="w-4 h-4 text-[#315C96]" />
                <span>Call Us: {CONTACT_PHONE}</span>
              </a>

              <a
                href={`mailto:${CONTACT_EMAIL}`}
                className="w-full py-2 px-4 rounded-xl bg-white border border-[#315C96]/30 text-[#173F7A] font-semibold text-xs flex items-center justify-center gap-2 hover:bg-[#F1E4D2]/40 transition-colors"
              >
                <Mail className="w-3.5 h-3.5 text-[#315C96]" />
                <span>Email: {CONTACT_EMAIL}</span>
              </a>

              <button
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenLogin();
                }}
                className="w-full py-2.5 px-4 rounded-xl border border-[#315C96]/30 bg-[#FFFDF9] text-[#173F7A] font-semibold text-sm flex items-center justify-center gap-2"
              >
                <LogIn className="w-4 h-4 text-[#315C96]" />
                <span>Student Portal Login</span>
              </button>

              <button
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenInquiry();
                }}
                className="w-full py-2.5 px-4 rounded-xl bg-[#173F7A] text-[#FFFDF9] font-semibold text-sm flex items-center justify-center gap-2 shadow-sm"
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
