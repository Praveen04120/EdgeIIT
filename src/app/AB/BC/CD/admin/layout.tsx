import React from "react";
import type { Metadata } from "next";
import { cookies } from "next/headers";
import { ADMIN_COOKIE_NAME } from "@/lib/adminAuth";
import { getVerifiedAdminSession } from "@/lib/adminAuthGuard";
import AdminSidebar from "@/components/admin/AdminSidebar";
import AdminLoginGate from "@/components/admin/AdminLoginGate";

export const metadata: Metadata = {
  title: "Admin Console",
  description: "Internal administrative management console for EdgeIIT.",
  robots: {
    index: false,
    follow: false,
  },
};

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
  const session = await getVerifiedAdminSession(token);

  // When unauthenticated or session invalidated by password rotation, render login gate
  // without exposing any admin chrome or protected navigation
  if (!session.valid || !session.role) {
    return (
      <div className="min-h-screen bg-[#0A192F]">
        <AdminLoginGate />
      </div>
    );
  }

  // When authenticated, render the full admin dashboard shell with role-aware sidebar
  return (
    <div className="min-h-screen bg-[#F8F9FA] text-[#202124] flex flex-col lg:flex-row font-sans selection:bg-[#173F7A] selection:text-white">
      {/* Isolated Left Navigation Sidebar */}
      <AdminSidebar role={session.role} />

      {/* Main Content Area */}
      <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 overflow-y-auto">
        <div className="max-w-7xl mx-auto">{children}</div>
      </main>
    </div>
  );
}
