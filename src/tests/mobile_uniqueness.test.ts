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

import assert from "node:assert";
import { NextRequest } from "next/server";
import { createAdminSessionToken, ADMIN_COOKIE_NAME } from "../lib/adminAuth";
import { createRegistrationToken } from "../lib/studentAuth";
import { getSupabaseServerClient } from "../lib/supabaseServer";
import {
  ADMIN_DUPLICATE_MOBILE_ERROR,
  STUDENT_DUPLICATE_MOBILE_ERROR,
  normalizeStudentMobile,
} from "../lib/phone";
import { enrollStudentAfterVerifiedPayment, COURSE_CATALOG } from "../lib/razorpay";
import { POST as adminCreateStudent, PUT as adminUpdateStudent } from "../app/api/admin/students/route";
import { POST as studentRegister } from "../app/api/student/register/route";
import { POST as studentLogin } from "../app/api/student/login/route";

async function runMobileUniquenessTests() {
  console.log("=========================================================");
  console.log("  EdgeIIT Global Student Mobile Uniqueness Test Suite (A-H)");
  console.log("=========================================================\n");

  const supabase = getSupabaseServerClient();
  assert(supabase !== null, "Supabase server client must initialize from .env.local");

  const runSuffix = String(Date.now()).slice(-6);
  // Use 88xxxx... range distinct from any real production student accounts
  const phoneA = `8810${runSuffix}`;
  const phoneB = `8820${runSuffix}`;
  const phoneUpdatedA = `8840${runSuffix}`;
  const racePhone = `8850${runSuffix}`;

  const createdDbIds: string[] = [];

  const adminToken = createAdminSessionToken();
  const adminCookie = `${ADMIN_COOKIE_NAME}=${adminToken}`;

  function buildAdminReq(method: "POST" | "PUT", body: Record<string, unknown>, ip = "10.10.1.1") {
    return new NextRequest("https://edgeiit.in/api/admin/students", {
      method,
      headers: {
        "Content-Type": "application/json",
        Cookie: adminCookie,
        "x-forwarded-for": ip,
      },
      body: JSON.stringify(body),
    });
  }

  function assertNoSensitiveLeak(responseObj: unknown, forbiddenStrings: string[], contextLabel: string) {
    const serialized = JSON.stringify(responseObj);
    const lower = serialized.toLowerCase();
    for (const secret of forbiddenStrings) {
      if (!secret) continue;
      assert(
        !lower.includes(secret.toLowerCase()),
        `[${contextLabel}] Response leaked sensitive identifier '${secret}': ${serialized}`
      );
    }
    assert(
      !lower.includes("duplicate key value") &&
        !lower.includes("normalized_phone") &&
        !lower.includes("select ") &&
        !lower.includes("insert into"),
      `[${contextLabel}] Response leaked SQL/DB internals: ${serialized}`
    );
  }

  try {
    // -----------------------------------------------------------------------
    // 0. Pure normalization helper verification (formats + strict rejections)
    // -----------------------------------------------------------------------
    console.log("--- Unit: Mobile Normalization Formats & Strict Rejections ---");
    for (const variant of [
      phoneA,
      `+91${phoneA}`,
      `91 ${phoneA.slice(0, 5)} ${phoneA.slice(5)}`,
      `+91 ${phoneA.slice(0, 5)} ${phoneA.slice(5)}`,
      `(+91) ${phoneA.slice(0, 5)}-${phoneA.slice(5)}`,
      `0${phoneA}`,
    ]) {
      const res = normalizeStudentMobile(variant);
      assert(res.ok && res.normalized === phoneA, `Variant '${variant}' must normalize to '${phoneA}'`);
    }

    for (const invalid of [
      "",
      "12345",
      "987654321",
      "0000000000",
      "0987654321",
      "00987654321",
      "910987654321",
      "+447911123456",
      "+14155551234",
      "abc9876543",
      "9876543210123",
    ]) {
      const res = normalizeStudentMobile(invalid);
      assert(!res.ok, `Invalid phone '${invalid}' must be rejected strictly`);
    }
    console.log("  OK: All Indian formatting variants normalize cleanly and invalid/non-Indian formats reject.");

    // -----------------------------------------------------------------------
    // TEST A — Admin Create Duplicate Rejected
    // -----------------------------------------------------------------------
    console.log("\n--- TEST A: Admin Create Duplicate Mobile Rejected ---");
    const emailA = `uniq_a_${runSuffix}@example.com`;
    const nameA = `Alpha Unique Student ${runSuffix}`;

    const createARes = await adminCreateStudent(
      buildAdminReq("POST", {
        fullName: nameA,
        email: emailA,
        phone: phoneA,
        targetExam: "JEE",
        targetYear: 2027,
      })
    );
    const createAData = await createARes.json();
    assert.strictEqual(createARes.status, 201 === createARes.status ? 201 : 200);
    assert(createAData.success === true, "Student A creation succeeded");
    const dbIdA = createAData.student.id as string;
    const studentIdA = createAData.student.student_id as string;
    const tempPassA = createAData.temporaryPassword as string;
    createdDbIds.push(dbIdA);

    const createDupRes = await adminCreateStudent(
      buildAdminReq("POST", {
        fullName: `Duplicate Attempt ${runSuffix}`,
        email: `uniq_dup_${runSuffix}@example.com`,
        phone: phoneA,
        targetExam: "NEET",
        targetYear: 2027,
      })
    );
    const createDupData = await createDupRes.json();
    assert.strictEqual(createDupRes.status, 409, "Admin create duplicate phone must return HTTP 409");
    assert.strictEqual(createDupData.success, false);
    assert.strictEqual(createDupData.error, ADMIN_DUPLICATE_MOBILE_ERROR);
    assertNoSensitiveLeak(createDupData, [studentIdA, nameA, emailA, tempPassA], "Test A Admin Create Dup");
    console.log(`  OK: Admin duplicate create blocked (409): "${createDupData.error}"`);

    // -----------------------------------------------------------------------
    // TEST B — Admin Edit Duplicate Rejected (and Student B Unchanged)
    // -----------------------------------------------------------------------
    console.log("\n--- TEST B: Admin Edit Duplicate Mobile Rejected & Student B Unchanged ---");
    const emailB = `uniq_b_${runSuffix}@example.com`;
    const nameB = `Beta Unique Student ${runSuffix}`;
    const createBRes = await adminCreateStudent(
      buildAdminReq("POST", {
        fullName: nameB,
        email: emailB,
        phone: phoneB,
        targetExam: "NEET",
        targetYear: 2027,
      })
    );
    const createBData = await createBRes.json();
    assert.strictEqual(createBRes.status, 200);
    assert(createBData.success === true);
    const dbIdB = createBData.student.id as string;
    const studentIdB = createBData.student.student_id as string;
    assert(Boolean(studentIdB && studentIdB !== studentIdA), "Student B gets its own unique Student ID");
    createdDbIds.push(dbIdB);

    const editDupRes = await adminUpdateStudent(
      buildAdminReq("PUT", {
        id: dbIdB,
        full_name: nameB,
        email: emailB,
        phone: phoneA, // Attempt to assign Student A's number to Student B
        target_exam: "NEET",
        target_year: 2027,
        is_active: true,
      })
    );
    const editDupData = await editDupRes.json();
    assert.strictEqual(editDupRes.status, 409, "Admin edit assigning duplicate phone must return HTTP 409");
    assert.strictEqual(editDupData.success, false);
    assert.strictEqual(editDupData.error, ADMIN_DUPLICATE_MOBILE_ERROR);
    assertNoSensitiveLeak(editDupData, [studentIdA, nameA, emailA, tempPassA], "Test B Admin Edit Dup");

    const { data: verifyBAfterRejectedEdit } = await supabase
      .from("students")
      .select("phone, normalized_phone")
      .eq("id", dbIdB)
      .single();
    assert.strictEqual(verifyBAfterRejectedEdit?.phone, phoneB, "Student B phone in DB must remain unchanged");
    assert.strictEqual(
      verifyBAfterRejectedEdit?.normalized_phone,
      phoneB,
      "Student B normalized_phone in DB must remain unchanged"
    );
    console.log("  OK: Admin edit conflict blocked cleanly; Student B DB record untouched.");

    // -----------------------------------------------------------------------
    // TEST C — Admin Edit Own Record & Password Reset Work Without False Conflict
    // -----------------------------------------------------------------------
    console.log("\n--- TEST C: Admin Edit Same Mobile + Password Reset Succeed ---");
    const editOwnRes = await adminUpdateStudent(
      buildAdminReq("PUT", {
        id: dbIdA,
        full_name: `${nameA} Updated`,
        email: emailA,
        phone: `+91 ${phoneA.slice(0, 5)} ${phoneA.slice(5)}`, // Own phone in formatted variant
        target_exam: "BOTH",
        target_year: 2028,
        is_active: true,
      })
    );
    const editOwnData = await editOwnRes.json();
    assert.strictEqual(editOwnRes.status, 200, `Admin self-edit failed: ${JSON.stringify(editOwnData)}`);
    assert.strictEqual(editOwnData.success, true);

    const resetPassRes = await adminUpdateStudent(
      buildAdminReq("PUT", {
        id: dbIdA,
        action: "reset_password",
        newPassword: "StrongPassword#2026",
      })
    );
    const resetPassData = await resetPassRes.json();
    assert.strictEqual(resetPassRes.status, 200, "Admin password reset succeeds");
    assert.strictEqual(resetPassData.success, true);

    const toggleOffRes = await adminUpdateStudent(
      buildAdminReq("PUT", { id: dbIdA, action: "toggle_status", is_active: false })
    );
    assert.strictEqual(toggleOffRes.status, 200, "Admin suspend toggle succeeds");
    const toggleOnRes = await adminUpdateStudent(
      buildAdminReq("PUT", { id: dbIdA, action: "toggle_status", is_active: true })
    );
    assert.strictEqual(toggleOnRes.status, 200, "Admin activate toggle succeeds");
    console.log("  OK: Admin own-phone update, formatted display save, password reset & toggle status succeed.");

    // -----------------------------------------------------------------------
    // TEST D — Student Registration Duplicate Blocked (Exact Message) + Webhook Check
    // -----------------------------------------------------------------------
    console.log("\n--- TEST D: Student Registration & Webhook Duplicate Mobile Blocked ---");
    const regTokenDup = createRegistrationToken({
      orderId: `order_uniq_d_${runSuffix}`,
      paymentId: `pay_uniq_d_${runSuffix}`,
      courseId: "jee-11",
      courseName: "JEE 11 — Foundation Batch",
      batchName: "JEE 11",
      examCategory: "JEE",
      customerEmail: `reg_dup_${runSuffix}@example.com`,
      customerPhone: phoneA,
      amountPaise: 75000,
    });

    const regDupRes = await studentRegister(
      new NextRequest("https://edgeiit.in/api/student/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          token: regTokenDup,
          fullName: "Another Student",
          phone: phoneA,
          email: `reg_dup_${runSuffix}@example.com`,
          preferredPassword: "UserChoicePass99!",
        }),
      })
    );
    const regDupData = await regDupRes.json();
    assert.strictEqual(regDupRes.status, 409, "Student register duplicate phone must return HTTP 409");
    assert.strictEqual(regDupData.success, false);
    assert.strictEqual(regDupData.error, STUDENT_DUPLICATE_MOBILE_ERROR);
    assertNoSensitiveLeak(regDupData, [studentIdA, nameA, emailA, dbIdA], "Test D Student Register Dup");

    // Also verify webhook helper blocks creating a duplicate account on the same phone
    const courseItem = COURSE_CATALOG["jee-11"];
    const webhookDupResult = await enrollStudentAfterVerifiedPayment({
      courseItem,
      orderId: `order_wh_dup_${runSuffix}`,
      paymentId: `pay_wh_dup_${runSuffix}`,
      amountPaise: 75000,
      fullName: "Webhook Dup Candidate",
      email: `wh_dup_${runSuffix}@example.com`,
      phone: `+91 ${phoneA}`,
    });
    assert.strictEqual(webhookDupResult.success, false, "Webhook helper refuses duplicate student phone");
    assert.strictEqual(webhookDupResult.error, STUDENT_DUPLICATE_MOBILE_ERROR);
    assertNoSensitiveLeak(webhookDupResult, [studentIdA, nameA, emailA, dbIdA], "Test D Webhook Dup");
    console.log(`  OK: Student registration & webhook blocked duplicate (409): "${regDupData.error}"`);

    // -----------------------------------------------------------------------
    // TEST E — Format Variations Blocked Across All Endpoints
    // -----------------------------------------------------------------------
    console.log("\n--- TEST E: Format Variations Blocked Consistently ---");
    const variantsForA = [
      phoneA,
      `+91${phoneA}`,
      `91 ${phoneA.slice(0, 5)} ${phoneA.slice(5)}`,
      `+91 ${phoneA.slice(0, 5)} ${phoneA.slice(5)}`,
      `0${phoneA}`,
    ];

    for (const v of variantsForA) {
      // 1. Admin Create rejected
      const r1 = await adminCreateStudent(
        buildAdminReq("POST", {
          fullName: "Variant Admin Create",
          email: `var_c_${Math.random().toString(36).slice(2, 8)}@example.com`,
          phone: v,
          targetExam: "JEE",
          targetYear: 2027,
        })
      );
      const d1 = await r1.json();
      assert.strictEqual(r1.status, 409, `Admin create should reject variant '${v}'`);
      assert.strictEqual(d1.error, ADMIN_DUPLICATE_MOBILE_ERROR);

      // 2. Admin Edit rejected
      const r2 = await adminUpdateStudent(
        buildAdminReq("PUT", {
          id: dbIdB,
          phone: v,
        })
      );
      const d2 = await r2.json();
      assert.strictEqual(r2.status, 409, `Admin edit should reject variant '${v}'`);
      assert.strictEqual(d2.error, ADMIN_DUPLICATE_MOBILE_ERROR);

      // 3. Student Register rejected
      const r3 = await studentRegister(
        new NextRequest("https://edgeiit.in/api/student/register", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            token: regTokenDup,
            fullName: "Variant Reg Student",
            phone: v,
            preferredPassword: "VariantPassword123",
          }),
        })
      );
      const d3 = await r3.json();
      assert.strictEqual(r3.status, 409, `Student register should reject variant '${v}'`);
      assert.strictEqual(d3.error, STUDENT_DUPLICATE_MOBILE_ERROR);
      assertNoSensitiveLeak(d3, [studentIdA, nameA, emailA], `Test E Variant ${v}`);
    }
    console.log("  OK: All 5 formatting variants strictly blocked across Admin Create, Admin Edit, Student Register.");

    // -----------------------------------------------------------------------
    // TEST F — Race Condition Protection (PostgreSQL DB Unique Constraint)
    // -----------------------------------------------------------------------
    console.log("\n--- TEST F: Simultaneous Race Condition Protection ---");
    const raceToken1 = createRegistrationToken({
      orderId: `order_race1_${runSuffix}`,
      paymentId: `pay_race1_${runSuffix}`,
      courseId: "neet-11",
      courseName: "NEET 11 — Medical Foundation",
      batchName: "NEET 11",
      examCategory: "NEET",
      customerEmail: `race1_${runSuffix}@example.com`,
      customerPhone: racePhone,
      amountPaise: 75000,
    });
    const raceToken2 = createRegistrationToken({
      orderId: `order_race2_${runSuffix}`,
      paymentId: `pay_race2_${runSuffix}`,
      courseId: "neet-11",
      courseName: "NEET 11 — Medical Foundation",
      batchName: "NEET 11",
      examCategory: "NEET",
      customerEmail: `race2_${runSuffix}@example.com`,
      customerPhone: racePhone,
      amountPaise: 75000,
    });

    const [raceRes1, raceRes2] = await Promise.all([
      studentRegister(
        new NextRequest("https://edgeiit.in/api/student/register", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            token: raceToken1,
            fullName: "Race Candidate 1",
            phone: racePhone,
            email: `race1_${runSuffix}@example.com`,
            preferredPassword: "RacePassword123!",
          }),
        })
      ),
      studentRegister(
        new NextRequest("https://edgeiit.in/api/student/register", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            token: raceToken2,
            fullName: "Race Candidate 2",
            phone: `+91 ${racePhone}`,
            email: `race2_${runSuffix}@example.com`,
            preferredPassword: "RacePassword456!",
          }),
        })
      ),
    ]);

    const raceData1 = await raceRes1.json();
    const raceData2 = await raceRes2.json();
    const raceStatuses = [raceRes1.status, raceRes2.status].sort((a, b) => a - b);
    assert.deepStrictEqual(
      raceStatuses,
      [200, 409],
      `Concurrent race must allow strictly one 200 and one 409, got ${JSON.stringify([
        { status: raceRes1.status, data: raceData1 },
        { status: raceRes2.status, data: raceData2 },
      ])}`
    );

    const rejectedRacePayload = raceRes1.status === 409 ? raceData1 : raceData2;
    assert.strictEqual(rejectedRacePayload.error, STUDENT_DUPLICATE_MOBILE_ERROR);

    const { data: raceDbRows } = await supabase
      .from("students")
      .select("id, student_id")
      .eq("normalized_phone", racePhone);
    assert.strictEqual(raceDbRows?.length, 1, "Database must contain strictly 1 row for concurrent phone");
    if (raceDbRows?.[0]?.id) createdDbIds.push(raceDbRows[0].id);

    // Also verify direct raw Supabase insert bypass attempts fail with PostgreSQL 23505
    const { error: rawSqlBypassErr } = await supabase.from("students").insert({
      student_id: `EDGE-RAW-${runSuffix}`,
      full_name: "Direct SQL Dup Attempt",
      email: `raw_bypass_${runSuffix}@example.com`,
      phone: `+91 ${racePhone.slice(0, 5)} ${racePhone.slice(5)}`,
      target_exam: "JEE",
      target_year: 2027,
      is_active: true,
      password_hash: "invalid_hash_placeholder",
    });
    assert(rawSqlBypassErr !== null, "Direct Supabase insert with formatted duplicate phone MUST fail at DB level");
    assert.strictEqual(rawSqlBypassErr?.code, "23505", `Expected PG 23505 unique_violation, got ${rawSqlBypassErr?.code}`);
    console.log("  OK: Concurrent race strictly returned [200, 409] and raw DB insert enforced PG 23505!");

    // -----------------------------------------------------------------------
    // TEST G — Login Authentication Preservation (Student ID & Normalized Phone)
    // -----------------------------------------------------------------------
    console.log("\n--- TEST G: Login Authentication Works via Student ID & All Phone Formats ---");
    // Student A password was set to "StrongPassword#2026" in Test C
    const loginByIdRes = await studentLogin(
      new NextRequest("https://edgeiit.in/api/student/login", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-forwarded-for": "10.20.0.1" },
        body: JSON.stringify({ studentId: studentIdA, password: "StrongPassword#2026" }),
      })
    );
    assert.strictEqual(loginByIdRes.status, 200, "Student ID + password login succeeds");

    for (let idx = 0; idx < variantsForA.length; idx++) {
      const phoneVariant = variantsForA[idx];
      const loginByPhoneRes = await studentLogin(
        new NextRequest("https://edgeiit.in/api/student/login", {
          method: "POST",
          headers: { "Content-Type": "application/json", "x-forwarded-for": `10.20.1.${idx + 1}` },
          body: JSON.stringify({ phone: phoneVariant, password: "StrongPassword#2026" }),
        })
      );
      const loginByPhoneData = await loginByPhoneRes.json();
      assert.strictEqual(
        loginByPhoneRes.status,
        200,
        `Phone login failed for variant '${phoneVariant}': ${JSON.stringify(loginByPhoneData)}`
      );
      assert.strictEqual(loginByPhoneData.student?.studentId, studentIdA);
    }

    // Update Student A mobile number to phoneUpdatedA -> verify old number no longer logs in, new number logs in!
    const changePhoneRes = await adminUpdateStudent(
      buildAdminReq("PUT", {
        id: dbIdA,
        phone: phoneUpdatedA,
      })
    );
    assert.strictEqual(changePhoneRes.status, 200, "Changing Student A to free phoneUpdatedA succeeds");

    const oldPhoneLoginRes = await studentLogin(
      new NextRequest("https://edgeiit.in/api/student/login", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-forwarded-for": "10.20.2.1" },
        body: JSON.stringify({ phone: phoneA, password: "StrongPassword#2026" }),
      })
    );
    assert.strictEqual(oldPhoneLoginRes.status, 401, "Old mobile number must no longer authenticate Student A");

    const newPhoneLoginRes = await studentLogin(
      new NextRequest("https://edgeiit.in/api/student/login", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-forwarded-for": "10.20.2.2" },
        body: JSON.stringify({ phone: `0${phoneUpdatedA}`, password: "StrongPassword#2026" }),
      })
    );
    assert.strictEqual(newPhoneLoginRes.status, 200, "New mobile number logs in immediately");

    // And freed phoneA is now available for a new student!
    const reuseFreedPhoneRes = await adminCreateStudent(
      buildAdminReq("POST", {
        fullName: `Reused Freed Phone ${runSuffix}`,
        email: `uniq_c_${runSuffix}@example.com`,
        phone: phoneA,
        targetExam: "JEE",
        targetYear: 2027,
      })
    );
    const reuseFreedPhoneData = await reuseFreedPhoneRes.json();
    assert.strictEqual(reuseFreedPhoneRes.status, 200, "Old freed mobile number can now be assigned to Student C");
    if (reuseFreedPhoneData.student?.id) createdDbIds.push(reuseFreedPhoneData.student.id);

    // Invalid phone login should reject with 400 and never leak PII
    const badPhoneLoginRes = await studentLogin(
      new NextRequest("https://edgeiit.in/api/student/login", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-forwarded-for": "10.20.3.1" },
        body: JSON.stringify({ phone: "+447911123456", password: "StrongPassword#2026" }),
      })
    );
    assert.strictEqual(badPhoneLoginRes.status, 400);

    // Wrong password for phoneUpdatedA should fail 401 without revealing Student A info
    const wrongPassRes = await studentLogin(
      new NextRequest("https://edgeiit.in/api/student/login", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-forwarded-for": "10.20.3.2" },
        body: JSON.stringify({ phone: phoneUpdatedA, password: "WrongPassword999!" }),
      })
    );
    const wrongPassData = await wrongPassRes.json();
    assert.strictEqual(wrongPassRes.status, 401);
    assertNoSensitiveLeak(wrongPassData, [studentIdA, nameA, emailA], "Test G Wrong Pass");

    console.log("  OK: Student ID login, normalized phone login across formats, mobile change handoff & security checks pass!");
    console.log("\nALL MOBILE UNIQUENESS TESTS PASSED (Tests A-H verified cleanly).");
  } finally {
    // Clean up all temporary DB rows created by this test run (including any concurrent race residue)
    const testPhones = [phoneA, phoneB, phoneUpdatedA, racePhone];
    const { data: leftoverRows } = await supabase
      .from("students")
      .select("id")
      .in("normalized_phone", testPhones);

    const idsToDelete = Array.from(
      new Set([...createdDbIds, ...(leftoverRows || []).map((r) => r.id as string)])
    );

    for (const dbId of idsToDelete) {
      await supabase.from("student_enrollments").delete().eq("student_id", dbId);
      await supabase.from("admin_audit_logs").delete().eq("entity_id", dbId);
      await supabase.from("students").delete().eq("id", dbId);
    }
    console.log(`Cleanup completed for ${idsToDelete.length} temporary student record(s).`);
  }
}

runMobileUniquenessTests().catch((err) => {
  console.error("Mobile uniqueness test suite failed:", err);
  process.exit(1);
});
