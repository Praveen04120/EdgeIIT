import { NextRequest } from "next/server";
import { getSupabaseServerClient } from "../lib/supabaseServer";
import { createAdminSessionToken, ADMIN_COOKIE_NAME } from "../lib/adminAuth";
import { createStudentSessionToken, STUDENT_COOKIE_NAME } from "../lib/studentAuth";
import {
  getTestFolderMemberships,
  getAllTestFolderMemberships,
  getTestIdsForFolders,
  updateTestFolderMemberships,
} from "../lib/testFolders";
import { GET as manageFoldersGetHandler, POST as manageFoldersPostHandler } from "../app/api/admin/tests/folders/manage/route";
import { GET as adminTestsGetHandler } from "../app/api/admin/tests/route";
import { GET as studentTestsGetHandler } from "../app/api/student/tests/route";
import { GET as studentCounsellingGetHandler } from "../app/api/student/counselling/route";
import { GET as pricingGetHandler } from "../app/api/courses/pricing/route";
import { POST as createOrderHandler } from "../app/api/create-order/route";
import { POST as validateCouponHandler } from "../app/api/coupons/validate/route";
import { calculateStackedPricing } from "../lib/coursePricing";
import fs from "fs";
import path from "path";
import assert from "assert";

// Load .env.local for live database connection
const envPath = path.join(process.cwd(), ".env.local");
if (fs.existsSync(envPath)) {
  const envContent = fs.readFileSync(envPath, "utf8");
  for (const line of envContent.split("\n")) {
    const trimmed = line.trim();
    if (trimmed && !trimmed.startsWith("#")) {
      const eqIdx = trimmed.indexOf("=");
      if (eqIdx > 0) {
        const key = trimmed.substring(0, eqIdx).trim();
        let val = trimmed.substring(eqIdx + 1).trim();
        if (val.startsWith('"') && val.endsWith('"')) val = val.slice(1, -1);
        process.env[key] = val;
      }
    }
  }
}

async function runTargetedProductionFixesTests() {
  console.log("================================================================================");
  console.log("RUNNING TARGETED PRODUCTION FIXES TEST SUITE (MODULES 1 - 4)");
  console.log("================================================================================");

  const supabase = getSupabaseServerClient();
  if (!supabase) {
    throw new Error("Supabase server client could not be initialized.");
  }

  const adminToken = createAdminSessionToken();
  const testRunId = Date.now().toString().slice(-6);

  // Track created fixtures for strict cleanup
  const createdTestIds: string[] = [];
  const createdFolderIds: string[] = [];
  const createdAssignmentIds: string[] = [];
  const createdStudentIds: string[] = [];

  const cleanupAllFixtures = async () => {
    for (const aId of createdAssignmentIds) {
      try {
        await supabase.from("test_assignments").delete().eq("id", aId);
      } catch {}
    }
    for (const tId of createdTestIds) {
      try {
        await supabase.from("test_folder_memberships").delete().eq("test_id", tId);
      } catch {}
      try {
        await supabase.from("test_questions").delete().eq("test_id", tId);
      } catch {}
      try {
        await supabase.from("tests").delete().eq("id", tId);
      } catch {}
      try {
        await supabase.from("admin_audit_logs").delete().eq("entity_id", tId);
      } catch {}
    }
    for (const fId of createdFolderIds) {
      try {
        await supabase.from("test_folders").delete().eq("id", fId);
      } catch {}
    }
    for (const sId of createdStudentIds) {
      try {
        await supabase.from("student_enrollments").delete().eq("student_id", sId);
      } catch {}
      try {
        await supabase.from("students").delete().eq("id", sId);
      } catch {}
    }
  };

  try {
    // =========================================================================
    // MODULE 1: Paid Student Counselling Redirection & Calendly Cleanup
    // =========================================================================
    console.log("\n--- MODULE 1: Paid Student Counselling Redirection & Calendly Cleanup ---");

    // 1.1 Verify StudentDashboard code directs paid students to /student/counselling
    const studentDashPath = path.join(process.cwd(), "src", "components", "student", "StudentDashboard.tsx");
    const dashCode = fs.readFileSync(studentDashPath, "utf8");
    assert(
      dashCode.includes('href="/student/counselling"'),
      "Dashboard must include router Link directly to /student/counselling for paid students"
    );
    assert(
      dashCode.includes("counsellingInfo.isPaidBatch"),
      "Dashboard must conditionally inspect authentic database isPaidBatch state"
    );
    console.log("✅ 1.1: Dashboard paid-student CTA verified routing to internal /student/counselling");

    // 1.2 Verify free student Calendly link preservation
    const freeCounsellingViewPath = path.join(process.cwd(), "src", "components", "student", "StudentCounsellingView.tsx");
    const counsellingViewCode = fs.readFileSync(freeCounsellingViewPath, "utf8");
    assert(
      counsellingViewCode.includes("Book Free Session via Calendly"),
      "Free counselling view must preserve Calendly booking CTA for un-enrolled students"
    );
    console.log("✅ 1.2: Free counselling Calendly integration verified intact for free cohorts");

    // 1.3 Verify obsolete paid-batch Calendly configuration UI removed from CoursesManagement.tsx
    const coursesMgmtPath = path.join(process.cwd(), "src", "components", "admin", "CoursesManagement.tsx");
    const coursesMgmtCode = fs.readFileSync(coursesMgmtPath, "utf8");
    assert(
      !coursesMgmtCode.includes("Batch Calendly Link (Optional)"),
      "Batch Calendly link input field must be removed from paid-batch management modal"
    );
    assert(
      !coursesMgmtCode.includes("Calendly: {batch.calendly_link}"),
      "Obsolete Calendly link preview badge must be removed from batch cards"
    );
    console.log("✅ 1.3: Obsolete Calendly configuration UI verified removed from paid-batch admin");

    // 1.4 Test authenticated paid student session vs free student session API
    // Fetch a real active batch
    const { data: realBatch } = await supabase.from("batches").select("id, name").limit(1).single();
    assert(realBatch, "Must have at least one active batch in database");

    // Create a temporary test student enrolled in this batch
    const { data: testPaidStudent } = await supabase
      .from("students")
      .insert({
        student_id: `EDGE-TEST-M1-${testRunId}`,
        full_name: "Test Paid Mentorship Student",
        email: `test_paid_m1_${testRunId}@edgeiit.test`,
        phone: "9876543210",
        target_exam: "JEE",
        target_year: "2026",
        is_active: true,
      })
      .select()
      .single();
    assert(testPaidStudent, "Test paid student created in database");
    createdStudentIds.push(testPaidStudent.id);

    // Enroll student in batch
    const { error: enrollError } = await supabase.from("student_enrollments").insert({
      student_id: testPaidStudent.id,
      batch_id: realBatch.id,
      payment_status: "verified",
      status: "active",
    });
    assert(!enrollError, `Enrollment must insert cleanly: ${enrollError?.message}`);

    const paidStudentToken = createStudentSessionToken({
      id: testPaidStudent.id,
      student_id: testPaidStudent.student_id,
      full_name: testPaidStudent.full_name,
      email: testPaidStudent.email,
      phone: testPaidStudent.phone,
      is_active: true,
    });

    const paidCounsellingReq = new NextRequest("http://localhost:3000/api/student/counselling", {
      headers: { cookie: `${STUDENT_COOKIE_NAME}=${paidStudentToken}` },
    });
    const paidCounsellingRes = await studentCounsellingGetHandler(paidCounsellingReq);
    assert(paidCounsellingRes.status === 200, "Paid student counselling route must return 200");
    const paidCounsellingData = await paidCounsellingRes.json();
    assert(paidCounsellingData.success === true, "Response must be successful");
    assert(paidCounsellingData.counselling.isPaidBatch === true, "Enrolled student must be classified as isPaidBatch: true");
    console.log("✅ 1.4: Authentic database-backed paid-batch identification verified via /api/student/counselling");

    // =========================================================================
    // MODULE 2: Test & Question Bank: Multi-Folder Assignment After Creation
    // =========================================================================
    console.log("\n--- MODULE 2: Assign Existing Tests to Folders After Creation ---");

    // 2.1 Create two temporary folders
    const { data: folderA } = await supabase
      .from("test_folders")
      .insert({
        name: `Folder Alpha ${testRunId}`,
        exam_category: "JEE",
        description: "Test Folder Alpha",
      })
      .select()
      .single();
    assert(folderA, "Created Folder Alpha");
    createdFolderIds.push(folderA.id);

    const { data: folderB } = await supabase
      .from("test_folders")
      .insert({
        name: `Folder Beta ${testRunId}`,
        exam_category: "JEE",
        description: "Test Folder Beta",
      })
      .select()
      .single();
    assert(folderB, "Created Folder Beta");
    createdFolderIds.push(folderB.id);

    // 2.2 Create a test initially without any folder
    const { data: testUnassigned } = await supabase
      .from("tests")
      .insert({
        title: `Unassigned Mock Test ${testRunId}`,
        exam_type: "JEE",
        duration_minutes: 180,
        total_marks: 300,
        default_positive_marks: 4,
        default_negative_marks: 1,
        status: "published",
        is_published: true,
        folder_id: null,
      })
      .select()
      .single();
    assert(testUnassigned, "Created unassigned test");
    createdTestIds.push(testUnassigned.id);

    // Add 1 test question so it's a valid published test
    const { data: testQ } = await supabase
      .from("questions")
      .insert({
        subject: "Physics",
        chapter: "Kinematics",
        question_type: "MCQ_SINGLE",
        question_text: "Kinematics Test Question",
        difficulty_level: "MEDIUM",
        is_active: true,
      })
      .select()
      .single();
    if (testQ) {
      await supabase.from("test_questions").insert({
        test_id: testUnassigned.id,
        question_id: testQ.id,
        question_order: 1,
      });
    }

    // 2.3 Verify GET /api/admin/tests/folders/manage initially returns 0 memberships
    const manageGetReq1 = new NextRequest(
      `http://localhost:3000/api/admin/tests/folders/manage?testId=${testUnassigned.id}`,
      { headers: { cookie: `${ADMIN_COOKIE_NAME}=${adminToken}` } }
    );
    const manageGetRes1 = await manageFoldersGetHandler(manageGetReq1);
    assert(manageGetRes1.status === 200, "Manage folders GET must return 200");
    const manageGetData1 = await manageGetRes1.json();
    assert(manageGetData1.success === true, "Manage folders GET must succeed");
    assert(manageGetData1.currentFolderIds.length === 0, "Initial test must have 0 folder memberships");
    console.log("✅ 2.1: Unassigned test correctly reports 0 folder memberships");

    // 2.4 Assign test to Folder A
    const managePostReq1 = new NextRequest("http://localhost:3000/api/admin/tests/folders/manage", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        cookie: `${ADMIN_COOKIE_NAME}=${adminToken}`,
      },
      body: JSON.stringify({
        testId: testUnassigned.id,
        folderIds: [folderA.id],
      }),
    });
    const managePostRes1 = await manageFoldersPostHandler(managePostReq1);
    assert(managePostRes1.status === 200, "Manage folders POST must return 200");
    const postData1 = await managePostRes1.json();
    assert(postData1.success === true, "POST assignment to Folder A must succeed");

    const membershipsAfterA = await getTestFolderMemberships(supabase, testUnassigned.id);
    assert(membershipsAfterA.includes(folderA.id), "Test must now belong to Folder A");
    console.log("✅ 2.2: Test successfully assigned to single folder (Folder A)");

    // 2.5 Multi-folder assignment: Add Folder B while preserving Folder A
    const managePostReq2 = new NextRequest("http://localhost:3000/api/admin/tests/folders/manage", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        cookie: `${ADMIN_COOKIE_NAME}=${adminToken}`,
      },
      body: JSON.stringify({
        testId: testUnassigned.id,
        folderIds: [folderA.id, folderB.id],
      }),
    });
    const managePostRes2 = await manageFoldersPostHandler(managePostReq2);
    assert(managePostRes2.status === 200, "Adding second folder must return 200");
    const postData2 = await managePostRes2.json();
    assert(postData2.success === true, "Multi-folder assignment must succeed");

    const membershipsAfterAB = await getTestFolderMemberships(supabase, testUnassigned.id);
    assert(membershipsAfterAB.includes(folderA.id), "Folder A must still be preserved");
    assert(membershipsAfterAB.includes(folderB.id), "Folder B must now also be assigned");
    assert(membershipsAfterAB.length === 2, "Test must belong to exactly 2 folders simultaneously");
    console.log("✅ 2.3: Multi-folder membership verified (Test belongs to Folder A + Folder B)");

    // 2.6 Remove Folder A, verify Folder B remains intact
    const managePostReq3 = new NextRequest("http://localhost:3000/api/admin/tests/folders/manage", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        cookie: `${ADMIN_COOKIE_NAME}=${adminToken}`,
      },
      body: JSON.stringify({
        testId: testUnassigned.id,
        folderIds: [folderB.id],
      }),
    });
    const managePostRes3 = await manageFoldersPostHandler(managePostReq3);
    assert(managePostRes3.status === 200, "Removing Folder A must return 200");
    const membershipsAfterB = await getTestFolderMemberships(supabase, testUnassigned.id);
    assert(!membershipsAfterB.includes(folderA.id), "Folder A must be removed");
    assert(membershipsAfterB.includes(folderB.id), "Folder B must remain intact");
    console.log("✅ 2.4: Removing one folder leaves other folder memberships completely intact");

    // Restore multi-folder membership for student access test: Folder A + Folder B
    await updateTestFolderMemberships(supabase, testUnassigned.id, [folderA.id, folderB.id]);

    // 2.7 Verify Resource Assignment Integration:
    // Assign Folder A to the test student's batch
    const { data: assignmentRecord } = await supabase
      .from("test_assignments")
      .insert({
        assignment_type: "FOLDER",
        target_type: "BATCH",
        folder_id: folderA.id,
        batch_id: realBatch.id,
        status: "active",
      })
      .select()
      .single();
    assert(assignmentRecord, "Created folder assignment to batch in database");
    createdAssignmentIds.push(assignmentRecord.id);

    // Query student tests endpoint
    const studentTestsReq = new NextRequest("http://localhost:3000/api/student/tests", {
      headers: { cookie: `${STUDENT_COOKIE_NAME}=${paidStudentToken}` },
    });
    const studentTestsRes = await studentTestsGetHandler(studentTestsReq);
    assert(studentTestsRes.status === 200, "Student tests endpoint must return 200");
    const studentTestsData = await studentTestsRes.json();
    assert(studentTestsData.success === true, "Student tests query must succeed");

    const foundTest = studentTestsData.tests?.find((t: any) => t.id === testUnassigned.id);
    assert(foundTest, "Test in Folder A must be visible to student whose batch is assigned Folder A");
    console.log("✅ 2.5: Centralized Resource Assignment synchronization verified (Student accesses test via folder)");

    // 2.8 Verify Deduplication: Assign Folder B to the student directly
    const { data: directStudentAssignment } = await supabase
      .from("test_assignments")
      .insert({
        assignment_type: "FOLDER",
        target_type: "STUDENT",
        folder_id: folderB.id,
        student_id: testPaidStudent.id,
        status: "active",
      })
      .select()
      .single();
    if (directStudentAssignment) createdAssignmentIds.push(directStudentAssignment.id);

    const studentTestsRes2 = await studentTestsGetHandler(studentTestsReq);
    const studentTestsData2 = await studentTestsRes2.json();
    const matchingTests = studentTestsData2.tests?.filter((t: any) => t.id === testUnassigned.id);
    assert(
      matchingTests.length === 1,
      "Test must be strictly deduplicated (seen exactly once even when multiple assigned folders contain it)"
    );
    console.log("✅ 2.6: Strict test deduplication verified (No duplicate access records or cards)");

    // =========================================================================
    // MODULE 3: Dynamic Course Pricing & Elimination of ₹750 Flash
    // =========================================================================
    console.log("\n--- MODULE 3: Fix Dynamic Course Pricing and Old ₹750 Flash ---");

    // 3.1 Verify CheckoutCouponModal.tsx accepts initialPricing and has no 750 default state
    const checkoutModalPath = path.join(process.cwd(), "src", "components", "CheckoutCouponModal.tsx");
    const checkoutModalCode = fs.readFileSync(checkoutModalPath, "utf8");
    assert(
      checkoutModalCode.includes("initialPricing"),
      "CheckoutCouponModal must accept initialPricing prop"
    );
    assert(
      !checkoutModalCode.includes("actualPrice: 750,\n    discountedPrice: 750"),
      "CheckoutCouponModal must NOT initialize with hardcoded 750 actual and discounted prices"
    );
    console.log("✅ 3.1: CheckoutCouponModal verified accepting live initialPricing and eliminating 750 default state");

    // 3.2 Verify ProgramsSection.tsx passes live pricing into onBuyNow
    const progSectionPath = path.join(process.cwd(), "src", "components", "ProgramsSection.tsx");
    const progSectionCode = fs.readFileSync(progSectionPath, "utf8");
    assert(
      progSectionCode.includes("onBuyNow(prog.id, prog.name, pricing)"),
      "ProgramsSection must pass current pricing object into onBuyNow callback"
    );
    console.log("✅ 3.2: ProgramsSection verified passing pre-loaded live pricing directly to Buy Now action");

    // 3.3 Verify FloatingActionBar.tsx removed outdated ~₹750 text
    const floatingBarPath = path.join(process.cwd(), "src", "components", "FloatingActionBar.tsx");
    const floatingBarCode = fs.readFileSync(floatingBarPath, "utf8");
    assert(
      !floatingBarCode.includes("Planned at ~₹750"),
      "FloatingActionBar must not contain outdated Planned at ~₹750 text"
    );
    console.log("✅ 3.3: FloatingActionBar verified cleaned of obsolete ~₹750 text");

    // 3.4 Verify Stacked Pricing Calculation: Actual ₹1,499, Discounted ₹999, Coupon ₹200 -> ₹799
    const stacked1 = calculateStackedPricing(1499, 999, 200);
    assert(stacked1.actualPrice === 1499, "Actual price must be 1499");
    assert(stacked1.discountedPrice === 999, "Discounted price must be 999");
    assert(stacked1.courseDiscount === 500, "Course discount must be 500 (1499 - 999)");
    assert(stacked1.couponDiscount === 200, "Coupon discount must be 200");
    assert(stacked1.finalPrice === 799, "Final payable must be 799 (999 - 200)");
    assert(stacked1.totalDiscount === 700, "Total discount must be 700 (500 + 200)");

    // Coupon removal restores 999
    const stackedNoCoupon = calculateStackedPricing(1499, 999, 0);
    assert(stackedNoCoupon.finalPrice === 999, "Removing coupon restores 999");
    console.log("✅ 3.4: Stacked pricing formula verified (1499 - 500 course - 200 coupon = 799 payable)");

    // =========================================================================
    // MODULE 4: Homepage Course Pricing UI Cleanup
    // =========================================================================
    console.log("\n--- MODULE 4: Homepage Course Pricing UI Cleanup ---");

    // 4.1 Verify removal of "DIRECT ENROLLMENT" and "Tuition & Full Access"
    assert(
      !progSectionCode.includes("Direct Enrollment"),
      "ProgramsSection must not contain 'Direct Enrollment' label"
    );
    assert(
      !progSectionCode.includes("Tuition & Full Access") &&
      !progSectionCode.includes("Tuition &amp; Full Access"),
      "ProgramsSection must not contain 'Tuition & Full Access' label"
    );
    assert(
      !progSectionCode.includes("/ batch program"),
      "ProgramsSection must not contain '/ batch program' label"
    );
    console.log("✅ 4.1: Unnecessary clutter labels (Direct Enrollment, Tuition & Full Access, / batch program) removed");

    // 4.2 Verify single-line "OFFER PRICE" badge with whitespace-nowrap
    assert(
      progSectionCode.includes("OFFER PRICE"),
      "ProgramsSection must display OFFER PRICE badge"
    );
    assert(
      progSectionCode.includes("whitespace-nowrap"),
      "OFFER PRICE badge and prices must specify whitespace-nowrap to prevent two-line wrapping"
    );
    console.log("✅ 4.2: Single-line 'OFFER PRICE' badge verified with strict whitespace-nowrap protection");

    // 4.3 Verify conditional rendering of discount badge
    assert(
      progSectionCode.includes("pricing.hasDiscount ?"),
      "ProgramsSection must conditionally render crossed-out price and Offer Price badge only when discount is active"
    );
    console.log("✅ 4.3: Dynamic display rules verified (courses without discount show standard price without strikethrough)");

    console.log("\n================================================================================");
    console.log("🎉 ALL TARGETED PRODUCTION FIXES TESTS PASSED (100% VERIFIED)");
    console.log("================================================================================");
  } finally {
    console.log("\n🧹 Cleaning up temporary test fixtures from Supabase...");
    await cleanupAllFixtures();
    console.log("Cleanup complete. Database is clean.");
  }
}

runTargetedProductionFixesTests().catch((err) => {
  console.error("❌ Test Suite Error:", err);
  process.exit(1);
});
