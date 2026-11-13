import React from "react";
import type { Metadata } from "next";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import BatchesCatalogueClient from "@/components/batches/BatchesCatalogueClient";

export const metadata: Metadata = {
  title: "EdgeIIT Batches | JEE (Main + Advanced) & NEET (UG) Programs",
  description:
    "Explore EdgeIIT structured batch programs for Class 11, Class 12, and Droppers. 100+ hours 1:1 IITian mentorship, 6 CBT mock tests, and a 100% money-back guarantee.",
  openGraph: {
    title: "EdgeIIT Batches — JEE & NEET Foundation, Intensive & Dropper Programs",
    description:
      "100+ hours with IIT Kharagpur mentors every month, exact NTA CBT mock tests, and chapter-wise mind maps.",
    url: "https://edgeiit.in/batches",
  },
};

export default function BatchesPage() {
  return (
    <div className="min-h-screen bg-[#FFFDF9] text-[#202124] flex flex-col">
      <Navbar />
      <main className="flex-1 pt-24 sm:pt-28 pb-16">
        <BatchesCatalogueClient />
      </main>
      <Footer />
    </div>
  );
}
