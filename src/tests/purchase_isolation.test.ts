import fs from "fs";
import path from "path";

// Load .env.local before anything else
const envPath = path.join(process.cwd(), ".env.local");
if (fs.existsSync(envPath)) {
  const envContent = fs.readFileSync(envPath, "utf8");
  envContent.split("\n").forEach((line) => {
    const trimmed = line.trim();
    if (trimmed && !trimmed.startsWith("#") && trimmed.includes("=")) {
      const idx = trimmed.indexOf("=");
      const key = trimmed.slice(0, idx).trim();
      const val = trimmed.slice(idx + 1).trim().replace(/^["']|["']$/g, "");
      process.env[key] = val;
    }
  });
}

import { NextRequest } from "next/server";
import crypto from "crypto";
import {
  createRegistrationToken,
  verifyRegistrationToken,
  createStudentSessionToken,
  generateSecureTempPassword,
} from "../lib/studentAuth";
import { POST as registerHandler } from "../app/api/student/register/route";
import { GET as verifyRegisterHandler } from "../app/api/student/register/verify/route";
import { POST as resumeRegisterHandler } from "../app/api/student/register/resume/route";
import { POST as createOrderHandler } from "../app/api/create-order/route";
import { POST as verifyPaymentHandler } from "../app/api/verify-payment/route";
import { POST as webhookHandler } from "../app/api/razorpay/webhook/route";
import { getSupabaseServerClient } from "../lib/supabaseServer";
import { createCoupon, deleteCoupon, STANDARD_BATCH_MAP, getMinBatchSellingPrice } from "../lib/coupons";

async function runPurchaseIsolationTests() {
  console.log("==================================================");
  console.log("   EdgeIIT Purchase Isolation & Multi-Purchase Suite");
  console.log("==================================================\n");

  let passed = 0;
  let failed = 0;

  function assert(condition: boolean, testName: string) {
    if (condition) {
      console.log(`[PASS] ${testName}`);
      passed++;
    } else {
      console.error(`[FAIL] ${testName}`);
      failed++;
    }
  }

  const supabase = getSupabaseServerClient();
  const testRunId = Date.now().toString().slice(-6);
  const razorpayKeySecret = process.env.RAZORPAY_KEY_SECRET || "test_secret_123";

  // Helper to cleanup test records
  const createdStudentIds: string[] = [];
  const createdPaymentIds: string[] = [];
  const createdCouponIds: string[] = [];

  // =========================================================================
  // TEST 1 — Normal Paid Purchase & Unique Student ID
  // =========================================================================
  console.log("--- TEST 1: Normal Paid Purchase & Unique Student ID ---");
  const payId1 = `pay_test_iso1_${testRunId}`;
  const orderId1 = `order_test_iso1_${testRunId}`;
  createdPaymentIds.push(payId1);

  // Generate registration token for Course A (jee-11)
  const token1 = createRegistrationToken({
    orderId: orderId1,
    paymentId: payId1,
    courseId: "jee-11",
    courseName: "JEE 11 — Foundation Batch",
    batchName: "JEE 11",
    examCategory: "JEE",
    customerEmail: `student1_${testRunId}@example.com`,
    customerPhone: "9876543210",
    amountPaise: 75000,
  });

  const regReq1 = new NextRequest("http://localhost:3000/api/student/register", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      token: token1,
      fullName: "Student One Test",
      phone: "9876543210",
      email: `student1_${testRunId}@example.com`,
    }),
  });

  const regRes1 = await registerHandler(regReq1);
  const regData1 = await regRes1.json();

  assert(regRes1.status === 200, "First purchase registration returns HTTP 200");
  assert(regData1.success === true, "First purchase registration succeeds");
  assert(Boolean(regData1.studentId && regData1.studentId.startsWith("EDGE-2026-")), `Student A generated unique ID: ${regData1.studentId}`);
  assert(Boolean(regData1.temporaryPassword), "Student A generated secure temporary password");
  const studentAId = regData1.studentId;
  createdStudentIds.push(studentAId);

  let studentAUuid = "";
  // Verify Student A exists in Supabase database
  if (supabase) {
    const { data: dbStudentA } = await supabase
      .from("students")
      .select("*")
      .eq("student_id", studentAId)
      .single();
    assert(dbStudentA?.student_id === studentAId, "Student A persisted in Supabase students table");
    assert(dbStudentA?.phone === "9876543210", "Student A phone number matches input");
    assert(dbStudentA?.full_name === "Student One Test", "Student A full name matches input");
    studentAUuid = dbStudentA?.id || "";

    const { data: dbEnrollA } = await supabase
      .from("student_enrollments")
      .select("*")
      .eq("student_id", studentAUuid);
    assert(Boolean(dbEnrollA && dbEnrollA.length > 0), "Student A enrolled in student_enrollments table");
  }

  // =========================================================================
  // TEST 2 — Second Purchase on Same Device (With Existing Student A Session Cookie)
  // =========================================================================
  console.log("\n--- TEST 2: Second Purchase on Same Device with Existing Cookie ---");
  const studentASessionCookie = createStudentSessionToken({
    id: studentAUuid || "test-uuid-a",
    student_id: studentAId,
    full_name: "Student One Test",
  });

  const payId2 = `pay_test_iso2_${testRunId}`;
  const orderId2 = `order_test_iso2_${testRunId}`;
  createdPaymentIds.push(payId2);

  // When verify-payment runs with Student A's cookie present:
  // It MUST NOT bypass onboarding or redirect to Student A!
  // It MUST generate a fresh registration token for Purchase B.
  const hmac = crypto.createHmac("sha256", razorpayKeySecret);
  hmac.update(`${orderId2}|${payId2}`);
  const signature2 = hmac.digest("hex");

  const verifyReq2 = new NextRequest("http://localhost:3000/api/verify-payment", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Cookie: `edgeiit_student_session=${studentASessionCookie}`,
    },
    body: JSON.stringify({
      orderId: orderId2,
      paymentId: payId2,
      signature: signature2,
      courseId: "neet-11",
      courseName: "NEET 11 — Medical Foundation",
      amountPaise: 75000,
      customerEmail: `student1_${testRunId}@example.com`,
      customerPhone: "9876543210",
    }),
  });

  const verifyRes2 = await verifyPaymentHandler(verifyReq2);
  const verifyData2 = await verifyRes2.json();

  assert(verifyRes2.status === 200, "Second purchase verification returns HTTP 200");
  assert(verifyData2.verified === true, "Second purchase payment verified");
  assert(verifyData2.redirectUrl.includes("/student?reg_token="), "Second purchase redirects to fresh registration flow (NOT /student)");
  assert(Boolean(verifyData2.registrationToken), "Second purchase receives new registration token");

  // Verify the new token is tied to payment 2 and Course B (neet-11)
  const token2Parsed = verifyRegistrationToken(verifyData2.registrationToken);
  assert(token2Parsed.payload?.paymentId === payId2, "Token 2 is strictly associated with payment 2");
  assert(token2Parsed.payload?.courseId === "neet-11", "Token 2 is associated with NEET 11");

  // 1) Duplicate mobile protection: trying to register a second account with Student A's phone must be rejected!
  const dupMobileReq = new NextRequest("http://localhost:3000/api/student/register", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Cookie: `edgeiit_student_session=${studentASessionCookie}`,
    },
    body: JSON.stringify({
      token: verifyData2.registrationToken,
      fullName: "Student Two Duplicate Phone",
      phone: "9876543210", // Same mobile number as Student A
      email: `student1_${testRunId}@example.com`,
    }),
  });

  const dupMobileRes = await registerHandler(dupMobileReq);
  const dupMobileData = await dupMobileRes.json();

  assert(dupMobileRes.status === 409, "Second registration with duplicate mobile number is rejected with HTTP 409");
  assert(
    dupMobileData.error === "This mobile number is already in use. Please use different mobile number or login.",
    "Duplicate mobile rejection returns exact privacy-safe error message"
  );

  // 2) Now register Student B using a DISTINCT phone number and same device/email!
  const regReq2 = new NextRequest("http://localhost:3000/api/student/register", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Cookie: `edgeiit_student_session=${studentASessionCookie}`,
    },
    body: JSON.stringify({
      token: verifyData2.registrationToken,
      fullName: "Student Two Test (Distinct Mobile)",
      phone: "9876543212", // Distinct mobile number
      email: `student1_${testRunId}@example.com`, // Same email
    }),
  });

  const regRes2 = await registerHandler(regReq2);
  const regData2 = await regRes2.json();

  assert(regRes2.status === 200, "Second registration succeeds with distinct mobile number on same device");
  assert(regData2.success === true, "Student B created successfully");
  assert(Boolean(regData2.studentId && regData2.studentId.startsWith("EDGE-2026-")), `Student B generated unique ID: ${regData2.studentId}`);
  assert(regData2.studentId !== studentAId, `Student B ID (${regData2.studentId}) is DIFFERENT from Student A ID (${studentAId})`);

  const studentBId = regData2.studentId;
  createdStudentIds.push(studentBId);

  let studentBUuid = "";
  // Verify Supabase records for both Student A and Student B
  if (supabase) {
    const { data: dbStudentB } = await supabase
      .from("students")
      .select("*")
      .eq("student_id", studentBId)
      .single();
    assert(dbStudentB?.student_id === studentBId, "Student B record exists independently in Supabase");
    studentBUuid = dbStudentB?.id || "";

    const { data: dbEnrollB } = await supabase
      .from("student_enrollments")
      .select("*")
      .eq("student_id", studentBUuid);
    assert(Boolean(dbEnrollB && dbEnrollB.length > 0), "Student B enrolled in student_enrollments");

    // Re-verify Student A was NOT overwritten
    const { data: dbStudentACheck } = await supabase
      .from("students")
      .select("*")
      .eq("student_id", studentAId)
      .single();
    assert(dbStudentACheck?.student_id === studentAId, "Student A still exists and was not overwritten");
    assert(dbStudentACheck?.full_name === "Student One Test", "Student A full name is intact");
  }

  // =========================================================================
  // TEST 3 — ₹0 Valid Coupon Purchase (100% Discount Flow)
  // =========================================================================
  console.log("\n--- TEST 3: Zero-Rupee Coupon Purchase Flow ---");
  const freeCouponCode = `FREE${testRunId}`;
  const { minPrice: jee12Price } = supabase
    ? await getMinBatchSellingPrice([STANDARD_BATCH_MAP["JEE 12"]], supabase)
    : { minPrice: 1499 };
  const freeDiscountAmount = jee12Price || 1499;

  const createRes = await createCoupon({
    code: freeCouponCode,
    discount_amount: freeDiscountAmount,
    applicable_batch_ids: [STANDARD_BATCH_MAP["JEE 12"]],
    max_redemptions: 10,
    starts_at: null,
    expires_at: null,
    is_active: true,
    description: "100% Free Enrollment Test Coupon",
  });
  if (createRes.coupon) {
    createdCouponIds.push(createRes.coupon.id);
  }

  const freeOrderReq = new NextRequest("http://localhost:3000/api/create-order", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Cookie: `edgeiit_student_session=${studentASessionCookie}`,
    },
    body: JSON.stringify({
      programId: "jee-12",
      couponCode: freeCouponCode,
      customerEmail: `free_${testRunId}@example.com`,
      customerPhone: "9876543211",
    }),
  });

  const freeOrderRes = await createOrderHandler(freeOrderReq);
  const freeOrderData = await freeOrderRes.json();

  assert(freeOrderRes.status === 200, "₹0 coupon order returns HTTP 200");
  assert(freeOrderData.success === true, "₹0 coupon flow succeeds");
  assert(freeOrderData.isZeroPayment === true, "Order marked as isZeroPayment: true");
  assert(Boolean(freeOrderData.orderId && freeOrderData.orderId.startsWith("order_free_")), `Zero-payment generated internal order ID: ${freeOrderData.orderId}`);
  assert(Boolean(freeOrderData.paymentId && freeOrderData.paymentId.startsWith("pay_free_")), `Zero-payment generated internal payment ID: ${freeOrderData.paymentId}`);
  assert(freeOrderData.redirectUrl.includes("/student?reg_token="), "Redirects to student onboarding with registration token");
  assert(Boolean(freeOrderData.registrationToken), "Registration token is issued for ₹0 purchase");

  if (freeOrderData.paymentId) {
    createdPaymentIds.push(freeOrderData.paymentId);
  }

  // Register the student with ₹0 purchase token
  const freeRegReq = new NextRequest("http://localhost:3000/api/student/register", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      token: freeOrderData.registrationToken,
      fullName: "Student Three Free Test",
      phone: "9876543211",
      email: `free_${testRunId}@example.com`,
    }),
  });

  const freeRegRes = await registerHandler(freeRegReq);
  const freeRegData = await freeRegRes.json();

  assert(freeRegRes.status === 200, "₹0 purchase student registration returns HTTP 200");
  assert(freeRegData.success === true, "₹0 purchase registration succeeds");
  assert(Boolean(freeRegData.studentId && freeRegData.studentId.startsWith("EDGE-2026-")), `₹0 purchase generated unique Student ID: ${freeRegData.studentId}`);

  const studentCId = freeRegData.studentId;
  createdStudentIds.push(studentCId);

  if (supabase) {
    const { data: dbStudentC } = await supabase
      .from("students")
      .select("*")
      .eq("student_id", studentCId)
      .single();
    assert(Boolean(dbStudentC), "Student C record exists in Supabase");

    const { data: dbEnrollC } = await supabase
      .from("student_enrollments")
      .select("*")
      .eq("student_id", dbStudentC?.id);
    assert(Boolean(dbEnrollC && dbEnrollC.length > 0), "₹0 purchase student enrolled in student_enrollments");

    // Check payment record
    const { data: dbAuditZero } = await supabase
      .from("admin_audit_logs")
      .select("*")
      .eq("action", "ZERO_PAYMENT_PURCHASE_COMPLETED")
      .order("created_at", { ascending: false })
      .limit(1)
      .single();
    assert(dbAuditZero?.details?.is_zero_payment === true, "Zero-payment purchase audit log recorded in Supabase");
    assert(dbAuditZero?.details?.coupon_code === freeCouponCode, "Zero-payment audit log preserves coupon code");
  }

  // =========================================================================
  // TEST 4 — Duplicate Webhook / Duplicate Payment Event Idempotency
  // =========================================================================
  console.log("\n--- TEST 4: Duplicate Webhook / Payment Event Idempotency ---");
  const webhookPayload = JSON.stringify({
    event: "payment.captured",
    payload: {
      payment: {
        entity: {
          id: payId1,
          order_id: orderId1,
          amount: 75000,
          currency: "INR",
          status: "captured",
          email: `student1_${testRunId}@example.com`,
          contact: "+919876543210",
          notes: {
            batch_id: "jee-11",
            batch_name: "JEE 11",
          },
        },
      },
    },
  });

  const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET || "whsec_test_secret_123";
  process.env.RAZORPAY_WEBHOOK_SECRET = webhookSecret;

  const webhookSignature = crypto
    .createHmac("sha256", webhookSecret)
    .update(webhookPayload)
    .digest("hex");

  const whReq1 = new NextRequest("http://localhost:3000/api/razorpay/webhook", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-razorpay-signature": webhookSignature,
    },
    body: webhookPayload,
  });

  const whRes1 = await webhookHandler(whReq1);
  assert(whRes1.status === 200, "First webhook delivery returns HTTP 200");

  // Deliver the EXACT SAME webhook a second time
  const whReq2 = new NextRequest("http://localhost:3000/api/razorpay/webhook", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-razorpay-signature": webhookSignature,
    },
    body: webhookPayload,
  });

  const whRes2 = await webhookHandler(whReq2);
  assert(whRes2.status === 200, "Second (duplicate) webhook delivery returns HTTP 200");

  // Verify only ONE student exists for studentAId and enrollments are not duplicated
  if (supabase && studentAUuid) {
    const { data: enrollments } = await supabase
      .from("student_enrollments")
      .select("*")
      .eq("student_id", studentAUuid);
    assert(enrollments?.length === 1, "Only ONE enrollment exists for Student A despite duplicate webhook");
  }

  // =========================================================================
  // TEST 5 — Page Refresh & Token Resume Idempotency
  // =========================================================================
  console.log("\n--- TEST 5: Registration Refresh & Resuming Completed Token ---");
  // Calling /api/student/register with token1 again (customer refreshes / clicks submit again)
  const regReqRetry = new NextRequest("http://localhost:3000/api/student/register", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      token: token1,
      fullName: "Student One Test",
      phone: "9876543210",
      email: `student1_${testRunId}@example.com`,
    }),
  });

  const regResRetry = await registerHandler(regReqRetry);
  const regDataRetry = await regResRetry.json();

  assert(regResRetry.status === 200, "Registration retry returns HTTP 200");
  assert(regDataRetry.success === true, "Registration retry succeeds");
  assert(regDataRetry.studentId === studentAId, `Resumed registration returns same Student ID (${studentAId})`);
  assert(regDataRetry.alreadyRegistered === true, "Response confirms purchase was already registered idempotently");

  // Verify /api/student/register/verify endpoint detects already registered token
  const verifyCheckReq = new NextRequest(`http://localhost:3000/api/student/register/verify?token=${token1}`);
  const verifyCheckRes = await verifyRegisterHandler(verifyCheckReq);
  const verifyCheckData = await verifyCheckRes.json();
  assert(verifyCheckRes.status === 200, "Verification endpoint returns HTTP 200");
  assert(verifyCheckData.alreadyRegistered === true, "Verification endpoint confirms already registered");
  assert(verifyCheckData.existingStudentId === studentAId, "Verification endpoint returns correct Student ID");

  // =========================================================================
  // TEST 6 — Failed Payment Webhook Handling
  // =========================================================================
  console.log("\n--- TEST 6: Failed Payment Handling ---");
  const failedPayId = `pay_failed_${testRunId}`;
  const failedWebhookPayload = JSON.stringify({
    event: "payment.failed",
    payload: {
      payment: {
        entity: {
          id: failedPayId,
          order_id: `order_failed_${testRunId}`,
          amount: 75000,
          currency: "INR",
          status: "failed",
          error_description: "Payment declined by issuing bank",
        },
      },
    },
  });

  const failedWebhookSignature = crypto
    .createHmac("sha256", webhookSecret)
    .update(failedWebhookPayload)
    .digest("hex");

  const failedWhReq = new NextRequest("http://localhost:3000/api/razorpay/webhook", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-razorpay-signature": failedWebhookSignature,
    },
    body: failedWebhookPayload,
  });

  const failedWhRes = await webhookHandler(failedWhReq);
  assert(failedWhRes.status === 200, "payment.failed webhook handled with HTTP 200");

  // =========================================================================
  // Cleanup test data
  // =========================================================================
  if (supabase) {
    for (const sid of createdStudentIds) {
      const { data: s } = await supabase.from("students").select("id").eq("student_id", sid).single();
      if (s?.id) {
        await supabase.from("student_enrollments").delete().eq("student_id", s.id);
      }
      await supabase.from("students").delete().eq("student_id", sid);
    }
    await (supabase as any).from("admin_audit_logs").delete().eq("entity_type", "coupons").eq("details->>code", freeCouponCode);
    await (supabase as any).from("admin_audit_logs").delete().eq("entity_type", "coupon_redemptions").eq("details->>coupon_code_snapshot", freeCouponCode);
    await deleteCoupon(freeCouponCode);
  }

  console.log("\n==================================================");
  console.log(`Results: ${passed} Passed, ${failed} Failed`);
  console.log("==================================================");

  if (failed > 0) {
    process.exit(1);
  }
}

runPurchaseIsolationTests().catch((err) => {
  console.error("Test execution fatal error:", err);
  process.exit(1);
});
