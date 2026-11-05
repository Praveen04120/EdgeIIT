import { NextResponse } from "next/server";
import fs from "fs";
import path from "path";

/**
 * EdgeIIT IITian Mentorship Weekly Slot Planner PDF Generator
 * Returns single-page landscape PDF embedding the authentic high-resolution planner
 */
export async function GET() {
  try {
    const imagePath = path.join(process.cwd(), "public", "images", "mentorship-weekly-slot-planner.jpg");

    if (!fs.existsSync(imagePath)) {
      return NextResponse.json({ success: false, error: "Mentorship slot planner asset missing" }, { status: 404 });
    }

    const img = fs.readFileSync(imagePath);
    const w = 1024;
    const h = 682;
    const imgLen = img.length;

    const streamContent = "q\n802 0 0 534.3 20 30.35 cm\n/Im1 Do\nQ\n";
    const streamLen = Buffer.byteLength(streamContent);

    let pdf = "%PDF-1.4\n";
    const offsets: number[] = [];

    function addObj(num: number, content: string) {
      offsets[num] = Buffer.byteLength(pdf, "utf8");
      pdf += `${num} 0 obj\n${content}\nendobj\n`;
    }

    addObj(1, "<< /Type /Catalog /Pages 2 0 R >>");
    addObj(2, "<< /Type /Pages /Kids [3 0 R] /Count 1 >>");
    addObj(3, "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 842 595] /Resources << /XObject << /Im1 4 0 R >> >> /Contents 5 0 R >>");

    // Object 4: Image Dictionary & Stream
    offsets[4] = Buffer.byteLength(pdf, "utf8");
    const imgHeader = `4 0 obj\n<< /Type /XObject /Subtype /Image /Width ${w} /Height ${h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${imgLen} >>\nstream\n`;
    const imgFooter = "\nendstream\nendobj\n";

    const part1 = Buffer.from(pdf + imgHeader, "utf8");
    const part3 = Buffer.from(imgFooter, "utf8");

    // Object 5: Content stream placement
    const obj5Offset = part1.length + img.length + part3.length;
    offsets[5] = obj5Offset;
    const obj5Str = `5 0 obj\n<< /Length ${streamLen} >>\nstream\n${streamContent}endstream\nendobj\n`;

    const xrefOffset = obj5Offset + Buffer.byteLength(obj5Str, "utf8");
    let xref = "xref\n0 6\n0000000000 65535 f \n";
    for (let i = 1; i <= 5; i++) {
      xref += String(offsets[i]).padStart(10, "0") + " 00000 n \n";
    }
    const trailer = `trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;

    const finalPdf = Buffer.concat([part1, img, part3, Buffer.from(obj5Str + xref + trailer, "utf8")]);

    return new NextResponse(finalPdf, {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": 'attachment; filename="EdgeIIT-IITian-Mentorship-Weekly-Planner.pdf"',
        "Content-Length": String(finalPdf.length),
        "Cache-Control": "public, max-age=86400, stale-while-revalidate=43200",
      },
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to generate planner PDF";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

