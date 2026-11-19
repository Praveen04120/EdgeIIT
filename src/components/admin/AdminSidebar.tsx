"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import Image from "next/image";
import {
  LayoutDashboard,
  Users,
  GraduationCap,
  FileQuestion,
  BrainCircuit,
  FolderTree,
  CalendarCheck,
  Settings,
  LogOut,
  Menu,
  X,
  ShieldCheck,
  ExternalLink,
  TicketPercent,
  Layers,
} from "lucide-react";

const ADMIN_BASE = "/AB/BC/CD/admin";

interface NavItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  key?: string;
}

const SUPER_ADMIN_NAV_ITEMS: NavItem[] = [
  { label: "Overview", href: ADMIN_BASE, icon: LayoutDashboard },
  { label: "Students & Access", href: `${ADMIN_BASE}/students`, icon: Users },
  { label: "Batches", href: `${ADMIN_BASE}/courses`, icon: GraduationCap },
  { label: "Coupon Codes", href: `${ADMIN_BASE}/coupons`, icon: TicketPercent },
  { label: "Tests & Question Bank", href: `${ADMIN_BASE}/tests`, icon: FileQuestion },
  { label: "Mind Maps", href: `${ADMIN_BASE}/mind-maps`, icon: BrainCircuit },
  { label: "Resource Assignments", href: `${ADMIN_BASE}/resources`, icon: FolderTree },
  { label: "Counselling Links", href: `${ADMIN_BASE}/counselling`, icon: CalendarCheck },
  { label: "Settings", href: `${ADMIN_BASE}/settings`, icon: Settings },
];

const TEST_MANAGER_NAV_ITEMS: NavItem[] = [
  { label: "Test Management", href: `${ADMIN_BASE}/tests`, icon: FileQuestion, key: "tests" },
  { label: "Question Bank", href: `${ADMIN_BASE}/tests?tab=bank`, icon: Layers, key: "bank" },
];

interface AdminSidebarProps {
  role?: "super_admin" | "test_manager";
}

export default function AdminSidebar({ role = "super_admin" }: AdminSidebarProps) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const isTestManager = role === "test_manager";
  const navItems = isTestManager ? TEST_MANAGER_NAV_ITEMS : SUPER_ADMIN_NAV_ITEMS;
  const homeHref = isTestManager ? `${ADMIN_BASE}/tests` : ADMIN_BASE;
  const currentTab = searchParams ? searchParams.get("tab") : null;

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await fetch("/api/admin/logout", { method: "POST" });
    } catch {
      // ignore
    } finally {
      window.location.href = ADMIN_BASE;
    }
  };

  const NavContent = () => (
    <div className="flex flex-col h-full bg-[#102A54] text-[#FFFDF9] select-none">
      {/* Brand Header */}
      <div className="p-5 border-b border-[#315C96]/30 flex items-center justify-between">
        <Link href={homeHref} className="flex flex-col gap-1">
          <div className="relative">
            <Image
              src="/images/logo-footer-transparent.png"
              alt="EdgeIIT Logo"
              width={140}
              height={42}
              className="h-8 w-auto object-contain"
              priority
            />
          </div>
          <div className="flex items-center gap-1.5 mt-1">
            <span
              className={`text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-md border ${
                isTestManager
                  ? "bg-emerald-950/60 text-emerald-300 border-emerald-500/40"
                  : "bg-[#173F7A]/80 text-[#E5CBA9] border-[#E5CBA9]/30"
              }`}
            >
              {isTestManager ? "Test Manager" : "Admin Console"}
            </span>
            <span className="text-[10px] text-emerald-400 font-semibold flex items-center gap-1">
              <ShieldCheck className="w-3 h-3" /> Secure
            </span>
          </div>
        </Link>
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          let isActive = false;

          if (isTestManager) {
            if (item.key === "bank") {
              isActive = pathname === `${ADMIN_BASE}/tests` && currentTab === "bank";
            } else {
              isActive = pathname === `${ADMIN_BASE}/tests` && currentTab !== "bank";
            }
          } else {
            isActive =
              item.href === ADMIN_BASE
                ? pathname === ADMIN_BASE || pathname === `${ADMIN_BASE}/`
                : pathname.startsWith(item.href);
          }

          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all group ${
                isActive
                  ? "bg-[#173F7A] text-[#FFFDF9] border border-[#E5CBA9]/40 shadow-sm"
                  : "text-slate-300 hover:text-white hover:bg-white/5"
              }`}
            >
              <div className="flex items-center gap-3">
                <Icon
                  className={`w-4 h-4 transition-colors ${
                    isActive ? "text-[#E5CBA9]" : "text-slate-400 group-hover:text-white"
                  }`}
                />
                <span>{item.label}</span>
              </div>
            </Link>
          );
        })}
      </nav>

      {/* Footer Actions (Public Site Link + Logout) */}
      <div className="p-3 border-t border-[#315C96]/30 space-y-2">
        <a
          href="/"
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center justify-between px-3.5 py-2 rounded-xl text-xs font-medium text-slate-300 hover:text-white hover:bg-white/5 transition-colors"
        >
          <span className="flex items-center gap-2">
            <ExternalLink className="w-3.5 h-3.5 text-[#E5CBA9]" />
            View Live Website
          </span>
          <span className="text-[10px] text-slate-400">Public</span>
        </a>

        <button
          onClick={handleLogout}
          disabled={loggingOut}
          className="w-full flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl bg-red-500/10 hover:bg-red-500/20 text-red-300 hover:text-red-200 text-xs font-bold transition-all border border-red-500/30 active:scale-98"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>{loggingOut ? "Signing out..." : "Log Out"}</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Mobile Top Navigation Toggle */}
      <div className="lg:hidden bg-[#102A54] border-b border-[#315C96]/30 px-4 py-3 flex items-center justify-between text-white sticky top-0 z-40">
        <div className="flex items-center gap-2">
          <Image
            src="/images/logo-footer-transparent.png"
            alt="EdgeIIT"
            width={110}
            height={32}
            className="h-6 w-auto object-contain"
          />
          <span className="text-[10px] font-bold uppercase tracking-wider text-[#E5CBA9] px-1.5 py-0.5 rounded bg-[#173F7A]">
            {isTestManager ? "Test Manager" : "Admin"}
          </span>
        </div>

        <button
          onClick={() => setMobileOpen(!mobileOpen)}
          aria-label="Toggle navigation menu"
          className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition-colors"
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative w-64 max-w-xs h-full bg-[#102A54] shadow-2xl z-10">
            <NavContent />
          </div>
        </div>
      )}

      {/* Desktop Sidebar (Permanent) */}
      <aside className="hidden lg:block w-64 h-screen sticky top-0 flex-shrink-0 border-r border-[#315C96]/30 shadow-md">
        <NavContent />
      </aside>
    </>
  );
}
