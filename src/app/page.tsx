import React from "react";
import { getAllBatchPosters } from "@/lib/batchPosters";
import HomeClient from "@/components/HomeClient";

export const revalidate = 60;

export default async function Home() {
  const initialPosters = await getAllBatchPosters();
  return <HomeClient initialPosters={initialPosters} />;
}
