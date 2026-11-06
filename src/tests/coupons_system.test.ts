import { NextRequest } from "next/server";
import {
  calculateDiscount,
  validateCoupon,
  recordCouponRedemption,
  createCoupon,
  updateCoupon,
  deleteCoupon,
  getAdminCoupons,
  STANDARD_BATCH_MAP,
} from "../lib/coupons";
import { getSupabaseServerClient } from "../lib/supabaseServer";
import { POST as validateCouponHandler } from "../app/api/coupons/validate/route";
import { POST as createOrderHandler } from "../app/api/create-order/route";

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

async function cleanupTestCoupons() {
  const sb = getSupabaseServerClient();
  if (!sb) return;
  const testCodes = ["TEST500", "EXPIRED500", "DISABLED500", "TEST_UNLIMITED", "DELETE_ME", "UPDATE_ME"];
  for (const code of testCodes) {
    try {
      await sb.from("admin_audit_logs").delete().eq("entity_type", "coupons").eq("details->>code", code);
      await sb.from("admin_audit_logs").delete().eq("entity_type", "coupon_redemptions").eq("details->>coupon_code_snapshot", code);
      await sb.from("coupons").delete().ilike("code", code);
    } catch {}
  }
}

async function runCouponTests() {
  console.log("==================================================");
  console.log("   EdgeIIT Coupon System Real Database Test Suite");
  console.log("==================================================\n");

  await cleanupTestCoupons();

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

  // TEST 1: Fixed Rupee Discount and Percentage Formula
  const calc1 = calculateDiscount(750, 500);
  assert(calc1.discountAmount === 500, "Fixed discount of ₹500 correctly preserved");
  assert(calc1.finalPrice === 250, "Final payable is ₹250 (750 - 500)");
  assert(calc1.discountPercentage === 66.67, "Percentage is 66.67% ((500 / 750) * 100)");
  assert(calc1.finalPricePaise === 25000, "Paise is 25000");

  const calc2 = calculateDiscount(750, 250);
  assert(calc2.finalPrice === 500, "Final payable for ₹250 discount is ₹500");
  assert(calc2.discountPercentage === 33.33, "Percentage is 33.33%");

  const calc3 = calculateDiscount(750, 750);
  assert(calc3.finalPrice === 0, "100% discount yields ₹0 final price");
  assert(calc3.discountPercentage === 100, "100% discount percentage is 100%");

  // TEST 2: Admin Create Coupon & Duplicate Prevention
  const jee11BatchId = STANDARD_BATCH_MAP["JEE 11"];
  const jee12BatchId = STANDARD_BATCH_MAP["JEE 12"];
  const neetBatchId = STANDARD_BATCH_MAP["NEET 11"];

  const createRes1 = await createCoupon({
    code: "TEST500",
    discount_amount: 500,
    applicable_batch_ids: [jee11BatchId, jee12BatchId],
    max_redemptions: 2,
    starts_at: null,
    expires_at: null,
    is_active: true,
    description: "Automated Test Coupon ₹500 Off",
  });
  assert(createRes1.success === true, "Admin successfully creates coupon TEST500 in Supabase");

  // Duplicate check (case-insensitive and trimmed)
  const createRes2 = await createCoupon({
    code: "  test500  ",
    discount_amount: 500,
    applicable_batch_ids: [jee11BatchId],
    max_redemptions: 10,
    is_active: true,
  });
  assert(
    createRes2.success === false && Boolean(createRes2.error?.includes("already exists")),
    "Duplicate coupon code (case-insensitive) is correctly rejected"
  );

  // TEST 3: Batch Restriction Validation
  // TEST500 is for JEE 11 & JEE 12. Trying on JEE 11:
  const valJee11 = await validateCoupon("TEST500", "jee-11");
  assert(valJee11.valid === true, "Coupon TEST500 is valid for eligible batch JEE 11");
  assert(valJee11.finalPrice === 250, "Payable price for JEE 11 with TEST500 is ₹250");

  // Trying on NEET 11 (ineligible):
  const valNeet11 = await validateCoupon("TEST500", "neet-11");
  assert(valNeet11.valid === false, "Coupon TEST500 is rejected for ineligible batch NEET 11");
  assert(
    Boolean(valNeet11.error?.includes("not applicable")),
    "Error message clearly indicates coupon is not applicable to selected batch"
  );

  // TEST 4: Expiration & Inactive Checks
  const pastDate = new Date(Date.now() - 86400000).toISOString(); // 1 day ago
  await createCoupon({
    code: "EXPIRED500",
    discount_amount: 500,
    applicable_batch_ids: [jee11BatchId],
    expires_at: pastDate,
    is_active: true,
  });

  const valExpired = await validateCoupon("EXPIRED500", "jee-11");
  assert(valExpired.valid === false, "Expired coupon is rejected");
  assert(Boolean(valExpired.error?.includes("expired")), "Error message indicates expired");

  // Create an inactive coupon
  await createCoupon({
    code: "DISABLED500",
    discount_amount: 500,
    applicable_batch_ids: [jee11BatchId],
    is_active: false,
  });
  const valDisabled = await validateCoupon("DISABLED500", "jee-11");
  assert(valDisabled.valid === false, "Disabled coupon is rejected");
  assert(Boolean(valDisabled.error?.includes("inactive") || valDisabled.error?.includes("disabled")), "Error indicates disabled");

  // TEST 5: Public Validation API Route (POST /api/coupons/validate)
  const reqValApi = new NextRequest("http://localhost:3000/api/coupons/validate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      code: "TEST500",
      programId: "jee-11",
    }),
  });
  const resValApi = await validateCouponHandler(reqValApi);
  const dataValApi = await resValApi.json();
  assert(resValApi.status === 200, "Validation API returns HTTP 200 for valid coupon");
  assert(dataValApi.valid === true, "Validation API returns valid: true");
  assert(dataValApi.discount_amount === 500, "Validation API returns discount_amount: 500");
  assert(dataValApi.final_price === 250, "Validation API returns final_price: 250");

  // TEST 6: Atomic Redemption and Idempotency Guard
  const red1 = await recordCouponRedemption({
    couponId: createRes1.coupon!.id,
    couponCode: "TEST500",
    batchId: jee11BatchId,
    razorpayOrderId: "order_test_101",
    razorpayPaymentId: "pay_test_001",
    originalAmountPaise: 75000,
    discountAmountPaise: 50000,
    finalAmountPaise: 25000,
  });
  assert(red1.success === true && !red1.alreadyRedeemed, "First redemption recorded successfully in Supabase");

  // Duplicate paymentId
  const redDup = await recordCouponRedemption({
    couponId: createRes1.coupon!.id,
    couponCode: "TEST500",
    batchId: jee11BatchId,
    razorpayOrderId: "order_test_101",
    razorpayPaymentId: "pay_test_001",
    originalAmountPaise: 75000,
    discountAmountPaise: 50000,
    finalAmountPaise: 25000,
  });
  assert(redDup.alreadyRedeemed === true, "Duplicate payment ID acknowledged idempotently without double-counting");

  // Redeem payment 2 (reaches max limit of 2)
  const red2 = await recordCouponRedemption({
    couponId: createRes1.coupon!.id,
    couponCode: "TEST500",
    batchId: jee11BatchId,
    razorpayOrderId: "order_test_102",
    razorpayPaymentId: "pay_test_002",
    originalAmountPaise: 75000,
    discountAmountPaise: 50000,
    finalAmountPaise: 25000,
  });
  assert(red2.success === true && !red2.alreadyRedeemed, "Second redemption reaches limit");

  // TEST 7: Exhausted Usage Limit
  const valExhausted = await validateCoupon("TEST500", "jee-11");
  assert(valExhausted.valid === false, "Exhausted coupon is rejected on subsequent attempts");
  assert(Boolean(valExhausted.error?.includes("limit")), "Error indicates redemption limit reached");

  // TEST 8: Coupon Update and Status Toggle in Supabase (Bug C)
  const createForUpdate = await createCoupon({
    code: "UPDATE_ME",
    discount_amount: 200,
    applicable_batch_ids: [jee11BatchId],
    is_active: true,
  });
  assert(createForUpdate.success === true, "Created coupon for update test");

  const updateRes = await updateCoupon(createForUpdate.coupon!.id, {
    discount_amount: 350,
    is_active: false,
  });
  assert(updateRes.success === true, "Coupon updated successfully in Supabase");
  assert(updateRes.coupon?.discount_amount === 350, "Updated discount amount persisted in Supabase");
  assert(updateRes.coupon?.is_active === false, "Updated active status persisted in Supabase");

  // TEST 9: Coupon Deletion from Supabase (Bug B)
  const createForDelete = await createCoupon({
    code: "DELETE_ME",
    discount_amount: 150,
    applicable_batch_ids: [jee11BatchId],
    is_active: true,
  });
  assert(createForDelete.success === true, "Created coupon for deletion test");

  const deleteRes = await deleteCoupon(createForDelete.coupon!.id);
  assert(deleteRes.success === true, "Coupon deleted successfully from Supabase");

  // Confirm deleted coupon is no longer in listing
  const allAfterDel = await getAdminCoupons();
  const foundDel = allAfterDel.coupons.find((c) => c.id === createForDelete.coupon!.id);
  assert(!foundDel, "Deleted coupon is completely removed from Supabase query list");

  // TEST 10: Razorpay Order Creation with Discount (Server-Side Price Calculation)
  await createCoupon({
    code: "TEST_UNLIMITED",
    discount_amount: 300,
    applicable_batch_ids: [jee12BatchId],
    max_redemptions: null,
    is_active: true,
  });

  const reqOrder = new NextRequest("http://localhost:3000/api/create-order", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      programId: "jee-12",
      couponCode: "TEST_UNLIMITED",
    }),
  });

  const resOrder = await createOrderHandler(reqOrder);
  const dataOrder = await resOrder.json();
  assert(resOrder.status === 200, "Create Order with coupon returns HTTP 200");
  const basePrice = dataOrder.pricing?.discountedPriceInr ?? dataOrder.pricing?.originalPriceInr ?? 750;
  const expectedFinal = basePrice - 300;
  assert(
    dataOrder.amount === expectedFinal * 100,
    `Razorpay Order amount is dynamically calculated (${basePrice} - ₹300 = ₹${expectedFinal})`
  );
  assert(
    dataOrder.pricing.finalPriceInr === expectedFinal,
    `Pricing breakdown shows ₹${expectedFinal} final price`
  );
  assert(dataOrder.pricing.discountAmountInr === 300, "Pricing breakdown shows ₹300 discount");

  // Clean up test coupons after verification
  await cleanupTestCoupons();

  console.log("\n==================================================");
  console.log(`Results: ${passed} Passed, ${failed} Failed`);
  console.log("==================================================");

  if (failed > 0) {
    process.exit(1);
  }
}

runCouponTests().catch((err) => {
  console.error("Test execution error:", err);
  process.exit(1);
});
