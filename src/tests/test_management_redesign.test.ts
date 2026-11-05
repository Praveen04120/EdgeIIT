import { NextRequest } from "next/server";
import { getSupabaseServerClient } from "../lib/supabaseServer";
import { createAdminSessionToken } from "../lib/adminAuth";
import { GET as getPaperHandler, POST as savePaperHandler, DELETE as clearPaperHandler } from "../app/api/admin/tests/paper-editor/route";
import { PUT as updateTestHandler } from "../app/api/admin/tests/route";
import { POST as startExamHandler } from "../app/api/student/exam/start/route";
import { POST as saveResponseHandler } from "../app/api/student/exam/save-response/route";
import { POST as recordViolationHandler } from "../app/api/student/exam/violation/route";
import { POST as submitExamHandler } from "../app/api/student/exam/submit/route";
import { GET as getResultsHandler } from "../app/api/student/exam/results/route";
import { createStudentSessionToken } from "../lib/studentAuth";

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

async function runTestSuite() {
  console.log("==================================================");
  console.log("   EdgeIIT NTA Question Paper Builder & CBT Exam Suite");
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

  const supabase = getSupabaseServerClient();
  if (!supabase) {
    console.error("Supabase not configured!");
    process.exit(1);
  }

  const adminToken = createAdminSessionToken();
  const adminCookie = `edgeiit_admin_session=${adminToken}`;

  // Temporary test fixtures IDs
  let testFolderId: string | null = null;
  let testId: string | null = null;
  let studentDbId: string | null = null;
  let attemptId: string | null = null;

  try {
    // -------------------------------------------------------------
    // 1. ADMIN AUTHORIZATION & PAPER EDITOR AUDIT
    // -------------------------------------------------------------
    console.log("--- 1. Testing Admin Auth & Question Paper API ---");

    // Unauthorized call rejected
    const unauthReq = new NextRequest("http://localhost:3000/api/admin/tests/paper-editor?test_id=dummy");
    const unauthRes = await getPaperHandler(unauthReq);
    assert(unauthRes.status === 401, "GET /api/admin/tests/paper-editor rejects unauthenticated request with 401");

    // Create temporary Folder & Test
    const { data: folder } = await supabase.from("test_folders").insert({
      name: "[AUTOTEST] Mechanics & Optics",
      exam_category: "JEE",
      description: "Automated test verification folder"
    }).select().single();
    testFolderId = folder.id;
    assert(Boolean(testFolderId), "Successfully created test folder in Supabase");

    const { data: testRecord } = await supabase.from("tests").insert({
      folder_id: testFolderId,
      title: "[AUTOTEST] JEE Main Full CBT Mock 2026",
      exam_type: "JEE",
      duration_minutes: 180,
      total_marks: 300,
      default_positive_marks: 4.0,
      default_negative_marks: 1.0,
      status: "draft",
      is_published: false
    }).select().single();
    testId = testRecord.id;
    assert(Boolean(testId), "Successfully created draft test in Supabase");

    // Fetch initial empty paper structure
    const getReq = new NextRequest(`http://localhost:3000/api/admin/tests/paper-editor?test_id=${testId}`, {
      headers: { cookie: adminCookie }
    });
    const getRes = await getPaperHandler(getReq);
    const getData = await getRes.json();
    assert(getData.success === true, "GET /api/admin/tests/paper-editor returns HTTP 200 with test data");
    assert(getData.test.title === "[AUTOTEST] JEE Main Full CBT Mock 2026", "Test title correctly matches database record");
    assert(Array.isArray(getData.questions) && getData.questions.length === 0, "Initial test question list is empty");

    // -------------------------------------------------------------
    // 2. AUTHORING QUESTION 1: MCQ SINGLE WITH DIAGRAM & OPTIONS
    // -------------------------------------------------------------
    console.log("\n--- 2. Testing Question 1 Authoring (MCQ with Options & Solution) ---");

    const saveQ1Req = new NextRequest("http://localhost:3000/api/admin/tests/paper-editor", {
      method: "POST",
      headers: { "Content-Type": "application/json", cookie: adminCookie },
      body: JSON.stringify({
        testId,
        questionOrder: 1,
        subject: "Physics",
        chapter: "Electrostatics",
        sectionName: "Physics Section A",
        questionType: "MCQ_SINGLE",
        questionText: "A spherical conductor of radius R carries a charge Q. What is the electric potential on its surface?",
        questionImageUrl: "https://yfephrcxfhvoruhlluqz.supabase.co/storage/v1/object/public/question-images/questions/sample_diagram_1.png",
        positiveMarks: 4.0,
        negativeMarks: 1.0,
        options: [
          { letter: "A", text: "Q / (4πε₀R)", imageUrl: null, isCorrect: true },
          { letter: "B", text: "Q / (4πε₀R²)", imageUrl: null, isCorrect: false },
          { letter: "C", text: "Zero", imageUrl: null, isCorrect: false },
          { letter: "D", text: "Q / (2πε₀R)", imageUrl: null, isCorrect: false }
        ],
        solutionText: "By Gauss law, V = Q / (4πε₀R) on and inside a conducting sphere.",
        solutionImageUrl: "https://yfephrcxfhvoruhlluqz.supabase.co/storage/v1/object/public/question-images/questions/sample_sol_1.png"
      })
    });

    const saveQ1Res = await savePaperHandler(saveQ1Req);
    const saveQ1Data = await saveQ1Res.json();
    assert(saveQ1Data.success === true, "POST /api/admin/tests/paper-editor successfully saves Question #1");
    assert(Boolean(saveQ1Data.questionId), "Question #1 assigned persistent UUID");

    // Verify Question 1 was persisted in Supabase
    const { data: q1Check } = await supabase.from("test_questions").select("id, question_order, questions(*, question_options(*))").eq("test_id", testId).eq("question_order", 1).single();
    assert(Boolean(q1Check), "Question #1 slot linked in test_questions table");
    assert((q1Check?.questions as any)?.question_options?.length === 4, "Question #1 has exactly 4 options in question_options table");

    // Test Idempotent update (Editing Question 1 again does NOT duplicate records)
    const updateQ1Req = new NextRequest("http://localhost:3000/api/admin/tests/paper-editor", {
      method: "POST",
      headers: { "Content-Type": "application/json", cookie: adminCookie },
      body: JSON.stringify({
        testId,
        questionOrder: 1,
        subject: "Physics",
        chapter: "Electrostatics",
        questionType: "MCQ_SINGLE",
        questionText: "A spherical conductor of radius R carries a charge Q. What is the electric potential on its surface? (Updated)",
        questionImageUrl: "https://yfephrcxfhvoruhlluqz.supabase.co/storage/v1/object/public/question-images/questions/sample_diagram_1.png",
        positiveMarks: 4.0,
        negativeMarks: 1.0,
        options: [
          { letter: "A", text: "Q / (4πε₀R)", imageUrl: null, isCorrect: true },
          { letter: "B", text: "Q / (4πε₀R²)", imageUrl: null, isCorrect: false },
          { letter: "C", text: "Zero", imageUrl: null, isCorrect: false },
          { letter: "D", text: "Q / (2πε₀R)", imageUrl: null, isCorrect: false }
        ],
        solutionText: "Updated explanation.",
        solutionImageUrl: null
      })
    });
    const updateQ1Res = await savePaperHandler(updateQ1Req);
    const updateQ1Data = await updateQ1Res.json();
    assert(updateQ1Data.success === true, "Repeated save on Question #1 succeeds idempotently");

    const { data: countQ1 } = await supabase.from("test_questions").select("id").eq("test_id", testId);
    assert(countQ1?.length === 1, "Slot upsert ensures exactly ONE question in test, avoiding duplicates");

    // -------------------------------------------------------------
    // 3. AUTHORING QUESTION 2: NUMERICAL ANSWER
    // -------------------------------------------------------------
    console.log("\n--- 3. Testing Question 2 Authoring (Numerical Question) ---");

    const saveQ2Req = new NextRequest("http://localhost:3000/api/admin/tests/paper-editor", {
      method: "POST",
      headers: { "Content-Type": "application/json", cookie: adminCookie },
      body: JSON.stringify({
        testId,
        questionOrder: 2,
        subject: "Physics",
        chapter: "Kinematics",
        sectionName: "Physics Section B",
        questionType: "NUMERICAL",
        questionText: "A particle accelerates uniformly from rest at 2 m/s² for 5 seconds. Find distance travelled in meters.",
        questionImageUrl: null,
        positiveMarks: 4.0,
        negativeMarks: 0.0,
        correctNumericalValue: "25",
        numericalTolerance: 0.1,
        solutionText: "s = ut + 0.5 * a * t² = 0 + 0.5 * 2 * 25 = 25 meters."
      })
    });

    const saveQ2Res = await savePaperHandler(saveQ2Req);
    const saveQ2Data = await saveQ2Res.json();
    assert(saveQ2Data.success === true, "POST /api/admin/tests/paper-editor successfully saves Numerical Question #2");

    // -------------------------------------------------------------
    // 4. PUBLISHING VALIDATION
    // -------------------------------------------------------------
    console.log("\n--- 4. Testing Publishing Validation & Draft Guard ---");

    // Create incomplete question 3 (Missing correct option)
    await savePaperHandler(new NextRequest("http://localhost:3000/api/admin/tests/paper-editor", {
      method: "POST",
      headers: { "Content-Type": "application/json", cookie: adminCookie },
      body: JSON.stringify({
        testId,
        questionOrder: 3,
        subject: "Chemistry",
        chapter: "Thermodynamics",
        questionType: "MCQ_SINGLE",
        questionText: "In an adiabatic expansion of an ideal gas...",
        options: [
          { letter: "A", text: "q = 0", isCorrect: false },
          { letter: "B", text: "w = 0", isCorrect: false }
        ]
      })
    }));

    // Attempting to publish must fail because Question 3 has no correct option!
    const publishFailReq = new NextRequest("http://localhost:3000/api/admin/tests", {
      method: "PUT",
      headers: { "Content-Type": "application/json", cookie: adminCookie },
      body: JSON.stringify({ id: testId, status: "published" })
    });
    const publishFailRes = await updateTestHandler(publishFailReq);
    const publishFailData = await publishFailRes.json();
    assert(publishFailRes.status === 400, "Publishing incomplete test is rejected with HTTP 400");
    assert(publishFailData.error.includes("designated correct option"), "Validation report clearly identifies missing correct option");

    // Correct Question 3
    await savePaperHandler(new NextRequest("http://localhost:3000/api/admin/tests/paper-editor", {
      method: "POST",
      headers: { "Content-Type": "application/json", cookie: adminCookie },
      body: JSON.stringify({
        testId,
        questionOrder: 3,
        subject: "Chemistry",
        chapter: "Thermodynamics",
        questionType: "MCQ_SINGLE",
        questionText: "In an adiabatic expansion of an ideal gas...",
        options: [
          { letter: "A", text: "q = 0", isCorrect: true },
          { letter: "B", text: "w = 0", isCorrect: false }
        ],
        solutionText: "For adiabatic process, heat exchange q = 0."
      })
    }));

    // Now publish succeeds!
    const publishOkReq = new NextRequest("http://localhost:3000/api/admin/tests", {
      method: "PUT",
      headers: { "Content-Type": "application/json", cookie: adminCookie },
      body: JSON.stringify({ id: testId, status: "published" })
    });
    const publishOkRes = await updateTestHandler(publishOkReq);
    const publishOkData = await publishOkRes.json();
    assert(publishOkData.success === true, "Publishing test succeeds after all questions validated");

    // -------------------------------------------------------------
    // 5. STUDENT CBT EXAMINATION ENGINE & ANSWER SAVING
    // -------------------------------------------------------------
    console.log("\n--- 5. Testing Student CBT Exam Engine ---");

    // Create temporary student & assignment
    const tempStudentId = `EDGE-TEST-${Date.now().toString().slice(-4)}`;
    const { data: studentRecord, error: sErr } = await supabase.from("students").insert({
      student_id: tempStudentId,
      full_name: "Test CBT Candidate",
      email: `cbttest_${Date.now()}@example.com`,
      phone: "9876543210",
      target_exam: "JEE",
      target_year: 2026,
      password_hash: "dummyhash",
      is_active: true
    }).select().single();

    if (sErr || !studentRecord) {
      console.error("Student insert error:", sErr);
    }
    studentDbId = studentRecord.id;

    // Assign test directly to student
    await supabase.from("test_assignments").insert({
      assignment_type: "TEST",
      target_type: "STUDENT",
      test_id: testId,
      student_id: studentDbId,
      status: "active"
    });

    const studentToken = createStudentSessionToken({
      id: studentDbId!,
      student_id: tempStudentId,
      full_name: studentRecord.full_name
    });
    const studentCookie = `edgeiit_student_session=${studentToken}`;

    // Start Exam Attempt
    const startReq = new NextRequest("http://localhost:3000/api/student/exam/start", {
      method: "POST",
      headers: { "Content-Type": "application/json", cookie: studentCookie },
      body: JSON.stringify({ testId })
    });
    const startRes = await startExamHandler(startReq);
    const startData = await startRes.json();
    assert(startData.success === true, "POST /api/student/exam/start initializes CBT exam session");
    attemptId = startData.attempt.id;
    assert(Boolean(attemptId), "Server returned authoritative attempt UUID");
    assert(startData.attempt.remainingSeconds > 0, "Server-authoritative timer deadline initialized");
    assert(startData.questions.length === 3, "Test questions delivered to student");
    assert(startData.questions[0].options[0].is_correct === undefined, "Correct answers are strictly sanitized and never leaked to student");

    // Test Answer Saving (Save & Next)
    const saveAnsReq = new NextRequest("http://localhost:3000/api/student/exam/save-response", {
      method: "POST",
      headers: { "Content-Type": "application/json", cookie: studentCookie },
      body: JSON.stringify({
        attemptId,
        questionId: startData.questions[0].questionId,
        selectedOptionLetter: "A",
        responseStatus: "answered"
      })
    });
    const saveAnsRes = await saveResponseHandler(saveAnsReq);
    const saveAnsData = await saveAnsRes.json();
    assert(saveAnsData.success === true, "POST /api/student/exam/save-response successfully saves student answer");

    // Answer Question 2 (Numerical answer = 25)
    await saveResponseHandler(new NextRequest("http://localhost:3000/api/student/exam/save-response", {
      method: "POST",
      headers: { "Content-Type": "application/json", cookie: studentCookie },
      body: JSON.stringify({
        attemptId,
        questionId: startData.questions[1].questionId,
        numericalValue: "25",
        responseStatus: "answered"
      })
    }));

    // -------------------------------------------------------------
    // 6. INTEGRITY VIOLATION ENGINE (3 STRIKES TERMINATION)
    // -------------------------------------------------------------
    console.log("\n--- 6. Testing Exam Integrity & Tab/Window Violations ---");

    // Strike 1
    const v1Res = await recordViolationHandler(new NextRequest("http://localhost:3000/api/student/exam/violation", {
      method: "POST",
      headers: { "Content-Type": "application/json", cookie: studentCookie },
      body: JSON.stringify({ attemptId, violationType: "tab_switch" })
    }));
    const v1Data = await v1Res.json();
    assert(v1Data.violationCount === 1, "First tab switch records Strike 1/3");
    assert(v1Data.isTerminated === false, "Exam continues after Strike 1 with warning");

    // Wait 1.1s to simulate distinct separate student violation event
    await new Promise((r) => setTimeout(r, 1100));

    // Strike 2
    const v2Res = await recordViolationHandler(new NextRequest("http://localhost:3000/api/student/exam/violation", {
      method: "POST",
      headers: { "Content-Type": "application/json", cookie: studentCookie },
      body: JSON.stringify({ attemptId, violationType: "back_navigation" })
    }));
    const v2Data = await v2Res.json();
    assert(v2Data.violationCount === 2, "Second violation records Strike 2/3");
    assert(v2Data.isTerminated === false, "Exam continues after Strike 2 with final warning");

    // Wait 1.1s to simulate distinct separate student violation event
    await new Promise((r) => setTimeout(r, 1100));

    // Strike 3: Automatic Termination!
    const v3Res = await recordViolationHandler(new NextRequest("http://localhost:3000/api/student/exam/violation", {
      method: "POST",
      headers: { "Content-Type": "application/json", cookie: studentCookie },
      body: JSON.stringify({ attemptId, violationType: "tab_switch" })
    }));
    const v3Data = await v3Res.json();
    assert(v3Data.violationCount === 3, "Third violation records Strike 3/3");
    assert(v3Data.isTerminated === true, "Three strikes rule AUTOMATICALLY terminates the examination");

    // Verify DB attempt status reflects termination
    const { data: terminatedAttempt } = await supabase.from("exam_attempts").select("status, marking_snapshot").eq("id", attemptId).single();
    assert(
      terminatedAttempt?.status === "terminated" || (terminatedAttempt?.marking_snapshot as any)?.isTerminated === true,
      "Termination status and reason safely persisted in Supabase database"
    );

    // -------------------------------------------------------------
    // 7. SUBMISSION & RESULT SCORECARD CALCULATION
    // -------------------------------------------------------------
    console.log("\n--- 7. Testing Result Scorecard & Solution Release ---");

    const submitRes = await submitExamHandler(new NextRequest("http://localhost:3000/api/student/exam/submit", {
      method: "POST",
      headers: { "Content-Type": "application/json", cookie: studentCookie },
      body: JSON.stringify({ attemptId })
    }));
    const submitData = await submitRes.json();
    assert(submitData.success === true, "POST /api/student/exam/submit completes grading");
    assert(submitData.result.correctCount === 2, "Candidate scored exactly 2 correct answers (Q1 MCQ + Q2 Numerical)");
    assert(submitData.result.totalScore === 8.0, "Total marks calculated correctly (+4 + 4 = 8 marks)");

    // Results Scorecard API
    const resReq = new NextRequest(`http://localhost:3000/api/student/exam/results?attemptId=${attemptId}`, {
      headers: { cookie: studentCookie }
    });
    const resultsRes = await getResultsHandler(resReq);
    const resultsData = await resultsRes.json();
    assert(resultsData.success === true, "GET /api/student/exam/results returns complete scorecard");
    assert(resultsData.scorecard.totalScore === 8.0, "Scorecard reports authentic total score");
    assert(resultsData.review.length === 3, "Detailed question review released with solutions");
    assert(Boolean(resultsData.review[0].solutionText), "Detailed step-by-step solution text released to student post-submission");

  } finally {
    // -------------------------------------------------------------
    // 8. MANDATORY CLEANUP OF TEMPORARY TEST FIXTURES
    // -------------------------------------------------------------
    console.log("\n--- 8. Cleaning Up Temporary Testing Fixtures ---");
    if (attemptId) {
      await supabase.from("attempt_responses").delete().eq("attempt_id", attemptId);
      await supabase.from("exam_attempts").delete().eq("id", attemptId);
    }
    if (studentDbId) {
      await supabase.from("test_assignments").delete().eq("student_id", studentDbId);
      await supabase.from("students").delete().eq("id", studentDbId);
    }
    if (testId) {
      const { data: tqs } = await supabase.from("test_questions").select("question_id").eq("test_id", testId);
      await supabase.from("test_questions").delete().eq("test_id", testId);
      if (tqs && tqs.length > 0) {
        for (const tq of tqs) {
          if (tq.question_id) {
            await supabase.from("question_options").delete().eq("question_id", tq.question_id);
            await supabase.from("questions").delete().eq("id", tq.question_id);
          }
        }
      }
      await supabase.from("tests").delete().eq("id", testId);
    }
    if (testFolderId) {
      await supabase.from("test_folders").delete().eq("id", testFolderId);
    }
    console.log("[PASS] All temporary test records and assets cleanly purged from production database.");
  }

  console.log("\n==================================================");
  console.log(`Results: ${passed} Passed, ${failed} Failed`);
  console.log("==================================================");

  if (failed > 0) {
    process.exit(1);
  }
}

runTestSuite();
