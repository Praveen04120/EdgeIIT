import React from "react";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Student Portal",
  description: "EdgeIIT Student Portal for authenticated access to test series, CBT exam interface, and chapter mind maps.",
  robots: {
    index: false,
    follow: false,
    nocache: true,
    googleBot: {
      index: false,
      follow: false,
    },
  },
};

export default function StudentLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-[#F8F4EE] text-slate-800 antialiased selection:bg-[#E5CBA9] selection:text-[#173F7A]">
      {children}
    </div>
  );
}
