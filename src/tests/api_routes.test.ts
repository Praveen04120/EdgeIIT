import { NextRequest } from "next/server";
import crypto from "crypto";
import { POST as createOrderHandler } from "../app/api/create-order/route";
import { POST as verifyPaymentHandler } from "../app/api/verify-payment/route";
import { POST as webhookHandler, GET as webhookHealthHandler } from "../app/api/razorpay/webhook/route";

async function runApiRouteTests() {
  console.log("==================================================");
  console.log("   EdgeIIT API Routes Automated Test Suite");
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

  // TEST 1: POST /api/create-order without configured credentials returns 503
  process.env.RAZORPAY_KEY_ID = "rzp_test_placeholder";
  process.env.RAZORPAY_KEY_SECRET = "placeholder_secret";

  const req1 = new NextRequest("http://localhost:3000/api/create-order", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ programId: "jee-11" }),
  });
  const res1 = await createOrderHandler(req1);
  const data1 = await res1.json();
  assert(res1.status === 503, "POST /api/create-order returns HTTP 503 when credentials are placeholder");
  assert(data1.success === false, "POST /api/create-order returns success: false when unconfigured");

  // TEST 2: POST /api/create-order validates invalid email/phone for guest
  process.env.RAZORPAY_KEY_ID = "rzp_test_validkey12345";
  process.env.RAZORPAY_KEY_SECRET = "valid_secret_123456789";

  const req2 = new NextRequest("http://localhost:3000/api/create-order", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      programId: "jee-11",
      email: "invalid-email-no-at",
      phone: "123",
    }),
  });
  const res2 = await createOrderHandler(req2);
  const data2 = await res2.json();
  assert(res2.status === 400, "POST /api/create-order returns HTTP 400 for invalid guest contact");
  assert(data2.error.includes("valid email"), "POST /api/create-order error message specifies invalid email");

  // TEST 3: POST /api/verify-payment with missing required fields returns HTTP 400
  const req3 = new NextRequest("http://localhost:3000/api/verify-payment", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      razorpay_order_id: "order_12345",
      // missing payment_id and signature
    }),
  });
  const res3 = await verifyPaymentHandler(req3);
  const data3 = await res3.json();
  assert(res3.status === 400, "POST /api/verify-payment returns HTTP 400 for missing parameters");
  assert(data3.error.includes("Missing required payment verification parameters"), "Error message clarifies missing parameters");

  // TEST 4: POST /api/verify-payment with invalid format returns HTTP 400
  const req4 = new NextRequest("http://localhost:3000/api/verify-payment", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      razorpay_order_id: "invalid_prefix_order",
      razorpay_payment_id: "invalid_prefix_pay",
      razorpay_signature: "any_signature",
    }),
  });
  const res4 = await verifyPaymentHandler(req4);
  const data4 = await res4.json();
  assert(res4.status === 400, "POST /api/verify-payment returns HTTP 400 for invalid ID format");
  assert(data4.error.includes("Invalid format"), "Error identifies invalid format");

  // TEST 5: POST /api/verify-payment with signature mismatch returns HTTP 400
  const testSecret = "test_key_secret_for_routes";
  process.env.RAZORPAY_KEY_SECRET = testSecret;

  const testOrderId = "order_test_abc123";
  const testPaymentId = "pay_test_xyz789";
  const fakeSignature = "invalid_signature_hex_value_1234567890abcdef";

  const req5 = new NextRequest("http://localhost:3000/api/verify-payment", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      razorpay_order_id: testOrderId,
      razorpay_payment_id: testPaymentId,
      razorpay_signature: fakeSignature,
    }),
  });
  const res5 = await verifyPaymentHandler(req5);
  const data5 = await res5.json();
  assert(res5.status === 400, "POST /api/verify-payment returns HTTP 400 on signature mismatch");
  assert(data5.error.includes("Signature mismatch"), "Error message specifies signature mismatch");

  // TEST 6: POST /api/razorpay/webhook with invalid signature returns HTTP 400
  process.env.RAZORPAY_WEBHOOK_SECRET = "whsec_test_secret_123";
  const rawWebhookBody = JSON.stringify({ event: "payment.captured" });

  const req6 = new NextRequest("http://localhost:3000/api/razorpay/webhook", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-razorpay-signature": "bogus_webhook_signature",
    },
    body: rawWebhookBody,
  });
  const res6 = await webhookHandler(req6);
  assert(res6.status === 400, "POST /api/razorpay/webhook returns HTTP 400 for invalid signature");

  // TEST 7: POST /api/razorpay/webhook with valid signature returns HTTP 200
  const validWebhookSignature = crypto
    .createHmac("sha256", process.env.RAZORPAY_WEBHOOK_SECRET)
    .update(rawWebhookBody)
    .digest("hex");

  const req7 = new NextRequest("http://localhost:3000/api/razorpay/webhook", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-razorpay-signature": validWebhookSignature,
    },
    body: rawWebhookBody,
  });
  const res7 = await webhookHandler(req7);
  const data7 = await res7.json();
  assert(res7.status === 200, "POST /api/razorpay/webhook returns HTTP 200 for authentic webhook");
  assert(data7.received === true, "POST /api/razorpay/webhook acknowledges event receipt");

  // TEST 8: POST /api/razorpay/webhook handles payment.failed cleanly
  const rawFailedWebhookBody = JSON.stringify({
    entity: "event",
    account_id: "acc_live_test",
    event: "payment.failed",
    contains: ["payment"],
    payload: {
      payment: {
        entity: {
          id: "pay_failed_test_999",
          order_id: "order_test_failed_888",
          amount: 75000,
          currency: "INR",
          status: "failed",
          error_code: "BAD_REQUEST_ERROR",
          error_description: "Payment declined by issuing bank",
        },
      },
    },
    created_at: Math.floor(Date.now() / 1000),
  });

  const failedWebhookSig = crypto
    .createHmac("sha256", process.env.RAZORPAY_WEBHOOK_SECRET)
    .update(rawFailedWebhookBody)
    .digest("hex");

  const req8 = new NextRequest("http://localhost:3000/api/razorpay/webhook", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-razorpay-signature": failedWebhookSig,
    },
    body: rawFailedWebhookBody,
  });
  const res8 = await webhookHandler(req8);
  const data8 = await res8.json();
  assert(res8.status === 200, "POST /api/razorpay/webhook returns HTTP 200 for payment.failed");
  assert(data8.event === "payment.failed", "Webhook confirms payment.failed event handling");

  // TEST 9: GET /api/razorpay/webhook health check
  const req9 = new NextRequest("http://localhost:3000/api/razorpay/webhook");
  const res9 = await webhookHealthHandler();
  const data9 = await res9.json();
  assert(res9.status === 200, "GET /api/razorpay/webhook returns HTTP 200 health check");
  assert(data9.supportedEvents.includes("payment.failed"), "Webhook reports payment.failed support");
  assert(data9.supportedEvents.includes("payment.captured"), "Webhook reports payment.captured support");

  console.log(`\nResults: ${passed} passed, ${failed} failed.`);
  if (failed > 0) {
    process.exit(1);
  }
}

runApiRouteTests().catch((err) => {
  console.error(err);
  process.exit(1);
});
