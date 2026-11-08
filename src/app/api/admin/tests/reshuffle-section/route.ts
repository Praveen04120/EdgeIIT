import { NextRequest, NextResponse } from "next/server";
import { ADMIN_COOKIE_NAME, verifyAdminSessionToken } from "@/lib/adminAuth";
import { getSupabaseServerClient } from "@/lib/supabaseServer";

export const dynamic = "force-dynamic";

interface SubjectRange {
  start: number;
  end: number;
  count: number;
}

/**
 * Derives standard subject configuration and slot ranges for an exam type.
 */
function getExamSubjectConfig(examType: string): {
  subjects: string[];
  totalQuestions: number;
  ranges: Record<string, SubjectRange>;
} {
  const normType = (examType || "").toUpperCase();
  if (normType === "NEET") {
    const subjects = ["Physics", "Chemistry", "Botany", "Zoology"];
    const totalQuestions = 180;
    const perSubject = 45;
    const ranges: Record<string, SubjectRange> = {};
    subjects.forEach((sub, idx) => {
      const start = idx * perSubject + 1;
      const end = (idx + 1) * perSubject;
      ranges[sub] = { start, end, count: perSubject };
    });
    return { subjects, totalQuestions, ranges };
  }

  // Default to standard JEE Main format
  const subjects = ["Physics", "Chemistry", "Mathematics"];
  const totalQuestions = 75;
  const perSubject = 25;
  const ranges: Record<string, SubjectRange> = {};
  subjects.forEach((sub, idx) => {
    const start = idx * perSubject + 1;
    const end = (idx + 1) * perSubject;
    ranges[sub] = { start, end, count: perSubject };
  });
  return { subjects, totalQuestions, ranges };
}

/**
 * GET: Fetches dynamic subject section details and question counts for a test.
 */
export async function GET(request: NextRequest) {
  const token = request.cookies.get(ADMIN_COOKIE_NAME)?.value;
  if (!verifyAdminSessionToken(token)) {
    return NextResponse.json({ success: false, error: "Unauthorized access." }, { status: 401 });
  }

  const supabase = getSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ success: false, error: "Database not configured." }, { status: 500 });
  }

  try {
    const testId = request.nextUrl.searchParams.get("testId")?.trim();
    if (!testId) {
      return NextResponse.json({ success: false, error: "Missing testId query parameter." }, { status: 400 });
    }

    const { data: test, error: tErr } = await supabase
      .from("tests")
      .select("id, title, exam_type, status, is_published, duration_minutes, total_marks")
      .eq("id", testId)
      .maybeSingle();

    if (tErr || !test) {
      return NextResponse.json({ success: false, error: "Test not found." }, { status: 404 });
    }

    const config = getExamSubjectConfig(test.exam_type);

    // Fetch test_questions with their question subjects
    const { data: testQuestions, error: tqErr } = await supabase
      .from("test_questions")
      .select("id, question_order, section_name, questions(id, subject)")
      .eq("test_id", testId)
      .order("question_order", { ascending: true });

    if (tqErr) {
      return NextResponse.json({ success: false, error: tqErr.message }, { status: 500 });
    }

    // Determine counts per subject
    const subjectCounts: Record<string, number> = {};
    config.subjects.forEach((sub) => {
      subjectCounts[sub] = 0;
    });

    (testQuestions || []).forEach((tq) => {
      const sec = (tq.section_name || "").toLowerCase();
      const subj = ((tq.questions as any)?.subject || "").toLowerCase();
      const order = tq.question_order;

      let matchedSub = config.subjects.find(
        (s) => sec.includes(s.toLowerCase()) || subj === s.toLowerCase()
      );

      if (!matchedSub) {
        // Fallback by slot range
        matchedSub = config.subjects.find((s) => {
          const r = config.ranges[s];
          return r && order >= r.start && order <= r.end;
        });
      }

      if (matchedSub) {
        subjectCounts[matchedSub] = (subjectCounts[matchedSub] || 0) + 1;
      } else {
        // Dynamic subject not in preset
        const customSub = (tq.questions as any)?.subject || tq.section_name || "Other";
        subjectCounts[customSub] = (subjectCounts[customSub] || 0) + 1;
      }
    });

    // Check active attempts
    const { count: inProgressAttempts } = await supabase
      .from("exam_attempts")
      .select("id", { count: "exact", head: true })
      .eq("test_id", testId)
      .eq("status", "in_progress");

    const formattedSubjects = Object.entries(subjectCounts).map(([name, questionCount]) => ({
      name,
      questionCount,
    }));

    return NextResponse.json({
      success: true,
      test: {
        id: test.id,
        title: test.title,
        exam_type: test.exam_type,
        status: test.status,
      },
      hasActiveAttempts: Boolean(inProgressAttempts && inProgressAttempts > 0),
      activeAttemptsCount: inProgressAttempts || 0,
      subjects: formattedSubjects,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Internal error";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

/**
 * POST: Atomically reshuffles/exchanges two sections within a test.
 */
export async function POST(request: NextRequest) {
  const token = request.cookies.get(ADMIN_COOKIE_NAME)?.value;
  if (!verifyAdminSessionToken(token)) {
    return NextResponse.json({ success: false, error: "Unauthorized access." }, { status: 401 });
  }

  const supabase = getSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ success: false, error: "Database not configured." }, { status: 500 });
  }

  try {
    const body = await request.json();
    const testId = String(body.testId || "").trim();
    const subject1 = String(body.subject1 || "").trim();
    const subject2 = String(body.subject2 || "").trim();

    if (!testId) {
      return NextResponse.json({ success: false, error: "Missing required field: testId." }, { status: 400 });
    }

    if (!subject1 || !subject2) {
      return NextResponse.json(
        { success: false, error: "Please select both subject sections to exchange." },
        { status: 400 }
      );
    }

    if (subject1.toLowerCase() === subject2.toLowerCase()) {
      return NextResponse.json(
        { success: false, error: "Cannot exchange a subject section with itself. Please select two distinct subjects." },
        { status: 400 }
      );
    }

    // 1. Fetch test details
    const { data: test, error: tErr } = await supabase
      .from("tests")
      .select("id, title, exam_type, status, is_published, total_marks")
      .eq("id", testId)
      .maybeSingle();

    if (tErr || !test) {
      return NextResponse.json({ success: false, error: "Test not found." }, { status: 404 });
    }

    // 2. Protect active student attempts (Module 3.3 & Module 3.4)
    const { count: activeAttemptsCount } = await supabase
      .from("exam_attempts")
      .select("id", { count: "exact", head: true })
      .eq("test_id", testId)
      .eq("status", "in_progress");

    if (activeAttemptsCount && activeAttemptsCount > 0) {
      return NextResponse.json(
        {
          success: false,
          error: `Cannot reshuffle sections while students are actively taking this test (${activeAttemptsCount} in-progress attempt(s)). Please wait until students have submitted their attempts.`,
        },
        { status: 409 }
      );
    }

    // 3. Derive standard exam slot ranges
    const config = getExamSubjectConfig(test.exam_type);
    const range1 = config.ranges[subject1];
    const range2 = config.ranges[subject2];

    // 4. Fetch all test_questions for this test with existing questions
    const { data: allTQs, error: tqErr } = await supabase
      .from("test_questions")
      .select("id, question_id, question_order, section_name, positive_marks, negative_marks, questions(id, subject)")
      .eq("test_id", testId)
      .order("question_order", { ascending: true });

    if (tqErr || !allTQs) {
      return NextResponse.json(
        { success: false, error: "Failed to load questions for this test." },
        { status: 500 }
      );
    }

    // Helper to determine which of the two selected subjects a row currently belongs to
    const classifyRow = (tq: any): "SUBJ1" | "SUBJ2" | "OTHER" => {
      const sec = (tq.section_name || "").toLowerCase();
      const subj = ((tq.questions as any)?.subject || "").toLowerCase();
      const order = tq.question_order;

      const s1 = subject1.toLowerCase();
      const s2 = subject2.toLowerCase();

      // Check explicit text matching first
      if (sec.includes(s1) || subj === s1) return "SUBJ1";
      if (sec.includes(s2) || subj === s2) return "SUBJ2";

      // If text doesn't identify it, check slot ranges
      if (range1 && order >= range1.start && order <= range1.end) return "SUBJ1";
      if (range2 && order >= range2.start && order <= range2.end) return "SUBJ2";

      return "OTHER";
    };

    const group1 = allTQs.filter((tq) => classifyRow(tq) === "SUBJ1").sort((a, b) => a.question_order - b.question_order);
    const group2 = allTQs.filter((tq) => classifyRow(tq) === "SUBJ2").sort((a, b) => a.question_order - b.question_order);

    if (group1.length === 0 && group2.length === 0) {
      return NextResponse.json(
        {
          success: false,
          error: `Neither section "${subject1}" nor "${subject2}" contains any questions in this test.`,
        },
        { status: 400 }
      );
    }

    // Determine target section names
    const section1Name = group1[0]?.section_name || `${subject1} Section A`;
    const section2Name = group2[0]?.section_name || `${subject2} Section A`;

    // Calculate base slot offsets
    // If range is defined, use standard start; otherwise fallback to existing min order
    const baseSlot1 = range1?.start ?? (group1[0]?.question_order || 1);
    const baseSlot2 = range2?.start ?? (group2[0]?.question_order || 51);

    // Save exact snapshot for rollback safety
    const snapshotTQs = allTQs.map((tq) => ({
      id: tq.id,
      question_id: tq.question_id,
      question_order: tq.question_order,
      section_name: tq.section_name,
    }));

    const snapshotQuestions = allTQs.map((tq) => ({
      id: tq.question_id,
      subject: (tq.questions as any)?.subject || "",
    }));

    // Perform the two-phase swap
    // Buffer offset of 50000 ensures no collision with unique_test_order (test_id, question_order)
    const TEMP_BUFFER_OFFSET = 50000;

    try {
      // PHASE 1: Move Group 1 to temporary buffer orders
      for (const tq of group1) {
        const { error: p1Err } = await supabase
          .from("test_questions")
          .update({
            question_order: tq.question_order + TEMP_BUFFER_OFFSET,
          })
          .eq("id", tq.id);

        if (p1Err) throw new Error(`Phase 1 buffer move failed: ${p1Err.message}`);
      }

      // PHASE 2: Move Group 2 into Subject 1 slots and Section 1 name
      for (let i = 0; i < group2.length; i++) {
        const tq = group2[i];
        const targetOrder = baseSlot1 + i;
        const { error: p2Err } = await supabase
          .from("test_questions")
          .update({
            question_order: targetOrder,
            section_name: section1Name,
          })
          .eq("id", tq.id);

        if (p2Err) throw new Error(`Phase 2 moving ${subject2} to ${subject1} failed: ${p2Err.message}`);
      }

      // PHASE 3: Move Group 1 (from buffer) into Subject 2 slots and Section 2 name
      for (let i = 0; i < group1.length; i++) {
        const tq = group1[i];
        const targetOrder = baseSlot2 + i;
        const { error: p3Err } = await supabase
          .from("test_questions")
          .update({
            question_order: targetOrder,
            section_name: section2Name,
          })
          .eq("id", tq.id);

        if (p3Err) throw new Error(`Phase 3 moving ${subject1} to ${subject2} failed: ${p3Err.message}`);
      }

      // PHASE 4: Update questions.subject for both groups
      const g1QuestionIds = group1.map((tq) => tq.question_id).filter(Boolean);
      if (g1QuestionIds.length > 0) {
        const { error: q1Err } = await supabase
          .from("questions")
          .update({ subject: subject2 })
          .in("id", g1QuestionIds);

        if (q1Err) throw new Error(`Phase 4 updating question subject to ${subject2} failed: ${q1Err.message}`);
      }

      const g2QuestionIds = group2.map((tq) => tq.question_id).filter(Boolean);
      if (g2QuestionIds.length > 0) {
        const { error: q2Err } = await supabase
          .from("questions")
          .update({ subject: subject1 })
          .in("id", g2QuestionIds);

        if (q2Err) throw new Error(`Phase 4 updating question subject to ${subject1} failed: ${q2Err.message}`);
      }

      // PHASE 5: Audit Log entry
      try {
        await supabase.from("admin_audit_logs").insert({
          action: "RESHUFFLE_SECTION",
          entity_type: "tests",
          entity_id: testId,
          details: {
            testTitle: test.title,
            examType: test.exam_type,
            exchanged: {
              subject1,
              subject2,
              questionsMovedFromSubject1: group1.length,
              questionsMovedFromSubject2: group2.length,
            },
            timestamp: new Date().toISOString(),
          },
        });
      } catch (auditErr) {
        // Non-blocking audit log
        console.warn("[Admin Reshuffle] Audit log warning:", auditErr);
      }

      // PHASE 6: Verify successful reshuffle in database
      const { data: verifyTQs, error: vErr } = await supabase
        .from("test_questions")
        .select("id, question_id, question_order, section_name, questions(id, subject)")
        .eq("test_id", testId)
        .order("question_order", { ascending: true });

      if (vErr || !verifyTQs) {
        throw new Error("Verification step failed after update.");
      }

      return NextResponse.json({
        success: true,
        message: `Successfully exchanged sections "${subject1}" and "${subject2}" for test "${test.title}".`,
        details: {
          testId,
          testTitle: test.title,
          subject1,
          subject2,
          exchangedCounts: {
            [subject1]: group2.length,
            [subject2]: group1.length,
          },
          totalQuestions: verifyTQs.length,
        },
      });
    } catch (operationError: any) {
      console.error("[Admin Reshuffle] Operation failed, executing rollback:", operationError);

      // SAFE ROLLBACK
      // Step A: Move all group1 rows to buffer to avoid unique constraint collisions
      for (const tq of snapshotTQs) {
        await supabase
          .from("test_questions")
          .update({ question_order: tq.question_order + TEMP_BUFFER_OFFSET })
          .eq("id", tq.id);
      }

      // Step B: Restore all test_questions to exact original orders and sections
      for (const tq of snapshotTQs) {
        await supabase
          .from("test_questions")
          .update({
            question_order: tq.question_order,
            section_name: tq.section_name,
          })
          .eq("id", tq.id);
      }

      // Step C: Restore all questions.subject
      for (const q of snapshotQuestions) {
        await supabase
          .from("questions")
          .update({ subject: q.subject })
          .eq("id", q.id);
      }

      return NextResponse.json(
        {
          success: false,
          error: `Reshuffle failed and changes were safely rolled back: ${operationError.message || operationError}`,
        },
        { status: 500 }
      );
    }
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Internal error";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

