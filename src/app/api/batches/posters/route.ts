import { NextResponse } from "next/server";
import { getAllBatchPosters } from "@/lib/batchPosters";

export const dynamic = "force-dynamic";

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
          "Cache-Control": "public, max-age=30, s-maxage=30, stale-while-revalidate=120",
        },
      }
    );
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to retrieve batch posters";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
