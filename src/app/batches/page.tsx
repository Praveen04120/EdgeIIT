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
    "Explore EdgeIIT structured batch programs for Class 11, Class 12, and Droppers. 100+ hours 1:1 IITian mentorship, 9 Fixed Mock Tests + 20 AITS Weekly Mock Tests (29 total), and a 100% money-back guarantee.",
  alternates: {
    canonical: "/batches",
  },
  openGraph: {
    title: "EdgeIIT Batches — JEE & NEET Programs",
    description:
      "100+ hours with IITian mentors every month, exact NTA CBT mock tests, and chapter-wise mind maps.",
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
