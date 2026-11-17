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
          "Cache-Control": "no-cache, no-store, max-age=0, must-revalidate",
        },
      }
    );
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to retrieve batch posters";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
