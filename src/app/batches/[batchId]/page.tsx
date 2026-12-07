import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import BatchDetailClient from "@/components/batches/BatchDetailClient";
import { ALL_BATCHES, getBatchById } from "@/lib/batchData";
import { getAllBatchPosters } from "@/lib/batchPosters";
import { getAllAitsSchedules } from "@/lib/aitsSchedules";
import { getCachedCoursePricing } from "@/lib/coursePricing";

export const revalidate = 60;

export async function generateStaticParams() {
  return ALL_BATCHES.map((b) => ({
    batchId: b.id,
  }));
}

interface PageProps {
  params: Promise<{
    batchId: string;
  }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { batchId } = await params;
  const batch = getBatchById(batchId);

  if (!batch) {
    return {
      title: "Batch Not Found | EdgeIIT",
      description: "The requested batch could not be found.",
    };
  }

  // Part 9.3: Dynamic batch metadata reading authoritative latest poster
  const posters = await getAllBatchPosters();
  const rawPosterUrl = posters[batch.id]?.posterUrl || batch.posterUrl;
  const canonicalUrl = `https://edgeiit.in/batches/${batch.id}`;
  const posterUrl = rawPosterUrl.startsWith("http")
    ? rawPosterUrl
    : `https://edgeiit.in${rawPosterUrl.startsWith("/") ? "" : "/"}${rawPosterUrl}`;

  const description = `${batch.tagline} Includes 100+ hours with an IITian every month, 9 Fixed Mock Tests + 20 AITS Weekly Mock Tests (29 total), chapter-wise mind maps, and a 100% money-back guarantee.`;

  return {
    title: `${batch.name} | EdgeIIT Official Program`,
    description,
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      title: `${batch.name} — EdgeIIT`,
      description,
      type: "website",
      url: canonicalUrl,
      siteName: "EdgeIIT",
      images: [
        {
          url: posterUrl,
          width: 1200,
          height: 675,
          alt: `${batch.name} Official Program Poster`,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: `${batch.name} — EdgeIIT`,
      description,
      images: [posterUrl],
    },
  };
}

export default async function BatchPage({ params }: PageProps) {
  const { batchId } = await params;
  const batch = getBatchById(batchId);

  if (!batch) {
    notFound();
  }

  const [initialPosters, initialPricing, initialAitsSchedules] = await Promise.all([
    getAllBatchPosters(),
    getCachedCoursePricing(),
    getAllAitsSchedules(),
  ]);

  return (
    <div className="min-h-screen bg-[#FFFDF9] text-[#202124] flex flex-col">
      <Navbar />
      <main className="flex-1 pt-24 sm:pt-28 pb-16">
        <BatchDetailClient
          batch={batch}
          initialPosters={initialPosters}
          initialPricing={initialPricing}
          initialAitsSchedules={initialAitsSchedules}
        />
      </main>
      <Footer />
    </div>
  );
}

