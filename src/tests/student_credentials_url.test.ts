import assert from "node:assert";
import fs from "node:fs";
import path from "node:path";
import { NextRequest } from "next/server";

// Load .env.local variables before importing modules that inspect process.env
const envPath = path.resolve(process.cwd(), ".env.local");
if (fs.existsSync(envPath)) {
  const envContent = fs.readFileSync(envPath, "utf-8");
  for (const line of envContent.split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIdx = trimmed.indexOf("=");
    if (eqIdx === -1) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    const val = trimmed.slice(eqIdx + 1).trim().replace(/^["']|["']$/g, "");
    if (!process.env[key]) {
      process.env[key] = val;
    }
  }
}

import {
  SITE_URL,
  STUDENT_PORTAL_URL,
  COUPON_PORTAL_URL,
  getCanonicalSiteUrl,
  getCanonicalUrl,
  formatStudentCredentialsText,
} from "../data/config";
import { createAdminSessionToken } from "../lib/adminAuth";
import { getSupabaseServerClient } from "../lib/supabaseServer";
import {
  POST as createStudentHandler,
  PUT as updateStudentHandler,
  DELETE as deleteStudentHandler,
} from "../app/api/admin/students/route";
import { POST as studentLoginHandler } from "../app/api/student/login/route";

console.log("==========================================================");
console.log("  EdgeIIT Canonical URL & Student Credentials Test Suite  ");
console.log("==========================================================\n");

function collectFilesRecursive(dir: string, results: string[] = []): string[] {
  if (!fs.existsSync(dir)) return results;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      collectFilesRecursive(full, results);
    } else if (entry.isFile()) {
      results.push(full);
    }
  }
  return results;
}

async function runTests() {
  let passed = 0;
  function pass(msg: string) {
    passed++;
    console.log(`[PASS] ${msg}`);
  }

  // 1. Canonical URL Constants & Helpers
  assert.strictEqual(SITE_URL, "https://edgeiit.in");
  assert.strictEqual(STUDENT_PORTAL_URL, "https://edgeiit.in/student");
  assert.strictEqual(COUPON_PORTAL_URL, "https://edgeiit.in/coupon");
  pass("Canonical URL constants strictly use https://edgeiit.in");

  assert.strictEqual(getCanonicalSiteUrl(undefined), "https://edgeiit.in");
  assert.strictEqual(getCanonicalSiteUrl(""), "https://edgeiit.in");
  assert.strictEqual(getCanonicalSiteUrl("https://edgeiit.vercel.app"), "https://edgeiit.in");
  assert.strictEqual(getCanonicalSiteUrl("https://score-grade-preview.vercel.app"), "https://edgeiit.in");
  assert.strictEqual(getCanonicalSiteUrl("http://localhost:3000"), "https://edgeiit.in");
  assert.strictEqual(getCanonicalSiteUrl("https://www.edgeiit.in/"), "https://edgeiit.in");
  assert.strictEqual(getCanonicalSiteUrl("not-a-valid-url"), "https://edgeiit.in");
  pass("getCanonicalSiteUrl rejects *.vercel.app, localhost, www, and invalid URLs");

  assert.strictEqual(getCanonicalUrl("/"), "https://edgeiit.in");
  assert.strictEqual(getCanonicalUrl("/student"), "https://edgeiit.in/student");
  assert.strictEqual(getCanonicalUrl("student/"), "https://edgeiit.in/student");
  assert.strictEqual(getCanonicalUrl("//student///"), "https://edgeiit.in/student");
  pass("getCanonicalUrl normalizes slashes with zero double slashes");

  // 2. Formatted Credentials Output
  const newStudentCreds = formatStudentCredentialsText({
    fullName: "Test Candidate",
    studentId: "EDGE-2026-9999",
    password: "TempPass!23",
  });
  assert(newStudentCreds.includes("Portal URL: https://edgeiit.in/student"));
  assert(!newStudentCreds.includes("vercel.app"));
  assert(!newStudentCreds.includes("localhost"));

  const resetWithoutTempCreds = formatStudentCredentialsText({
    fullName: "Test Candidate",
    studentId: "EDGE-2026-9999",
    password: undefined,
  });
  assert(resetWithoutTempCreds.includes("Portal URL: https://edgeiit.in/student"));
  assert(!resetWithoutTempCreds.includes("vercel.app"));
  pass("formatStudentCredentialsText outputs exact https://edgeiit.in/student portal URL");

  // 3. Static Audit of Codebase for Production-Facing vercel.app / VERCEL_URL
  const root = process.cwd();
  const studentsComponent = fs.readFileSync(
    path.join(root, "src/components/admin/StudentsManagement.tsx"),
    "utf-8"
  );
  assert(!studentsComponent.includes("vercel.app"), "StudentsManagement.tsx must not reference vercel.app");
  assert(
    studentsComponent.includes("formatStudentCredentialsText") &&
      studentsComponent.includes("STUDENT_PORTAL_URL"),
    "StudentsManagement.tsx must use centralized STUDENT_PORTAL_URL and formatStudentCredentialsText"
  );
  pass("StudentsManagement.tsx verified free of vercel.app and wired to centralized URL config");

  const scanDirs = ["src", "public", "supabase", "google-apps-script"];
  const disallowedHits: string[] = [];
  for (const relDir of scanDirs) {
    for (const filePath of collectFilesRecursive(path.join(root, relDir))) {
      const rel = path.relative(root, filePath).replace(/\\/g, "/");
      // Exempt test files verifying vercel redirect/absence & next.config redirect test
      if (rel === "src/tests/seo_audit.test.ts" || rel === "src/tests/student_credentials_url.test.ts") {
        continue;
      }
      const content = fs.readFileSync(filePath, "utf-8");
      if (/vercel\.app|VERCEL_URL|NEXT_PUBLIC_VERCEL_URL/i.test(content)) {
        disallowedHits.push(rel);
      }
    }
  }
  assert.deepStrictEqual(
    disallowedHits,
    [],
    `Unexpected vercel.app / VERCEL_URL found in production files: ${disallowedHits.join(", ")}`
  );
  pass("Entire codebase scan (src, public, supabase, google-apps-script) confirms zero production vercel.app / VERCEL_URL");

  // 4. End-to-End API Integration Verification (Create -> Copy Format -> Login -> Reset Password -> Copy Format -> Login -> Delete)
  const supabase = getSupabaseServerClient();
  assert(supabase, "Supabase client must be available for live verification");

  const { count: initialStudentCount } = await supabase
    .from("students")
    .select("*", { count: "exact", head: true });

  const adminToken = createAdminSessionToken();
  const adminCookie = `edgeiit_admin_session=${adminToken}`;
  const runTs = Date.now();
  const uniquePhone = String(9100000000 + (runTs % 899999999));
  const syntheticEmail = `temp.url.verify.${runTs}@edgeiit.temp`;
  const testIp = `198.51.100.${(runTs % 200) + 1}`;
  let createdStudentDbId: string | null = null;

  try {
    // Scenario A: Create new temporary test student via Admin API
    const reqCreate = new NextRequest("https://edgeiit.in/api/admin/students", {
      method: "POST",
      headers: { cookie: adminCookie, "content-type": "application/json" },
      body: JSON.stringify({
        fullName: "Temporary URL Verifier",
        email: syntheticEmail,
        phone: uniquePhone,
        targetExam: "JEE",
        targetYear: 2026,
      }),
    });
    const resCreate = await createStudentHandler(reqCreate);
    const dataCreate = await resCreate.json();
    if (dataCreate?.student?.id) {
      createdStudentDbId = dataCreate.student.id;
    }
    assert.strictEqual(resCreate.status, 200, `Student creation failed: ${dataCreate.error}`);
    assert(dataCreate.success && dataCreate.student?.id && dataCreate.student?.student_id);
    assert(typeof dataCreate.temporaryPassword === "string" && dataCreate.temporaryPassword.length >= 8);
    createdStudentDbId = dataCreate.student.id;
    const studentIdCode = dataCreate.student.student_id as string;

    const copiedOnCreate = formatStudentCredentialsText({
      fullName: dataCreate.student.full_name,
      studentId: studentIdCode,
      password: dataCreate.temporaryPassword,
    });
    assert(copiedOnCreate.endsWith("Portal URL: https://edgeiit.in/student"));
    assert(!copiedOnCreate.includes("vercel.app"));
    pass(`Scenario A: New student (${studentIdCode}) credential bundle contains Portal URL: https://edgeiit.in/student`);

    // Verify login works with Student ID + initial password AND Phone + initial password
    const reqLoginIdA = new NextRequest("https://edgeiit.in/api/student/login", {
      method: "POST",
      headers: { "content-type": "application/json", "x-forwarded-for": testIp },
      body: JSON.stringify({ studentId: studentIdCode, password: dataCreate.temporaryPassword }),
    });
    const resLoginIdA = await studentLoginHandler(reqLoginIdA);
    assert.strictEqual(resLoginIdA.status, 200, "Student ID login must succeed with initial password");

    const reqLoginPhoneA = new NextRequest("https://edgeiit.in/api/student/login", {
      method: "POST",
      headers: { "content-type": "application/json", "x-forwarded-for": testIp },
      body: JSON.stringify({ phone: uniquePhone, password: dataCreate.temporaryPassword }),
    });
    const resLoginPhoneA = await studentLoginHandler(reqLoginPhoneA);
    assert.strictEqual(resLoginPhoneA.status, 200, "Phone login must succeed with initial password");
    pass("Scenario A: Student ID and mobile number logins work with created password");

    // Scenario B1: Auto-generated password reset via Admin API
    const reqResetAuto = new NextRequest("https://edgeiit.in/api/admin/students", {
      method: "PUT",
      headers: { cookie: adminCookie, "content-type": "application/json" },
      body: JSON.stringify({
        id: createdStudentDbId,
        action: "reset_password",
      }),
    });
    const resResetAuto = await updateStudentHandler(reqResetAuto);
    const dataResetAuto = await resResetAuto.json();
    assert.strictEqual(resResetAuto.status, 200, `Password reset failed: ${dataResetAuto.error}`);
    assert(dataResetAuto.success && typeof dataResetAuto.temporaryPassword === "string");

    const copiedOnResetAuto = formatStudentCredentialsText({
      fullName: dataCreate.student.full_name,
      studentId: studentIdCode,
      password: dataResetAuto.temporaryPassword,
    });
    assert(copiedOnResetAuto.includes(`Password: ${dataResetAuto.temporaryPassword}`));
    assert(copiedOnResetAuto.endsWith("Portal URL: https://edgeiit.in/student"));
    assert(!copiedOnResetAuto.includes("vercel.app"));

    const reqLoginAuto = new NextRequest("https://edgeiit.in/api/student/login", {
      method: "POST",
      headers: { "content-type": "application/json", "x-forwarded-for": testIp },
      body: JSON.stringify({ studentId: studentIdCode, password: dataResetAuto.temporaryPassword }),
    });
    const resLoginAuto = await studentLoginHandler(reqLoginAuto);
    assert.strictEqual(resLoginAuto.status, 200, "Student ID login must succeed after auto password reset");
    pass("Scenario B1: Auto-reset password credential bundle has https://edgeiit.in/student & login succeeds");

    // Scenario B2: Custom password reset via Admin API
    const customPass = `EdgeVerify!${runTs % 10000}`;
    const reqResetCustom = new NextRequest("https://edgeiit.in/api/admin/students", {
      method: "PUT",
      headers: { cookie: adminCookie, "content-type": "application/json" },
      body: JSON.stringify({
        id: createdStudentDbId,
        action: "reset_password",
        newPassword: customPass,
      }),
    });
    const resResetCustom = await updateStudentHandler(reqResetCustom);
    assert.strictEqual(resResetCustom.status, 200, "Custom password reset must succeed");

    const reqLoginCustomPhone = new NextRequest("https://edgeiit.in/api/student/login", {
      method: "POST",
      headers: { "content-type": "application/json", "x-forwarded-for": testIp },
      body: JSON.stringify({ phone: uniquePhone, password: customPass }),
    });
    const resLoginCustomPhone = await studentLoginHandler(reqLoginCustomPhone);
    assert.strictEqual(resLoginCustomPhone.status, 200, "Phone login must succeed after custom password reset");
    pass("Scenario B2: Custom password reset verified via mobile login & credential formatting preserves https://edgeiit.in/student");
  } finally {
    if (createdStudentDbId) {
      const reqDelete = new NextRequest(
        `https://edgeiit.in/api/admin/students?id=${createdStudentDbId}`,
        {
          method: "DELETE",
          headers: { cookie: adminCookie },
        }
      );
      const resDelete = await deleteStudentHandler(reqDelete);
      assert.strictEqual(resDelete.status, 200, "Cleanup: Temporary test student deletion failed");

      const { count: finalStudentCount } = await supabase
        .from("students")
        .select("*", { count: "exact", head: true });
      assert.strictEqual(
        finalStudentCount,
        initialStudentCount,
        "Database student count must match pre-test state after cleanup"
      );
      pass(`Cleanup complete: Temporary test student deleted; DB count preserved at ${finalStudentCount}`);
    }
  }

  console.log("\n==========================================================");
  console.log(`Results: ${passed} Passed, 0 Failed`);
  console.log("==========================================================");
}

runTests().catch((err) => {
  console.error("Test suite failed:", err);
  process.exit(1);
});
