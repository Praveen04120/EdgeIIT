import crypto from "crypto";
import {
  COURSE_PRICE_INR,
  COURSE_PRICE_PAISE,
  COURSE_CURRENCY,
  COURSE_CATALOG,
  resolveCourseCatalogItem,
  verifyRazorpaySignature,
  verifyRazorpayWebhookSignature,
} from "../lib/razorpay";

async function runVerificationTests() {
  console.log("==================================================");
  console.log("   EdgeIIT Razorpay Integration Verification Suite");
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

  // 1. Pricing Constants Enforcement
  assert(COURSE_PRICE_INR === 750, "Fixed course price must be exactly ₹750 INR");
  assert(COURSE_PRICE_PAISE === 75000, "Fixed amount in paise must be exactly 75000");
  assert(COURSE_CURRENCY === "INR", "Currency must be INR");

  // 2. Catalog Mapping Verification
  const programs = ["jee-11", "jee-12", "jee-dropper", "neet-11", "neet-12", "neet-dropper"];
  for (const progId of programs) {
    const item = resolveCourseCatalogItem(progId);
    assert(
      item.priceInr === 750 && item.pricePaise === 75000,
      `Program ${progId} price enforced at ₹750 (${item.pricePaise} paise)`
    );
    assert(Boolean(item.batchName && item.courseCode), `Program ${progId} has valid batch & courseCode`);
  }

  // Fuzzy resolution test
  const fuzzyItem = resolveCourseCatalogItem("JEE Class 12 Advanced Batch");
  assert(fuzzyItem.id === "jee-12", "Fuzzy program string resolves to correct batch catalog item");

  // 3. Razorpay Standard Checkout HMAC-SHA256 Signature Verification
  const testSecret = "test_key_secret_edgeiit_secure_9988";
  process.env.RAZORPAY_KEY_SECRET = testSecret;

  const testOrderId = "order_test_9988776655";
  const testPaymentId = "pay_test_1122334455";

  // Generate authentic signature
  const validSignature = crypto
    .createHmac("sha256", testSecret)
    .update(`${testOrderId}|${testPaymentId}`)
    .digest("hex");

  // Test authentic signature
  const isValid = verifyRazorpaySignature({
    orderId: testOrderId,
    paymentId: testPaymentId,
    signature: validSignature,
  });
  assert(isValid === true, "Valid Razorpay signature successfully verified (HMAC-SHA256 timing-safe)");

  // Test tampered signature
  const tamperedSignature = validSignature.substring(0, validSignature.length - 2) + "aa";
  const isTamperedValid = verifyRazorpaySignature({
    orderId: testOrderId,
    paymentId: testPaymentId,
    signature: tamperedSignature,
  });
  assert(isTamperedValid === false, "Tampered signature fails verification and returns false");

  // Test wrong order ID
  const isWrongOrderValid = verifyRazorpaySignature({
    orderId: "order_different_123",
    paymentId: testPaymentId,
    signature: validSignature,
  });
  assert(isWrongOrderValid === false, "Mismatched order ID fails signature verification");

  // Test empty signature
  const isEmptyValid = verifyRazorpaySignature({
    orderId: testOrderId,
    paymentId: testPaymentId,
    signature: "",
  });
  assert(isEmptyValid === false, "Missing/empty signature fails verification");

  // 4. Webhook Signature Verification
  const webhookSecret = "whsec_edgeiit_secure_test_123";
  process.env.RAZORPAY_WEBHOOK_SECRET = webhookSecret;

  const sampleWebhookBody = JSON.stringify({
    event: "payment.captured",
    payload: {
      payment: {
        entity: {
          id: testPaymentId,
          order_id: testOrderId,
          amount: 75000,
          status: "captured",
        },
      },
    },
  });

  const validWebhookSig = crypto
    .createHmac("sha256", webhookSecret)
    .update(sampleWebhookBody)
    .digest("hex");

  const isWebhookValid = verifyRazorpayWebhookSignature({
    rawBody: sampleWebhookBody,
    signature: validWebhookSig,
  });
  assert(isWebhookValid === true, "Valid webhook signature passes verification");

  const isTamperedWebhookValid = verifyRazorpayWebhookSignature({
    rawBody: sampleWebhookBody + " ",
    signature: validWebhookSig,
  });
  assert(isTamperedWebhookValid === false, "Tampered webhook payload fails signature verification");

  console.log(`\nResults: ${passed} passed, ${failed} failed.`);
  if (failed > 0) {
    process.exit(1);
  }
}

runVerificationTests().catch((err) => {
  console.error(err);
  process.exit(1);
});
