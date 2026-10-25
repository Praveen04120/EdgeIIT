import React from "react";
import type { Metadata } from "next";
import { cookies } from "next/headers";
import { ADMIN_COOKIE_NAME, verifyAdminSessionToken } from "@/lib/adminAuth";
import AdminSidebar from "@/components/admin/AdminSidebar";

export const metadata: Metadata = {
  title: "EdgeIIT — Admin Console",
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
  const isAuthenticated = verifyAdminSessionToken(token);

  // When unauthenticated, render children directly (which is the login password gate on /AB/BC/CD/admin)
  // This prevents any admin chrome or sensitive navigation from rendering to unauthenticated visitors
  if (!isAuthenticated) {
    return <div className="min-h-screen bg-[#0A192F]">{children}</div>;
  }

  // When authenticated, render the full admin dashboard shell
  return (
    <div className="min-h-screen bg-[#F8F9FA] text-[#202124] flex flex-col lg:flex-row font-sans selection:bg-[#173F7A] selection:text-white">
      {/* Isolated Left Navigation Sidebar */}
      <AdminSidebar />

      {/* Main Content Area */}
      <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 overflow-y-auto">
        <div className="max-w-7xl mx-auto">{children}</div>
      </main>
    </div>
  );
}
