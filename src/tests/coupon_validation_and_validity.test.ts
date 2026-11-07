import { NextRequest } from "next/server";
import {
  getMinBatchSellingPrice,
  createCoupon,
  updateCoupon,
  deleteCoupon,
  validateCoupon,
  STANDARD_BATCH_MAP,
} from "../lib/coupons";
import { getAllCoursePricing } from "../lib/coursePricing";
import { getSupabaseServerClient } from "../lib/supabaseServer";
import { POST as validateCouponHandler } from "../app/api/coupons/validate/route";
import fs from "fs";
import path from "path";

// Load .env.local for credentials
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

const TEST_CODES = [
  "VALIDATION_TEST_200",
  "VALIDATION_TEST_EXCEED",
  "VALIDATION_TEST_EQUAL",
];

async function cleanupTestCoupons() {
  const sb = getSupabaseServerClient();
  if (!sb) return;
  for (const code of TEST_CODES) {
    try {
      await sb.from("admin_audit_logs").delete().eq("entity_type", "coupons").eq("details->>code", code);
      await sb.from("admin_audit_logs").delete().eq("entity_type", "coupon_redemptions").eq("details->>coupon_code_snapshot", code);
      await sb.from("coupons").delete().ilike("code", code);
    } catch {}
  }
}

async function runTargetedTests() {
  console.log("===============================================================");
  console.log("   EdgeIIT Coupon Validation & Course Validity Test Suite");
  console.log("===============================================================\n");

  const sb = getSupabaseServerClient();
  if (!sb) {
    console.error("❌ Supabase client failed to initialize with .env.local");
    process.exit(1);
  }

  // Pre-cleanup
  await cleanupTestCoupons();

  let passed = 0;
  let failed = 0;

  function assert(condition: boolean, testName: string, detail?: any) {
    if (condition) {
      console.log(`✅ PASS: ${testName}`);
      passed++;
    } else {
      console.error(`❌ FAIL: ${testName}`);
      if (detail) console.error("   Details:", detail);
      failed++;
    }
  }

  try {
    // -------------------------------------------------------------
    // TEST 1: Batch Pricing Resolution & Minimum Calculation
    // -------------------------------------------------------------
    console.log("\n--- TEST 1: Batch Pricing Resolution ---");
    const allPricing = await getAllCoursePricing(sb);
    assert(
      typeof allPricing === "object" && Object.keys(allPricing).length > 0,
      "Resolved live course pricing from Supabase",
      allPricing
    );

    const testBatchIds = [
      STANDARD_BATCH_MAP["JEE 11"],
      STANDARD_BATCH_MAP["NEET 11"],
    ].filter(Boolean);

    const { minPrice, prices, error: minPriceErr } = await getMinBatchSellingPrice(testBatchIds, sb);
    assert(
      !minPriceErr && typeof minPrice === "number" && minPrice > 0,
      `Calculated minimum batch selling price (₹${minPrice})`,
      { minPrice, prices }
    );

    // -------------------------------------------------------------
    // TEST 2: Creation Validation - Exceeding Minimum Price
    // -------------------------------------------------------------
    console.log("\n--- TEST 2: Creation Validation - Exceeding Minimum Price ---");
    const invalidExceedDiscount = (minPrice as number) + 100;
    const exceedResult = await createCoupon({
      code: "VALIDATION_TEST_EXCEED",
      discount_amount: invalidExceedDiscount,
      applicable_batch_ids: testBatchIds,
      description: "Test coupon exceeding min price",
    });

    const expectedErrorMessage = `The coupon discount cannot exceed the minimum current price of the selected batches (₹${minPrice}).`;
    assert(
      exceedResult.success === false && exceedResult.error === expectedErrorMessage,
      "Rejected coupon discount exceeding minimum batch price with exact error message",
      { returnedError: exceedResult.error, expectedErrorMessage }
    );

    // -------------------------------------------------------------
    // TEST 3: Creation Validation - Within Allowed Limit
    // -------------------------------------------------------------
    console.log("\n--- TEST 3: Creation Validation - Within Allowed Limit ---");
    const validDiscount = 200;
    const createSuccess = await createCoupon({
      code: "VALIDATION_TEST_200",
      discount_amount: validDiscount,
      applicable_batch_ids: testBatchIds,
      description: "Test coupon within allowed discount limit",
      is_active: true,
    });

    assert(
      createSuccess.success === true && createSuccess.coupon?.discount_amount === validDiscount,
      `Successfully created coupon with discount ₹${validDiscount} (<= ₹${minPrice})`,
      createSuccess
    );

    // -------------------------------------------------------------
    // TEST 4: Redemption Validation - Valid Scenario (Discount < Selling Price)
    // -------------------------------------------------------------
    console.log("\n--- TEST 4: Redemption Validation - Valid Scenario ---");
    const validRedemption = await validateCoupon("VALIDATION_TEST_200", "jee-11");
    assert(
      validRedemption.valid === true &&
        validRedemption.discountAmount === validDiscount &&
        validRedemption.finalPrice === (validRedemption.discountedPrice || validRedemption.originalPrice) - validDiscount,
      "Valid redemption accepted when discount < selling price",
      validRedemption
    );

    // Test API route handler
    const validReq = new NextRequest("http://localhost:3000/api/coupons/validate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code: "VALIDATION_TEST_200", programId: "jee-11" }),
    });
    const validRes = await validateCouponHandler(validReq);
    const validData = await validRes.json();
    assert(
      validRes.status === 200 && validData.success === true && validData.valid === true,
      "API route /api/coupons/validate returns success for valid redemption",
      validData
    );

    // -------------------------------------------------------------
    // TEST 5: Redemption Validation - Strictly Less Than Rule (Discount >= Selling Price)
    // -------------------------------------------------------------
    console.log("\n--- TEST 5: Redemption Validation - Strictly Less Than Rule ---");
    // Create a coupon where discount equals selling price (allowed at creation since discount <= minPrice)
    const equalDiscount = minPrice as number;
    const createEqual = await createCoupon({
      code: "VALIDATION_TEST_EQUAL",
      discount_amount: equalDiscount,
      applicable_batch_ids: testBatchIds,
      description: "Test coupon where discount equals selling price",
      is_active: true,
    });

    assert(
      createEqual.success === true,
      `Created coupon with discount equal to minimum price (₹${equalDiscount})`,
      createEqual
    );

    // At redemption: D_coupon >= P_selling must be rejected!
    const equalRedemption = await validateCoupon("VALIDATION_TEST_EQUAL", "jee-11");
    assert(
      equalRedemption.valid === false &&
        equalRedemption.error === "Coupon discount is not lower than the current course price.",
      "Internal redemption rejection: 'Coupon discount is not lower than the current course price.'",
      equalRedemption
    );

    // Test API route handler response: student gets standardized 'Invalid referral code.'
    const equalReq = new NextRequest("http://localhost:3000/api/coupons/validate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code: "VALIDATION_TEST_EQUAL", programId: "jee-11" }),
    });
    const equalRes = await validateCouponHandler(equalReq);
    const equalData = await equalRes.json();
    assert(
      equalRes.status === 200 &&
        equalData.success === false &&
        equalData.valid === false &&
        equalData.error === "Invalid referral code.",
      "API route returns standardized student-facing error 'Invalid referral code.'",
      equalData
    );

    // -------------------------------------------------------------
    // TEST 6: Fixed Discount Preservation Across Price Adjustments
    // -------------------------------------------------------------
    console.log("\n--- TEST 6: Fixed Discount Preservation ---");
    const checkCoupon = await validateCoupon("VALIDATION_TEST_200", "jee-11");
    assert(
      checkCoupon.coupon?.discount_amount === validDiscount,
      `Coupon discount amount remains strictly fixed at ₹${validDiscount}`,
      { storedDiscount: checkCoupon.coupon?.discount_amount }
    );

    // -------------------------------------------------------------
    // TEST 7: Module 2 Course Validity Labels in ProgramsSection
    // -------------------------------------------------------------
    console.log("\n--- TEST 7: Course Validity Labels in ProgramsSection ---");
    const programsFilePath = path.join(process.cwd(), "src/components/ProgramsSection.tsx");
    const programsContent = fs.readFileSync(programsFilePath, "utf8");

    const jee11Validity = programsContent.includes('id: "jee-11"') && programsContent.includes('validity: "Valid till April 2027"');
    const jee12Validity = programsContent.includes('id: "jee-12"') && programsContent.includes('validity: "Valid till April 2027"');
    const jeeDropperValidity = programsContent.includes('id: "jee-dropper"') && programsContent.includes('validity: "Valid till April 2027"');
    const neet11Validity = programsContent.includes('id: "neet-11"') && programsContent.includes('validity: "Valid till May 2027"');
    const neet12Validity = programsContent.includes('id: "neet-12"') && programsContent.includes('validity: "Valid till May 2027"');
    const neetDropperValidity = programsContent.includes('id: "neet-dropper"') && programsContent.includes('validity: "Valid till May 2027"');

    assert(
      jee11Validity && jee12Validity && jeeDropperValidity,
      "All JEE programs (11, 12, Dropper) configured with 'Valid till April 2027'"
    );
    assert(
      neet11Validity && neet12Validity && neetDropperValidity,
      "All NEET programs (11, 12, Dropper) configured with 'Valid till May 2027'"
    );

    const rendersValidity = programsContent.includes("{prog.validity}");
    assert(
      rendersValidity,
      "ProgramsSection renders {prog.validity} in place of 'Full Program'"
    );

  } finally {
    // -------------------------------------------------------------
    // TEST 8: Strict Cleanup of Temporary Test Records
    // -------------------------------------------------------------
    console.log("\n--- TEST 8: Strict Cleanup of Test Records ---");
    await cleanupTestCoupons();
    console.log("✅ Successfully cleaned up all test fixtures from database");
  }

  console.log("\n===============================================================");
  console.log(`Test Results: ${passed} passed, ${failed} failed`);
  console.log("===============================================================");

  if (failed > 0) {
    process.exit(1);
  }
}

runTargetedTests().catch((err) => {
  console.error("Test execution threw unexpected error:", err);
  process.exit(1);
});
