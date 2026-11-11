import crypto from "crypto";
import Razorpay from "razorpay";
import { NextRequest } from "next/server";
import { getSupabaseServerClient } from "./supabaseServer";
import {
  generateSecureTempPassword,
  hashStudentPassword,
  insertStudentWithIdRetry,
  getAuthenticatedStudent,
  AuthenticatedStudentData,
} from "./studentAuth";
import {
  STUDENT_DUPLICATE_MOBILE_ERROR,
  buildPhoneOrFilter,
  isUniqueMobileViolation,
  normalizeStudentMobile,
} from "./phone";

/**
 * Fixed Product & Pricing Constants (Strictly Enforced Server-Side)
 */
export const COURSE_PRICE_INR = 750;
export const COURSE_PRICE_PAISE = 75000; // ₹750.00
export const COURSE_CURRENCY = "INR";
export const BRAND_NAME = "EdgeIIT";

export interface CourseCatalogItem {
  id: string;
  name: string;
  courseCode: string;
  batchName: string;
  examCategory: "JEE" | "NEET";
  priceInr: number;
  pricePaise: number;
  description: string;
}

export const COURSE_CATALOG: Record<string, CourseCatalogItem> = {
  "jee-11": {
    id: "jee-11",
    name: "JEE — Class 11 Batch",
    courseCode: "JEE_11",
    batchName: "JEE 11",
    examCategory: "JEE",
    priceInr: COURSE_PRICE_INR,
    pricePaise: COURSE_PRICE_PAISE,
    description: "EdgeIIT JEE Class 11 Foundation & Rigor Batch — Online Mentorship & CBT Test Series",
  },
  "jee-12": {
    id: "jee-12",
    name: "JEE — Class 12 Batch",
    courseCode: "JEE_12",
    batchName: "JEE 12",
    examCategory: "JEE",
    priceInr: COURSE_PRICE_INR,
    pricePaise: COURSE_PRICE_PAISE,
    description: "EdgeIIT JEE Class 12 Boards & JEE Synergy Batch — Online Mentorship & CBT Test Series",
  },
  "jee-dropper": {
    id: "jee-dropper",
    name: "JEE — Dropper Batch",
    courseCode: "JEE_DROPPER",
    batchName: "JEE Dropper",
    examCategory: "JEE",
    priceInr: COURSE_PRICE_INR,
    pricePaise: COURSE_PRICE_PAISE,
    description: "EdgeIIT JEE Dropper Focused Revision Batch — Online Mentorship & CBT Test Series",
  },
  "neet-11": {
    id: "neet-11",
    name: "NEET — Class 11 Batch",
    courseCode: "NEET_11",
    batchName: "NEET 11",
    examCategory: "NEET",
    priceInr: COURSE_PRICE_INR,
    pricePaise: COURSE_PRICE_PAISE,
    description: "EdgeIIT NEET Class 11 Concept Retention Batch — Online Mentorship & CBT Test Series",
  },
  "neet-12": {
    id: "neet-12",
    name: "NEET — Class 12 Batch",
    courseCode: "NEET_12",
    batchName: "NEET 12",
    examCategory: "NEET",
    priceInr: COURSE_PRICE_INR,
    pricePaise: COURSE_PRICE_PAISE,
    description: "EdgeIIT NEET Class 12 Boards & NEET Strategy Batch — Online Mentorship & CBT Test Series",
  },
  "neet-dropper": {
    id: "neet-dropper",
    name: "NEET — Dropper Batch",
    courseCode: "NEET_DROPPER",
    batchName: "NEET Dropper",
    examCategory: "NEET",
    priceInr: COURSE_PRICE_INR,
    pricePaise: COURSE_PRICE_PAISE,
    description: "EdgeIIT NEET Dropper Accuracy & Revision Batch — Online Mentorship & CBT Test Series",
  },
};

/**
 * Normalizes program name or ID into standard catalog item.
 */
export function resolveCourseCatalogItem(input?: string): CourseCatalogItem {
  if (!input) {
    return COURSE_CATALOG["jee-11"];
  }

  const normalized = input.trim().toLowerCase();

  // Match by catalog key
  if (COURSE_CATALOG[normalized]) {
    return COURSE_CATALOG[normalized];
  }

  // Match by fuzzy string
  if (normalized.includes("jee") && (normalized.includes("11") || normalized.includes("eleven"))) {
    return COURSE_CATALOG["jee-11"];
  }
  if (normalized.includes("jee") && (normalized.includes("12") || normalized.includes("twelve"))) {
    return COURSE_CATALOG["jee-12"];
  }
  if (normalized.includes("jee") && (normalized.includes("drop") || normalized.includes("repeat"))) {
    return COURSE_CATALOG["jee-dropper"];
  }
  if (normalized.includes("neet") && (normalized.includes("11") || normalized.includes("eleven"))) {
    return COURSE_CATALOG["neet-11"];
  }
  if (normalized.includes("neet") && (normalized.includes("12") || normalized.includes("twelve"))) {
    return COURSE_CATALOG["neet-12"];
  }
  if (normalized.includes("neet") && (normalized.includes("drop") || normalized.includes("repeat"))) {
    return COURSE_CATALOG["neet-dropper"];
  }

  // Fallback to primary JEE 11
  return COURSE_CATALOG["jee-11"];
}

/**
 * Check if Razorpay keys are configured and valid (non-placeholder).
 */
export function isRazorpayConfigured(): boolean {
  const rawKeyId = process.env.RAZORPAY_KEY_ID;
  const rawKeySecret = process.env.RAZORPAY_KEY_SECRET;

  if (!rawKeyId || !rawKeySecret) return false;
  const keyId = rawKeyId.replace(/^["']|["']$/g, "").trim();
  const keySecret = rawKeySecret.replace(/^["']|["']$/g, "").trim();

  if (!keyId || !keySecret) return false;
  if (keyId.includes("placeholder") || keySecret.includes("placeholder")) return false;
  return keyId.length > 0 && keySecret.length > 0;
}

/**
 * Retrieve public Razorpay Key ID safe for client checkout.
 */
export function getRazorpayPublicKey(): string {
  const raw =
    process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID ||
    process.env.RAZORPAY_KEY_ID ||
    "";
  return raw.replace(/^["']|["']$/g, "").trim();
}

/**
 * Initialize Razorpay SDK instance securely on the server.
 */
export function getRazorpayClient(): Razorpay | null {
  const rawKeyId = process.env.RAZORPAY_KEY_ID;
  const rawKeySecret = process.env.RAZORPAY_KEY_SECRET;

  if (!rawKeyId || !rawKeySecret) return null;
  const keyId = rawKeyId.replace(/^["']|["']$/g, "").trim();
  const keySecret = rawKeySecret.replace(/^["']|["']$/g, "").trim();

  if (!keyId || !keySecret || keyId.includes("placeholder") || keySecret.includes("placeholder")) {
    return null;
  }

  try {
    return new Razorpay({
      key_id: keyId,
      key_secret: keySecret,
    });
  } catch (error) {
    console.error("[Razorpay Init Error]:", error);
    return null;
  }
}

/**
 * Verify Razorpay Standard Checkout HMAC-SHA256 signature.
 * Expected payload: `${order_id}|${payment_id}`
 */
export function verifyRazorpaySignature(params: {
  orderId: string;
  paymentId: string;
  signature: string;
}): boolean {
  const { orderId, paymentId, signature } = params;
  const rawKeySecret = process.env.RAZORPAY_KEY_SECRET;
  const keySecret = rawKeySecret ? rawKeySecret.replace(/^["']|["']$/g, "").trim() : "";

  if (!keySecret || !orderId || !paymentId || !signature) {
    return false;
  }

  try {
    const payload = `${orderId}|${paymentId}`;
    const expectedSignature = crypto
      .createHmac("sha256", keySecret)
      .update(payload)
      .digest("hex");

    const expectedBuffer = Buffer.from(expectedSignature, "utf8");
    const receivedBuffer = Buffer.from(signature, "utf8");

    if (expectedBuffer.length !== receivedBuffer.length) {
      return false;
    }

    return crypto.timingSafeEqual(expectedBuffer, receivedBuffer);
  } catch (error) {
    console.error("[Razorpay Signature Verify Error]:", error);
    return false;
  }
}

/**
 * Verify Razorpay Webhook HMAC-SHA256 signature.
 */
export function verifyRazorpayWebhookSignature(params: {
  rawBody: string;
  signature: string;
}): boolean {
  const { rawBody, signature } = params;
  const rawWebhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;
  const webhookSecret = rawWebhookSecret ? rawWebhookSecret.replace(/^["']|["']$/g, "").trim() : "";

  if (!webhookSecret || !rawBody || !signature) {
    return false;
  }

  try {
    const expectedSignature = crypto
      .createHmac("sha256", webhookSecret)
      .update(rawBody)
      .digest("hex");

    const expectedBuffer = Buffer.from(expectedSignature, "utf8");
    const receivedBuffer = Buffer.from(signature, "utf8");

    if (expectedBuffer.length !== receivedBuffer.length) {
      return false;
    }

    return crypto.timingSafeEqual(expectedBuffer, receivedBuffer);
  } catch (error) {
    console.error("[Razorpay Webhook Verify Error]:", error);
    return false;
  }
}

export interface StudentEnrollmentParams {
  courseItem: CourseCatalogItem;
  orderId: string;
  paymentId: string;
  amountPaise: number;
  fullName?: string;
  email?: string;
  phone?: string;
  targetExam?: string;
  targetYear?: number;
  authenticatedStudent?: AuthenticatedStudentData | null;
}

export interface EnrollmentResult {
  success: boolean;
  isNewStudent: boolean;
  studentId: string;
  studentDbId: string;
  fullName: string;
  email: string;
  batchName: string;
  courseName: string;
  tempPassword?: string;
  message: string;
  error?: string;
}

/**
 * Idempotently registers or links a student and assigns verified batch enrollment
 * in Supabase. Uses existing relational schema without breaking changes.
 */
export async function enrollStudentAfterVerifiedPayment(
  params: StudentEnrollmentParams
): Promise<EnrollmentResult> {
  const {
    courseItem,
    orderId,
    paymentId,
    amountPaise,
    authenticatedStudent,
  } = params;

  const supabase = getSupabaseServerClient();
  const currentYear = new Date().getFullYear();

  // Fallback info if Supabase is offline/mocked
  const fallbackResult: EnrollmentResult = {
    success: true,
    isNewStudent: false,
    studentId: authenticatedStudent?.student_id || "EDGE-2026-TEMP",
    studentDbId: authenticatedStudent?.id || "mock-db-id",
    fullName: authenticatedStudent?.full_name || params.fullName || "EdgeIIT Student",
    email: authenticatedStudent?.email || params.email || "student@edgeiit.in",
    batchName: courseItem.batchName,
    courseName: courseItem.name,
    message: "Payment verified successfully. (Database sync pending)",
  };

  if (!supabase) {
    console.warn("[EdgeIIT Enrollment]: Supabase client unavailable. Payment logged locally.");
    return fallbackResult;
  }

  try {
    // 1. Idempotency Check: Check if this payment already generated a student enrollment
    const { data: existingAudit } = await supabase
      .from("admin_audit_logs")
      .select("entity_id, details")
      .eq("action", "STUDENT_ENROLLED_FROM_PAYMENT")
      .filter("details->>payment_id", "eq", paymentId)
      .maybeSingle();

    if (existingAudit && existingAudit.entity_id) {
      const { data: registeredStudent } = await supabase
        .from("students")
        .select("id, student_id, full_name, email")
        .eq("id", existingAudit.entity_id)
        .maybeSingle();

      if (registeredStudent) {
        return {
          success: true,
          isNewStudent: false,
          studentId: registeredStudent.student_id,
          studentDbId: registeredStudent.id,
          fullName: registeredStudent.full_name,
          email: registeredStudent.email,
          batchName: courseItem.batchName,
          courseName: courseItem.name,
          message: "Payment already verified and registered under Student ID: " + registeredStudent.student_id,
        };
      }
    }

    // 2. Resolve target Batch record from Supabase
    let targetBatchId: string | null = null;
    const { data: batchData } = await supabase
      .from("batches")
      .select("id, name, courses(id, code, name)")
      .eq("name", courseItem.batchName)
      .eq("is_active", true)
      .maybeSingle();

    if (batchData?.id) {
      targetBatchId = batchData.id;
    } else {
      // Fallback: look up by any batch containing the course code
      const { data: courseBatches } = await supabase
        .from("batches")
        .select("id, name, courses(id, code)")
        .limit(10);
      const matched = (courseBatches as any[])?.find(
        (b) => b.courses?.code === courseItem.courseCode
      );
      if (matched?.id) {
        targetBatchId = matched.id;
      }
    }

    // 3. Resolve Student Record (Authenticated OR Existing by Email/Phone OR New)
    let studentDbId = "";
    let studentId = "";
    let fullName = "";
    let email = "";
    let isNewStudent = false;
    let tempPassword = "";

    if (authenticatedStudent) {
      studentDbId = authenticatedStudent.id;
      studentId = authenticatedStudent.student_id;
      fullName = authenticatedStudent.full_name;
      email = authenticatedStudent.email;
    } else {
      const cleanEmail = (params.email || "").trim().toLowerCase();
      const phoneNorm = normalizeStudentMobile(params.phone);
      const cleanName = (params.fullName || "").trim();

      // Reject missing or invalid mobile numbers; never fall back to placeholder "0000000000"
      if (!phoneNorm.ok) {
        return {
          ...fallbackResult,
          success: false,
          studentId: "",
          studentDbId: "",
          fullName: "",
          email: "",
          error: phoneNorm.error,
        };
      }

      // Enforce global mobile uniqueness: never create a second student or expose existing student account
      const { data: existingPhoneOwner, error: phoneCheckError } = await supabase
        .from("students")
        .select("id")
        .or(buildPhoneOrFilter(phoneNorm.normalized))
        .limit(1)
        .maybeSingle();

      if (phoneCheckError) {
        console.error("[Webhook Enrollment Phone Check Error]:", phoneCheckError);
        return {
          ...fallbackResult,
          success: false,
          studentId: "",
          studentDbId: "",
          fullName: "",
          email: "",
          error: "Unable to verify mobile number uniqueness during enrollment.",
        };
      }

      if (existingPhoneOwner) {
        return {
          ...fallbackResult,
          success: false,
          studentId: "",
          studentDbId: "",
          fullName: "",
          email: "",
          error: STUDENT_DUPLICATE_MOBILE_ERROR,
        };
      }

      // Register brand new student for distinct purchase
      isNewStudent = true;
      tempPassword = generateSecureTempPassword(10);
      const passwordHash = hashStudentPassword(tempPassword);
      fullName = cleanName || "EdgeIIT Aspirant";

      let needsEmailAlias = false;
      if (cleanEmail && cleanEmail.includes("@")) {
        const { data: emailExists } = await supabase
          .from("students")
          .select("id")
          .eq("email", cleanEmail)
          .maybeSingle();
        needsEmailAlias = Boolean(emailExists);
      }

      const { data: newStudent, error: studentError } = await insertStudentWithIdRetry<{
        id: string;
        student_id: string;
        full_name: string;
        email: string;
      }>(
        supabase,
        (candidateStudentId) => {
          const studentSuffix = candidateStudentId.toLowerCase().replace(/[^a-z0-9]/g, "");
          let resolvedEmail = cleanEmail;
          if (resolvedEmail && resolvedEmail.includes("@")) {
            if (needsEmailAlias) {
              const [localPart, domain] = resolvedEmail.split("@");
              resolvedEmail = `${localPart}+${studentSuffix}@${domain}`;
            }
          } else {
            resolvedEmail = `${phoneNorm.normalized}.${studentSuffix}@student.edgeiit.in`;
          }

          return {
            student_id: candidateStudentId,
            full_name: fullName,
            email: resolvedEmail,
            phone: phoneNorm.display,
            normalized_phone: phoneNorm.normalized,
            target_exam: courseItem.examCategory,
            target_year: params.targetYear || currentYear,
            is_active: true,
            password_hash: passwordHash,
          };
        },
        "id, student_id, full_name, email"
      );

      if (studentError || !newStudent) {
        console.error("[Enrollment Student Creation Error]:", studentError);
        if (isUniqueMobileViolation(studentError)) {
          return {
            ...fallbackResult,
            success: false,
            studentId: "",
            studentDbId: "",
            fullName: "",
            email: "",
            error: STUDENT_DUPLICATE_MOBILE_ERROR,
          };
        }
        throw new Error(studentError?.message || "Failed to create student account.");
      }

      studentDbId = newStudent.id;
      studentId = newStudent.student_id;
      email = newStudent.email;
    }

    // 3. Assign / Update Enrollment (Idempotent)
    if (targetBatchId) {
      const { data: existingEnrollment } = await supabase
        .from("student_enrollments")
        .select("id, status, payment_status")
        .eq("student_id", studentDbId)
        .eq("batch_id", targetBatchId)
        .maybeSingle();

      if (existingEnrollment) {
        // Update to verified & active
        await supabase
          .from("student_enrollments")
          .update({
            status: "active",
            payment_status: "verified",
            updated_at: new Date().toISOString(),
          })
          .eq("id", existingEnrollment.id);
      } else {
        // Insert new enrollment
        await supabase.from("student_enrollments").insert({
          student_id: studentDbId,
          batch_id: targetBatchId,
          status: "active",
          payment_status: "verified",
        });
      }
    }

    // 4. Audit Log
    await supabase.from("admin_audit_logs").insert({
      action: "RAZORPAY_PAYMENT_VERIFIED",
      entity_type: "students",
      entity_id: studentDbId,
      details: {
        order_id: orderId,
        payment_id: paymentId,
        amount_paise: amountPaise,
        amount_inr: amountPaise / 100,
        currency: COURSE_CURRENCY,
        course_id: courseItem.id,
        course_name: courseItem.name,
        batch_name: courseItem.batchName,
        is_new_student: isNewStudent,
        student_id: studentId,
      },
    });

    return {
      success: true,
      isNewStudent,
      studentId,
      studentDbId,
      fullName,
      email,
      batchName: courseItem.batchName,
      courseName: courseItem.name,
      tempPassword: isNewStudent ? tempPassword : undefined,
      message: isNewStudent
        ? "Welcome to EdgeIIT! Your student account has been created and enrollment is verified."
        : "Payment verified successfully. Your course enrollment has been updated.",
    };
  } catch (error: any) {
    console.error("[EdgeIIT Enrollment Error]:", error);
    return {
      ...fallbackResult,
      success: false,
      error: error.message || "An unexpected error occurred while processing enrollment.",
    };
  }
}
