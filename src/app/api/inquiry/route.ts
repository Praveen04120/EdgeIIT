import { NextRequest, NextResponse } from "next/server";

// Allowed program options directly matching InquiryModal.tsx (supports both canonical and batch display names)
const CANONICAL_PROGRAMS: Record<string, string> = {
  "JEE — Class 11": "JEE — Class 11",
  "JEE — Class 11 Batch": "JEE — Class 11",
  "JEE — Class 12": "JEE — Class 12",
  "JEE — Class 12 Batch": "JEE — Class 12",
  "JEE — Dropper": "JEE — Dropper",
  "JEE — Dropper Batch": "JEE — Dropper",
  "NEET — Class 11": "NEET — Class 11",
  "NEET — Class 11 Batch": "NEET — Class 11",
  "NEET — Class 12": "NEET — Class 12",
  "NEET — Class 12 Batch": "NEET — Class 12",
  "NEET — Dropper": "NEET — Dropper",
  "NEET — Dropper Batch": "NEET — Dropper",
  "General Guidance Inquiry": "General Guidance Inquiry",
};

// Simple in-memory deduplication cache for preventing rapid repeat clicks (15 seconds window)
const recentSubmissions = new Map<string, number>();

function cleanRecentSubmissions() {
  const now = Date.now();
  for (const [key, timestamp] of recentSubmissions.entries()) {
    if (now - timestamp > 30000) {
      recentSubmissions.delete(key);
    }
  }
}

export async function POST(request: NextRequest) {
  try {
    cleanRecentSubmissions();

    let body: any;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { success: false, error: "Invalid JSON payload in request." },
        { status: 400 }
      );
    }

    const name = String(body.name || body.fullName || "").trim();
    const phone = String(body.phone || body.mobileNumber || "").replace(/\D/g, "");
    const rawProgram = String(body.program || body.targetProgram || "").trim();
    const currentSchool = String(body.currentClass || body.currentSchool || "").trim();
    const specificQuestions = String(body.message || body.specificQuestions || "").trim();

    // 1. Validate Full Name
    if (!name || name.length < 2) {
      return NextResponse.json(
        { success: false, error: "Please enter your full name (minimum 2 characters)." },
        { status: 400 }
      );
    }
    if (name.length > 100) {
      return NextResponse.json(
        { success: false, error: "Name exceeds maximum permitted length." },
        { status: 400 }
      );
    }

    // 2. Validate Mobile Number (strictly 10 digits)
    if (!/^\d{10}$/.test(phone)) {
      return NextResponse.json(
        { success: false, error: "Please enter a valid 10-digit mobile number." },
        { status: 400 }
      );
    }

    // 3. Validate Target Program
    const program = CANONICAL_PROGRAMS[rawProgram];
    if (!program) {
      return NextResponse.json(
        { success: false, error: "Please select a valid program option from the list." },
        { status: 400 }
      );
    }

    // 4. Duplicate prevention
    const dedupeKey = `${phone}_${program}`;
    const lastSubmitted = recentSubmissions.get(dedupeKey);
    const now = Date.now();

    if (lastSubmitted && now - lastSubmitted < 15000) {
      return NextResponse.json({
        success: true,
        message: "Your inquiry was recently received. Our team will contact you shortly.",
      });
    }

    // 5. Check if Google Apps Script URL is configured
    const scriptUrl = process.env.GOOGLE_APPS_SCRIPT_URL;

    if (!scriptUrl) {
      // Do not return false success when destination is not yet connected
      return NextResponse.json(
        {
          success: false,
          error:
            "The Google Sheets inquiry endpoint is pending deployment. Please configure GOOGLE_APPS_SCRIPT_URL or call +91 78368 29289.",
        },
        { status: 503 }
      );
    }

    // 6. Forward payload to Google Apps Script Web App
    const payload = {
      fullName: name,
      mobileNumber: phone,
      targetProgram: program,
      currentSchool: currentSchool,
      specificQuestions: specificQuestions,
      submittedAt: new Date().toISOString(),
    };

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 12000);

    try {
      const response = await fetch(scriptUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify(payload),
        redirect: "follow",
        signal: controller.signal,
      });

      clearTimeout(timeout);

      const data = await response.json().catch(() => null);

      if (response.ok && data?.success) {
        recentSubmissions.set(dedupeKey, now);
        return NextResponse.json({
          success: true,
          message: "Inquiry saved successfully to Google Sheets.",
        });
      } else {
        const errorMsg =
          data?.error || `Google destination returned status ${response.status}.`;
        return NextResponse.json(
          { success: false, error: errorMsg },
          { status: 502 }
        );
      }
    } catch (fetchErr: any) {
      clearTimeout(timeout);
      const isTimeout = fetchErr?.name === "AbortError";
      return NextResponse.json(
        {
          success: false,
          error: isTimeout
            ? "Connection to Google Sheets timed out. Please retry."
            : "Unable to reach Google Sheets destination. Please try again later.",
        },
        { status: 502 }
      );
    }
  } catch (err: any) {
    return NextResponse.json(
      {
        success: false,
        error: "An unexpected error occurred while processing your inquiry.",
      },
      { status: 500 }
    );
  }
}

export async function GET() {
  const isConfigured = Boolean(process.env.GOOGLE_APPS_SCRIPT_URL);
  return NextResponse.json({
    status: "ok",
    service: "EdgeIIT Program Inquiry API",
    destinationConfigured: isConfigured,
    fields: [
      "Full Name",
      "Mobile Number",
      "Target Program",
      "Current School/Institute",
      "Specific Questions",
      "Submission Timestamp",
    ],
  });
}
