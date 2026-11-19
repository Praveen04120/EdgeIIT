export const dynamic = "force-dynamic";
export const revalidate = 0;

import { NextResponse } from "next/server";
import { getAllCoursePricing } from "@/lib/coursePricing";

export async function GET() {
  try {
    const pricing = await getAllCoursePricing();
    const now = Date.now();
    return NextResponse.json(
      { success: true, pricing, updatedAt: now },
      {
        headers: {
          "Cache-Control": "public, max-age=0, s-maxage=5, stale-while-revalidate=15, must-revalidate",
        },
      }
    );
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to retrieve course pricing";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
