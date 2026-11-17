import { NextResponse } from "next/server";
import { getAllCoursePricing } from "@/lib/coursePricing";

export const revalidate = 60;

export async function GET() {
  try {
    const pricing = await getAllCoursePricing();
    return NextResponse.json(
      { success: true, pricing },
      {
        headers: {
          "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300",
        },
      }
    );
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to retrieve course pricing";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
