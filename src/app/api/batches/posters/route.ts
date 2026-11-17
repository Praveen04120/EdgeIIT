import { NextResponse } from "next/server";
import { getAllBatchPosters } from "@/lib/batchPosters";

export const revalidate = 60;

export async function GET() {
  try {
    const posters = await getAllBatchPosters();
    return NextResponse.json(
      {
        success: true,
        posters,
      },
      {
        headers: {
          "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300",
        },
      }
    );
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to retrieve batch posters";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
