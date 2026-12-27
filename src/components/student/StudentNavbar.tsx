"use client";

import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  FileQuestion,
  BrainCircuit,
  BarChart3,
  CalendarCheck,
  Trophy,
  LogOut,
  User,
  GraduationCap,
  Menu,
  X,
  ExternalLink,
} from "lucide-react";

interface StudentNavbarProps {
  student: {
    studentId: string;
    fullName: string;
    course?: string;
    batch?: string;
    isImpersonated?: boolean;
    supportMode?: "admin" | "mentor";
    hasPublishedAits?: boolean;
  };
}

export default function StudentNavbar({ student }: StudentNavbarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const navLinks = [
    { label: "Dashboard", href: "/student", icon: LayoutDashboard },
    { label: "CBT Tests", href: "/student/tests", icon: FileQuestion },
    ...(student.hasPublishedAits ? [{ label: "AITS", href: "/student/aits", icon: Trophy }] : []),
    { label: "Mind Maps", href: "/student/mind-maps", icon: BrainCircuit },
    { label: "Performance", href: "/student/analytics", icon: BarChart3 },
    { label: "IITian Counselling", href: "/student/counselling", icon: CalendarCheck },
  ];

  const handleLogout = async () => {
    setIsLoggingOut(true);
    try {
      await fetch("/api/student/logout", { method: "POST" });
      router.push("/");
      router.refresh();
    } catch {
      window.location.href = "/";
    }
  };

  const isMentorView = student.isImpersonated && student.supportMode === "mentor";

  const handleExitSupportSession = async () => {
    try {
      await fetch("/api/student/logout", { method: "POST" });
    } finally {
      window.location.href = isMentorView ? "/AB/BC/CD/mentor" : "/AB/BC/CD/admin/students";
    }
  };

  return (
    <header className="sticky top-0 z-40 bg-[#F8F4EE]/95 backdrop-blur-md border-b border-[#315C96]/20 shadow-xs">
      {/* Support / Mentor View Mode Banner */}
      {student.isImpersonated && (
        <div className="bg-gradient-to-r from-amber-500 to-amber-600 text-amber-950 px-4 py-2 text-xs font-bold flex items-center justify-between border-b border-amber-600/40 shadow-xs">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-red-600 animate-ping" />
            <span className="tracking-wide">
              {isMentorView ? "Mentor View Mode — Assigned Student: " : "🛡️ Administrator Support Mode — Inspected Student: "}
              <span className="underline">{student.fullName}</span> ({student.studentId})
            </span>
          </div>
          <button
            onClick={handleExitSupportSession}
            className="px-3 py-1 rounded-lg bg-amber-950 hover:bg-black text-amber-100 font-bold text-[11px] transition-colors flex items-center gap-1.5 shadow-xs"
          >
            <span>{isMentorView ? "Exit & Return to Mentor Portal" : "Exit & Return to Admin"}</span>
            <ExternalLink className="w-3 h-3 text-amber-300" />
          </button>
        </div>
      )}
      {/* Top Banner: Branding + Student Info + Logout */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 gap-4">
          {/* Logo & Portal Tag */}
          <div className="flex items-center gap-3">
            <Link href="/student" className="flex items-center py-1">
              <Image
                src="/images/logo-horizontal-transparent.png"
                alt="EdgeIIT"
                width={150}
                height={42}
                className="h-8 sm:h-9 w-auto object-contain"
                priority
              />
            </Link>
            <span className="hidden sm:inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-[#173F7A]/10 text-[#173F7A] border border-[#173F7A]/20">
              Student Portal
            </span>
          </div>

          {/* Student Info Pill & Logout */}
          <div className="flex items-center gap-2 sm:gap-4">
            <div className="hidden md:flex items-center gap-3 px-3 py-1.5 rounded-xl bg-[#F1E4D2]/40 border border-[#315C96]/20 text-xs">
              <div className="w-7 h-7 rounded-lg bg-[#173F7A] text-[#FFFDF9] flex items-center justify-center font-bold">
                <User className="w-3.5 h-3.5" />
              </div>
              <div className="text-left">
                <p className="font-bold text-[#173F7A] leading-tight line-clamp-1">
                  {student.fullName}
                </p>
                <div className="flex items-center gap-2 text-[10px] text-slate-500 font-mono">
                  <span>{student.studentId}</span>
                  {student.batch && (
                    <>
                      <span>•</span>
                      <span className="text-[#315C96] font-semibold font-sans">{student.batch}</span>
                    </>
                  )}
                </div>
              </div>
            </div>

            <button
              onClick={handleLogout}
              disabled={isLoggingOut}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-slate-600 hover:text-red-600 hover:bg-red-50 border border-slate-200 hover:border-red-200 transition-colors"
              title="Logout from student portal"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{isLoggingOut ? "Logging out..." : "Logout"}</span>
            </button>

            {/* Mobile menu button */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 rounded-xl text-[#173F7A] hover:bg-[#F1E4D2]/60 transition-colors md:hidden"
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Secondary Nav Bar for Desktop */}
      <div className="hidden md:block border-t border-slate-100 bg-[#F8F4EE]/60">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <nav className="flex items-center gap-1 overflow-x-auto py-1">
            {navLinks.map((item) => {
              const Icon = item.icon;
              const isActive =
                item.href === "/student"
                  ? pathname === "/student"
                  : pathname.startsWith(item.href);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-all ${isActive
                      ? "bg-[#173F7A] text-[#FFFDF9] shadow-xs"
                      : "text-slate-600 hover:text-[#173F7A] hover:bg-[#F1E4D2]/40"
                    }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>
      </div>

      {/* Mobile Drawer Menu */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-slate-200 bg-[#F8F4EE] px-4 pt-3 pb-5 space-y-3 animate-fadeIn">
          {/* Student Profile snippet */}
          <div className="p-3 rounded-xl bg-[#F1E4D2]/50 border border-[#315C96]/20">
            <p className="font-bold text-sm text-[#173F7A]">{student.fullName}</p>
            <p className="text-xs font-mono text-slate-500 mt-0.5">{student.studentId}</p>
            {student.batch && (
              <p className="text-xs text-[#315C96] font-semibold mt-1 flex items-center gap-1">
                <GraduationCap className="w-3.5 h-3.5" />
                {student.batch}
              </p>
            )}
          </div>

          <nav className="grid grid-cols-1 gap-1">
            {navLinks.map((item) => {
              const Icon = item.icon;
              const isActive =
                item.href === "/student"
                  ? pathname === "/student"
                  : pathname.startsWith(item.href);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-colors ${isActive
                      ? "bg-[#173F7A] text-[#FFFDF9]"
                      : "text-slate-700 hover:bg-[#F1E4D2]/40"
                    }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>
      )}
    </header>
  );
}
