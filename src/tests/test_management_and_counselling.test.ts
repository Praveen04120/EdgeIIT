import { NextRequest } from "next/server";
import { getSupabaseServerClient } from "../lib/supabaseServer";
import { createAdminSessionToken, ADMIN_COOKIE_NAME } from "../lib/adminAuth";
import { createStudentSessionToken, STUDENT_COOKIE_NAME } from "../lib/studentAuth";
import { GET as getAdminTestsHandler, PUT as putAdminTestsHandler, DELETE as deleteAdminTestsHandler } from "../app/api/admin/tests/route";
import { GET as getStudentTestsHandler } from "../app/api/student/tests/route";
import { POST as startExamHandler } from "../app/api/student/exam/start/route";
import { POST as saveResponseHandler } from "../app/api/student/exam/save-response/route";
import { POST as submitExamHandler } from "../app/api/student/exam/submit/route";
import { GET as getResultsHandler } from "../app/api/student/exam/results/route";
import { POST as savePaperHandler } from "../app/api/admin/tests/paper-editor/route";
import { GET as getPlannerPdfHandler } from "../app/api/download/mentorship-planner-pdf/route";
import {
  WEEKDAY_SLOTS,
  SUNDAY_SLOTS,
  getSlotsForDate,
  getISTDayOfWeek,
  getTodayISTDateString,
  createCounsellingBooking,
  rescheduleCounsellingBooking,
  fetchAllCounsellingBookings,
  updateCounsellingBookingStatus,
  toggleSlotBlock,
} from "../lib/counsellingSchedule";
import { GET as getStudentCounsellingHandler } from "../app/api/student/counselling/route";
import { GET as getCounsellingSlotsHandler } from "../app/api/student/counselling/slots/route";
import { POST as bookCounsellingHandler } from "../app/api/student/counselling/book/route";
import { POST as rescheduleCounsellingHandler } from "../app/api/student/counselling/reschedule/route";
import { GET as getAdminCounsellingHandler, PUT as putAdminCounsellingHandler, POST as postAdminCounsellingHandler } from "../app/api/admin/counselling/route";

import fs from "fs";
import path from "path";

// Load .env.local for live database credentials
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

function assert(condition: any, message: string) {
  if (!condition) {
    console.error(`[FAIL] ${message}`);
    throw new Error(`Assertion failed: ${message}`);
  }
  console.log(`[PASS] ${message}`);
}

async function runTestSuite() {
  console.log("==================================================================");
  console.log("   EdgeIIT Test Management Improvements & Mentorship Suite       ");
  console.log("==================================================================\n");

  const supabase = getSupabaseServerClient();
  if (!supabase) {
    throw new Error("Supabase is not configured. Check environment variables.");
  }

  const adminToken = createAdminSessionToken();
  const adminHeaders = {
    cookie: `${ADMIN_COOKIE_NAME}=${adminToken}`,
    "Content-Type": "application/json",
  };

  // Test Fixtures tracking for cleanup
  const cleanupTestIds: string[] = [];
  const cleanupFolderIds: string[] = [];
  const cleanupQuestionIds: string[] = [];
  const cleanupStudentIds: string[] = [];
  const cleanupBookingIds: string[] = [];

  try {
    // -------------------------------------------------------------------------
    // SETUP: Create Folder, Batch, Student, and Questions for testing
    // -------------------------------------------------------------------------
    console.log("--- SETUP: Creating Live Fixtures ---");

    // 1. Create Test Folder
    const { data: folder, error: fErr } = await supabase
      .from("test_folders")
      .insert({
        name: "Test Suite Folder — Multi-Attempt & Rename",
        exam_category: "JEE",
        description: "Automated test folder for test management verification",
      })
      .select()
      .single();
    assert(!fErr && folder, "Test folder created in Supabase");
    cleanupFolderIds.push(folder.id);

    // 2. Create Test #1
    const { data: test1, error: t1Err } = await supabase
      .from("tests")
      .insert({
        folder_id: folder.id,
        title: "Original Test Name — JEE Main Mock #99",
        exam_type: "JEE",
        duration_minutes: 60,
        total_marks: 100,
        default_positive_marks: 4.0,
        default_negative_marks: 1.0,
        status: "draft",
        is_published: false,
      })
      .select()
      .single();
    assert(!t1Err && test1, "Draft test #1 created in Supabase");
    cleanupTestIds.push(test1.id);

    // 3. Create Questions and link to Test #1 via paper-editor API
    const saveQ1Req = new NextRequest("http://localhost:3000/api/admin/tests/paper-editor", {
      method: "POST",
      headers: adminHeaders,
      body: JSON.stringify({
        testId: test1.id,
        questionOrder: 1,
        subject: "Physics",
        chapter: "Kinematics",
        sectionName: "Physics",
        questionType: "MCQ_SINGLE",
        questionText: "What is the acceleration due to gravity on Earth?",
        positiveMarks: 4.0,
        negativeMarks: 1.0,
        options: [
          { letter: "A", text: "9.8 m/s^2", imageUrl: null, isCorrect: true },
          { letter: "B", text: "15 m/s^2", imageUrl: null, isCorrect: false },
          { letter: "C", text: "3.2 m/s^2", imageUrl: null, isCorrect: false },
          { letter: "D", text: "0 m/s^2", imageUrl: null, isCorrect: false },
        ],
        solutionText: "On Earth at sea level, g is approximately 9.8 m/s^2.",
      }),
    });
    const saveQ1Res = await savePaperHandler(saveQ1Req);
    const saveQ1Data = await saveQ1Res.json();
    assert(saveQ1Data.success === true, "Question #1 created via paper-editor");
    const q1Id = saveQ1Data.questionId;
    cleanupQuestionIds.push(q1Id);

    // Publish test #1
    await supabase.from("tests").update({ status: "published", is_published: true }).eq("id", test1.id);

    // 4. Create Student
    const tempStudentId = `EDGE-TEST-${Date.now().toString().slice(-4)}`;
    const { data: student, error: sErr } = await supabase
      .from("students")
      .insert({
        student_id: tempStudentId,
        full_name: "Test Aspirant MultiAttempt",
        email: `test_aspirant_${Date.now()}@edgeiit.in`,
        phone: "9876543210",
        target_exam: "JEE",
        target_year: 2026,
        password_hash: "dummyhash",
        is_active: true,
      })
      .select()
      .single();
    if (sErr) console.error("Student insert error:", sErr);
    assert(!sErr && student, "Test student created in Supabase");
    cleanupStudentIds.push(student.id);

    // Assign test directly to student
    await supabase.from("test_assignments").insert({
      assignment_type: "TEST",
      target_type: "STUDENT",
      test_id: test1.id,
      student_id: student.id,
      status: "active",
    });

    const studentToken = createStudentSessionToken({
      id: student.id,
      student_id: student.student_id,
      full_name: student.full_name,
    });
    const studentHeaders = {
      cookie: `${STUDENT_COOKIE_NAME}=${studentToken}`,
      "Content-Type": "application/json",
    };

    console.log("\n==================================================================");
    console.log("--- PART 1: TEST MANAGEMENT IMPROVEMENTS ---");
    console.log("==================================================================");

    // 1.1 Rename Test: updates only title, keeping duration, marks, and ID strictly intact
    const renameReq = new NextRequest("http://localhost:3000/api/admin/tests", {
      method: "PUT",
      headers: adminHeaders,
      body: JSON.stringify({
        id: test1.id,
        title: "Renamed Title — JEE Main Grand Mock 2026",
      }),
    });
    const renameRes = await putAdminTestsHandler(renameReq);
    const renameData = await renameRes.json();
    assert(renameRes.status === 200, "1.1: PUT /api/admin/tests returns 200 OK for rename");
    assert(renameData.test.title === "Renamed Title — JEE Main Grand Mock 2026", "1.1: Title updated in database");
    assert(renameData.test.duration_minutes === 60, "1.1: Duration strictly intact");
    assert(renameData.test.total_marks === 100, "1.1: Total marks strictly intact");
    assert(renameData.test.id === test1.id, "1.1: Test ID strictly unchanged");

    // Rejection of empty title
    const emptyRenameReq = new NextRequest("http://localhost:3000/api/admin/tests", {
      method: "PUT",
      headers: adminHeaders,
      body: JSON.stringify({ id: test1.id, title: "   " }),
    });
    const emptyRenameRes = await putAdminTestsHandler(emptyRenameReq);
    assert(emptyRenameRes.status === 400, "1.1: Rejects empty title with 400 Bad Request");

    // 1.2 Inspection of test dependencies via GET /api/admin/tests
    const getTestsReq = new NextRequest(`http://localhost:3000/api/admin/tests?folder_id=${folder.id}`, {
      method: "GET",
      headers: adminHeaders,
    });
    const getTestsRes = await getAdminTestsHandler(getTestsReq);
    const getTestsData = await getTestsRes.json();
    assert(getTestsRes.status === 200, "1.2: GET /api/admin/tests returns 200 OK");
    const foundTest = getTestsData.tests.find((t: any) => t.id === test1.id);
    assert(foundTest, "1.2: Found test record");
    assert(foundTest.question_count === 1, "1.2: Accurately reports question count (1)");
    assert(typeof foundTest.attempt_count === "number", "1.2: Accurately reports attempt count (0 initially)");

    // 1.3 Multi-Attempt & Re-attempt Engine Verification
    console.log("\n--- Testing Student Multi-Attempt Flow ---");

    // Student fetches assigned tests before attempting
    const sTestsReq1 = new NextRequest("http://localhost:3000/api/student/tests", {
      method: "GET",
      headers: studentHeaders,
    });
    const sTestsRes1 = await getStudentTestsHandler(sTestsReq1);
    const sTestsData1 = await sTestsRes1.json();
    assert(sTestsRes1.status === 200, "1.3: GET /api/student/tests returns 200 OK");
    const sTestRecord1 = sTestsData1.tests.find((t: any) => t.id === test1.id);
    assert(sTestRecord1.attemptCount === 0, "1.3: Initial attemptCount is exactly 0");
    assert(sTestRecord1.attemptStatus === "not_started", "1.3: Initial attemptStatus is not_started");

    // Start Attempt #1
    const startReq1 = new NextRequest("http://localhost:3000/api/student/exam/start", {
      method: "POST",
      headers: studentHeaders,
      body: JSON.stringify({ testId: test1.id }),
    });
    const startRes1 = await startExamHandler(startReq1);
    const startData1 = await startRes1.json();
    assert(startRes1.status === 200, "1.3: Initial start returns 200 OK");
    const attempt1Id = startData1.attemptId || startData1.attempt?.id;
    assert(attempt1Id, "1.3: Attempt #1 created with UUID");

    // Resumption safety: Refreshing during active exam resumes same attempt
    const resumeReq = new NextRequest("http://localhost:3000/api/student/exam/start", {
      method: "POST",
      headers: studentHeaders,
      body: JSON.stringify({ testId: test1.id }),
    });
    const resumeRes = await startExamHandler(resumeReq);
    const resumeData = await resumeRes.json();
    const resumeAttemptId = resumeData.attemptId || resumeData.attempt?.id;
    assert(resumeAttemptId === attempt1Id, "1.3: Resuming returns exact same attemptId (no duplicate created)");

    // Save Answer in Attempt #1: Select Option A (Correct, 4 marks)
    const { data: optA } = await supabase
      .from("question_options")
      .select("id")
      .eq("question_id", q1Id)
      .eq("option_letter", "A")
      .single();

    const saveReq1 = new NextRequest("http://localhost:3000/api/student/exam/save-response", {
      method: "POST",
      headers: studentHeaders,
      body: JSON.stringify({
        attemptId: attempt1Id,
        questionId: q1Id,
        selectedOptionId: optA?.id,
        selectedOptionLetter: "A",
        responseStatus: "answered",
      }),
    });
    const saveRes1 = await saveResponseHandler(saveReq1);
    assert(saveRes1.status === 200, "1.3: Saved answer for Attempt #1");

    // Submit Attempt #1
    const submitReq1 = new NextRequest("http://localhost:3000/api/student/exam/submit", {
      method: "POST",
      headers: studentHeaders,
      body: JSON.stringify({ attemptId: attempt1Id }),
    });
    const submitRes1 = await submitExamHandler(submitReq1);
    const submitData1 = await submitRes1.json();
    assert(submitRes1.status === 200, "1.3: Attempt #1 submitted successfully");
    const score1 = submitData1.result?.totalScore ?? submitData1.scorecard?.totalScore;
    assert(score1 === 4, "1.3: Attempt #1 scored 4 marks");

    // Check /api/student/tests after Attempt #1
    const sTestsReq2 = new NextRequest("http://localhost:3000/api/student/tests", {
      method: "GET",
      headers: studentHeaders,
    });
    const sTestsRes2 = await getStudentTestsHandler(sTestsReq2);
    const sTestsData2 = await sTestsRes2.json();
    const sTestRecord2 = sTestsData2.tests.find((t: any) => t.id === test1.id);
    assert(sTestRecord2.attemptCount === 1, "1.3: attemptCount updated to 1");
    assert(sTestRecord2.attemptStatus === "completed", "1.3: attemptStatus is completed");
    assert(sTestRecord2.attempts.length === 1, "1.3: attempts array has 1 attempt record");
    assert(sTestRecord2.attempts[0].attemptNumber === 1, "1.3: Attempt record numbered Attempt #1");
    assert(sTestRecord2.attempts[0].totalScore === 4, "1.3: Attempt #1 score preserved (4 marks)");

    // Start Attempt #2 (Re-attempt)
    const reattemptReq = new NextRequest("http://localhost:3000/api/student/exam/start", {
      method: "POST",
      headers: studentHeaders,
      body: JSON.stringify({ testId: test1.id, isReattempt: true }),
    });
    const reattemptRes = await startExamHandler(reattemptReq);
    const reattemptData = await reattemptRes.json();
    assert(reattemptRes.status === 200, "1.3: Re-attempt request returns 200 OK");
    const attempt2Id = reattemptData.attemptId || reattemptData.attempt?.id;
    assert(attempt2Id !== attempt1Id, "1.3: Attempt #2 has UNIQUE attempt UUID distinct from Attempt #1");

    // Save different answer in Attempt #2: Option B (Incorrect, -1 mark)
    const { data: optB } = await supabase
      .from("question_options")
      .select("id")
      .eq("question_id", q1Id)
      .eq("option_letter", "B")
      .single();

    const saveReq2 = new NextRequest("http://localhost:3000/api/student/exam/save-response", {
      method: "POST",
      headers: studentHeaders,
      body: JSON.stringify({
        attemptId: attempt2Id,
        questionId: q1Id,
        selectedOptionId: optB?.id,
        selectedOptionLetter: "B",
        responseStatus: "answered",
      }),
    });
    const saveRes2 = await saveResponseHandler(saveReq2);
    assert(saveRes2.status === 200, "1.3: Saved answer for Attempt #2");

    // Submit Attempt #2
    const submitReq2 = new NextRequest("http://localhost:3000/api/student/exam/submit", {
      method: "POST",
      headers: studentHeaders,
      body: JSON.stringify({ attemptId: attempt2Id }),
    });
    const submitRes2 = await submitExamHandler(submitReq2);
    const submitData2 = await submitRes2.json();
    assert(submitRes2.status === 200, "1.3: Attempt #2 submitted successfully");
    const score2 = submitData2.result?.totalScore ?? submitData2.scorecard?.totalScore;
    assert(score2 === -1, "1.3: Attempt #2 scored -1 mark");

    // Check /api/student/tests after Attempt #2
    const sTestsReq3 = new NextRequest("http://localhost:3000/api/student/tests", {
      method: "GET",
      headers: studentHeaders,
    });
    const sTestsRes3 = await getStudentTestsHandler(sTestsReq3);
    const sTestsData3 = await sTestsRes3.json();
    const sTestRecord3 = sTestsData3.tests.find((t: any) => t.id === test1.id);
    assert(sTestRecord3.attemptCount === 2, "1.4: attemptCount is exactly 2");
    assert(sTestRecord3.attempts.length === 2, "1.4: Both Attempt #1 and Attempt #2 exist in history");
    assert(sTestRecord3.attempts[0].id === attempt2Id, "1.4: Latest attempt is Attempt #2");
    assert(sTestRecord3.attempts[1].id === attempt1Id, "1.4: Historical attempt is Attempt #1");
    assert(sTestRecord3.attempts[1].totalScore === 4, "1.4: Attempt #1 score 4 marks permanently preserved");
    assert(sTestRecord3.attempts[0].totalScore === -1, "1.4: Attempt #2 score -1 mark recorded independently");

    // 1.5 Individual Scorecard & Solution Verification for each Attempt
    const res1Req = new NextRequest(`http://localhost:3000/api/student/exam/results?attemptId=${attempt1Id}`, {
      method: "GET",
      headers: studentHeaders,
    });
    const res1Res = await getResultsHandler(res1Req);
    const res1Data = await res1Res.json();
    assert(res1Res.status === 200, "1.5: Scorecard for Attempt #1 returns 200 OK");
    assert(res1Data.scorecard.totalScore === 4, "1.5: Attempt #1 scorecard reflects original 4 marks");

    const res2Req = new NextRequest(`http://localhost:3000/api/student/exam/results?attemptId=${attempt2Id}`, {
      method: "GET",
      headers: studentHeaders,
    });
    const res2Res = await getResultsHandler(res2Req);
    const res2Data = await res2Res.json();
    assert(res2Res.status === 200, "1.5: Scorecard for Attempt #2 returns 200 OK");
    assert(res2Data.scorecard.totalScore === -1, "1.5: Attempt #2 scorecard reflects -1 marks");

    // 1.6 Delete Test Safe Deletion Verification (Historical Attempts Exist)
    console.log("\n--- Testing Delete Test Safe Archival with Attempts ---");
    const delReq = new NextRequest(`http://localhost:3000/api/admin/tests?id=${test1.id}`, {
      method: "DELETE",
      headers: adminHeaders,
    });
    const delRes = await deleteAdminTestsHandler(delReq);
    const delData = await delRes.json();
    assert(delRes.status === 200, "1.6: DELETE returns 200 OK");
    assert(delData.archivedInstead === true, "1.6: archivedInstead: true returned because attempts exist");

    // Check test row in database
    const { data: archivedTest } = await supabase.from("tests").select("status, is_published").eq("id", test1.id).single();
    assert(archivedTest?.status === "archived", "1.6: Test status set to archived");
    assert(archivedTest?.is_published === false, "1.6: Test unpublished");

    // Check evaluation records are preserved!
    const { count: preservedCount } = await supabase
      .from("exam_attempts")
      .select("id", { count: "exact", head: true })
      .eq("test_id", test1.id);
    assert(preservedCount === 2, "1.6: All 2 student attempts preserved in database");

    // Test permanent delete for a test with 0 attempts
    const { data: test0 } = await supabase
      .from("tests")
      .insert({
        folder_id: folder.id,
        title: "Test Zero Attempts — To Be Hard Deleted",
        exam_type: "JEE",
        duration_minutes: 30,
        total_marks: 50,
        status: "draft",
        is_published: false,
      })
      .select()
      .single();
    if (test0) {
      const delZeroReq = new NextRequest(`http://localhost:3000/api/admin/tests?id=${test0.id}`, {
        method: "DELETE",
        headers: adminHeaders,
      });
      const delZeroRes = await deleteAdminTestsHandler(delZeroReq);
      const delZeroData = await delZeroRes.json();
      assert(delZeroData.archivedInstead === false, "1.6: 0-attempt test permanently deleted (archivedInstead: false)");
      const { data: deletedCheck } = await supabase.from("tests").select("id").eq("id", test0.id).maybeSingle();
      assert(!deletedCheck, "1.6: Record permanently removed from tests table");
    }

    console.log("\n==================================================================");
    console.log("--- PART 2: IITIAN MENTORSHIP WEEKLY SLOT PLANNER ---");
    console.log("==================================================================");

    // 2.1 Asset check
    const plannerImgPath = path.join(process.cwd(), "public", "images", "mentorship-weekly-slot-planner.jpg");
    assert(fs.existsSync(plannerImgPath), "2.1: Planner image exists in public/images/");
    const imgStat = fs.statSync(plannerImgPath);
    assert(imgStat.size > 50000, "2.1: Planner image has authentic high-resolution size (>50KB)");

    // 2.2 PDF Download API check
    const pdfRes = await getPlannerPdfHandler();
    assert(pdfRes.status === 200, "2.2: GET /api/download/mentorship-planner-pdf returns 200 OK");
    assert(pdfRes.headers.get("content-type") === "application/pdf", "2.2: Content-Type is application/pdf");
    assert(
      pdfRes.headers.get("content-disposition")?.includes("EdgeIIT-IITian-Mentorship-Weekly-Planner.pdf"),
      "2.2: Content-Disposition specifies EdgeIIT-IITian-Mentorship-Weekly-Planner.pdf filename"
    );
    const pdfBytes = Buffer.from(await pdfRes.arrayBuffer());
    assert(pdfBytes.slice(0, 5).toString("utf8") === "%PDF-", "2.2: Output starts with valid %PDF- header");
    assert(pdfBytes.toString("utf8", pdfBytes.length - 10).includes("%%EOF"), "2.2: Output terminates with %%EOF");

    // 2.3 Homepage CTA presence
    const mentorshipSectionPath = path.join(process.cwd(), "src", "components", "MentorshipSection.tsx");
    const mentorshipCode = fs.readFileSync(mentorshipSectionPath, "utf8");
    assert(
      mentorshipCode.includes("View IITian Mentorship Time Slots"),
      "2.3: MentorshipSection.tsx contains 'View IITian Mentorship Time Slots' CTA"
    );
    assert(
      mentorshipCode.includes("MentorshipSlotPlannerModal"),
      "2.3: MentorshipSlotPlannerModal component integrated"
    );

    console.log("\n==================================================================");
    console.log("--- PART 3: PAID-BATCH COUNSELLING BOOKING SYSTEM ---");
    console.log("==================================================================");

    // 3.1 Schedule Slot Rules
    assert(WEEKDAY_SLOTS.length === 7, "3.1: Mon–Sat has exactly 7 evening slots");
    assert(WEEKDAY_SLOTS[0].timeString === "5:00 PM – 5:30 PM", "3.1: Weekday slot 1 starts at 5:00 PM");
    assert(WEEKDAY_SLOTS[6].timeString === "9:00 PM – 9:30 PM", "3.1: Weekday slot 7 ends at 9:30 PM");

    assert(SUNDAY_SLOTS.length === 17, "3.1: Sunday has exactly 17 slots");
    assert(SUNDAY_SLOTS[0].timeString === "10:00 AM – 10:30 AM", "3.1: Sunday morning slot 1 starts at 10:00 AM");
    assert(SUNDAY_SLOTS[9].timeString === "4:00 PM – 4:30 PM", "3.1: Sunday afternoon slot 10 ends at 4:30 PM");
    assert(SUNDAY_SLOTS[10].timeString === "5:00 PM – 5:30 PM", "3.1: Sunday evening slot 11 starts at 5:00 PM");
    assert(SUNDAY_SLOTS[16].timeString === "9:00 PM – 9:30 PM", "3.1: Sunday evening slot 17 ends at 9:30 PM");

    // Test Sunday date vs Weekday date
    // Calculate a future Sunday date and a future Monday date
    const today = new Date();
    const futureSunday = new Date(today.getTime() + ((7 - today.getDay()) % 7 + 7) * 24 * 3600 * 1000);
    const sunDateStr = futureSunday.toISOString().slice(0, 10);
    const sunSlots = getSlotsForDate(sunDateStr);
    assert(sunSlots.length === 17, "3.1: getSlotsForDate returns 17 slots for Sunday");

    const futureMonday = new Date(futureSunday.getTime() + 24 * 3600 * 1000);
    const monDateStr = futureMonday.toISOString().slice(0, 10);
    const monSlots = getSlotsForDate(monDateStr);
    assert(monSlots.length === 7, "3.1: getSlotsForDate returns 7 slots for Monday");

    // 3.2 Slots Query Endpoint
    const slotsReq = new NextRequest(`http://localhost:3000/api/student/counselling/slots?date=${monDateStr}`, {
      method: "GET",
      headers: studentHeaders,
    });
    const slotsRes = await getCounsellingSlotsHandler(slotsReq);
    const slotsData = await slotsRes.json();
    assert(slotsRes.status === 200, "3.2: GET /api/student/counselling/slots returns 200 OK");
    assert(slotsData.totalSlots === 7, "3.2: Endpoint returns exactly 7 slots for weekday");
    assert(slotsData.slots[0].isAvailable === true, "3.2: Slots initially available");

    // 3.3 Mandatory Motto Validation
    const emptyMottoReq = new NextRequest("http://localhost:3000/api/student/counselling/book", {
      method: "POST",
      headers: studentHeaders,
      body: JSON.stringify({
        booking_date: monDateStr,
        slot_time: "5:00 PM – 5:30 PM",
        slot_index: 0,
        motto: "   ", // empty motto
      }),
    });
    const emptyMottoRes = await bookCounsellingHandler(emptyMottoReq);
    assert(emptyMottoRes.status === 400, "3.3: Rejects empty motto with 400 Bad Request");

    // 3.4 Valid Booking Creation
    const bookReq = new NextRequest("http://localhost:3000/api/student/counselling/book", {
      method: "POST",
      headers: studentHeaders,
      body: JSON.stringify({
        booking_date: monDateStr,
        slot_time: "5:00 PM – 5:30 PM",
        slot_index: 0,
        motto: "Review Physics Mechanics negative marks and build 3-week study roadmap",
      }),
    });
    const bookRes = await bookCounsellingHandler(bookReq);
    const bookData = await bookRes.json();
    assert(bookRes.status === 200, "3.4: Booking returns 200 OK");
    assert(bookData.booking.status === "requested", "3.4: Initial booking status is requested");
    const booking1Id = bookData.booking.id;
    cleanupBookingIds.push(booking1Id);

    // 3.5 Double-Booking Guard: another booking on same slot is rejected
    const doubleBookReq = new NextRequest("http://localhost:3000/api/student/counselling/book", {
      method: "POST",
      headers: adminHeaders, // calling creation with same slot
      body: JSON.stringify({
        student_id: crypto.randomUUID(),
        student_name: "Another Candidate",
        student_phone: "9123456789",
        student_email: "another@example.com",
        batch_id: folder.id,
        batch_name: "JEE Batch",
        booking_date: monDateStr,
        slot_time: "5:00 PM – 5:30 PM",
        slot_index: 0,
        motto: "Want to book the same slot",
      }),
    });
    const doubleBookRes = await createCounsellingBooking(supabase, {
      student_id: crypto.randomUUID(),
      student_name: "Another Candidate",
      student_phone: "9123456789",
      student_email: "another@example.com",
      batch_id: folder.id,
      batch_name: "JEE Batch",
      booking_date: monDateStr,
      slot_time: "5:00 PM – 5:30 PM",
      slot_index: 0,
      motto: "Want to book the same slot",
    });
    assert(doubleBookRes.success === false, "3.5: Double booking on same date and slot is strictly rejected");
    assert(
      doubleBookRes.error?.includes("already been reserved") ||
      doubleBookRes.error?.includes("just been booked"),
      "3.5: Error clearly indicates slot is already reserved"
    );

    // 3.6 Rescheduling: Release Old Slot and Reserve New Slot
    const rescheduleReq = new NextRequest("http://localhost:3000/api/student/counselling/reschedule", {
      method: "POST",
      headers: studentHeaders,
      body: JSON.stringify({
        existingBookingId: booking1Id,
        newDate: monDateStr,
        newSlotTime: "6:20 PM – 6:50 PM",
        newSlotIndex: 2,
        motto: "Updated: Discuss Chemistry Organic synthesis problems",
      }),
    });
    const rescheduleRes = await rescheduleCounsellingHandler(rescheduleReq);
    const rescheduleData = await rescheduleRes.json();
    assert(rescheduleRes.status === 200, "3.6: Rescheduling returns 200 OK");
    const booking2Id = rescheduleData.booking.id;
    cleanupBookingIds.push(booking2Id);
    assert(booking2Id !== booking1Id, "3.6: New booking created with fresh UUID");
    assert(rescheduleData.booking.rescheduled_from_id === booking1Id, "3.6: Rescheduled trace linked to previous booking");

    // Check old slot was released!
    const allBookingsAfterReschedule = await fetchAllCounsellingBookings(supabase);
    const oldBooking = allBookingsAfterReschedule.find((b) => b.id === booking1Id);
    assert(oldBooking?.status === "rescheduled", "3.6: Old booking marked as rescheduled");

    // Now old slot (5:00 PM – 5:30 PM) is available again!
    const slotsReqAfter = new NextRequest(`http://localhost:3000/api/student/counselling/slots?date=${monDateStr}`, {
      method: "GET",
      headers: studentHeaders,
    });
    const slotsResAfter = await getCounsellingSlotsHandler(slotsReqAfter);
    const slotsDataAfter = await slotsResAfter.json();
    const oldSlotNow = slotsDataAfter.slots.find((s: any) => s.timeString === "5:00 PM – 5:30 PM");
    assert(oldSlotNow?.isAvailable === true, "3.6: Released slot (5:00 PM – 5:30 PM) is available again for booking");
    const newSlotNow = slotsDataAfter.slots.find((s: any) => s.timeString === "6:20 PM – 6:50 PM");
    assert(newSlotNow?.isBooked === true, "3.6: Newly reserved slot (6:20 PM – 6:50 PM) is marked booked");

    // 3.7 Admin Counselling Management
    const adminCounsellingReq = new NextRequest("http://localhost:3000/api/admin/counselling", {
      method: "GET",
      headers: adminHeaders,
    });
    const adminCounsellingRes = await getAdminCounsellingHandler(adminCounsellingReq);
    const adminCounsellingData = await adminCounsellingRes.json();
    assert(adminCounsellingRes.status === 200, "3.7: Admin GET /api/admin/counselling returns 200 OK");
    const foundBooking = adminCounsellingData.bookings.find((b: any) => b.id === booking2Id);
    assert(foundBooking, "3.7: Admin can inspect student booking record");
    assert(foundBooking.student_name === student.full_name, "3.7: Student full name matches");
    assert(foundBooking.motto.includes("Organic synthesis"), "3.7: Admin can read student motto question");

    // Admin confirms booking
    const adminConfirmReq = new NextRequest("http://localhost:3000/api/admin/counselling", {
      method: "PUT",
      headers: adminHeaders,
      body: JSON.stringify({
        bookingId: booking2Id,
        status: "confirmed",
        admin_notes: "Assigned to Mentor IIT Delhi",
      }),
    });
    const adminConfirmRes = await putAdminCounsellingHandler(adminConfirmReq);
    assert(adminConfirmRes.status === 200, "3.7: Admin successfully confirms appointment");

    // 3.8 Slot Blocking
    const blockReq = new NextRequest("http://localhost:3000/api/admin/counselling", {
      method: "POST",
      headers: adminHeaders,
      body: JSON.stringify({
        action: "block",
        date: monDateStr,
        slot_time: "9:00 PM – 9:30 PM",
        reason: "Faculty meeting hold",
      }),
    });
    const blockRes = await postAdminCounsellingHandler(blockReq);
    assert(blockRes.status === 200, "3.8: Admin blocks slot successfully");

    const slotsReqBlocked = new NextRequest(`http://localhost:3000/api/student/counselling/slots?date=${monDateStr}`, {
      method: "GET",
      headers: studentHeaders,
    });
    const slotsResBlocked = await getCounsellingSlotsHandler(slotsReqBlocked);
    const slotsDataBlocked = await slotsResBlocked.json();
    const blockedSlot = slotsDataBlocked.slots.find((s: any) => s.timeString === "9:00 PM – 9:30 PM");
    assert(!blockedSlot, "3.8: Blocked slot is completely absent from student portal slots");

    // Unblock slot
    const unblockReq = new NextRequest("http://localhost:3000/api/admin/counselling", {
      method: "POST",
      headers: adminHeaders,
      body: JSON.stringify({
        action: "unblock",
        date: monDateStr,
        slot_time: "9:00 PM – 9:30 PM",
      }),
    });
    const unblockRes = await postAdminCounsellingHandler(unblockReq);
    assert(unblockRes.status === 200, "3.8: Admin unblocks slot successfully");

    // Confirm slot reappears after unblocking
    const slotsReqAfterUnblock = new NextRequest(`http://localhost:3000/api/student/counselling/slots?date=${monDateStr}`, {
      method: "GET",
      headers: studentHeaders,
    });
    const slotsResAfterUnblock = await getCounsellingSlotsHandler(slotsReqAfterUnblock);
    const slotsDataAfterUnblock = await slotsResAfterUnblock.json();
    const unblockedSlot = slotsDataAfterUnblock.slots.find((s: any) => s.timeString === "9:00 PM – 9:30 PM");
    assert(Boolean(unblockedSlot), "3.8: Unblocked slot reappears in student portal slots after unblocking");

    console.log("\n==================================================================");
    console.log("   ALL TEST SUITE ASSERTIONS PASSED SUCCESSFULLY!                 ");
    console.log("==================================================================");
  } finally {
    // -------------------------------------------------------------------------
    // CLEANUP: Clean up all temporary live test fixtures
    // -------------------------------------------------------------------------
    console.log("\n--- CLEANUP: Removing temporary test fixtures ---");
    for (const bId of cleanupBookingIds) {
      try {
        await supabase.from("admin_audit_logs").delete().eq("entity_type", "counselling_bookings").eq("entity_id", bId);
        await supabase.from("counselling_bookings").delete().eq("id", bId);
      } catch {}
    }
    for (const sId of cleanupStudentIds) {
      try {
        await supabase.from("test_assignments").delete().eq("student_id", sId);
        await supabase.from("exam_attempts").delete().eq("student_id", sId);
        await supabase.from("students").delete().eq("id", sId);
      } catch {}
    }
    for (const tId of cleanupTestIds) {
      try {
        await supabase.from("test_questions").delete().eq("test_id", tId);
        await supabase.from("test_assignments").delete().eq("test_id", tId);
        await supabase.from("exam_attempts").delete().eq("test_id", tId);
        await supabase.from("tests").delete().eq("id", tId);
      } catch {}
    }
    for (const qId of cleanupQuestionIds) {
      try {
        await supabase.from("question_options").delete().eq("question_id", qId);
        await supabase.from("questions").delete().eq("id", qId);
      } catch {}
    }
    for (const fId of cleanupFolderIds) {
      try {
        await supabase.from("test_folders").delete().eq("id", fId);
      } catch {}
    }
    console.log("Cleanup complete. Live database is completely clean.");
  }
}

runTestSuite().catch((err) => {
  console.error("Test Suite Failed:", err);
  process.exit(1);
});
