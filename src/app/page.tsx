import React from "react";
import { getAllBatchPosters } from "@/lib/batchPosters";
import { getCachedCoursePricing } from "@/lib/coursePricing";
import HomeClient from "@/components/HomeClient";

export const revalidate = 60;

export default async function Home() {
  const [initialPosters, initialPricing] = await Promise.all([
    getAllBatchPosters(),
    getCachedCoursePricing(),
  ]);
  return <HomeClient initialPosters={initialPosters} initialPricing={initialPricing} />;
}
