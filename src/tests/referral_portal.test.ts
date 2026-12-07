import { NextRequest } from "next/server";
import {
  hashReferralPassword,
  verifyReferralPassword,
  createReferralSessionToken,
  verifyReferralSessionToken,
  REFERRAL_COOKIE_NAME,
  createCoupon,
  updateCoupon,
  deleteCoupon,
  getAdminCoupons,
  validateCoupon,
  recordCouponRedemption,
  getReferralDashboardData,
  exportReferralRecordsToCsv,
} from "../lib/coupons";
import { getSupabaseServerClient } from "../lib/supabaseServer";
import { POST as referralLoginHandler } from "../app/api/referral/login/route";
import { POST as referralLogoutHandler } from "../app/api/referral/logout/route";
import { GET as referralSessionHandler } from "../app/api/referral/session/route";
import { GET as referralDashboardHandler } from "../app/api/referral/dashboard/route";
import { GET as referralExportHandler } from "../app/api/referral/export/route";

import fs from "fs";
import path from "path";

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

const TEST_CODES = ["TEST_REF_CENTRE_A", "TEST_REF_CENTRE_B", "TEST_REF_DISABLED"];

async function cleanupTestFixtures() {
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

async function runReferralPortalTests() {
  console.log("=======================================================================");
  console.log("   EdgeIIT Referral Code Tracking Portal Automated Test Suite          ");
  console.log("=======================================================================\n");

  let passed = 0;
  let failed = 0;

  function assert(condition: boolean, desc: string) {
    if (condition) {
      console.log(`  ✓ ${desc}`);
      passed++;
    } else {
      console.error(`  ✗ FAIL: ${desc}`);
      failed++;
    }
  }

  const supabase = getSupabaseServerClient();
  if (!supabase) {
    console.error("FATAL: Supabase client unavailable. Check environment variables.");
    process.exit(1);
  }

  // Initial cleanup
  await cleanupTestFixtures();

  try {
    // -------------------------------------------------------------
    // Test Section 1: Cryptographic Password Hashing & Verification
    // -------------------------------------------------------------
    console.log("--- 1. Cryptographic Password Hashing (scrypt) ---");
    const rawPass = "CoachingPass@2026";
    const hashed = hashReferralPassword(rawPass);
    assert(typeof hashed === "string" && hashed.includes(":"), "hashReferralPassword outputs salt:hash format");

    const validCheck = verifyReferralPassword(rawPass, hashed);
    assert(validCheck === true, "verifyReferralPassword validates correct plaintext password");

    const invalidCheck = verifyReferralPassword("WrongPassword123!", hashed);
    assert(invalidCheck === false, "verifyReferralPassword rejects incorrect plaintext password");

    const emptyCheck = verifyReferralPassword("", hashed);
    assert(emptyCheck === false, "verifyReferralPassword rejects empty candidate password");

    const nullCheck = verifyReferralPassword(rawPass, null);
    assert(nullCheck === false, "verifyReferralPassword handles null stored hash gracefully");

    // -------------------------------------------------------------
    // Test Section 2: Session Token Signature & Expiry
    // -------------------------------------------------------------
    console.log("\n--- 2. Referral Session Tokens ---");
    const testSessionToken = createReferralSessionToken({
      couponId: "cpn_test_123",
      couponCode: "APEXIIT",
      partnerName: "Apex IIT Academy",
    });
    assert(typeof testSessionToken === "string" && testSessionToken.includes("."), "Session token has payload.signature structure");

    const sessionVerify = verifyReferralSessionToken(testSessionToken);
    assert(sessionVerify.isValid === true, "Session token signature is cryptographically valid");
    assert(sessionVerify.payload?.couponCode === "APEXIIT", "Session token payload preserves couponCode");
    assert(sessionVerify.payload?.role === "referral_partner", "Session token role is referral_partner");

    // Tampered token check
    const tampered = testSessionToken.slice(0, -4) + "abcd";
    const tamperedVerify = verifyReferralSessionToken(tampered);
    assert(tamperedVerify.isValid === false, "Tampered session token signature is strictly rejected");

    // -------------------------------------------------------------
    // Test Section 3: Super Admin Portal Coupon & Referral Setup
    // -------------------------------------------------------------
    console.log("\n--- 3. Super Admin Coupon & Referral Access Setup ---");
    const defaultBatchId = "de27e341-a767-4dd3-bc04-2777871e8f72"; // JEE 11

    // Centre A Setup
    const passHashA = hashReferralPassword("CentreAPassword123!");
    const createResA = await createCoupon({
      code: "TEST_REF_CENTRE_A",
      discount_amount: 500,
      applicable_batch_ids: [defaultBatchId],
      referral_portal_enabled: true,
      referral_password_hash: passHashA,
      partner_name: "Apex IIT Coaching",
    });
    assert(createResA.success === true, "Super Admin can create coupon with referral access enabled");

    // Centre B Setup
    const passHashB = hashReferralPassword("CentreBPassword123!");
    const createResB = await createCoupon({
      code: "TEST_REF_CENTRE_B",
      discount_amount: 400,
      applicable_batch_ids: [defaultBatchId],
      referral_portal_enabled: true,
      referral_password_hash: passHashB,
      partner_name: "Bright IIT Academy",
    });
    assert(createResB.success === true, "Super Admin can create second referral partner coupon");

    // Disabled Referral Setup
    const passHashDisabled = hashReferralPassword("DisabledPass123!");
    const createResDisabled = await createCoupon({
      code: "TEST_REF_DISABLED",
      discount_amount: 300,
      applicable_batch_ids: [defaultBatchId],
      referral_portal_enabled: false,
      referral_password_hash: passHashDisabled,
      partner_name: "Inactive Coaching",
    });
    assert(createResDisabled.success === true, "Super Admin can create coupon with disabled portal access");

    // Admin List Sanitization check
    const adminCoupons = await getAdminCoupons("TEST_REF");
    const itemA = adminCoupons.coupons.find((c) => c.code === "TEST_REF_CENTRE_A");
    assert(Boolean(itemA), "Created referral coupon is queryable in Super Admin coupons");
    assert(itemA?.referral_status === "CONFIGURED", "Referral access status is CONFIGURED");
    assert(itemA?.partner_name === "Apex IIT Coaching", "Partner name is preserved");
    assert((itemA as any)?.referral_password_hash === undefined, "Password hash is strictly stripped from admin response");

    const itemDisabled = adminCoupons.coupons.find((c) => c.code === "TEST_REF_DISABLED");
    assert(itemDisabled?.referral_status === "DISABLED", "Referral status is DISABLED when toggle is off");

    // -------------------------------------------------------------
    // Test Section 4: Referral Portal Login Endpoint
    // -------------------------------------------------------------
    console.log("\n--- 4. Referral Portal Login Endpoint (/api/referral/login) ---");

    // 4.1 Valid login
    const reqLoginA = new NextRequest("http://localhost:3000/api/referral/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        code: "TEST_REF_CENTRE_A",
        password: "CentreAPassword123!",
      }),
    });
    const resLoginA = await referralLoginHandler(reqLoginA);
    assert(resLoginA.status === 200, "Valid credentials return 200 OK");
    const jsonLoginA = await resLoginA.json();
    assert(jsonLoginA.success === true, "Login returns success: true");
    const cookieHeader = resLoginA.headers.get("set-cookie") || "";
    assert(cookieHeader.includes(REFERRAL_COOKIE_NAME), "Login sets edgeiit_referral_session HTTP-only cookie");

    // Extract cookie value
    const match = cookieHeader.match(new RegExp(`${REFERRAL_COOKIE_NAME}=([^;]+)`));
    const tokenA = match ? match[1] : "";

    // 4.2 Invalid password
    const reqInvalidPass = new NextRequest("http://localhost:3000/api/referral/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        code: "TEST_REF_CENTRE_A",
        password: "WrongPassword!",
      }),
    });
    const resInvalidPass = await referralLoginHandler(reqInvalidPass);
    assert(resInvalidPass.status === 401, "Invalid password returns 401 Unauthorized");
    const jsonInvalidPass = await resInvalidPass.json();
    assert(jsonInvalidPass.error === "Invalid referral code or password.", "Returns generic error without leaking password info");

    // 4.3 Disabled portal login
    const reqDisabledLogin = new NextRequest("http://localhost:3000/api/referral/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        code: "TEST_REF_DISABLED",
        password: "DisabledPass123!",
      }),
    });
    const resDisabledLogin = await referralLoginHandler(reqDisabledLogin);
    assert(resDisabledLogin.status === 401, "Disabled portal account login is rejected with 401");

    // -------------------------------------------------------------
    // Test Section 5: Checkout Independence
    // -------------------------------------------------------------
    console.log("\n--- 5. Student Checkout Independence ---");
    // Verify that student can still use the disabled coupon code during checkout!
    const checkoutValidation = await validateCoupon("TEST_REF_DISABLED", "JEE 11");
    assert(checkoutValidation.valid === true, "Disabled referral portal code remains 100% valid for student discount checkout");
    assert(checkoutValidation.discountAmount === 300, "Discount amount is accurately applied");
    assert(checkoutValidation.finalPrice === 450, "Final price calculated accurately (750 - 300 = 450)");

    // -------------------------------------------------------------
    // Test Section 6: Strict Data Isolation between Coaching Centres
    // -------------------------------------------------------------
    console.log("\n--- 6. Strict Data Isolation Between Partners ---");

    // Login Centre B
    const reqLoginB = new NextRequest("http://localhost:3000/api/referral/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        code: "TEST_REF_CENTRE_B",
        password: "CentreBPassword123!",
      }),
    });
    const resLoginB = await referralLoginHandler(reqLoginB);
    const cookieHeaderB = resLoginB.headers.get("set-cookie") || "";
    const matchB = cookieHeaderB.match(new RegExp(`${REFERRAL_COOKIE_NAME}=([^;]+)`));
    const tokenB = matchB ? matchB[1] : "";

    // Record redemption for Centre A
    const payIdA = "pay_test_centre_a_" + Date.now();
    await recordCouponRedemption({
      couponCode: "TEST_REF_CENTRE_A",
      studentName: "Student Alpha (Centre A)",
      studentEmail: "alpha@centrea.com",
      batchId: defaultBatchId,
      razorpayOrderId: "order_a_1",
      razorpayPaymentId: payIdA,
      originalAmount: 750,
      discountAmount: 500,
      finalAmount: 250,
    });

    // Record redemption for Centre B
    const payIdB = "pay_test_centre_b_" + Date.now();
    await recordCouponRedemption({
      couponCode: "TEST_REF_CENTRE_B",
      studentName: "Student Beta (Centre B)",
      studentEmail: "beta@centreb.com",
      batchId: defaultBatchId,
      razorpayOrderId: "order_b_1",
      razorpayPaymentId: payIdB,
      originalAmount: 750,
      discountAmount: 400,
      finalAmount: 350,
    });

    // 6.1 Centre A calls Dashboard
    const reqDashA = new NextRequest("http://localhost:3000/api/referral/dashboard", {
      headers: { cookie: `${REFERRAL_COOKIE_NAME}=${tokenA}` },
    });
    const resDashA = await referralDashboardHandler(reqDashA);
    assert(resDashA.status === 200, "Centre A dashboard returns 200 OK");
    const jsonDashA = await resDashA.json();

    const containsAlpha = (jsonDashA.records || []).some((r: any) => r.studentName.includes("Student Alpha"));
    const containsBeta = (jsonDashA.records || []).some((r: any) => r.studentName.includes("Student Beta"));
    assert(containsAlpha === true, "Centre A sees its own referred student record");
    assert(containsBeta === false, "Centre A CANNOT see Centre B's student record (Strict Isolation)");
    assert(jsonDashA.stats?.totalRevenue === 250, "Centre A revenue calculates strictly from Centre A payments (₹250)");

    // 6.2 Centre B calls Dashboard
    const reqDashB = new NextRequest("http://localhost:3000/api/referral/dashboard", {
      headers: { cookie: `${REFERRAL_COOKIE_NAME}=${tokenB}` },
    });
    const resDashB = await referralDashboardHandler(reqDashB);
    assert(resDashB.status === 200, "Centre B dashboard returns 200 OK");
    const jsonDashB = await resDashB.json();

    const bContainsAlpha = (jsonDashB.records || []).some((r: any) => r.studentName.includes("Student Alpha"));
    const bContainsBeta = (jsonDashB.records || []).some((r: any) => r.studentName.includes("Student Beta"));
    assert(bContainsBeta === true, "Centre B sees its own referred student record");
    assert(bContainsAlpha === false, "Centre B CANNOT see Centre A's student record (Strict Isolation)");
    assert(jsonDashB.stats?.totalRevenue === 350, "Centre B revenue calculates strictly from Centre B payments (₹350)");

    // 6.3 Tampering Defense: Centre A attempts to query Centre B via parameter injection
    const reqTamper = new NextRequest("http://localhost:3000/api/referral/dashboard?code=TEST_REF_CENTRE_B", {
      headers: { cookie: `${REFERRAL_COOKIE_NAME}=${tokenA}` },
    });
    const resTamper = await referralDashboardHandler(reqTamper);
    const jsonTamper = await resTamper.json();
    assert(jsonTamper.partner?.code === "TEST_REF_CENTRE_A", "Server derives identity strictly from authenticated session token, ignoring parameter tamper");
    assert(
      !(jsonTamper.records || []).some((r: any) => r.studentName.includes("Student Beta")),
      "Tampered request cannot access Centre B's student records"
    );

    // -------------------------------------------------------------
    // Test Section 7: CSV Export Isolation
    // -------------------------------------------------------------
    console.log("\n--- 7. CSV Export Strict Isolation ---");
    const reqExportA = new NextRequest("http://localhost:3000/api/referral/export", {
      headers: { cookie: `${REFERRAL_COOKIE_NAME}=${tokenA}` },
    });
    const resExportA = await referralExportHandler(reqExportA);
    assert(resExportA.status === 200, "Centre A CSV export returns 200 OK");
    const csvContentA = await resExportA.text();
    assert(csvContentA.includes("Student Alpha"), "Centre A CSV export contains Student Alpha");
    assert(!csvContentA.includes("Student Beta"), "Centre A CSV export strictly excludes Student Beta");
    assert(csvContentA.includes("Student Name,Student ID,Mobile Number"), "CSV headers match requested columns");

    // -------------------------------------------------------------
    // Test Section 8: Referral Logout Endpoint
    // -------------------------------------------------------------
    console.log("\n--- 8. Referral Logout Endpoint (/api/referral/logout) ---");
    const resLogout = await referralLogoutHandler();
    assert(resLogout.status === 200, "Logout returns 200 OK");
    const logoutCookie = resLogout.headers.get("set-cookie") || "";
    assert(
      logoutCookie.includes(`${REFERRAL_COOKIE_NAME}=;`) || logoutCookie.includes("Max-Age=0"),
      "Logout clears the edgeiit_referral_session cookie"
    );

    // Unauthenticated dashboard access check
    const reqUnauth = new NextRequest("http://localhost:3000/api/referral/dashboard");
    const resUnauth = await referralDashboardHandler(reqUnauth);
    assert(resUnauth.status === 401, "Unauthenticated dashboard request is rejected with 401 Unauthorized");

  } finally {
    // -------------------------------------------------------------
    // Test Section 9: Mock Data Cleanup Verification
    // -------------------------------------------------------------
    console.log("\n--- 9. Strict Cleanup Verification (Rule #8 & Rule #13) ---");
    await cleanupTestFixtures();

    const remainingAdmin = await getAdminCoupons("TEST_REF");
    assert(
      remainingAdmin.coupons.length === 0,
      "All test coupons and test redemptions permanently cleaned up from Supabase"
    );
  }

  console.log("\n==================================================================");
  console.log(` Referral Portal Test Results: ${passed} passed, ${failed} failed `);
  console.log("==================================================================\n");

  if (failed > 0) {
    process.exit(1);
  }
}

runReferralPortalTests().catch((err) => {
  console.error("Referral Portal Test Suite Crashed:", err);
  process.exit(1);
});
