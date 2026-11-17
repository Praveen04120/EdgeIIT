import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import BatchDetailClient from "@/components/batches/BatchDetailClient";
import { ALL_BATCHES, getBatchById } from "@/lib/batchData";
import { getAllBatchPosters } from "@/lib/batchPosters";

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

  return {
    title: `${batch.name} | EdgeIIT Official Program`,
    description: `${batch.tagline} Includes 100+ hours with an IITian every month, 6 full CBT mock tests, chapter-wise mind maps, and a 100% money-back guarantee.`,
    alternates: {
      canonical: `/batches/${batch.id}`,
    },
    openGraph: {
      title: `${batch.name} — EdgeIIT`,
      description: batch.tagline,
      images: [
        {
          url: batch.posterUrl,
          width: 1200,
          height: 675,
          alt: batch.name,
        },
      ],
      url: `https://edgeiit.in/batches/${batch.id}`,
    },
  };
}

export default async function BatchPage({ params }: PageProps) {
  const { batchId } = await params;
  const batch = getBatchById(batchId);

  if (!batch) {
    notFound();
  }

  const initialPosters = await getAllBatchPosters();

  return (
    <div className="min-h-screen bg-[#FFFDF9] text-[#202124] flex flex-col">
      <Navbar />
      <main className="flex-1 pt-24 sm:pt-28 pb-16">
        <BatchDetailClient batch={batch} initialPosters={initialPosters} />
      </main>
      <Footer />
    </div>
  );
}

