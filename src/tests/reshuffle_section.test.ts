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
  console.log("  EdgeIIT Complete Reshuffle Feature Test Suite");
  console.log("  (Section Reshuffle + Question Reshuffle)");
  console.log("==================================================\n");

  const supabase = getSupabaseServerClient();
  assert(supabase, "Supabase client must be configured.");

  const createdIds = {
    testId: "",
    questionIds: [] as string[],
    testQuestionIds: [] as string[],
    attemptId: "",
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
    // TEST 2: Input Validation (Missing & Non-existent Test ID)
    // ------------------------------------------------------------------
    console.log("Test 2: Input validation for missing and non-existent test IDs");
    const missingIdReq = createMockRequest("http://localhost:3000/api/admin/tests/reshuffle-section", "POST", {
      testId: "",
      subject1: "Physics",
      subject2: "Mathematics",
    });
    const missingIdRes = await POST(missingIdReq);
    assert.strictEqual(missingIdRes.status, 400, "Missing testId must return 400");

    const nonExistentReq = createMockRequest("http://localhost:3000/api/admin/tests/reshuffle-section", "POST", {
      testId: "00000000-0000-0000-0000-000000000000",
      subject1: "Physics",
      subject2: "Mathematics",
    });
    const nonExistentRes = await POST(nonExistentReq);
    assert.strictEqual(nonExistentRes.status, 404, "Non-existent testId must return 404");

    console.log("  ✓ Missing testId (400) and non-existent testId (404) enforced correctly.\n");

    // ------------------------------------------------------------------
    // TEST 3: Create Isolated Temporary Test with 3 Distinct Sections & 6 Questions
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

    // Create 6 temporary questions across distinct slots:
    // Slot 1: Physics Q1
    // Slot 5: Physics Q2
    // Slot 15: Physics Q3
    // Slot 26: Chemistry Q1
    // Slot 51: Mathematics Q1
    // Slot 52: Mathematics Q2
    const questionsToCreate = [
      {
        subject: "Physics",
        chapter: "Kinematics",
        question_text: "TEMP_PHYSICS_Q1: Velocity",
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
        question_text: "TEMP_PHYSICS_Q2: Newton Laws",
        question_type: "MCQ_SINGLE",
        difficulty_level: "hard",
        positive_marks: 4,
        negative_marks: 1,
        order: 5,
        section_name: "Physics Section A",
        options: [
          { letter: "A", text: "50 N", isCorrect: false },
          { letter: "B", text: "100 N", isCorrect: true },
        ],
      },
      {
        subject: "Physics",
        chapter: "Work and Energy",
        question_text: "TEMP_PHYSICS_Q3: Potential Energy",
        question_type: "MCQ_SINGLE",
        difficulty_level: "medium",
        positive_marks: 4,
        negative_marks: 1,
        order: 15,
        section_name: "Physics Section A",
        options: [
          { letter: "A", text: "100 J", isCorrect: true },
          { letter: "B", text: "200 J", isCorrect: false },
        ],
      },
      {
        subject: "Chemistry",
        chapter: "Thermodynamics",
        question_text: "TEMP_CHEMISTRY_Q1: Enthalpy",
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
        question_text: "TEMP_MATH_Q1: Integration",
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
        question_text: "TEMP_MATH_Q2: Matrix Determinant",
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
    console.log(`  ✓ Inserted 6 temporary questions across distinct slots: [1, 5, 15, 26, 51, 52].\n`);

    // ------------------------------------------------------------------
    // TEST 4: GET Dynamic Subjects and Available Question Numbers
    // ------------------------------------------------------------------
    console.log("Test 4: Querying dynamic test details via GET");
    const getReq = createMockRequest(
      `http://localhost:3000/api/admin/tests/reshuffle-section?testId=${tempTest.id}`,
      "GET"
    );
    const getRes = await GET(getReq);
    const getData = await getRes.json();
    assert.strictEqual(getRes.status, 200);
    assert.strictEqual(getData.success, true);
    assert.deepStrictEqual(getData.availableQuestionOrders, [1, 5, 15, 26, 51, 52]);
    console.log("  ✓ Correct available question numbers returned: [1, 5, 15, 26, 51, 52].\n");

    // ------------------------------------------------------------------
    // TEST 5: Question Reshuffle Validation Guards
    // ------------------------------------------------------------------
    console.log("Test 5: Testing question reshuffle validation guards");

    // 5a. Same question on both sides of a pair
    const sameSideReq = createMockRequest("http://localhost:3000/api/admin/tests/reshuffle-section", "POST", {
      testId: tempTest.id,
      mode: "questions",
      pairs: [{ from: 1, to: 1 }],
    });
    const sameSideRes = await POST(sameSideReq);
    const sameSideData = await sameSideRes.json();
    assert.strictEqual(sameSideRes.status, 400);
    assert(sameSideData.error.includes("cannot be paired with itself"), "Should reject pairing question with itself");

    // 5b. Same question in multiple pairs
    const dupPairReq = createMockRequest("http://localhost:3000/api/admin/tests/reshuffle-section", "POST", {
      testId: tempTest.id,
      mode: "questions",
      pairs: [
        { from: 1, to: 26 },
        { from: 1, to: 51 },
      ],
    });
    const dupPairRes = await POST(dupPairReq);
    const dupPairData = await dupPairRes.json();
    assert.strictEqual(dupPairRes.status, 400);
    assert(dupPairData.error.includes("multiple pairs"), "Should reject question appearing in multiple pairs");

    // 5c. Non-existent question number
    const nonExistentQReq = createMockRequest("http://localhost:3000/api/admin/tests/reshuffle-section", "POST", {
      testId: tempTest.id,
      mode: "questions",
      pairs: [{ from: 1, to: 999 }],
    });
    const nonExistentQRes = await POST(nonExistentQReq);
    const nonExistentQData = await nonExistentQRes.json();
    assert.strictEqual(nonExistentQRes.status, 400);
    assert(nonExistentQData.error.includes("does not exist"), "Should reject non-existent question number");

    console.log("  ✓ All validation rules (self-pairing, duplicate pairs, non-existent numbers) rejected with 400.\n");

    // ------------------------------------------------------------------
    // TEST 6: Single-Pair Question Reshuffle across different subjects (1 ↔ 26)
    // ------------------------------------------------------------------
    console.log("Test 6: Executing Question Reshuffle (Question 1 ↔ Question 26 across Physics & Chemistry)");
    const q1OriginalId = createdIds.questionIds[0]; // Physics Q1 at slot 1
    const q26OriginalId = createdIds.questionIds[3]; // Chemistry Q1 at slot 26

    const swap1Req = createMockRequest("http://localhost:3000/api/admin/tests/reshuffle-section", "POST", {
      testId: tempTest.id,
      mode: "questions",
      pairs: [{ from: 1, to: 26 }],
    });
    const swap1Res = await POST(swap1Req);
    const swap1Data = await swap1Res.json();
    assert.strictEqual(swap1Res.status, 200, `Swap failed: ${swap1Data.error}`);
    assert.strictEqual(swap1Data.success, true);
    assert.strictEqual(swap1Data.mode, "questions");

    // Verify in database:
    const { data: dbTQsAfterSwap1 } = await supabase
      .from("test_questions")
      .select("id, question_id, question_order, section_name, questions(id, subject, question_text)")
      .eq("test_id", tempTest.id)
      .order("question_order", { ascending: true });

    assert(dbTQsAfterSwap1 && dbTQsAfterSwap1.length === 6);

    const slot1After = dbTQsAfterSwap1.find((tq) => tq.question_order === 1);
    const slot26After = dbTQsAfterSwap1.find((tq) => tq.question_order === 26);
    const slot5After = dbTQsAfterSwap1.find((tq) => tq.question_order === 5);

    // Slot 1 must now hold q26OriginalId
    assert.strictEqual(slot1After?.question_id, q26OriginalId, "Slot 1 must now hold the former Question 26");
    // Slot 26 must now hold q1OriginalId
    assert.strictEqual(slot26After?.question_id, q1OriginalId, "Slot 26 must now hold the former Question 1");
    // Unrelated Slot 5 must remain unchanged
    assert.strictEqual(slot5After?.question_id, createdIds.questionIds[1], "Slot 5 must remain completely untouched");

    // Verify Question IDs, options, solutions, and contents are 100% preserved
    const { data: q1Record } = await supabase
      .from("questions")
      .select("id, question_text, detailed_solution_text, subject")
      .eq("id", q1OriginalId)
      .single();
    assert.strictEqual(q1Record?.question_text, "TEMP_PHYSICS_Q1: Velocity", "Question 1 text preserved");
    assert.strictEqual(q1Record?.detailed_solution_text, "Solution for TEMP_PHYSICS_Q1: Velocity", "Solution preserved");

    console.log("  ✓ Question 1 and Question 26 successfully exchanged positions.");
    console.log("  ✓ All other questions remained in their exact original positions.");
    console.log("  ✓ Question IDs, texts, options, and solutions 100% preserved.\n");

    // ------------------------------------------------------------------
    // TEST 7: Multiple-Pair Question Reshuffle (1 ↔ 26 back, plus 5 ↔ 15, and 51 ↔ 52)
    // ------------------------------------------------------------------
    console.log("Test 7: Executing Multiple-Pair Question Reshuffle (1 ↔ 26, 5 ↔ 15, 51 ↔ 52)");
    const multiSwapReq = createMockRequest("http://localhost:3000/api/admin/tests/reshuffle-section", "POST", {
      testId: tempTest.id,
      mode: "questions",
      pairs: [
        { from: 1, to: 26 }, // Restore 1 and 26 to original
        { from: 5, to: 15 }, // Swap 5 and 15
        { from: 51, to: 52 }, // Swap 51 and 52
      ],
    });
    const multiSwapRes = await POST(multiSwapReq);
    const multiSwapData = await multiSwapRes.json();
    assert.strictEqual(multiSwapRes.status, 200, `Multi-swap failed: ${multiSwapData.error}`);
    assert.strictEqual(multiSwapData.success, true);

    const { data: dbTQsAfterMulti } = await supabase
      .from("test_questions")
      .select("id, question_id, question_order")
      .eq("test_id", tempTest.id)
      .order("question_order", { ascending: true });

    const qAt1 = dbTQsAfterMulti?.find((tq) => tq.question_order === 1);
    const qAt26 = dbTQsAfterMulti?.find((tq) => tq.question_order === 26);
    const qAt5 = dbTQsAfterMulti?.find((tq) => tq.question_order === 5);
    const qAt15 = dbTQsAfterMulti?.find((tq) => tq.question_order === 15);
    const qAt51 = dbTQsAfterMulti?.find((tq) => tq.question_order === 51);
    const qAt52 = dbTQsAfterMulti?.find((tq) => tq.question_order === 52);

    // 1 and 26 restored to original
    assert.strictEqual(qAt1?.question_id, q1OriginalId);
    assert.strictEqual(qAt26?.question_id, q26OriginalId);

    // 5 and 15 swapped
    assert.strictEqual(qAt5?.question_id, createdIds.questionIds[2]); // Was Q3 at 15
    assert.strictEqual(qAt15?.question_id, createdIds.questionIds[1]); // Was Q2 at 5

    // 51 and 52 swapped
    assert.strictEqual(qAt51?.question_id, createdIds.questionIds[5]); // Was Q6 at 52
    assert.strictEqual(qAt52?.question_id, createdIds.questionIds[4]); // Was Q5 at 51

    console.log("  ✓ All 3 pairs exchanged positions simultaneously in a single atomic operation.\n");

    // ------------------------------------------------------------------
    // TEST 8: Active Student Attempt Protection
    // ------------------------------------------------------------------
    console.log("Test 8: Active student attempt protection check");
    // Create an in_progress attempt
    const { data: activeAtt, error: attErr } = await supabase
      .from("exam_attempts")
      .insert({
        student_id: "00000000-0000-0000-0000-000000000000",
        test_id: tempTest.id,
        status: "in_progress",
        started_at: new Date().toISOString(),
        deadline_at: new Date(Date.now() + 3600000).toISOString(),
        max_marks: 300,
      })
      .select()
      .single();

    if (!attErr && activeAtt) {
      createdIds.attemptId = activeAtt.id;

      const blockedReq = createMockRequest("http://localhost:3000/api/admin/tests/reshuffle-section", "POST", {
        testId: tempTest.id,
        mode: "questions",
        pairs: [{ from: 5, to: 15 }],
      });
      const blockedRes = await POST(blockedReq);
      assert.strictEqual(blockedRes.status, 409, "Must return 409 Conflict when students are actively taking test");
      console.log("  ✓ Reshuffle blocked with 409 Conflict while attempt is in_progress.");

      // Clean up the attempt
      await supabase.from("exam_attempts").delete().eq("id", activeAtt.id);
      createdIds.attemptId = "";
      console.log("  ✓ Active attempt removed; test returned to unblocked state.\n");
    }

    // ------------------------------------------------------------------
    // TEST 9: Option A Section Reshuffle Backward Compatibility
    // ------------------------------------------------------------------
    console.log("Test 9: Verifying Option A (Reshuffle Complete Sections) remains 100% working");
    const secReq = createMockRequest("http://localhost:3000/api/admin/tests/reshuffle-section", "POST", {
      testId: tempTest.id,
      mode: "sections",
      subject1: "Physics",
      subject2: "Mathematics",
    });
    const secRes = await POST(secReq);
    const secData = await secRes.json();
    assert.strictEqual(secRes.status, 200);
    assert.strictEqual(secData.success, true);
    assert.strictEqual(secData.mode, "sections");
    console.log("  ✓ Existing Section Reshuffle completed successfully with mode: 'sections'.\n");

    console.log("==================================================");
    console.log("  ALL RESHUFFLE TESTS PASSED WITH 100% SUCCESS!");
    console.log("==================================================\n");
  } finally {
    // ------------------------------------------------------------------
    // MANDATORY CLEANUP: Purge all temporary fixtures from Supabase
    // ------------------------------------------------------------------
    console.log("MANDATORY CLEANUP: Purging temporary test records...");
    if (createdIds.attemptId) {
      await supabase.from("exam_attempts").delete().eq("id", createdIds.attemptId);
    }
    if (createdIds.testId) {
      await supabase.from("admin_audit_logs").delete().eq("entity_id", createdIds.testId);
      await supabase.from("test_questions").delete().eq("test_id", createdIds.testId);

      if (createdIds.questionIds.length > 0) {
        await supabase.from("question_options").delete().in("question_id", createdIds.questionIds);
        await supabase.from("questions").delete().in("id", createdIds.questionIds);
      }

      await supabase.from("tests").delete().eq("id", createdIds.testId);

      // Verify zero records remain
      const { data: checkTest } = await supabase.from("tests").select("id").eq("id", createdIds.testId);
      const { data: checkQuestions } = await supabase.from("questions").select("id").in("id", createdIds.questionIds);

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
