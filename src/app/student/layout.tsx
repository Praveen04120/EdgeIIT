import React from "react";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Student Portal — EdgeIIT",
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
  return <>{children}</>;
}
