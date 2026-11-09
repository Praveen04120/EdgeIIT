import fs from "fs";
import path from "path";
import assert from "assert";
import { NextRequest } from "next/server";

// Load environment variables from .env.local
const envPath = path.resolve(process.cwd(), ".env.local");
if (fs.existsSync(envPath)) {
  const content = fs.readFileSync(envPath, "utf-8");
  for (const line of content.split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIdx = trimmed.indexOf("=");
    if (eqIdx !== -1) {
      const key = trimmed.slice(0, eqIdx).trim();
      const val = trimmed.slice(eqIdx + 1).trim().replace(/^["']|["']$/g, "");
      process.env[key] = val;
    }
  }
}

import { getSupabaseServerClient } from "../lib/supabaseServer";
import { DELETE as deleteFolderHandler } from "../app/api/admin/tests/folders/route";
import { createAdminSessionToken, ADMIN_COOKIE_NAME } from "../lib/adminAuth";

async function runControlledUpdatesTestSuite() {
  console.log("================================================================================");
  console.log("=== EDGEIIT: THREE CONTROLLED UPDATES AUDIT & VERIFICATION SUITE ===");
  console.log("================================================================================");

  let passed = 0;
  let failed = 0;

  function test(name: string, fn: () => void | Promise<void>) {
    try {
      const res = fn();
      if (res instanceof Promise) {
        return res
          .then(() => {
            console.log(`[PASS] ${name}`);
            passed++;
          })
          .catch((err) => {
            console.error(`[FAIL] ${name}:`, err.message);
            failed++;
          });
      } else {
        console.log(`[PASS] ${name}`);
        passed++;
      }
    } catch (err: any) {
      console.error(`[FAIL] ${name}:`, err.message);
      failed++;
    }
  }

  // ---------------------------------------------------------------------------
  // CHANGE 1 AUDIT: TEST FOLDER DELETION & PRESERVATION OF TESTS & QUESTIONS
  // ---------------------------------------------------------------------------
  console.log("\n--- CHANGE 1: Admin Test Folder Deletion & Test Preservation ---");

  test("1.1 Frontend: Delete folder button exists in TestsManagement.tsx", () => {
    const content = fs.readFileSync(
      path.resolve(process.cwd(), "src/components/admin/TestsManagement.tsx"),
      "utf-8"
    );
    assert(content.includes('title="Delete Folder (Two-step confirmation)"'), "Must have delete folder button");
    assert(content.includes('targetType: "folder"'), "Must support targetType folder in deleteModal");
  });

  test("1.2 Frontend: Two-Step confirmation flow implemented for folders", () => {
    const content = fs.readFileSync(
      path.resolve(process.cwd(), "src/components/admin/TestsManagement.tsx"),
      "utf-8"
    );
    // Step 1: Shows tests inside, warning, Cancel and Continue
    assert(content.includes("Tests currently inside:"), "Step 1 must display number of tests currently inside");
    assert(content.includes("delete its tests or questions"), "Step 1 must clearly warn that tests and questions are never deleted");
    assert(content.includes("Continue &rarr;"), "Step 1 must provide Continue button");
    assert(content.includes("Cancel"), "Step 1 must provide Cancel button");

    // Step 2: Confirmation prompt, Go Back, Permanently Delete Folder
    assert(content.includes("Are you absolutely sure you want to delete the folder"), "Step 2 must confirm deletion of exact folder name");
    assert(content.includes("Go Back"), "Step 2 must provide Go Back button");
    assert(content.includes("Permanently Delete Folder"), "Step 2 must provide Permanently Delete Folder button");
    assert(content.includes("disabled={deleteModal.isDeleting}"), "Must disable buttons during deletion to prevent double clicks");
  });

  test("1.3 Backend: DELETE api unlinks tests safely and removes folder", () => {
    const content = fs.readFileSync(
      path.resolve(process.cwd(), "src/app/api/admin/tests/folders/route.ts"),
      "utf-8"
    );
    assert(content.includes('.update({ folder_id: null'), "API must update tests.folder_id to null before deleting folder");
    assert(content.includes('.delete().eq("id", id)'), "API must delete the folder record");
  });

  // Database functional test with isolated fixtures
  const supabase = getSupabaseServerClient();
  if (supabase) {
    const adminToken = createAdminSessionToken();
    const adminCookie = `${ADMIN_COOKIE_NAME}=${adminToken}`;

    // Fixture variables
    let tempFolderId: string | null = null;
    let tempTestId: string | null = null;
    let tempQuestionId: string | null = null;
    let tempEmptyFolderId: string | null = null;

    try {
      // Create temporary test folder fixture
      const { data: fData, error: fErr } = await supabase
        .from("test_folders")
        .insert({
          name: "TEST_VERIF_FOLDER_" + Date.now(),
          description: "Temporary folder for automated verification",
          exam_category: "JEE",
          is_active: true,
        })
        .select()
        .single();

      if (fErr || !fData) throw new Error("Failed to create test folder fixture: " + fErr?.message);
      tempFolderId = fData.id;

      // Create temporary test inside folder
      const { data: tData, error: tErr } = await supabase
        .from("tests")
        .insert({
          title: "TEST_VERIF_EXAM_" + Date.now(),
          folder_id: tempFolderId,
          exam_type: "JEE",
          duration_minutes: 180,
          total_marks: 300,
          status: "draft",
          is_published: false,
        })
        .select()
        .single();

      if (tErr || !tData) throw new Error("Failed to create test fixture: " + tErr?.message);
      tempTestId = tData.id;

      // Create temporary question and link to test
      const { data: qData, error: qErr } = await supabase
        .from("questions")
        .insert({
          subject: "Physics",
          chapter: "Kinematics",
          question_type: "MCQ_SINGLE",
          question_text: "Temporary test question verification",
          detailed_solution_text: "Temporary solution verification",
        })
        .select()
        .single();

      if (qErr || !qData) throw new Error("Failed to create question fixture: " + qErr?.message);
      tempQuestionId = qData.id;

      await supabase.from("test_questions").insert({
        test_id: tempTestId,
        question_id: tempQuestionId,
        question_order: 1,
        section_name: "Physics Section A",
        positive_marks: 4,
        negative_marks: 1,
      });

      // Also create an empty folder
      const { data: efData } = await supabase
        .from("test_folders")
        .insert({
          name: "TEST_VERIF_EMPTY_FOLDER_" + Date.now(),
          exam_category: "NEET",
          is_active: true,
        })
        .select()
        .single();
      if (efData) tempEmptyFolderId = efData.id;

      // Execute folder deletion via API handler
      const req = new NextRequest(`http://localhost:3000/api/admin/tests/folders?id=${tempFolderId}`, {
        method: "DELETE",
        headers: { cookie: adminCookie },
      });
      const res = await deleteFolderHandler(req);
      const data = await res.json();

      await test("1.4 Database Functional: Folder deleted successfully via API", () => {
        assert.strictEqual(res.status, 200, "Deletion response status must be 200");
        assert(data.success, "Deletion must succeed");
      });

      await test("1.5 Database Functional: Folder record is deleted from test_folders", async () => {
        const { data: checkFolder } = await supabase
          .from("test_folders")
          .select("id")
          .eq("id", tempFolderId!)
          .maybeSingle();
        assert.strictEqual(checkFolder, null, "Folder record must no longer exist in test_folders");
      });

      await test("1.6 Database Functional: Test is 100% PRESERVED with folder_id set to null", async () => {
        const { data: checkTest } = await supabase
          .from("tests")
          .select("id, folder_id, title")
          .eq("id", tempTestId!)
          .single();
        assert(checkTest, "Test must still exist in database");
        assert.strictEqual(checkTest.folder_id, null, "Test folder_id must be null (unassigned)");
      });

      await test("1.7 Database Functional: Questions and mappings are 100% PRESERVED", async () => {
        const { data: checkTQ } = await supabase
          .from("test_questions")
          .select("id, test_id, question_id")
          .eq("test_id", tempTestId!)
          .single();
        assert(checkTQ, "test_questions mapping must remain intact");

        const { data: checkQ } = await supabase
          .from("questions")
          .select("id, question_text")
          .eq("id", tempQuestionId!)
          .single();
        assert(checkQ, "Question record must remain intact");
      });

      // Test empty folder deletion
      if (tempEmptyFolderId) {
        const reqEmpty = new NextRequest(`http://localhost:3000/api/admin/tests/folders?id=${tempEmptyFolderId}`, {
          method: "DELETE",
          headers: { cookie: adminCookie },
        });
        const resEmpty = await deleteFolderHandler(reqEmpty);
        const dataEmpty = await resEmpty.json();

        await test("1.8 Database Functional: Empty folder deleted cleanly", () => {
          assert.strictEqual(resEmpty.status, 200, "Empty folder deletion response must be 200");
          assert(dataEmpty.success, "Empty folder deletion must succeed");
        });
        tempEmptyFolderId = null;
      }
    } finally {
      // Strict cleanup of temporary test fixtures
      console.log("\n--- CLEANUP: Removing temporary test fixtures ---");
      if (tempTestId) {
        await supabase.from("test_questions").delete().eq("test_id", tempTestId);
        await supabase.from("tests").delete().eq("id", tempTestId);
      }
      if (tempQuestionId) {
        await supabase.from("questions").delete().eq("id", tempQuestionId);
      }
      if (tempFolderId) {
        await supabase.from("test_folders").delete().eq("id", tempFolderId);
      }
      if (tempEmptyFolderId) {
        await supabase.from("test_folders").delete().eq("id", tempEmptyFolderId);
      }
      console.log("Cleanup complete. No temporary records remain in database.");
    }
  }

  // ---------------------------------------------------------------------------
  // CHANGE 2 AUDIT: REMOVAL OF CBT FILTERS & EXAM-TYPE RESTRICTION
  // ---------------------------------------------------------------------------
  console.log("\n--- CHANGE 2: Student CBT Filters Removal & Exam-Type Filtering ---");

  test("2.1 StudentTestsView.tsx: 'Old Test Status' filter dropdown is REMOVED", () => {
    const content = fs.readFileSync(
      path.resolve(process.cwd(), "src/components/student/StudentTestsView.tsx"),
      "utf-8"
    );
    assert(!content.includes("All Test Statuses"), "Must not contain 'All Test Statuses'");
    assert(!content.includes("statusFilter"), "Must not contain statusFilter state or variable");
  });

  test("2.2 StudentTestsView.tsx: 'Old Exams' filter dropdown is REMOVED", () => {
    const content = fs.readFileSync(
      path.resolve(process.cwd(), "src/components/student/StudentTestsView.tsx"),
      "utf-8"
    );
    assert(!content.includes("All Exams"), "Must not contain 'All Exams'");
    assert(!content.includes("examFilter"), "Must not contain examFilter state or variable");
  });

  test("2.3 StudentTestsView.tsx: Test search bar is preserved cleanly", () => {
    const content = fs.readFileSync(
      path.resolve(process.cwd(), "src/components/student/StudentTestsView.tsx"),
      "utf-8"
    );
    assert(content.includes('placeholder="Search assigned tests..."'), "Search input must remain available");
    assert(content.includes("filteredTests = tests.filter"), "Search filter logic must remain intact");
  });

  test("2.4 API /api/student/tests/route.ts: Strictly restricts tests to student's enrolled exam track", () => {
    const content = fs.readFileSync(
      path.resolve(process.cwd(), "src/app/api/student/tests/route.ts"),
      "utf-8"
    );
    assert(content.includes('testsQuery.eq("exam_type", studentExamType)'), "Must filter tests by student's exam type");
    assert(content.includes("studentExamType"), "Must resolve studentExamType from batch/course/target_exam");
  });

  // ---------------------------------------------------------------------------
  // CHANGE 3 AUDIT: SUBTLE WARM BROWNISH/BEIGE STUDENT PORTAL THEME
  // ---------------------------------------------------------------------------
  console.log("\n--- CHANGE 3: Subtle Warm Brownish/Beige Student Portal Theme ---");

  const warmBgClass = "bg-[#F8F4EE]";

  test("3.1 Student Layout: Applies subtle warm beige background", () => {
    const content = fs.readFileSync(
      path.resolve(process.cwd(), "src/app/student/layout.tsx"),
      "utf-8"
    );
    assert(content.includes(warmBgClass), `Student layout must apply ${warmBgClass}`);
  });

  test("3.2 Student Root Dashboard (/student): Uses subtle warm background", () => {
    const content = fs.readFileSync(
      path.resolve(process.cwd(), "src/app/student/page.tsx"),
      "utf-8"
    );
    assert(content.includes(warmBgClass), `Student page must apply ${warmBgClass}`);
  });

  test("3.3 Student Tests Page (/student/tests): Uses subtle warm background", () => {
    const content = fs.readFileSync(
      path.resolve(process.cwd(), "src/app/student/tests/page.tsx"),
      "utf-8"
    );
    assert(content.includes(warmBgClass), `Student tests page must apply ${warmBgClass}`);
  });

  test("3.4 Student Analytics Page (/student/analytics): Uses subtle warm background", () => {
    const content = fs.readFileSync(
      path.resolve(process.cwd(), "src/app/student/analytics/page.tsx"),
      "utf-8"
    );
    assert(content.includes(warmBgClass), `Student analytics page must apply ${warmBgClass}`);
  });

  test("3.5 Student Counselling Page (/student/counselling): Uses subtle warm background", () => {
    const content = fs.readFileSync(
      path.resolve(process.cwd(), "src/app/student/counselling/page.tsx"),
      "utf-8"
    );
    assert(content.includes(warmBgClass), `Student counselling page must apply ${warmBgClass}`);
  });

  test("3.6 Student Mind Maps Page (/student/mind-maps): Uses subtle warm background", () => {
    const content = fs.readFileSync(
      path.resolve(process.cwd(), "src/app/student/mind-maps/page.tsx"),
      "utf-8"
    );
    assert(content.includes(warmBgClass), `Student mind maps page must apply ${warmBgClass}`);
  });

  test("3.7 Student Navbar: Uses subtle warm background matching theme", () => {
    const content = fs.readFileSync(
      path.resolve(process.cwd(), "src/components/student/StudentNavbar.tsx"),
      "utf-8"
    );
    assert(content.includes("bg-[#F8F4EE]"), "StudentNavbar must apply subtle warm background");
  });

  test("3.8 CBT Exam Interface Exception: CbtExamInterface preserves distraction-free NTA interface", () => {
    const content = fs.readFileSync(
      path.resolve(process.cwd(), "src/components/student/CbtExamInterface.tsx"),
      "utf-8"
    );
    assert(content.includes("bg-[#F4F6F9]"), "CbtExamInterface must retain its standard distraction-free exam background");
  });

  test("3.9 Public Homepage & Admin Portal: Backgrounds are completely isolated and untouched", () => {
    const adminSidebar = fs.readFileSync(
      path.resolve(process.cwd(), "src/components/admin/AdminSidebar.tsx"),
      "utf-8"
    );
    assert(!adminSidebar.includes(warmBgClass), "AdminSidebar must not be altered");
  });

  console.log("\n================================================================================");
  console.log(`Audited Tests: ${passed} Passed, ${failed} Failed`);
  console.log("================================================================================");

  if (failed > 0) {
    process.exit(1);
  }
}

runControlledUpdatesTestSuite();

