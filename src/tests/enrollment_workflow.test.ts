import { NextRequest } from "next/server";
import crypto from "crypto";
import {
  createRegistrationToken,
  verifyRegistrationToken,
  createImpersonationToken,
  verifyAndConsumeImpersonationToken,
  createStudentSessionToken,
  verifyStudentSessionToken,
  generateSecureTempPassword,
  hashStudentPassword,
  verifyStudentPassword,
} from "../lib/studentAuth";
import { POST as registerHandler } from "../app/api/student/register/route";
import { GET as verifyRegisterHandler } from "../app/api/student/register/verify/route";
import { POST as resumeRegisterHandler } from "../app/api/student/register/resume/route";
import { POST as impersonateHandler, GET as handoffHandler } from "../app/api/admin/students/impersonate/route";

async function runEnrollmentWorkflowTests() {
  console.log("==================================================");
  console.log("   EdgeIIT Enrollment & Credentials Test Suite");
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

  // 1. Registration Token Signing & Verification
  const samplePayload = {
    orderId: "order_test_12345",
    paymentId: "pay_test_998877",
    courseId: "jee-11",
    courseName: "JEE — Class 11 Batch",
    batchName: "JEE 11",
    examCategory: "JEE",
    customerEmail: "aspirant@example.com",
    customerPhone: "9876543210",
    amountPaise: 75000,
  };

  const regToken = createRegistrationToken(samplePayload);
  assert(typeof regToken === "string" && regToken.includes("."), "Registration token generated in JWT-like format");

  const verifyResult = verifyRegistrationToken(regToken);
  assert(verifyResult.isValid === true, "Valid registration token verified successfully");
  assert(verifyResult.payload?.paymentId === "pay_test_998877", "Registration payload preserves payment ID");
  assert(verifyResult.payload?.courseName === "JEE — Class 11 Batch", "Registration payload preserves course name");
  assert(verifyResult.payload?.amountPaise === 75000, "Registration payload preserves ₹750 price (75000 paise)");

  // 2. Tampered Registration Token Rejection
  const tamperedToken = regToken.slice(0, -6) + "abcdef";
  const tamperedVerify = verifyRegistrationToken(tamperedToken);
  assert(tamperedVerify.isValid === false, "Tampered registration token is rejected");

  // 3. Expired Registration Token Rejection
  const expiredPayloadBase64 = Buffer.from(
    JSON.stringify({
      ...samplePayload,
      role: "registration_intent",
      iat: Date.now() - 30 * 60 * 60 * 1000,
      exp: Date.now() - 6 * 60 * 60 * 1000, // Expired 6 hours ago
      nonce: "expired_nonce_123",
    })
  ).toString("base64url");
  const secret = process.env.STUDENT_SESSION_SECRET || process.env.ADMIN_SESSION_SECRET || "edgeiit_student_session_secret_2026_secure";
  const expiredSig = crypto.createHmac("sha256", secret).update(expiredPayloadBase64).digest("base64url");
  const expiredToken = `${expiredPayloadBase64}.${expiredSig}`;
  assert(verifyRegistrationToken(expiredToken).isValid === false, "Expired registration token is rejected");

  // 4. Single-Use Impersonation Token & Anti-Replay Guard
  const impersonateToken = createImpersonationToken({
    studentDbId: "test-student-db-id",
    studentId: "EDGE-2026-TEST",
    fullName: "Aarav Sharma",
  });

  const firstConsume = verifyAndConsumeImpersonationToken(impersonateToken);
  assert(firstConsume.isValid === true, "Impersonation token validates successfully on first use");
  assert(firstConsume.studentId === "EDGE-2026-TEST", "Impersonation token returns correct student ID");

  // Second use of the exact same token MUST fail (Anti-Replay)
  const secondConsume = verifyAndConsumeImpersonationToken(impersonateToken);
  assert(secondConsume.isValid === false, "Replayed impersonation token is blocked by anti-replay guard");

  // 5. Impersonated Student Session Token
  const supportSessionToken = createStudentSessionToken({
    id: "test-db-id",
    student_id: "EDGE-2026-TEST",
    full_name: "Aarav Sharma",
    isImpersonated: true,
  });

  const verifiedSupportSession = verifyStudentSessionToken(supportSessionToken);
  assert(verifiedSupportSession.isValid === true, "Impersonated session token verifies successfully");
  assert(verifiedSupportSession.isImpersonated === true, "Session token records isImpersonated: true");

  // 6. Cryptographically Secure Temporary Password Generation & Scrypt Hashing
  const tempPass = generateSecureTempPassword(10);
  assert(tempPass.length === 10, "Generated temporary password length is exactly 10 characters");
  assert(/[A-Z]/.test(tempPass), "Password contains uppercase letter");
  assert(/[a-z]/.test(tempPass), "Password contains lowercase letter");
  assert(/[0-9]/.test(tempPass), "Password contains numeric digit");
  assert(/[!@#$%&*]/.test(tempPass), "Password contains special symbol");

  const passHash = hashStudentPassword(tempPass);
  assert(passHash.includes(":"), "Password hash format is salt:derivedKey");
  assert(verifyStudentPassword(tempPass, passHash) === true, "Authentic candidate password verifies against hash");
  assert(verifyStudentPassword("WrongPassword123", passHash) === false, "Wrong candidate password fails verification");

  // 7. Route Test: GET /api/student/register/verify
  const reqVerify1 = new NextRequest(`http://localhost:3000/api/student/register/verify?token=${regToken}`);
  const resVerify1 = await verifyRegisterHandler(reqVerify1);
  const dataVerify1 = await resVerify1.json();
  assert(resVerify1.status === 200, "GET /api/student/register/verify returns HTTP 200 for valid token");
  assert(dataVerify1.courseName === "JEE — Class 11 Batch", "Endpoint returns course details");

  const reqVerifyInvalid = new NextRequest("http://localhost:3000/api/student/register/verify?token=invalid_token");
  const resVerifyInvalid = await verifyRegisterHandler(reqVerifyInvalid);
  assert(resVerifyInvalid.status === 401, "GET /api/student/register/verify returns HTTP 401 for invalid token");

  // 8. Route Test: POST /api/student/register Validation Checks
  const reqRegInvalidName = new NextRequest("http://localhost:3000/api/student/register", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      token: regToken,
      fullName: "A", // too short
      phone: "9876543210",
    }),
  });
  const resRegInvalidName = await registerHandler(reqRegInvalidName);
  const dataRegInvalidName = await resRegInvalidName.json();
  assert(resRegInvalidName.status === 400, "POST /api/student/register rejects name under 2 chars");

  const reqRegInvalidPhone = new NextRequest("http://localhost:3000/api/student/register", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      token: regToken,
      fullName: "Aarav Sharma",
      phone: "12345", // too short (not 10 digits)
    }),
  });
  const resRegInvalidPhone = await registerHandler(reqRegInvalidPhone);
  assert(resRegInvalidPhone.status === 400, "POST /api/student/register rejects invalid phone");

  // 9. Route Test: POST /api/admin/students/impersonate requires admin authorization
  const reqUnauthImpersonate = new NextRequest("http://localhost:3000/api/admin/students/impersonate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ studentDbId: "sample-id" }),
  });
  const resUnauthImpersonate = await impersonateHandler(reqUnauthImpersonate);
  assert(resUnauthImpersonate.status === 401, "POST /api/admin/students/impersonate rejects unauthenticated calls with HTTP 401");

  console.log(`\nResults: ${passed} passed, ${failed} failed.\n`);
  if (failed > 0) process.exit(1);
}

runEnrollmentWorkflowTests().catch((err) => {
  console.error("Test execution error:", err);
  process.exit(1);
});
