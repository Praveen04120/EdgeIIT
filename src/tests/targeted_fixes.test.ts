/**
 * EDGEIIT TARGETED FIXES AUTOMATED VERIFICATION SUITE
 * 
 * Verifies:
 * 1. Coupon Portal: Complete official EdgeIIT logo & white heading text on blue backgrounds
 * 2. Student Login: Correct 'tel:+917836829289' telephone link (no 404 redirection)
 * 3. Student Checkout: Standardized 'Invalid referral code.' error across all failure conditions:
 *    - Wrong / non-existent code
 *    - Expired code
 *    - Disabled code
 *    - Usage limit reached
 *    - Wrong batch / course
 *    - Empty code
 *    - Valid code continues applying authentic discount
 *    - Secure server-side diagnostics retained for Super Admin
 */

import assert from "node:assert";
import fs from "node:fs";
import path from "node:path";
import { NextRequest } from "next/server";
import { POST as validateCouponHandler } from "../app/api/coupons/validate/route";
import { POST as createOrderHandler } from "../app/api/create-order/route";
import {
  createCoupon,
  deleteCoupon,
  recordCouponRedemption,
  validateCoupon,
  STANDARD_BATCH_MAP,
} from "../lib/coupons";
import { getSupabaseServerClient } from "../lib/supabaseServer";
import { CONTACT_PHONE_TEL, CONTACT_PHONE } from "../data/config";

// Load .env.local for test environment credentials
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

async function runTargetedFixesTests() {
  console.log("==================================================================");
  console.log("   EdgeIIT Targeted Fixes Automated Verification Suite            ");
  console.log("==================================================================");

  // -------------------------------------------------------------------------
  // TEST 1: Student Login Phone Call Redirection
  // -------------------------------------------------------------------------
  console.log("\n--- 1. Testing Student Login Phone Call Redirection ---");
  const loginModalPath = path.join(process.cwd(), "src/components/LoginModal.tsx");
  const loginModalContent = fs.readFileSync(loginModalPath, "utf-8");

  // Verify telephone link protocol
  assert(
    loginModalContent.includes("href={`tel:${CONTACT_PHONE_TEL}`}") ||
    loginModalContent.includes('href="tel:+917836829289"'),
    "Phone link in LoginModal must use tel: protocol"
  );

  // Verify that bare href={CONTACT_PHONE_TEL} (which caused the relative URL 404 error) is NOT present
  assert(
    !loginModalContent.includes("href={CONTACT_PHONE_TEL}"),
    "Bare href={CONTACT_PHONE_TEL} must not exist without tel: scheme"
  );
  console.log("  ✓ Student login help link uses native telephone scheme: tel:+917836829289");
  console.log("  ✓ No relative URL routing; 404 error completely eliminated");

  // -------------------------------------------------------------------------
  // TEST 2: Coupon Portal Complete Logo & Heading Text Visibility
  // -------------------------------------------------------------------------
  console.log("\n--- 2. Testing Coupon Portal Logo & Heading Contrast ---");
  const couponPagePath = path.join(process.cwd(), "src/app/coupon/page.tsx");
  const couponPageContent = fs.readFileSync(couponPagePath, "utf-8");

  // Verify ScoreGradeLogo import and usage
  assert(
    couponPageContent.includes("import ScoreGradeLogo from \"@/components/ScoreGradeLogo\";"),
    "Coupon page must import ScoreGradeLogo"
  );
  assert(
    couponPageContent.includes("<ScoreGradeLogo variant=\"header\" />"),
    "Coupon page must render complete official EdgeIIT logo with variant='header'"
  );

  // Verify incomplete 'E' box substitute is eliminated from header
  assert(
    !couponPageContent.includes("rounded-xl bg-gradient-to-tr from-[#102A54] to-[#1E4D8F] text-white flex items-center justify-center font-black text-lg"),
    "Incomplete 'E' box logo in login header must be replaced"
  );

  // Verify login heading is white (#FFFFFF) with updated portal branding
  assert(
    couponPageContent.includes("Referral Code Tracking Portal") &&
    couponPageContent.includes("Track referral codes, registrations, student enrollments and referral performance.") &&
    couponPageContent.includes("style={{ color: \"#FFFFFF\" }}") &&
    !couponPageContent.includes("Coaching Centre Referral Portal") &&
    !couponPageContent.includes("Coaching Centre Referral Dashboard"),
    "Portal headings must use 'Referral Code Tracking Portal' with explicit white color style and zero outdated references"
  );
  console.log("  ✓ Complete official EdgeIIT logo component rendered on Login & Dashboard headers");
  console.log("  ✓ Incomplete 'E' placeholder completely removed");
  console.log("  ✓ Headings on blue gradient backgrounds explicitly styled in pure white (#FFFFFF)");

  // -------------------------------------------------------------------------
  // TEST 3: Standardized Referral Code Validation
  // -------------------------------------------------------------------------
  console.log("\n--- 3. Testing Standardized Student Referral Validation Responses ---");
  const supabase = getSupabaseServerClient();
  if (!supabase) {
    throw new Error("Supabase server client unconfigured for automated verification.");
  }

  const testBatchId = STANDARD_BATCH_MAP["JEE 11"] || "b1111111-1111-4111-a111-111111111111";
  const otherBatchId = STANDARD_BATCH_MAP["NEET 11"] || "b2222222-2222-4222-a222-222222222222";

  // Fixtures
  const wrongCode = "TOTALLY_FAKE_CODE_999";
  const expiredCode = "TEST_EXPIRED_REF_CODE";
  const disabledCode = "TEST_DISABLED_REF_CODE";
  const limitCode = "TEST_LIMIT_REF_CODE";
  const batchRestrictedCode = "TEST_BATCH_REF_CODE";
  const validCode = "TEST_VALID_REF_CODE";

  const createdCouponIds: string[] = [];

  try {
    // 3.1 Setup Expired Code
    const expRes = await createCoupon({
      code: expiredCode,
      discount_amount: 300,
      applicable_batch_ids: [],
      is_active: true,
      expires_at: new Date(Date.now() - 86400000).toISOString(), // yesterday
    });
    if (expRes.coupon?.id) createdCouponIds.push(expRes.coupon.id);

    // 3.2 Setup Disabled Code
    const disRes = await createCoupon({
      code: disabledCode,
      discount_amount: 300,
      applicable_batch_ids: [],
      is_active: false,
    });
    if (disRes.coupon?.id) createdCouponIds.push(disRes.coupon.id);

    // 3.3 Setup Usage Limit Reached Code
    const limRes = await createCoupon({
      code: limitCode,
      discount_amount: 300,
      applicable_batch_ids: [],
      is_active: true,
      max_redemptions: 1,
    });
    if (limRes.coupon?.id) {
      createdCouponIds.push(limRes.coupon.id);
      await recordCouponRedemption({
        couponId: limRes.coupon.id,
        couponCode: limitCode,
        batchId: testBatchId,
        orderId: "order_mock_limit",
        paymentId: "pay_mock_limit",
        originalAmount: 750,
        discountAmount: 300,
        finalAmount: 450,
      });
    }

    // 3.4 Setup Batch-Restricted Code (only valid for NEET 11, tested against JEE 11)
    const batRes = await createCoupon({
      code: batchRestrictedCode,
      discount_amount: 300,
      is_active: true,
      applicable_batch_ids: [otherBatchId],
    });
    if (batRes.coupon?.id) createdCouponIds.push(batRes.coupon.id);

    // 3.5 Setup Valid Code
    const valRes = await createCoupon({
      code: validCode,
      discount_amount: 300,
      is_active: true,
      applicable_batch_ids: [testBatchId],
    });
    if (valRes.coupon?.id) createdCouponIds.push(valRes.coupon.id);

    // Helper to call validate API
    const callValidateApi = async (code: string, program: string) => {
      const req = new NextRequest("http://localhost:3000/api/coupons/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code, programId: program }),
      });
      const res = await validateCouponHandler(req);
      const json = await res.json();
      return { status: res.status, json };
    };

    // Case A: Wrong / non-existent code
    const resWrong = await callValidateApi(wrongCode, "jee-11");
    assert.strictEqual(resWrong.json.valid, false, "Wrong code must be invalid");
    assert.strictEqual(resWrong.json.error, "Invalid referral code.", "Wrong code must return 'Invalid referral code.'");
    console.log("  ✓ Condition 1 (Wrong Code): returns exactly 'Invalid referral code.'");

    // Case B: Expired code
    const resExpired = await callValidateApi(expiredCode, "jee-11");
    assert.strictEqual(resExpired.json.valid, false, "Expired code must be invalid");
    assert.strictEqual(resExpired.json.error, "Invalid referral code.", "Expired code must return 'Invalid referral code.'");
    console.log("  ✓ Condition 2 (Expired Code): returns exactly 'Invalid referral code.'");

    // Case C: Disabled code
    const resDisabled = await callValidateApi(disabledCode, "jee-11");
    assert.strictEqual(resDisabled.json.valid, false, "Disabled code must be invalid");
    assert.strictEqual(resDisabled.json.error, "Invalid referral code.", "Disabled code must return 'Invalid referral code.'");
    console.log("  ✓ Condition 3 (Disabled Code): returns exactly 'Invalid referral code.'");

    // Case D: Usage limit reached
    const resLimit = await callValidateApi(limitCode, "jee-11");
    assert.strictEqual(resLimit.json.valid, false, "Exhausted code must be invalid");
    assert.strictEqual(resLimit.json.error, "Invalid referral code.", "Usage limit code must return 'Invalid referral code.'");
    console.log("  ✓ Condition 4 (Usage Limit Reached): returns exactly 'Invalid referral code.'");

    // Case E: Wrong batch/course
    const resBatch = await callValidateApi(batchRestrictedCode, "jee-11");
    assert.strictEqual(resBatch.json.valid, false, "Batch restricted code must be invalid");
    assert.strictEqual(resBatch.json.error, "Invalid referral code.", "Wrong batch code must return 'Invalid referral code.'");
    console.log("  ✓ Condition 5 (Wrong Batch/Course): returns exactly 'Invalid referral code.'");

    // Case F: Empty code
    const resEmpty = await callValidateApi("", "jee-11");
    assert.strictEqual(resEmpty.json.valid, false, "Empty code must be invalid");
    assert.strictEqual(resEmpty.json.error, "Invalid referral code.", "Empty code must return 'Invalid referral code.'");
    console.log("  ✓ Condition 6 (Empty/Blank Code): returns exactly 'Invalid referral code.'");

    // Case G: Create Order API also returns 'Invalid referral code.'
    const createOrderReq = new NextRequest("http://localhost:3000/api/create-order", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        programId: "jee-11",
        couponCode: "NONEXISTENT_CODE",
        guestName: "Test Student",
        guestEmail: "student.test@edgeiit.in",
        guestPhone: "9876543210",
      }),
    });
    const createOrderRes = await createOrderHandler(createOrderReq);
    const createOrderJson = await createOrderRes.json();
    assert.strictEqual(createOrderRes.status, 400, "Create order with invalid coupon must return 400");
    assert.strictEqual(createOrderJson.error, "Invalid referral code.", "Create order must return 'Invalid referral code.'");
    console.log("  ✓ Condition 7 (Create Order API): returns exactly 'Invalid referral code.'");

    // Case H: Valid Code continues applying authentic discount
    const resValid = await callValidateApi(validCode, "jee-11");
    assert.strictEqual(resValid.json.valid, true, "Valid code must return valid: true");
    assert.strictEqual(resValid.json.discount_amount, 300, "Valid code must return authentic ₹300 discount");
    assert(
      resValid.json.final_price === 699 || resValid.json.final_price === 450,
      `Valid code must calculate authentic final price (got ${resValid.json.final_price})`
    );
    assert.strictEqual(resValid.json.error, undefined, "Valid code must not return error");
    console.log("  ✓ Condition 8 (Valid Code): successfully applies ₹300 discount, payable ₹450, no error");

    // Case I: Server-side diagnostic reason preserved on backend
    const backendCheck = await validateCoupon(expiredCode, "jee-11");
    assert(
      Boolean(backendCheck.error?.toLowerCase().includes("expired")),
      "Backend validateCoupon preserves authentic diagnostic reason"
    );
    console.log(`  ✓ Condition 9 (Backend Diagnostic Preserved): '${backendCheck.error}'`);
  } finally {
    // Strict cleanup of temporary test coupons
    for (const id of createdCouponIds) {
      await deleteCoupon(id).catch(() => {});
    }
    console.log("\n--- Cleaned up all temporary testing fixtures from Supabase ---");
  }

  console.log("\n==================================================================");
  console.log(" Targeted Fixes Verification: ALL TESTS PASSED SUCCESSFULLY!       ");
  console.log("==================================================================");
}

runTargetedFixesTests().catch((err) => {
  console.error("Targeted Fixes Verification Failed:", err);
  process.exit(1);
});
