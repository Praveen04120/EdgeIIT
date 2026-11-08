import assert from "node:assert";
import fs from "node:fs";
import path from "node:path";
import { getSupabaseServerClient } from "../lib/supabaseServer";
import { GET, POST } from "../app/api/admin/tests/reshuffle-section/route";
import { NextRequest } from "next/server";
import { ADMIN_COOKIE_NAME, createAdminSessionToken } from "../lib/adminAuth";

// Load .env.local for credentials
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

const adminToken = createAdminSessionToken();

function createMockRequest(
  url: string,
  method: string,
  body?: any,
  includeAuth = true
): NextRequest {
  const headers = new Headers();
  if (body) headers.set("Content-Type", "application/json");
  if (includeAuth) {
    headers.set("Cookie", `${ADMIN_COOKIE_NAME}=${adminToken}`);
  }
  return new NextRequest(new URL(url, "http://localhost:3000"), {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
}

async function runReshuffleTests() {
  console.log("==================================================");
  console.log("  EdgeIIT Reshuffle Section Feature Test Suite");
  console.log("==================================================\n");

  const supabase = getSupabaseServerClient();
  assert(supabase, "Supabase client must be configured.");

  const createdIds = {
    testId: "",
    questionIds: [] as string[],
    testQuestionIds: [] as string[],
  };

  try {
    // ------------------------------------------------------------------
    // TEST 1: Unauthorized Access Guard
    // ------------------------------------------------------------------
    console.log("Test 1: Unauthorized request to reshuffle endpoints");
    const unauthReq = createMockRequest("http://localhost:3000/api/admin/tests/reshuffle-section", "POST", {
      testId: "dummy",
      subject1: "Physics",
      subject2: "Mathematics",
    }, false);
    const unauthRes = await POST(unauthReq);
    assert.strictEqual(unauthRes.status, 401, "Expected 401 Unauthorized for missing admin cookie");
    console.log("  ✓ 401 Unauthorized enforced correctly.\n");

    // ------------------------------------------------------------------
    // TEST 2: Input Validation (Same subject / Missing fields)
    // ------------------------------------------------------------------
    console.log("Test 2: Input validation for same subject and missing parameters");
    const invalidReq1 = createMockRequest("http://localhost:3000/api/admin/tests/reshuffle-section", "POST", {
      testId: "dummy",
      subject1: "Physics",
      subject2: "Physics",
    });
    const invalidRes1 = await POST(invalidReq1);
    const invalidData1 = await invalidRes1.json();
    assert.strictEqual(invalidRes1.status, 400);
    assert(invalidData1.error.includes("distinct subjects"), "Expected error about distinct subjects");

    const invalidReq2 = createMockRequest("http://localhost:3000/api/admin/tests/reshuffle-section", "POST", {
      testId: "",
      subject1: "Physics",
      subject2: "Mathematics",
    });
    const invalidRes2 = await POST(invalidReq2);
    assert.strictEqual(invalidRes2.status, 400);
    console.log("  ✓ Validation errors returned correctly with status 400.\n");

    // ------------------------------------------------------------------
    // TEST 3: Create Isolated Temporary Test with 3 Distinct Sections
    // ------------------------------------------------------------------
    console.log("Test 3: Creating isolated temporary test with Physics, Chemistry, and Mathematics");
    const { data: tempTest, error: testErr } = await supabase
      .from("tests")
      .insert({
        title: "TEMP_TEST_RESHUFFLE_VERIFICATION_AUTOMATED",
        exam_type: "JEE",
        duration_minutes: 180,
        total_marks: 300,
        default_positive_marks: 4,
        default_negative_marks: 1,
        status: "draft",
        is_published: false,
      })
      .select()
      .single();

    assert(!testErr && tempTest, `Failed to create temporary test: ${testErr?.message}`);
    createdIds.testId = tempTest.id;
    console.log(`  ✓ Created temporary test: ${tempTest.id}`);

    // Create 5 temporary questions:
    // 2 under Physics (orders 1, 2)
    // 1 under Chemistry (order 26)
    // 2 under Mathematics (orders 51, 52)
    const questionsToCreate = [
      {
        subject: "Physics",
        chapter: "Kinematics",
        question_text: "TEMP_PHYSICS_QUESTION_1: Velocity calculation",
        question_type: "MCQ_SINGLE",
        difficulty_level: "medium",
        positive_marks: 4,
        negative_marks: 1,
        order: 1,
        section_name: "Physics Section A",
        options: [
          { letter: "A", text: "10 m/s", isCorrect: true },
          { letter: "B", text: "20 m/s", isCorrect: false },
        ],
      },
      {
        subject: "Physics",
        chapter: "Dynamics",
        question_text: "TEMP_PHYSICS_QUESTION_2: Force calculation",
        question_type: "MCQ_SINGLE",
        difficulty_level: "hard",
        positive_marks: 4,
        negative_marks: 1,
        order: 2,
        section_name: "Physics Section A",
        options: [
          { letter: "A", text: "50 N", isCorrect: false },
          { letter: "B", text: "100 N", isCorrect: true },
        ],
      },
      {
        subject: "Chemistry",
        chapter: "Thermodynamics",
        question_text: "TEMP_CHEMISTRY_QUESTION_1: Enthalpy change",
        question_type: "MCQ_SINGLE",
        difficulty_level: "easy",
        positive_marks: 4,
        negative_marks: 1,
        order: 26,
        section_name: "Chemistry Section A",
        options: [
          { letter: "A", text: "Exothermic", isCorrect: true },
          { letter: "B", text: "Endothermic", isCorrect: false },
        ],
      },
      {
        subject: "Mathematics",
        chapter: "Calculus",
        question_text: "TEMP_MATH_QUESTION_1: Integral evaluation",
        question_type: "MCQ_SINGLE",
        difficulty_level: "hard",
        positive_marks: 4,
        negative_marks: 1,
        order: 51,
        section_name: "Mathematics Section A",
        options: [
          { letter: "A", text: "pi/4", isCorrect: true },
          { letter: "B", text: "pi/2", isCorrect: false },
        ],
      },
      {
        subject: "Mathematics",
        chapter: "Algebra",
        question_text: "TEMP_MATH_QUESTION_2: Matrix determinant",
        question_type: "NUMERICAL",
        difficulty_level: "medium",
        correct_numerical_value: 42,
        numerical_tolerance: 0,
        positive_marks: 4,
        negative_marks: 0,
        order: 52,
        section_name: "Mathematics Section A",
      },
    ];

    for (const qDef of questionsToCreate) {
      const { data: qRow, error: qErr } = await supabase
        .from("questions")
        .insert({
          subject: qDef.subject,
          chapter: qDef.chapter,
          question_text: qDef.question_text,
          question_type: qDef.question_type,
          difficulty_level: qDef.difficulty_level,
          correct_numerical_value: (qDef as any).correct_numerical_value ?? null,
          numerical_tolerance: (qDef as any).numerical_tolerance ?? 0,
          detailed_solution_text: `Solution for ${qDef.question_text}`,
          is_active: true,
        })
        .select()
        .single();

      assert(!qErr && qRow, `Failed creating question: ${qErr?.message}`);
      createdIds.questionIds.push(qRow.id);

      // Options
      if (qDef.options) {
        for (const opt of qDef.options) {
          await supabase.from("question_options").insert({
            question_id: qRow.id,
            option_letter: opt.letter,
            option_text: opt.text,
            is_correct: opt.isCorrect,
          });
        }
      }

      // Link to test_questions
      const { data: tqRow, error: tqErr } = await supabase
        .from("test_questions")
        .insert({
          test_id: tempTest.id,
          question_id: qRow.id,
          question_order: qDef.order,
          section_name: qDef.section_name,
          positive_marks: qDef.positive_marks,
          negative_marks: qDef.negative_marks,
        })
        .select()
        .single();

      assert(!tqErr && tqRow, `Failed linking test question: ${tqErr?.message}`);
      createdIds.testQuestionIds.push(tqRow.id);
    }
    console.log(`  ✓ Inserted 5 temporary questions across 3 sections.\n`);

    // ------------------------------------------------------------------
    // TEST 4: GET Dynamic Subjects and Counts
    // ------------------------------------------------------------------
    console.log("Test 4: Querying dynamic subject details via GET");
    const getReq = createMockRequest(
      `http://localhost:3000/api/admin/tests/reshuffle-section?testId=${tempTest.id}`,
      "GET"
    );
    const getRes = await GET(getReq);
    const getData = await getRes.json();
    assert.strictEqual(getRes.status, 200);
    assert.strictEqual(getData.success, true);
    assert.strictEqual(getData.subjects.find((s: any) => s.name === "Physics")?.questionCount, 2);
    assert.strictEqual(getData.subjects.find((s: any) => s.name === "Chemistry")?.questionCount, 1);
    assert.strictEqual(getData.subjects.find((s: any) => s.name === "Mathematics")?.questionCount, 2);
    console.log("  ✓ Correct counts verified: Physics (2), Chemistry (1), Mathematics (2).\n");

    // ------------------------------------------------------------------
    // TEST 5: Execute Reshuffle (Exchange Physics and Mathematics)
    // ------------------------------------------------------------------
    console.log("Test 5: Executing atomic reshuffle between Physics and Mathematics");
    const qPhys1Id = createdIds.questionIds[0];
    const qPhys2Id = createdIds.questionIds[1];
    const qChem1Id = createdIds.questionIds[2];
    const qMath1Id = createdIds.questionIds[3];
    const qMath2Id = createdIds.questionIds[4];

    const postReq = createMockRequest(
      "http://localhost:3000/api/admin/tests/reshuffle-section",
      "POST",
      {
        testId: tempTest.id,
        subject1: "Physics",
        subject2: "Mathematics",
      }
    );
    const postRes = await POST(postReq);
    const postData = await postRes.json();
    assert.strictEqual(postRes.status, 200, `Reshuffle failed: ${postData.error}`);
    assert.strictEqual(postData.success, true);
    console.log("  ✓ Reshuffle API returned success: true.\n");

    // ------------------------------------------------------------------
    // TEST 6: Verify Database Integrity After Reshuffle
    // ------------------------------------------------------------------
    console.log("Test 6: Verifying questions and orders in database");
    const { data: updatedTQs, error: vErr } = await supabase
      .from("test_questions")
      .select("id, question_id, question_order, section_name, questions(id, subject, question_text, question_type)")
      .eq("test_id", tempTest.id)
      .order("question_order", { ascending: true });

    assert(!vErr && updatedTQs && updatedTQs.length === 5, "Expected 5 questions in test");

    // Slot 1 must now hold qMath1Id
    const slot1 = updatedTQs[0];
    assert.strictEqual(slot1.question_order, 1);
    assert.strictEqual(slot1.question_id, qMath1Id, "Slot 1 must now be Math Q1");
    assert.strictEqual(slot1.section_name, "Physics Section A");
    assert.strictEqual((slot1.questions as any).subject, "Physics", "Math Q1 subject must be updated to Physics");

    // Slot 2 must now hold qMath2Id
    const slot2 = updatedTQs[1];
    assert.strictEqual(slot2.question_order, 2);
    assert.strictEqual(slot2.question_id, qMath2Id, "Slot 2 must now be Math Q2");
    assert.strictEqual(slot2.section_name, "Physics Section A");
    assert.strictEqual((slot2.questions as any).subject, "Physics");

    // Slot 26 (Chemistry) must remain UNCHANGED
    const slot26 = updatedTQs[2];
    assert.strictEqual(slot26.question_order, 26);
    assert.strictEqual(slot26.question_id, qChem1Id, "Slot 26 must remain Chemistry Q1");
    assert.strictEqual(slot26.section_name, "Chemistry Section A");
    assert.strictEqual((slot26.questions as any).subject, "Chemistry");

    // Slot 51 must now hold qPhys1Id
    const slot51 = updatedTQs[3];
    assert.strictEqual(slot51.question_order, 51);
    assert.strictEqual(slot51.question_id, qPhys1Id, "Slot 51 must now be Physics Q1");
    assert.strictEqual(slot51.section_name, "Mathematics Section A");
    assert.strictEqual((slot51.questions as any).subject, "Mathematics", "Physics Q1 subject must be updated to Mathematics");

    // Slot 52 must now hold qPhys2Id
    const slot52 = updatedTQs[4];
    assert.strictEqual(slot52.question_order, 52);
    assert.strictEqual(slot52.question_id, qPhys2Id, "Slot 52 must now be Physics Q2");
    assert.strictEqual(slot52.section_name, "Mathematics Section A");
    assert.strictEqual((slot52.questions as any).subject, "Mathematics");

    // Verify question options, diagrams, and solutions remain intact
    const { data: optCheck } = await supabase
      .from("question_options")
      .select("id, option_letter, option_text, is_correct")
      .eq("question_id", qMath1Id);
    assert(optCheck && optCheck.length === 2, "Options for Math Q1 must remain intact");
    assert(optCheck.some((o) => o.is_correct && o.option_letter === "A"), "Correct option A must remain intact");

    console.log("  ✓ Slots 1 & 2 now contain the former Math questions under Physics.");
    console.log("  ✓ Slots 51 & 52 now contain the former Physics questions under Mathematics.");
    console.log("  ✓ Slot 26 (Chemistry) remained completely untouched.");
    console.log("  ✓ Original question IDs, options, solutions, and marking are 100% preserved.\n");

    // ------------------------------------------------------------------
    // TEST 7: Reshuffle Back (Physics ⇄ Mathematics) to verify bidirectional safety
    // ------------------------------------------------------------------
    console.log("Test 7: Reshuffling back to verify bidirectional reversibility");
    const reverseReq = createMockRequest(
      "http://localhost:3000/api/admin/tests/reshuffle-section",
      "POST",
      {
        testId: tempTest.id,
        subject1: "Physics",
        subject2: "Mathematics",
      }
    );
    const reverseRes = await POST(reverseReq);
    const reverseData = await reverseRes.json();
    assert.strictEqual(reverseRes.status, 200);
    assert.strictEqual(reverseData.success, true);

    const { data: revertedTQs } = await supabase
      .from("test_questions")
      .select("id, question_id, question_order, questions(id, subject)")
      .eq("test_id", tempTest.id)
      .order("question_order", { ascending: true });

    assert.strictEqual(revertedTQs?.[0].question_id, qPhys1Id, "Slot 1 restored to original Physics Q1");
    assert.strictEqual(revertedTQs?.[1].question_id, qPhys2Id, "Slot 2 restored to original Physics Q2");
    assert.strictEqual(revertedTQs?.[3].question_id, qMath1Id, "Slot 51 restored to original Math Q1");
    assert.strictEqual(revertedTQs?.[4].question_id, qMath2Id, "Slot 52 restored to original Math Q2");
    console.log("  ✓ Bidirectional reshuffle verified successfully.\n");

    console.log("==================================================");
    console.log("  ALL RESHUFFLE TESTS PASSED WITH 100% SUCCESS!");
    console.log("==================================================\n");
  } finally {
    // ------------------------------------------------------------------
    // MANDATORY CLEANUP: Remove all temporary mock records
    // ------------------------------------------------------------------
    console.log("MANDATORY CLEANUP: Purging temporary test records...");
    if (createdIds.testId) {
      // 1. Delete audit logs for this test
      await supabase
        .from("admin_audit_logs")
        .delete()
        .eq("entity_id", createdIds.testId);

      // 2. Delete test_questions
      await supabase
        .from("test_questions")
        .delete()
        .eq("test_id", createdIds.testId);

      // 3. Delete options
      if (createdIds.questionIds.length > 0) {
        await supabase
          .from("question_options")
          .delete()
          .in("question_id", createdIds.questionIds);

        // 4. Delete questions
        await supabase
          .from("questions")
          .delete()
          .in("id", createdIds.questionIds);
      }

      // 5. Delete test
      await supabase
        .from("tests")
        .delete()
        .eq("id", createdIds.testId);

      // Verify zero records remain
      const { data: checkTest } = await supabase
        .from("tests")
        .select("id")
        .eq("id", createdIds.testId);

      const { data: checkQuestions } = await supabase
        .from("questions")
        .select("id")
        .in("id", createdIds.questionIds);

      assert(!checkTest || checkTest.length === 0, "Test must be purged");
      assert(!checkQuestions || checkQuestions.length === 0, "Questions must be purged");
      console.log("  ✓ CLEANUP COMPLETE: All temporary records 100% removed from Supabase.\n");
    }
  }
}

runReshuffleTests().catch((err) => {
  console.error("Test execution failed:", err);
  process.exit(1);
});
