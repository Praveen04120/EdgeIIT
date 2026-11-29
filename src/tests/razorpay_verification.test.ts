import { NextRequest } from "next/server";
import crypto from "crypto";
import { POST as verifyPaymentHandler } from "../app/api/verify-payment/route";
import { POST as webhookHandler } from "../app/api/razorpay/webhook/route";
import { POST as resumeHandler } from "../app/api/student/register/resume/route";
import {
  verifyRazorpaySignature,
  verifyRazorpayWebhookSignature,
} from "../lib/razorpay";
import {
  createRegistrationToken,
  verifyRegistrationToken,
} from "../lib/studentAuth";

let passed = 0;
let failed = 0;

function assert(condition: boolean, message: string) {
  if (condition) {
    console.log(`[PASS] ${message}`);
    passed++;
  } else {
    console.error(`[FAIL] ${message}`);
    failed++;
  }
}

async function runTests() {
  console.log("==================================================");
  console.log("   EdgeIIT Razorpay Verification Test Suite");
  console.log("==================================================");

  const testSecret = "test_razorpay_secret_12345";
  process.env.RAZORPAY_KEY_SECRET = testSecret;
  process.env.RAZORPAY_WEBHOOK_SECRET = "whsec_test_webhook_secret_99999";

  const orderId = "order_test_unit_101";
  const paymentId = "pay_test_unit_202";

  // Generate valid HMAC signature
  const validSignature = crypto
    .createHmac("sha256", testSecret)
    .update(`${orderId}|${paymentId}`)
    .digest("hex");

  // TEST 1: verifyRazorpaySignature helper works accurately
  const sigResult = verifyRazorpaySignature({
    orderId,
    paymentId,
    signature: validSignature,
  });
  assert(sigResult === true, "verifyRazorpaySignature returns true for valid HMAC");

  const invalidSigResult = verifyRazorpaySignature({
    orderId,
    paymentId,
    signature: "invalid_hex_string_1234",
  });
  assert(invalidSigResult === false, "verifyRazorpaySignature returns false for invalid HMAC");

  // TEST 2: POST /api/verify-payment with camelCase parameters (The bug from BatchDetailClient)
  // This previously returned 400 "Missing required payment verification parameters"
  const camelCaseReq = new NextRequest("http://localhost:3000/api/verify-payment", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      orderCreationId: orderId,
      razorpayOrderId: orderId,
      razorpayPaymentId: paymentId,
      razorpaySignature: validSignature,
      programId: "jee-12",
      programName: "JEE Class 12 Batch",
    }),
  });

  const camelRes = await verifyPaymentHandler(camelCaseReq);
  const camelData = await camelRes.json();
  assert(
    camelData.error !== "Missing required payment verification parameters: razorpay_order_id, razorpay_payment_id, and razorpay_signature are required.",
    "camelCase parameters are successfully extracted and NOT rejected as missing"
  );

  // TEST 3: POST /api/verify-payment with standard snake_case parameters
  const snakeCaseReq = new NextRequest("http://localhost:3000/api/verify-payment", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      razorpay_order_id: orderId,
      razorpay_payment_id: paymentId,
      razorpay_signature: validSignature,
      programId: "jee-12",
    }),
  });

  const snakeRes = await verifyPaymentHandler(snakeCaseReq);
  const snakeData = await snakeRes.json();
  assert(
    snakeData.error !== "Missing required payment verification parameters: razorpay_order_id, razorpay_payment_id, and razorpay_signature are required.",
    "snake_case parameters are successfully extracted and NOT rejected as missing"
  );

  // TEST 4: POST /api/verify-payment with dual-casing payload (as now sent by BatchDetailClient & HomeClient)
  const dualReq = new NextRequest("http://localhost:3000/api/verify-payment", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      razorpay_order_id: orderId,
      razorpay_payment_id: paymentId,
      razorpay_signature: validSignature,
      orderCreationId: orderId,
      razorpayOrderId: orderId,
      razorpayPaymentId: paymentId,
      razorpaySignature: validSignature,
      programId: "jee-12",
      programName: "JEE Class 12 Batch",
      couponCode: "EDGE1498",
    }),
  });

  const dualRes = await verifyPaymentHandler(dualReq);
  const dualData = await dualRes.json();
  assert(
    dualData.error !== "Missing required payment verification parameters: razorpay_order_id, razorpay_payment_id, and razorpay_signature are required.",
    "Dual-casing payload is seamlessly supported without missing parameter error"
  );

  // TEST 5: Verify true missing parameter detection
  const missingOrderReq = new NextRequest("http://localhost:3000/api/verify-payment", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      razorpay_payment_id: paymentId,
      razorpay_signature: validSignature,
    }),
  });
  const missingOrderRes = await verifyPaymentHandler(missingOrderReq);
  const missingOrderData = await missingOrderRes.json();
  assert(missingOrderRes.status === 400, "Missing order ID returns HTTP 400");
  assert(
    missingOrderData.error.includes("Missing required payment verification parameters"),
    "Rejection message explicitly specifies missing parameters"
  );

  const missingPayReq = new NextRequest("http://localhost:3000/api/verify-payment", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      razorpay_order_id: orderId,
      razorpay_signature: validSignature,
    }),
  });
  const missingPayRes = await verifyPaymentHandler(missingPayReq);
  assert(missingPayRes.status === 400, "Missing payment ID returns HTTP 400");

  const missingSigReq = new NextRequest("http://localhost:3000/api/verify-payment", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      razorpay_order_id: orderId,
      razorpay_payment_id: paymentId,
    }),
  });
  const missingSigRes = await verifyPaymentHandler(missingSigReq);
  assert(missingSigRes.status === 400, "Missing signature returns HTTP 400");

  // TEST 6: Invalid identifier format validation
  const invalidFormatReq = new NextRequest("http://localhost:3000/api/verify-payment", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      razorpay_order_id: "not_an_order_prefix",
      razorpay_payment_id: "not_a_pay_prefix",
      razorpay_signature: validSignature,
    }),
  });
  const invalidFormatRes = await verifyPaymentHandler(invalidFormatReq);
  const invalidFormatData = await invalidFormatRes.json();
  assert(invalidFormatRes.status === 400, "Invalid order/payment format returns HTTP 400");
  assert(invalidFormatData.error.includes("Invalid format"), "Error identifies invalid format");

  // TEST 7: Signature Mismatch Rejection
  const badSigReq = new NextRequest("http://localhost:3000/api/verify-payment", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      razorpay_order_id: orderId,
      razorpay_payment_id: paymentId,
      razorpay_signature: "tampered_signature_hex_value_0000000000",
    }),
  });
  const badSigRes = await verifyPaymentHandler(badSigReq);
  const badSigData = await badSigRes.json();
  assert(badSigRes.status === 400, "Signature mismatch returns HTTP 400");
  assert(badSigData.error.includes("Signature mismatch"), "Error message states signature mismatch");

  // TEST 8: Registration Token Creation and Verification
  const regToken = createRegistrationToken({
    orderId,
    paymentId,
    courseId: "jee-12",
    courseName: "JEE Class 12 Batch",
    batchName: "JEE Class 12",
    examCategory: "JEE",
    amountPaise: 100, // ₹1
  });
  assert(typeof regToken === "string" && regToken.length > 20, "Registration token generated successfully");

  const tokenVerification = verifyRegistrationToken(regToken);
  assert(tokenVerification.isValid === true, "Registration token signature is cryptographically valid");
  assert(tokenVerification.payload?.orderId === orderId, "Token payload contains correct order ID");
  assert(tokenVerification.payload?.paymentId === paymentId, "Token payload contains correct payment ID");
  assert(tokenVerification.payload?.amountPaise === 100, "Token payload contains correct amount in paise");

  // TEST 9: Webhook Signature Verification
  const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;
  const webhookBody = JSON.stringify({
    entity: "event",
    event: "payment.captured",
    payload: {
      payment: {
        entity: {
          id: paymentId,
          order_id: orderId,
          amount: 100,
          currency: "INR",
          status: "captured",
          notes: {
            finalInr: "1",
            courseId: "jee-12",
          },
        },
      },
    },
  });

  const validWhSignature = crypto
    .createHmac("sha256", webhookSecret)
    .update(webhookBody)
    .digest("hex");

  const whSigCheck = verifyRazorpayWebhookSignature({
    rawBody: webhookBody,
    signature: validWhSignature,
  });
  assert(whSigCheck === true, "Webhook signature helper validates authentic signature");

  // TEST 10: Webhook POST handling with dynamic amount notes
  const whReq = new NextRequest("http://localhost:3000/api/razorpay/webhook", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-razorpay-signature": validWhSignature,
    },
    body: webhookBody,
  });

  const whRes = await webhookHandler(whReq);
  const whData = await whRes.json();
  assert(whRes.status === 200, "Webhook returns HTTP 200 for captured payment with dynamic amount");
  assert(whData.success === true, "Webhook indicates success: true");

  // TEST 11: Payment Resume Endpoint Validation
  const resumeInvalidReq = new NextRequest("http://localhost:3000/api/student/register/resume", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ paymentId: "invalid_prefix_123" }),
  });
  const resumeInvalidRes = await resumeHandler(resumeInvalidReq);
  const resumeInvalidData = await resumeInvalidRes.json();
  assert(resumeInvalidRes.status === 400, "Resume endpoint rejects invalid Payment ID prefix");
  assert(resumeInvalidData.error.includes("starting with 'pay_'"), "Resume error explains pay_ requirement");

  console.log("\n==================================================");
  console.log(`Results: ${passed} Passed, ${failed} Failed`);
  console.log("==================================================");

  if (failed > 0) {
    process.exit(1);
  }
}

runTests().catch((err) => {
  console.error("Test execution failed:", err);
  process.exit(1);
});
