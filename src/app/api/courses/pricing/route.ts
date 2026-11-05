import { NextResponse } from "next/server";
import { getAllCoursePricing } from "@/lib/coursePricing";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const pricing = await getAllCoursePricing();
    return NextResponse.json({ success: true, pricing });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to retrieve course pricing";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
