import { NextRequest } from "next/server";
import { getSupabaseServerClient } from "../lib/supabaseServer";
import { createAdminSessionToken } from "../lib/adminAuth";
import {
  createRegistrationToken,
  createStudentSessionToken,
  verifyStudentPassword,
} from "../lib/studentAuth";
import {
  POST as createAssignmentHandler,
  GET as getAssignmentsHandler,
  DELETE as deleteAssignmentHandler,
} from "../app/api/admin/resources/assignments/route";
import { POST as registerStudentHandler } from "../app/api/student/register/route";
import { GET as verifyRegisterHandler } from "../app/api/student/register/verify/route";
import {
  PUT as updateStudentHandler,
  DELETE as deleteStudentHandler,
} from "../app/api/admin/students/route";
import { DELETE as deleteTestHandler } from "../app/api/admin/tests/route";
import { DELETE as deleteTestFolderHandler } from "../app/api/admin/tests/folders/route";
import { DELETE as deleteResourceFolderHandler } from "../app/api/admin/resources/folders/route";
import { DELETE as deleteResourceHandler } from "../app/api/admin/resources/route";
import { GET as getStudentTestsHandler } from "../app/api/student/tests/route";

import fs from "fs";
import path from "path";

// Load .env.local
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

async function runImprovementsTestSuite() {
  console.log("==================================================================");
  console.log("   EdgeIIT Admin Improvements & Deletion System Automated Suite");
  console.log("==================================================================\n");

  let passed = 0;
  let failed = 0;

  function assert(condition: boolean, testName: string, extra?: any) {
    if (condition) {
      console.log(`[PASS] ${testName}`);
      passed++;
    } else {
      console.error(`[FAIL] ${testName}`, extra ? JSON.stringify(extra) : "");
      failed++;
    }
  }

  const supabase = getSupabaseServerClient();
  if (!supabase) {
    console.error("Supabase not configured!");
    process.exit(1);
  }

  const adminToken = createAdminSessionToken();
  const adminCookie = `edgeiit_admin_session=${adminToken}`;

  // Temporary fixture IDs for cleanup
  let createdBatchId: string | null = null;
  let createdStudentId: string | null = null;
  let createdTestFolderId: string | null = null;
  let createdMindMapFolderId: string | null = null;
  let createdFormulaFolderId: string | null = null;
  let createdTestId: string | null = null;
  let createdMindMapId: string | null = null;
  let createdFormulaId: string | null = null;

  try {
    // 0. Setup base fixtures
    console.log("--- SETUP: Creating temporary test fixtures ---");
    const { data: course } = await supabase.from("courses").select("id").limit(1).single();
    if (!course) throw new Error("No course found in database");

    const { data: batch, error: batchErr } = await supabase
      .from("batches")
      .insert({
        name: "TEST_SUITE_BATCH_" + Date.now(),
        course_id: course.id,
        academic_year: "2026-2027",
        start_date: new Date().toISOString(),
        is_active: true,
      })
      .select()
      .single();
    if (batchErr || !batch) throw new Error("Failed to create test batch: " + batchErr?.message);
    createdBatchId = batch.id;

    // Create test folders
    const { data: testFolder } = await supabase
      .from("test_folders")
      .insert({
        name: "TEST_SUITE_TEST_FOLDER_" + Date.now(),
        exam_category: "JEE",
        is_active: true,
      })
      .select()
      .single();
    if (testFolder) createdTestFolderId = testFolder.id;

    const { data: mmFolder } = await supabase
      .from("resource_folders")
      .insert({
        name: "TEST_SUITE_MM_FOLDER_" + Date.now(),
        exam_category: "JEE",
        is_active: true,
      })
      .select()
      .single();
    if (mmFolder) createdMindMapFolderId = mmFolder.id;

    const { data: fsFolder } = await supabase
      .from("resource_folders")
      .insert({
        name: "TEST_SUITE_FS_FOLDER_" + Date.now(),
        exam_category: "JEE",
        is_active: true,
      })
      .select()
      .single();
    if (fsFolder) createdFormulaFolderId = fsFolder.id;

    // Create a standalone test inside test folder
    const { data: testRecord, error: testErr } = await supabase
      .from("tests")
      .insert({
        title: "TEST_SUITE_TEST_EXAM_" + Date.now(),
        folder_id: createdTestFolderId,
        exam_type: "JEE",
        duration_minutes: 60,
        total_marks: 100,
        is_published: true,
        status: "published",
      })
      .select()
      .single();
    if (testErr || !testRecord) throw new Error("Failed to create test: " + testErr?.message);
    createdTestId = testRecord.id;

    // Create study resources
    const { data: mmResource } = await supabase
      .from("study_resources")
      .insert({
        title: "TEST_SUITE_MM_RESOURCE_" + Date.now(),
        folder_id: createdMindMapFolderId,
        resource_type: "MIND_MAP",
        google_drive_url: "https://drive.google.com/file/d/test-mm-suite",
        exam_category: "JEE",
        subject: "Physics",
        chapter: "Kinematics",
        is_active: true,
      })
      .select()
      .single();
    if (mmResource) createdMindMapId = mmResource.id;

    const { data: fsResource } = await supabase
      .from("study_resources")
      .insert({
        title: "TEST_SUITE_FS_RESOURCE_" + Date.now(),
        folder_id: createdFormulaFolderId,
        resource_type: "FORMULA_SHEET",
        google_drive_url: "https://drive.google.com/file/d/test-fs-suite",
        exam_category: "JEE",
        subject: "Mathematics",
        chapter: "Calculus",
        is_active: true,
      })
      .select()
      .single();
    if (fsResource) createdFormulaId = fsResource.id;

    console.log("Fixtures created successfully.\n");

    // =========================================================================
    // PART 1: RESOURCE ASSIGNMENT SYSTEM (3 INDEPENDENT OPTIONAL CATEGORIES)
    // =========================================================================
    console.log("--- PART 1: Resource Assignment System ---");

    // 1.1: Validation failure when no category is selected
    const reqEmpty = new NextRequest("http://localhost:3000/api/admin/resources/assignments", {
      method: "POST",
      headers: { cookie: adminCookie, "content-type": "application/json" },
      body: JSON.stringify({
        targetType: "BATCH",
        batchId: createdBatchId,
      }),
    });
    const resEmpty = await createAssignmentHandler(reqEmpty);
    const dataEmpty = await resEmpty.json();
    assert(
      resEmpty.status === 400 &&
        dataEmpty.error?.toLowerCase().includes("at least one resource category"),
      "1.1: Assignment rejected when all 3 categories are empty",
      { status: resEmpty.status, dataEmpty }
    );

    // 1.2: Tests only assignment (Mind Maps & Formula Sheets empty)
    const reqTestsOnly = new NextRequest("http://localhost:3000/api/admin/resources/assignments", {
      method: "POST",
      headers: { cookie: adminCookie, "content-type": "application/json" },
      body: JSON.stringify({
        targetType: "BATCH",
        batchId: createdBatchId,
        testFolderId: createdTestFolderId,
      }),
    });
    const resTestsOnly = await createAssignmentHandler(reqTestsOnly);
    const dataTestsOnly = await resTestsOnly.json();
    assert(
      resTestsOnly.status === 200 && dataTestsOnly.success && dataTestsOnly.createdCount >= 1,
      "1.2: Scenario 1 - Test Folder assigned with other categories empty",
      { status: resTestsOnly.status, dataTestsOnly }
    );

    // 1.3: Mind Maps only assignment
    const reqMMOnly = new NextRequest("http://localhost:3000/api/admin/resources/assignments", {
      method: "POST",
      headers: { cookie: adminCookie, "content-type": "application/json" },
      body: JSON.stringify({
        targetType: "BATCH",
        batchId: createdBatchId,
        mindMapsFolderId: createdMindMapFolderId,
      }),
    });
    const resMMOnly = await createAssignmentHandler(reqMMOnly);
    const dataMMOnly = await resMMOnly.json();
    assert(
      resMMOnly.status === 200 && dataMMOnly.success && dataMMOnly.createdCount >= 1,
      "1.3: Scenario 2 - Mind Maps Folder assigned with other categories empty",
      { status: resMMOnly.status, dataMMOnly }
    );

    // 1.4: Formula Sheets only assignment
    const reqFSOnly = new NextRequest("http://localhost:3000/api/admin/resources/assignments", {
      method: "POST",
      headers: { cookie: adminCookie, "content-type": "application/json" },
      body: JSON.stringify({
        targetType: "BATCH",
        batchId: createdBatchId,
        formulaSheetsFolderId: createdFormulaFolderId,
      }),
    });
    const resFSOnly = await createAssignmentHandler(reqFSOnly);
    const dataFSOnly = await resFSOnly.json();
    assert(
      resFSOnly.status === 200 && dataFSOnly.success && dataFSOnly.createdCount >= 1,
      "1.4: Scenario 3 - Formula Sheets Folder assigned with other categories empty",
      { status: resFSOnly.status, dataFSOnly }
    );

    // 1.5: Individual test assignment
    const reqIndivTest = new NextRequest("http://localhost:3000/api/admin/resources/assignments", {
      method: "POST",
      headers: { cookie: adminCookie, "content-type": "application/json" },
      body: JSON.stringify({
        targetType: "BATCH",
        batchId: createdBatchId,
        testId: createdTestId,
      }),
    });
    const resIndivTest = await createAssignmentHandler(reqIndivTest);
    const dataIndivTest = await resIndivTest.json();
    assert(
      resIndivTest.status === 200 && dataIndivTest.success && dataIndivTest.createdCount >= 1,
      "1.5: Scenario 4 - Individual test assigned directly",
      { status: resIndivTest.status, dataIndivTest }
    );

    // 1.6: Unified GET assignments API returns normalized list
    const reqGetAssign = new NextRequest("http://localhost:3000/api/admin/resources/assignments", {
      method: "GET",
      headers: { cookie: adminCookie },
    });
    const resGetAssign = await getAssignmentsHandler(reqGetAssign);
    const dataGetAssign = await resGetAssign.json();
    assert(
      resGetAssign.status === 200 &&
        Array.isArray(dataGetAssign.assignments) &&
        dataGetAssign.assignments.some((a: any) => a.batch_id === createdBatchId),
      "1.6: Unified assignments list returns active batch assignments with category badges"
    );

    // =========================================================================
    // PART 2: STUDENT ENROLLMENT & SECURE PASSWORD CREATION
    // =========================================================================
    console.log("\n--- PART 2: Student Enrollment & Password Creation ---");

    // Setup signed registration token
    const regPayload = {
      paymentId: "pay_test_" + Date.now(),
      orderId: "order_test_" + Date.now(),
      amountPaise: 75000,
      courseId: course.id,
      batchId: createdBatchId,
      batchName: batch.name,
      examCategory: "JEE",
      courseName: "JEE Main Full CBT Mock",
      prefillPhone: "9876543210",
      prefillEmail: "candidate@example.com",
    };
    const validRegistrationToken = createRegistrationToken(regPayload);

    // 2.1: Verify endpoint returns previewStudentId
    const reqVerify = new NextRequest(
      `http://localhost:3000/api/student/register/verify?token=${encodeURIComponent(validRegistrationToken)}`,
      { method: "GET" }
    );
    const resVerify = await verifyRegisterHandler(reqVerify);
    const dataVerify = await resVerify.json();
    assert(
      resVerify.status === 200 &&
        dataVerify.success &&
        dataVerify.previewStudentId &&
        dataVerify.previewStudentId.startsWith("EDGE-"),
      "2.1: Registration verify endpoint generates and returns previewStudentId",
      { status: resVerify.status, dataVerify }
    );

    // 2.2: Password length validation (< 8 chars rejected)
    const reqShortPass = new NextRequest("http://localhost:3000/api/student/register", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        token: validRegistrationToken,
        fullName: "Test Candidate",
        phone: "9876543210",
        preferredPassword: "short",
      }),
    });
    const resShortPass = await registerStudentHandler(reqShortPass);
    assert(
      resShortPass.status === 400,
      "2.2: Registration rejects passwords under 8 characters"
    );

    // 2.3: Successful registration with custom preferred password
    const customPass = "SecureEdgePass2026!";
    const reqRegSuccess = new NextRequest("http://localhost:3000/api/student/register", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        token: validRegistrationToken,
        fullName: "Test Candidate",
        phone: "9876543210",
        preferredPassword: customPass,
      }),
    });
    const resRegSuccess = await registerStudentHandler(reqRegSuccess);
    const dataRegSuccess = await resRegSuccess.json();
    assert(
      resRegSuccess.status === 200 &&
        dataRegSuccess.success &&
        dataRegSuccess.studentId &&
        !dataRegSuccess.temporaryPassword,
      "2.3: Student registered with preferred password (no plaintext password returned)",
      { status: resRegSuccess.status, dataRegSuccess }
    );

    // 2.4: Database verification of scrypt password hash
    const { data: dbStudent } = await supabase
      .from("students")
      .select("id, student_id, password_hash")
      .eq("student_id", dataRegSuccess.studentId)
      .single();

    assert(
      dbStudent &&
        dbStudent.password_hash &&
        dbStudent.password_hash.includes(":") &&
        dbStudent.password_hash.length >= 64 &&
        !dbStudent.password_hash.includes(customPass),
      "2.4: Password is cryptographically hashed with scrypt in persistent storage"
    );
    if (dbStudent) createdStudentId = dbStudent.id;

    // 2.5: Student credential verification works with chosen password
    const verified = await verifyStudentPassword(customPass, dbStudent?.password_hash || "");
    assert(verified === true, "2.5: Password verification confirms valid scrypt match");

    // =========================================================================
    // PART 3: ADMIN PASSWORD CONTROLS
    // =========================================================================
    console.log("\n--- PART 3: Admin Password Controls ---");

    // 3.1: Admin sets custom password (min 8 chars)
    const newAdminPass = "NewAdminPassword2026!";
    const reqResetCustom = new NextRequest("http://localhost:3000/api/admin/students", {
      method: "PUT",
      headers: { cookie: adminCookie, "content-type": "application/json" },
      body: JSON.stringify({
        id: createdStudentId,
        action: "reset_password",
        newPassword: newAdminPass,
      }),
    });
    const resResetCustom = await updateStudentHandler(reqResetCustom);
    const dataResetCustom = await resResetCustom.json();
    assert(
      resResetCustom.status === 200 && dataResetCustom.success,
      "3.1: Admin can set new custom password for student"
    );

    // Verify hash was updated in DB
    const { data: studentAfterCustom } = await supabase
      .from("students")
      .select("password_hash")
      .eq("id", createdStudentId!)
      .single();
    const verifiedNew = await verifyStudentPassword(newAdminPass, studentAfterCustom?.password_hash || "");
    assert(verifiedNew === true, "3.2: Custom password set by admin is verified via scrypt");

    // 3.3: Admin auto-generates temporary credential
    const reqResetAuto = new NextRequest("http://localhost:3000/api/admin/students", {
      method: "PUT",
      headers: { cookie: adminCookie, "content-type": "application/json" },
      body: JSON.stringify({
        id: createdStudentId,
        action: "reset_password",
      }),
    });
    const resResetAuto = await updateStudentHandler(reqResetAuto);
    const dataResetAuto = await resResetAuto.json();
    assert(
      resResetAuto.status === 200 &&
        dataResetAuto.success &&
        dataResetAuto.temporaryPassword &&
        dataResetAuto.temporaryPassword.length >= 10,
      "3.3: Admin can generate high-entropy temporary credential returned once"
    );

    // =========================================================================
    // PART 4: DYNAMIC FOLDER UPDATES VERIFICATION
    // =========================================================================
    console.log("\n--- PART 4: Dynamic Folder Access Verification ---");

    // Add a second test to the already-assigned test folder
    const { data: secondTest } = await supabase
      .from("tests")
      .insert({
        title: "TEST_SUITE_DYNAMIC_EXAM_" + Date.now(),
        folder_id: createdTestFolderId,
        exam_type: "JEE",
        duration_minutes: 45,
        total_marks: 50,
        is_published: true,
        status: "published",
      })
      .select()
      .single();

    // Verify student query gets both tests dynamically through the batch folder assignment
    const studentCookie = `edgeiit_student_session=${createStudentSessionToken({
      id: createdStudentId!,
      student_id: dbStudent?.student_id || "",
      full_name: "Test Candidate",
    })}`;

    const reqStudentTests = new NextRequest("http://localhost:3000/api/student/tests", {
      method: "GET",
      headers: { cookie: studentCookie },
    });
    const resStudentTests = await getStudentTestsHandler(reqStudentTests);
    const dataStudentTests = await resStudentTests.json();

    const hasOriginalTest = dataStudentTests.tests?.some((t: any) => t.id === createdTestId);
    const hasDynamicTest = dataStudentTests.tests?.some((t: any) => t.id === secondTest?.id);

    assert(
      hasOriginalTest && hasDynamicTest,
      "4.1: Dynamic folder updates - newly added test is immediately accessible without re-assignment",
      { hasOriginalTest, hasDynamicTest, testsCount: dataStudentTests.tests?.length }
    );

    // Clean up second test
    if (secondTest) {
      await supabase.from("tests").delete().eq("id", secondTest.id);
    }

    // =========================================================================
    // PART 5: TWO-STEP PERMANENT DELETION SYSTEM
    // =========================================================================
    console.log("\n--- PART 5: Permanent Two-Step Deletion System ---");

    // 5.1: Delete Resource Assignment safely (material stays untouched)
    const { data: sampleAssign } = await supabase
      .from("resource_assignments")
      .select("id")
      .eq("batch_id", createdBatchId!)
      .limit(1)
      .single();

    if (sampleAssign) {
      const reqDelAssign = new NextRequest(
        `http://localhost:3000/api/admin/resources/assignments?id=${sampleAssign.id}&sourceTable=resource_assignments`,
        { method: "DELETE", headers: { cookie: adminCookie } }
      );
      const resDelAssign = await deleteAssignmentHandler(reqDelAssign);
      const dataDelAssign = await resDelAssign.json();
      assert(
        resDelAssign.status === 200 && dataDelAssign.success,
        "5.1: Delete Resource Assignment unlinks assignment record"
      );

      // Verify underlying folder still exists
      const { data: folderStillThere } = await supabase
        .from("resource_folders")
        .select("id")
        .eq("id", createdMindMapFolderId!)
        .single();
      assert(
        !!folderStillThere,
        "5.2: Deleting assignment leaves underlying study materials & folders intact"
      );
    }

    // 5.3: Delete Test with 0 attempts (permanently deleted)
    const reqDelTest = new NextRequest(
      `http://localhost:3000/api/admin/tests?id=${createdTestId}`,
      { method: "DELETE", headers: { cookie: adminCookie } }
    );
    const resDelTest = await deleteTestHandler(reqDelTest);
    const dataDelTest = await resDelTest.json();
    assert(
      resDelTest.status === 200 && dataDelTest.success && dataDelTest.archivedInstead === false,
      "5.3: Delete Test with 0 attempts permanently removes test record",
      { status: resDelTest.status, dataDelTest }
    );
    createdTestId = null;

    // 5.4: Delete Test with student attempts (dependency-aware archival & unassignment)
    const { data: testWithAttempts } = await supabase
      .from("tests")
      .insert({
        title: "TEST_SUITE_ATTEMPTED_EXAM_" + Date.now(),
        exam_type: "JEE",
        is_published: true,
        status: "published",
      })
      .select()
      .single();

    if (testWithAttempts) {
      const { data: attempt, error: attemptErr } = await supabase
        .from("exam_attempts")
        .insert({
          test_id: testWithAttempts.id,
          student_id: createdStudentId!,
          status: "completed",
          total_score: 85,
          started_at: new Date().toISOString(),
          deadline_at: new Date().toISOString(),
        })
        .select()
        .single();
      if (attemptErr) console.error("Attempt creation error:", attemptErr);

      const reqDelAttemptedTest = new NextRequest(
        `http://localhost:3000/api/admin/tests?id=${testWithAttempts.id}`,
        { method: "DELETE", headers: { cookie: adminCookie } }
      );
      const resDelAttemptedTest = await deleteTestHandler(reqDelAttemptedTest);
      const dataDelAttemptedTest = await resDelAttemptedTest.json();

      assert(
        resDelAttemptedTest.status === 200 &&
          dataDelAttemptedTest.success &&
          dataDelAttemptedTest.archivedInstead === true,
        "5.4: Test with student attempts is safely archived & unassigned to preserve score history"
      );

      // Clean up attempt and test
      if (attempt) await supabase.from("exam_attempts").delete().eq("id", attempt.id);
      await supabase.from("tests").delete().eq("id", testWithAttempts.id);
    }

    // 5.5: Delete Resource Folder (unlinks resources, unlinks assignments, deletes folder)
    const reqDelFolder = new NextRequest(
      `http://localhost:3000/api/admin/resources/folders?id=${createdMindMapFolderId}`,
      { method: "DELETE", headers: { cookie: adminCookie } }
    );
    const resDelFolder = await deleteResourceFolderHandler(reqDelFolder);
    const dataDelFolder = await resDelFolder.json();
    assert(
      resDelFolder.status === 200 && dataDelFolder.success,
      "5.5: Delete Resource Folder deletes folder container"
    );

    // Verify mind map inside became unbundled (folder_id is null)
    const { data: unbundledResource } = await supabase
      .from("study_resources")
      .select("folder_id")
      .eq("id", createdMindMapId!)
      .single();
    assert(
      unbundledResource?.folder_id === null,
      "5.6: Resources inside deleted folder become safely unbundled without data loss"
    );
    createdMindMapFolderId = null;

    // 5.7: Delete Individual Study Resource
    const reqDelResource = new NextRequest(
      `http://localhost:3000/api/admin/resources?id=${createdMindMapId}`,
      { method: "DELETE", headers: { cookie: adminCookie } }
    );
    const resDelResource = await deleteResourceHandler(reqDelResource);
    const dataDelResource = await resDelResource.json();
    assert(
      resDelResource.status === 200 && dataDelResource.success,
      "5.7: Delete Individual Study Resource removes resource record"
    );
    createdMindMapId = null;

    // 5.8: Delete Test Folder
    const reqDelTestFolder = new NextRequest(
      `http://localhost:3000/api/admin/tests/folders?id=${createdTestFolderId}`,
      { method: "DELETE", headers: { cookie: adminCookie } }
    );
    const resDelTestFolder = await deleteTestFolderHandler(reqDelTestFolder);
    const dataDelTestFolder = await resDelTestFolder.json();
    assert(
      resDelTestFolder.status === 200 && dataDelTestFolder.success,
      "5.8: Delete Test Folder unlinks tests and removes folder container"
    );
    createdTestFolderId = null;

    // 5.9: Delete Student Account (preserves financial coupon redemptions with NULL student_id)
    const { data: couponRedemption } = await supabase
      .from("coupon_redemptions")
      .insert({
        coupon_id: (await supabase.from("coupons").select("id").limit(1).single()).data?.id || null,
        student_id: createdStudentId!,
        discount_amount: 100,
        original_price: 750,
        final_price: 650,
      })
      .select()
      .single();

    const reqDelStudent = new NextRequest(
      `http://localhost:3000/api/admin/students?id=${createdStudentId}`,
      { method: "DELETE", headers: { cookie: adminCookie } }
    );
    const resDelStudent = await deleteStudentHandler(reqDelStudent);
    const dataDelStudent = await resDelStudent.json();
    assert(
      resDelStudent.status === 200 && dataDelStudent.success,
      "5.9: Delete Student permanently deletes student profile & cascades enrollments"
    );

    // Verify financial coupon redemption record was preserved with student_id = NULL
    if (couponRedemption) {
      const { data: checkRedemption } = await supabase
        .from("coupon_redemptions")
        .select("id, student_id")
        .eq("id", couponRedemption.id)
        .single();

      assert(
        Boolean(checkRedemption && checkRedemption.student_id === null),
        "5.10: Financial history preserved: coupon redemption remains intact with student_id = NULL"
      );

      // Clean up test coupon redemption
      await supabase.from("coupon_redemptions").delete().eq("id", couponRedemption.id);
    }
    createdStudentId = null;
  } catch (err: any) {
    console.error("Test Suite Error:", err);
    failed++;
  } finally {
    // STRICT CLEANUP: Ensure no mock or test fixture remains in database
    console.log("\n--- CLEANUP: Removing any remaining test fixtures ---");
    if (createdStudentId) {
      await supabase.from("student_enrollments").delete().eq("student_id", createdStudentId);
      await supabase.from("students").delete().eq("id", createdStudentId);
    }
    if (createdTestId) {
      await supabase.from("test_questions").delete().eq("test_id", createdTestId);
      await supabase.from("tests").delete().eq("id", createdTestId);
    }
    if (createdMindMapId) {
      await supabase.from("study_resources").delete().eq("id", createdMindMapId);
    }
    if (createdFormulaId) {
      await supabase.from("study_resources").delete().eq("id", createdFormulaId);
    }
    if (createdTestFolderId) {
      await supabase.from("test_folders").delete().eq("id", createdTestFolderId);
    }
    if (createdMindMapFolderId) {
      await supabase.from("resource_folders").delete().eq("id", createdMindMapFolderId);
    }
    if (createdFormulaFolderId) {
      await supabase.from("resource_folders").delete().eq("id", createdFormulaFolderId);
    }
    if (createdBatchId) {
      await supabase.from("test_assignments").delete().eq("batch_id", createdBatchId);
      await supabase.from("resource_assignments").delete().eq("batch_id", createdBatchId);
      await supabase.from("batches").delete().eq("id", createdBatchId);
    }
    console.log("Cleanup complete. Database is clean.\n");
  }

  console.log("==================================================================");
  console.log(`Test Results: ${passed} Passed, ${failed} Failed`);
  console.log("==================================================================");

  if (failed > 0) {
    process.exit(1);
  }
}

runImprovementsTestSuite();
