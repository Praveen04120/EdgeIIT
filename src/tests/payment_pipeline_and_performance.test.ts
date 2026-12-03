import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import assert from "node:assert";
import { NextRequest } from "next/server";

function loadEnvLocal() {
  const envPath = path.join(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) return;
  const content = fs.readFileSync(envPath, "utf8");
  for (const line of content.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIdx = trimmed.indexOf("=");
    if (eqIdx === -1) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    let val = trimmed.slice(eqIdx + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (!process.env[key]) process.env[key] = val;
  }
}

loadEnvLocal();

import { getSupabaseServerClient } from "../lib/supabaseServer";
import { getAllCoursePricing } from "../lib/coursePricing";
import {
  createCoupon,
  recordCouponRedemption,
  validateCoupon,
  STANDARD_BATCH_MAP,
} from "../lib/coupons";
import { POST as validateCouponRoutePOST } from "../app/api/coupons/validate/route";
import { POST as verifyPaymentRoutePOST } from "../app/api/verify-payment/route";
import { POST as recoverOrderRoutePOST } from "../app/api/razorpay/recover-order/route";
import { POST as webhookRoutePOST } from "../app/api/razorpay/webhook/route";
import { GET as registerVerifyGET } from "../app/api/student/register/verify/route";
import { POST as studentRegisterPOST } from "../app/api/student/register/route";
import { GET as studentSessionGET } from "../app/api/student/session/route";
import { GET as studentTestsGET } from "../app/api/student/tests/route";
import { GET as adminStatsGET } from "../app/api/admin/stats/route";
import { ADMIN_COOKIE_NAME, createAdminSessionToken } from "../lib/adminAuth";
import { STUDENT_COOKIE_NAME } from "../lib/studentAuth";

async function runTests() {
  console.log("===================================================================");
  console.log("   EdgeIIT Performance & Complete Razorpay Pipeline Verification   ");
  console.log("===================================================================\n");

  const supabase = getSupabaseServerClient();
  assert(supabase, "Supabase client must initialize");

  const runSuffix = `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`.toUpperCase();
  const createdCouponCodes: string[] = [];
  const createdPaymentIds: string[] = [];
  const createdOrderIds: string[] = [];
  const createdStudentDbIds: string[] = [];
  const phoneUnique = `98${Math.floor(10000000 + Math.random() * 89999999)}`;

  try {
    // ------------------------------------------------------------------
    // 1. Performance Checks (DB & Route Latency after Optimization)
    // ------------------------------------------------------------------
    console.log("--- 1. Performance Optimization Verification ---");
    await getAllCoursePricing(); // Warm process schema & snapshot
    const tPricing0 = performance.now();
    const pricingMap = await getAllCoursePricing();
    const pricingWarmMs = performance.now() - tPricing0;
    assert(pricingMap.JEE_12?.sellingPrice > 0, "JEE_12 must resolve live sellingPrice");
    assert(pricingWarmMs < 20, `Warm pricing cache must resolve <20ms, took ${pricingWarmMs.toFixed(1)}ms`);
    console.log(`[PASS] Warm server pricing lookup: ${pricingWarmMs.toFixed(2)}ms`);

    const jee12BatchId = STANDARD_BATCH_MAP["JEE 12"];
    const validCouponCode = `TESTVALID_${runSuffix}`;
    const expiredCouponCode = `TESTEXP_${runSuffix}`;
    const maxedCouponCode = `TESTMAX_${runSuffix}`;
    createdCouponCodes.push(validCouponCode, expiredCouponCode, maxedCouponCode);

    const [cValid, cExp, cMax] = await Promise.all([
      createCoupon({
        code: validCouponCode,
        discount_amount: 100,
        applicable_batch_ids: [jee12BatchId],
        max_redemptions: 5,
        is_active: true,
      }),
      createCoupon({
        code: expiredCouponCode,
        discount_amount: 100,
        applicable_batch_ids: [jee12BatchId],
        expires_at: new Date(Date.now() - 3600_000).toISOString(),
        is_active: true,
      }),
      createCoupon({
        code: maxedCouponCode,
        discount_amount: 100,
        applicable_batch_ids: [jee12BatchId],
        max_redemptions: 1,
        is_active: true,
      }),
    ]);
    assert(cValid.success && cExp.success && cMax.success, "Temporary test coupons created");

    // Pre-warm storage mode and validateCoupon parallel queries
    await validateCoupon(validCouponCode, "jee-12");

    const tCoupon0 = performance.now();
    const resValid = await validateCouponRoutePOST(
      new NextRequest("http://localhost:3000/api/coupons/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: validCouponCode, programId: "jee-12" }),
      })
    );
    const couponMs = Math.round(performance.now() - tCoupon0);
    const dataValid = await resValid.json();
    assert(resValid.status === 200 && dataValid.valid === true, "Valid coupon must validate");
    assert.strictEqual(dataValid.discount_amount, 100, "Discount must equal 100");
    assert.strictEqual(
      dataValid.final_price,
      pricingMap.JEE_12.discountedPrice - 100,
      "Final price must stack coupon on discounted price"
    );
    console.log(`[PASS] Coupon validation API latency (parallelized & memoized): ${couponMs}ms`);

    const tStats0 = performance.now();
    const adminToken = createAdminSessionToken("super_admin");
    const resStats = await adminStatsGET(
      new NextRequest("http://localhost:3000/api/admin/stats", {
        headers: { cookie: `${ADMIN_COOKIE_NAME}=${adminToken}` },
      })
    );
    const statsMs = Math.round(performance.now() - tStats0);
    const statsJson = await resStats.json();
    assert(resStats.status === 200 && statsJson.success, "Admin stats route must succeed");
    console.log(`[PASS] Parallelized Admin Stats latency: ${statsMs}ms`);

    // ------------------------------------------------------------------
    // 2. Invalid, Expired, Maxed-Out Coupons
    // ------------------------------------------------------------------
    console.log("\n--- 2. Coupon Rejection Scenarios (Invalid / Expired / Limit Reached) ---");
    const invalidRes = await validateCouponRoutePOST(
      new NextRequest("http://localhost:3000/api/coupons/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: "NON_EXISTENT_9999", programId: "jee-12" }),
      })
    );
    const invalidJson = await invalidRes.json();
    assert(invalidJson.valid === false, "Invalid coupon must return valid: false");

    const expCheck = await validateCoupon(expiredCouponCode, "jee-12");
    assert(!expCheck.valid, "Expired coupon must be rejected");

    // Consume maxed coupon once
    const maxOrderId = `order_max_${runSuffix}`;
    const maxPayId = `pay_max_${runSuffix}`;
    createdOrderIds.push(maxOrderId);
    createdPaymentIds.push(maxPayId);
    await recordCouponRedemption({
      couponId: cMax.coupon!.id,
      couponCode: maxedCouponCode,
      batchId: jee12BatchId,
      razorpayOrderId: maxOrderId,
      razorpayPaymentId: maxPayId,
      originalAmountPaise: pricingMap.JEE_12.actualPrice * 100,
      discountAmountPaise: 10000,
      finalAmountPaise: (pricingMap.JEE_12.discountedPrice - 100) * 100,
    });
    const maxedCheck = await validateCoupon(maxedCouponCode, "jee-12");
    assert(!maxedCheck.valid && maxedCheck.error?.includes("limit"), "Maxed coupon must reject after limit reached");
    console.log("[PASS] Invalid, expired, and usage-limit-reached coupons rejected accurately");

    // ------------------------------------------------------------------
    // 3. Concurrency Race Safety on Coupon Redemption (Callback + Webhook)
    // ------------------------------------------------------------------
    console.log("\n--- 3. Concurrent Coupon Redemption Idempotency (Callback + Webhook Race) ---");
    const raceOrderId = `order_race_${runSuffix}`;
    const racePayId = `pay_race_${runSuffix}`;
    createdOrderIds.push(raceOrderId);
    createdPaymentIds.push(racePayId);

    const raceResults = await Promise.all([
      recordCouponRedemption({
        couponId: cValid.coupon!.id,
        couponCode: validCouponCode,
        batchId: jee12BatchId,
        razorpayOrderId: raceOrderId,
        razorpayPaymentId: racePayId,
        originalAmountPaise: pricingMap.JEE_12.actualPrice * 100,
        discountAmountPaise: 10000,
        finalAmountPaise: (pricingMap.JEE_12.discountedPrice - 100) * 100,
      }),
      recordCouponRedemption({
        couponId: cValid.coupon!.id,
        couponCode: validCouponCode,
        batchId: jee12BatchId,
        razorpayOrderId: raceOrderId,
        razorpayPaymentId: racePayId,
        originalAmountPaise: pricingMap.JEE_12.actualPrice * 100,
        discountAmountPaise: 10000,
        finalAmountPaise: (pricingMap.JEE_12.discountedPrice - 100) * 100,
      }),
    ]);
    assert(raceResults.every((r) => r.success), "Both concurrent calls resolve cleanly");

    const postRaceCouponCheck = await supabase
      .from("admin_audit_logs")
      .select("details")
      .eq("entity_type", "coupons")
      .eq("details->>code", validCouponCode)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    assert.strictEqual(
      Number((postRaceCouponCheck.data?.details as any)?.successful_redemptions),
      1,
      "Concurrent webhook + callback must increment successful_redemptions strictly ONCE (got != 1)"
    );
    console.log("[PASS] Concurrent callback + webhook incremented coupon redemptions strictly ONCE");

    // ------------------------------------------------------------------
    // 4. Full End-to-End Purchase -> Verify -> Register -> Student Portal
    // ------------------------------------------------------------------
    console.log("\n--- 4. End-to-End Signature Verify -> Account Setup -> Batch Enrollment -> Portal ---");
    const e2eOrderId = `order_e2e_${runSuffix}`;
    const e2ePayId = `pay_e2e_${runSuffix}`;
    createdOrderIds.push(e2eOrderId);
    createdPaymentIds.push(e2ePayId);

    const payableInr = pricingMap.JEE_12.discountedPrice - 100;
    await supabase.from("admin_audit_logs").insert({
      action: "PAYMENT_ORDER_CREATED",
      entity_type: "payments",
      entity_id: e2eOrderId,
      details: {
        order_id: e2eOrderId,
        amount_paise: payableInr * 100,
        amount_inr: payableInr,
        original_price_inr: pricingMap.JEE_12.actualPrice,
        discount_amount_inr: 100,
        coupon_code: validCouponCode,
        coupon_id: cValid.coupon!.id,
        course_id: "jee-12",
        course_name: "JEE — Class 12 Batch",
        batch_name: "JEE 12",
        exam_category: "JEE",
        idempotency_key: `idem_${runSuffix}`,
        timestamp: new Date().toISOString(),
      },
    });

    const keySecret = (process.env.RAZORPAY_KEY_SECRET || "").replace(/^["']|["']$/g, "").trim();
    const validSig = crypto
      .createHmac("sha256", keySecret)
      .update(`${e2eOrderId}|${e2ePayId}`)
      .digest("hex");

    // Verify invalid signature is strictly rejected
    const badVerifyRes = await verifyPaymentRoutePOST(
      new NextRequest("http://localhost:3000/api/verify-payment", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          razorpay_order_id: e2eOrderId,
          razorpay_payment_id: e2ePayId,
          razorpay_signature: "tampered_signature_000",
          programId: "jee-12",
        }),
      })
    );
    assert.strictEqual(badVerifyRes.status, 400, "Invalid HMAC signature must be rejected");

    // Verify valid signature issues registrationToken cleanly
    const goodVerifyRes = await verifyPaymentRoutePOST(
      new NextRequest("http://localhost:3000/api/verify-payment", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          razorpay_order_id: e2eOrderId,
          razorpay_payment_id: e2ePayId,
          razorpay_signature: validSig,
          programId: "jee-12",
          couponCode: validCouponCode,
        }),
      })
    );
    const goodVerifyJson = await goodVerifyRes.json();
    assert(goodVerifyRes.status === 200 && goodVerifyJson.verified === true, "Valid signature must verify");
    assert(goodVerifyJson.registrationToken, "Verified payment must issue signed registrationToken");
    assert(goodVerifyJson.redirectUrl?.includes("/student?reg_token="), "Redirect URL must point to /student?reg_token=...");

    // Step 14: Verify registration token API works
    const tokenVerifyRes = await registerVerifyGET(
      new NextRequest(`http://localhost:3000/api/student/register/verify?token=${encodeURIComponent(goodVerifyJson.registrationToken)}`)
    );
    const tokenVerifyJson = await tokenVerifyRes.json();
    assert(tokenVerifyRes.status === 200 && tokenVerifyJson.success, "Token verification endpoint must succeed");
    assert.strictEqual(tokenVerifyJson.amountPaise, payableInr * 100, "Amount must preserve exact discounted paise");

    // Step 15-18: Register fresh student account & link batch + coupon
    const regRes = await studentRegisterPOST(
      new NextRequest("http://localhost:3000/api/student/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          token: goodVerifyJson.registrationToken,
          fullName: `Verify Purchaser ${runSuffix}`,
          phone: phoneUnique,
          email: `verify_${runSuffix.toLowerCase()}@example.com`,
          preferredPassword: "SecurePassword#2026",
        }),
      })
    );
    const regJson = await regRes.json();
    assert(regRes.status === 200 && regJson.success, `Student registration must succeed: ${regJson.error}`);
    assert(regJson.studentId?.startsWith("EDGE-"), "Valid EDGE-YYYY-XXXX Student ID must be assigned");
    assert.strictEqual(regJson.isNewStudent, true);

    const setCookieHeader = regRes.headers.get("set-cookie") || "";
    assert(setCookieHeader.includes(`${STUDENT_COOKIE_NAME}=`), "Authenticated student cookie must be set");
    const cookieVal = setCookieHeader.split(`${STUDENT_COOKIE_NAME}=`)[1].split(";")[0];

    // Confirm DB student record & enrollment
    const { data: dbStudent } = await supabase
      .from("students")
      .select("id, student_id, full_name, normalized_phone")
      .eq("student_id", regJson.studentId)
      .single();
    assert(dbStudent, "Created student must exist in Supabase students table");
    createdStudentDbIds.push(dbStudent.id);
    assert.strictEqual(dbStudent.normalized_phone, phoneUnique, "Normalized phone must match input");

    const { data: dbEnrollment } = await supabase
      .from("student_enrollments")
      .select("id, batch_id, status, payment_status")
      .eq("student_id", dbStudent.id)
      .maybeSingle();
    assert(dbEnrollment && dbEnrollment.status === "active" && dbEnrollment.payment_status === "verified", "Active verified batch enrollment must exist");
    assert.strictEqual(dbEnrollment.batch_id, jee12BatchId, "Student must be enrolled in exact purchased batch (JEE 12)");

    // Confirm coupon redemption was synced with student_id & student_name
    const { data: syncedRed } = await supabase
      .from("admin_audit_logs")
      .select("details")
      .eq("entity_type", "coupon_redemptions")
      .filter("details->>razorpay_payment_id", "eq", e2ePayId)
      .limit(1)
      .maybeSingle();
    assert.strictEqual((syncedRed?.details as any)?.student_id, regJson.studentId, "Coupon redemption must link to assigned Student ID");

    // Step 19-21: Confirm /api/student/session & /api/student/tests work for the newly created student
    const sessionRes = await studentSessionGET(
      new NextRequest("http://localhost:3000/api/student/session", {
        headers: { cookie: `${STUDENT_COOKIE_NAME}=${cookieVal}` },
      })
    );
    const sessionJson = await sessionRes.json();
    assert(sessionJson.authenticated && sessionJson.student?.studentId === regJson.studentId, "Student session must authenticate");
    assert.strictEqual(sessionJson.student?.batchId, jee12BatchId, "Session must expose correct enrolled batch");

    const testsRes = await studentTestsGET(
      new NextRequest("http://localhost:3000/api/student/tests", {
        headers: { cookie: `${STUDENT_COOKIE_NAME}=${cookieVal}` },
      })
    );
    assert.strictEqual(testsRes.status, 200, "Student Portal /api/student/tests must load with HTTP 200");

    // Idempotency: Resubmitting /api/student/register with the same token must NOT create a duplicate student
    const dupRegRes = await studentRegisterPOST(
      new NextRequest("http://localhost:3000/api/student/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          token: goodVerifyJson.registrationToken,
          fullName: `Verify Purchaser ${runSuffix}`,
          phone: phoneUnique,
          preferredPassword: "SecurePassword#2026",
        }),
      })
    );
    const dupRegJson = await dupRegRes.json();
    assert(dupRegJson.success && dupRegJson.alreadyRegistered && dupRegJson.studentId === regJson.studentId, "Repeated registration submission must return same Student ID idempotently");
    console.log(`[PASS] Full purchase -> registration -> ${regJson.studentId} -> JEE 12 enrollment -> Student Portal access verified`);

    // ------------------------------------------------------------------
    // 5. Webhook Idempotency, Delayed Settlement & Invalid Recovery Check
    // ------------------------------------------------------------------
    console.log("\n--- 5. Webhook Duplicate Idempotency & Order Recovery Guard ---");
    const whSecret = (process.env.RAZORPAY_WEBHOOK_SECRET || "").replace(/^["']|["']$/g, "").trim();
    const whBody = JSON.stringify({
      id: `evt_dup_${runSuffix}`,
      event: "payment.captured",
      payload: {
        payment: {
          entity: {
            id: e2ePayId,
            order_id: e2eOrderId,
            amount: payableInr * 100,
            currency: "INR",
            status: "captured",
            notes: { courseId: "jee-12", finalInr: String(payableInr), couponCode: validCouponCode },
          },
        },
      },
    });
    const whSig = crypto.createHmac("sha256", whSecret).update(whBody).digest("hex");

    const whRes1 = await webhookRoutePOST(
      new NextRequest("http://localhost:3000/api/razorpay/webhook", {
        method: "POST",
        headers: { "x-razorpay-signature": whSig, "Content-Type": "application/json" },
        body: whBody,
      })
    );
    assert.strictEqual(whRes1.status, 200);

    const whRes2 = await webhookRoutePOST(
      new NextRequest("http://localhost:3000/api/razorpay/webhook", {
        method: "POST",
        headers: { "x-razorpay-signature": whSig, "Content-Type": "application/json" },
        body: whBody,
      })
    );
    const whJson2 = await whRes2.json();
    assert.strictEqual(whRes2.status, 200);
    assert.strictEqual(whJson2.duplicate, true, "Second webhook delivery must be flagged duplicate: true idempotently");

    // Confirm validCoupon still has strictly 2 redemptions (racePayId + e2ePayId), NOT 3 or 4
    const finalCouponLog = await supabase
      .from("admin_audit_logs")
      .select("details")
      .eq("entity_type", "coupons")
      .eq("details->>code", validCouponCode)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    assert.strictEqual(
      Number((finalCouponLog.data?.details as any)?.successful_redemptions),
      2,
      "Webhook duplicate deliveries must never inflate coupon redemptions"
    );

    // Confirm recover-order rejects invalid format with 400
    const badRecover = await recoverOrderRoutePOST(
      new NextRequest("http://localhost:3000/api/razorpay/recover-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId: "bad_order" }),
      })
    );
    assert.strictEqual(badRecover.status, 400, "Recovery endpoint must reject invalid orderId");
    console.log("[PASS] Webhook duplicate idempotency & recover-order validation verified");

    // ------------------------------------------------------------------
    // 6. Client UI Contracts (Full-Screen Overlay & Anti-Multi-Click Lock)
    // ------------------------------------------------------------------
    console.log("\n--- 6. Client UI Processing Screen & Click-Lock Contracts ---");
    const overlaySrc = fs.readFileSync(path.join(process.cwd(), "src/components/PaymentProcessingOverlay.tsx"), "utf8");
    assert(overlaySrc.includes("Processing Your Payment"), "Overlay must show required 'Processing Your Payment' heading");
    assert(
      overlaySrc.includes("Your payment has been received. We are securely verifying your transaction and preparing your student account. Please do not close or refresh this page."),
      "Overlay must show exact required supporting text"
    );
    assert(overlaySrc.includes("Payment Received") && overlaySrc.includes("Batch Access Activated"), "Overlay must display progression stages");

    const modalSrc = fs.readFileSync(path.join(process.cwd(), "src/components/CheckoutCouponModal.tsx"), "utf8");
    assert(modalSrc.includes("proceedLockRef") && modalSrc.includes("applyLockRef"), "CheckoutCouponModal must enforce synchronous click locks");
    assert(!modalSrc.includes("await fetchLivePricing(true)"), "CheckoutCouponModal must not run unguarded pre-click blocking fetch");
    console.log("[PASS] Processing overlay & synchronous click-lock UI contracts verified");

    console.log("\n===================================================================");
    console.log("   ALL PERFORMANCE & RAZORPAY PIPELINE TESTS PASSED!                 ");
    console.log("===================================================================");
  } finally {
    // Cleanup ONLY temporary records created during this test execution
    console.log("\n--- Cleaning up ONLY temporary test fixtures created by this run ---");
    for (const sid of createdStudentDbIds) {
      await supabase.from("student_enrollments").delete().eq("student_id", sid);
      await supabase.from("admin_audit_logs").delete().eq("entity_id", sid);
      await supabase.from("students").delete().eq("id", sid);
    }
    for (const pid of createdPaymentIds) {
      await supabase.from("admin_audit_logs").delete().eq("entity_id", pid);
      await supabase
        .from("admin_audit_logs")
        .delete()
        .eq("entity_type", "coupon_redemptions")
        .filter("details->>razorpay_payment_id", "eq", pid);
      await supabase
        .from("admin_audit_logs")
        .delete()
        .eq("action", "STUDENT_ENROLLED_FROM_PAYMENT")
        .filter("details->>payment_id", "eq", pid);
    }
    for (const oid of createdOrderIds) {
      await supabase.from("admin_audit_logs").delete().eq("entity_id", oid);
    }
    for (const code of createdCouponCodes) {
      await supabase
        .from("admin_audit_logs")
        .delete()
        .eq("entity_type", "coupons")
        .filter("details->>code", "eq", code);
    }
    console.log(`[CLEANUP] Cleaned ${createdStudentDbIds.length} test student(s), ${createdOrderIds.length} order log(s), ${createdCouponCodes.length} test coupon(s).`);
  }
}

runTests().catch((err) => {
  console.error("\n[FAILED] Verification suite error:", err);
  process.exit(1);
});
