import { NextResponse } from "next/server";
import fs from "fs";
import path from "path";

/**
 * EdgeIIT IITian Mentorship Weekly Slot Planner PDF Download
 * Returns the authentic multi-page EdgeIIT-IITian-Mentorship-Weekly-Planner.pdf
 */
export async function GET() {
  try {
    const pdfPath = path.join(
      process.cwd(),
      "public",
      "downloads",
      "EdgeIIT-IITian-Mentorship-Weekly-Planner.pdf"
    );

    if (!fs.existsSync(pdfPath)) {
      // Fallback check
      const fallbackPath = path.join(
        process.cwd(),
        "public",
        "EdgeIIT-IITian-Mentorship-Weekly-Planner.pdf"
      );
      if (fs.existsSync(fallbackPath)) {
        const fileBuffer = fs.readFileSync(fallbackPath);
        return new NextResponse(fileBuffer, {
          status: 200,
          headers: {
            "Content-Type": "application/pdf",
            "Content-Disposition": 'attachment; filename="EdgeIIT-IITian-Mentorship-Weekly-Planner.pdf"',
            "Content-Length": String(fileBuffer.length),
            "Cache-Control": "public, max-age=86400, stale-while-revalidate=43200",
          },
        });
      }
      return NextResponse.json(
        { success: false, error: "Mentorship weekly planner PDF missing" },
        { status: 404 }
      );
    }

    const fileBuffer = fs.readFileSync(pdfPath);

    return new NextResponse(fileBuffer, {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": 'attachment; filename="EdgeIIT-IITian-Mentorship-Weekly-Planner.pdf"',
        "Content-Length": String(fileBuffer.length),
        "Cache-Control": "public, max-age=86400, stale-while-revalidate=43200",
      },
    });
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : "Failed to load planner PDF";
    return NextResponse.json(
      { success: false, error: message },
      { status: 500 }
    );
  }
}
