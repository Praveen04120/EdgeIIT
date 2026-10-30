export const dynamic = "force-dynamic";
export const runtime = "nodejs";

import { NextRequest, NextResponse } from "next/server";
import { verifyRegistrationToken } from "@/lib/studentAuth";
import { getSupabaseServerClient } from "@/lib/supabaseServer";

export async function GET(request: NextRequest) {
  const token = request.nextUrl.searchParams.get("token") || "";

  if (!token) {
    return NextResponse.json(
      { success: false, error: "Missing registration token." },
      { status: 400 }
    );
  }

  const { isValid, payload } = verifyRegistrationToken(token);

  if (!isValid || !payload) {
    return NextResponse.json(
      {
        success: false,
        error: "Registration token has expired or is invalid. Please verify your payment.",
      },
      { status: 401 }
    );
  }

  // Check if this payment is already registered
  const supabase = getSupabaseServerClient();
  let alreadyRegistered = false;
  let existingStudentId = "";

  if (supabase) {
    try {
      const { data: audit } = await supabase
        .from("admin_audit_logs")
        .select("details")
        .eq("action", "STUDENT_ENROLLED_FROM_PAYMENT")
        .filter("details->>payment_id", "eq", payload.paymentId)
        .maybeSingle();

      if (audit && (audit.details as any)?.student_id) {
        alreadyRegistered = true;
        existingStudentId = (audit.details as any).student_id;
      }
    } catch {
      // Continue
    }
  }

  return NextResponse.json({
    success: true,
    alreadyRegistered,
    existingStudentId: existingStudentId || undefined,
    courseName: payload.courseName,
    batchName: payload.batchName,
    examCategory: payload.examCategory,
    amountPaise: payload.amountPaise,
    prefillEmail: payload.customerEmail || "",
    prefillPhone: payload.customerPhone || "",
    orderId: payload.orderId,
    paymentId: payload.paymentId,
  });
}
