import React from "react";
import type { Metadata } from "next";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import BatchesCatalogueClient from "@/components/batches/BatchesCatalogueClient";
import { getAllBatchPosters } from "@/lib/batchPosters";
import { getCachedCoursePricing } from "@/lib/coursePricing";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "EdgeIIT Batches | JEE (Main + Advanced) & NEET (UG) Programs",
  description:
    "Explore EdgeIIT structured batch programs for Class 11, Class 12, and Droppers. Personal 1:1 IITian Mentorship, 10 Full-Syllabus Mock Tests with Rank & Percentile Predictor, Chapter-wise Mind Maps, and a 100% money-back guarantee.",
  alternates: {
    canonical: "/batches",
  },
  openGraph: {
    title: "EdgeIIT Batches — JEE & NEET Programs",
    description:
      "Personal 1:1 IITian Mentorship, 10 Full-Syllabus Mock Tests with Rank & Percentile Predictor, and Chapter-wise Mind Maps.",
    url: "https://edgeiit.in/batches",
  },
};

export default async function BatchesPage() {
  const [initialPosters, initialPricing] = await Promise.all([
    getAllBatchPosters(),
    getCachedCoursePricing(),
  ]);

  return (
    <div className="min-h-screen bg-[#FFFDF9] text-[#202124] flex flex-col">
      <Navbar />
      <main className="flex-1 pt-24 sm:pt-28 pb-16">
        <BatchesCatalogueClient initialPosters={initialPosters} initialPricing={initialPricing} />
      </main>
      <Footer />
    </div>
  );
}
