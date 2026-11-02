import { NextRequest, NextResponse } from "next/server";
import { ADMIN_COOKIE_NAME, verifyAdminSessionToken } from "@/lib/adminAuth";
import { getSupabaseServerClient } from "@/lib/supabaseServer";

export async function GET(request: NextRequest) {
  const token = request.cookies.get(ADMIN_COOKIE_NAME)?.value;
  if (!verifyAdminSessionToken(token)) {
    return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  }

  const supabase = getSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ success: false, error: "Database not configured" }, { status: 500 });
  }

  const { searchParams } = new URL(request.url);
  const testId = searchParams.get("test_id")?.trim();

  if (!testId) {
    return NextResponse.json({ success: false, error: "Missing test_id parameter" }, { status: 400 });
  }

  try {
    // 1. Fetch test details
    const { data: test, error: tErr } = await supabase
      .from("tests")
      .select(
        `
        id,
        folder_id,
        title,
        description,
        instructions,
        exam_type,
        duration_minutes,
        total_marks,
        default_positive_marks,
        default_negative_marks,
        status,
        is_published,
        created_at,
        updated_at,
        test_folders (
          id,
          name,
          exam_category
        )
      `
      )
      .eq("id", testId)
      .single();

    if (tErr || !test) {
      return NextResponse.json({ success: false, error: "Test record not found" }, { status: 404 });
    }

    // 2. Fetch all questions attached to this test in order
    const { data: testQuestions, error: tqErr } = await supabase
      .from("test_questions")
      .select(
        `
        id,
        question_order,
        section_name,
        positive_marks,
        negative_marks,
        questions (
          id,
          subject,
          chapter,
          question_type,
          question_text,
          question_image_url,
          correct_numerical_value,
          numerical_tolerance,
          detailed_solution_text,
          detailed_solution_image_url,
          difficulty_level,
          question_options (
            id,
            option_letter,
            option_text,
            option_image_url,
            is_correct,
            display_order
          )
        )
      `
      )
      .eq("test_id", testId)
      .order("question_order", { ascending: true });

    if (tqErr) {
      return NextResponse.json({ success: false, error: tqErr.message }, { status: 500 });
    }

    // Format questions array mapped by question_order
    const formattedQuestions = (testQuestions || []).map((tq) => {
      const q = tq.questions as any;
      const sortedOptions = (q?.question_options || [])
        .map((opt: any) => ({
          id: opt.id,
          letter: opt.option_letter,
          text: opt.option_text || "",
          imageUrl: opt.option_image_url || null,
          isCorrect: Boolean(opt.is_correct),
          displayOrder: opt.display_order ?? 0,
        }))
        .sort((a: any, b: any) => (a.letter || "").localeCompare(b.letter || ""));

      return {
        testQuestionId: tq.id,
        questionId: q?.id,
        questionOrder: tq.question_order,
        sectionName: tq.section_name || q?.subject || "",
        subject: q?.subject || "Physics",
        chapter: q?.chapter || "",
        questionType: q?.question_type || "MCQ_SINGLE",
        questionText: q?.question_text || "",
        questionImageUrl: q?.question_image_url || null,
        correctNumericalValue: q?.correct_numerical_value ?? null,
        numericalTolerance: q?.numerical_tolerance ?? 0,
        solutionText: q?.detailed_solution_text || "",
        solutionImageUrl: q?.detailed_solution_image_url || null,
        difficultyLevel: q?.difficulty_level || "medium",
        positiveMarks: tq.positive_marks ?? test.default_positive_marks,
        negativeMarks: tq.negative_marks ?? test.default_negative_marks,
        options: sortedOptions,
      };
    });

    return NextResponse.json({
      success: true,
      test,
      questions: formattedQuestions,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Internal error";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const token = request.cookies.get(ADMIN_COOKIE_NAME)?.value;
  if (!verifyAdminSessionToken(token)) {
    return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  }

  const supabase = getSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ success: false, error: "Database not configured" }, { status: 500 });
  }

  try {
    const body = await request.json();
    const testId = String(body.testId || "").trim();
    const questionOrder = parseInt(body.questionOrder, 10);
    const subject = String(body.subject || "Physics").trim();
    const chapter = String(body.chapter || "").trim() || "General";
    const sectionName = body.sectionName ? String(body.sectionName).trim() : subject;
    const rawType = String(body.questionType || "MCQ_SINGLE").toUpperCase();
    const questionType = rawType === "NUMERICAL" ? "NUMERICAL" : rawType === "MCQ_MULTIPLE" ? "MCQ_MULTIPLE" : "MCQ_SINGLE";
    const questionText = body.questionText ? String(body.questionText).trim() : null;
    const questionImageUrl = body.questionImageUrl ? String(body.questionImageUrl).trim() : null;
    const solutionText = body.solutionText ? String(body.solutionText).trim() : null;
    const solutionImageUrl = body.solutionImageUrl ? String(body.solutionImageUrl).trim() : null;
    const difficultyLevel = body.difficultyLevel || "medium";
    const positiveMarks = body.positiveMarks !== undefined ? parseFloat(body.positiveMarks) : null;
    const negativeMarks = body.negativeMarks !== undefined ? parseFloat(body.negativeMarks) : null;

    if (!testId || isNaN(questionOrder) || questionOrder < 1) {
      return NextResponse.json(
        { success: false, error: "Valid testId and questionOrder (>= 1) are required." },
        { status: 400 }
      );
    }

    if (!questionText && !questionImageUrl) {
      return NextResponse.json(
        { success: false, error: "Question must have either question text or a question diagram/image." },
        { status: 400 }
      );
    }

    let correctNumerical: number | null = null;
    let tolerance = 0;

    if (questionType === "NUMERICAL") {
      if (body.correctNumericalValue === undefined || body.correctNumericalValue === null || String(body.correctNumericalValue).trim() === "") {
        return NextResponse.json(
          { success: false, error: "Correct numerical answer value is required." },
          { status: 400 }
        );
      }
      correctNumerical = parseFloat(body.correctNumericalValue);
      if (isNaN(correctNumerical)) {
        return NextResponse.json(
          { success: false, error: "Invalid numerical answer value." },
          { status: 400 }
        );
      }
      tolerance = parseFloat(body.numericalTolerance) || 0;
    }

    // 1. Check if slot already exists in test_questions
    const { data: existingTQ } = await supabase
      .from("test_questions")
      .select("id, question_id")
      .eq("test_id", testId)
      .eq("question_order", questionOrder)
      .maybeSingle();

    let questionId: string;

    // Determine db-safe question_type (if DB check constraint rejects MCQ_MULTIPLE, use MCQ_SINGLE)
    let dbQuestionType = questionType;
    if (dbQuestionType === "MCQ_MULTIPLE") {
      // Check if DB accepts MCQ_MULTIPLE or requires MCQ_SINGLE
      // We will fallback if error occurs
    }

    if (existingTQ && existingTQ.question_id) {
      questionId = existingTQ.question_id;

      // Update question record
      let { error: uErr } = await supabase
        .from("questions")
        .update({
          subject,
          chapter,
          question_type: dbQuestionType,
          question_text: questionText,
          question_image_url: questionImageUrl,
          correct_numerical_value: correctNumerical,
          numerical_tolerance: tolerance,
          detailed_solution_text: solutionText,
          detailed_solution_image_url: solutionImageUrl,
          difficulty_level: difficultyLevel,
          is_active: true,
          updated_at: new Date().toISOString(),
        })
        .eq("id", questionId);

      if (uErr && dbQuestionType === "MCQ_MULTIPLE") {
        // Fallback to MCQ_SINGLE in DB constraint while preserving multiple is_correct options
        dbQuestionType = "MCQ_SINGLE";
        const fallbackRes = await supabase
          .from("questions")
          .update({
            subject,
            chapter,
            question_type: "MCQ_SINGLE",
            question_text: questionText,
            question_image_url: questionImageUrl,
            correct_numerical_value: correctNumerical,
            numerical_tolerance: tolerance,
            detailed_solution_text: solutionText,
            detailed_solution_image_url: solutionImageUrl,
            difficulty_level: difficultyLevel,
            is_active: true,
            updated_at: new Date().toISOString(),
          })
          .eq("id", questionId);
        uErr = fallbackRes.error;
      }

      if (uErr) {
        return NextResponse.json({ success: false, error: uErr.message }, { status: 400 });
      }

      // Update test_questions row
      await supabase
        .from("test_questions")
        .update({
          section_name: sectionName,
          positive_marks: positiveMarks,
          negative_marks: negativeMarks,
        })
        .eq("id", existingTQ.id);
    } else {
      // Insert new question
      let { data: newQ, error: iErr } = await supabase
        .from("questions")
        .insert({
          subject,
          chapter,
          question_type: dbQuestionType,
          question_text: questionText,
          question_image_url: questionImageUrl,
          correct_numerical_value: correctNumerical,
          numerical_tolerance: tolerance,
          detailed_solution_text: solutionText,
          detailed_solution_image_url: solutionImageUrl,
          difficulty_level: difficultyLevel,
          is_active: true,
        })
        .select()
        .single();

      if (iErr && dbQuestionType === "MCQ_MULTIPLE") {
        dbQuestionType = "MCQ_SINGLE";
        const fallbackRes = await supabase
          .from("questions")
          .insert({
            subject,
            chapter,
            question_type: "MCQ_SINGLE",
            question_text: questionText,
            question_image_url: questionImageUrl,
            correct_numerical_value: correctNumerical,
            numerical_tolerance: tolerance,
            detailed_solution_text: solutionText,
            detailed_solution_image_url: solutionImageUrl,
            difficulty_level: difficultyLevel,
            is_active: true,
          })
          .select()
          .single();
        newQ = fallbackRes.data;
        iErr = fallbackRes.error;
      }

      if (iErr || !newQ) {
        return NextResponse.json({ success: false, error: iErr?.message || "Failed to create question" }, { status: 400 });
      }

      questionId = newQ.id;

      // Link to test_questions
      const { error: tqErr } = await supabase.from("test_questions").insert({
        test_id: testId,
        question_id: questionId,
        question_order: questionOrder,
        section_name: sectionName,
        positive_marks: positiveMarks,
        negative_marks: negativeMarks,
      });

      if (tqErr) {
        return NextResponse.json({ success: false, error: tqErr.message }, { status: 400 });
      }
    }

    // 2. Handle options for MCQ
    if (questionType === "MCQ_SINGLE" || questionType === "MCQ_MULTIPLE") {
      // Clear previous options for this question
      await supabase.from("question_options").delete().eq("question_id", questionId);

      const rawOptions = Array.isArray(body.options) ? body.options : [];
      if (rawOptions.length > 0) {
        const optionsToInsert = rawOptions.map((opt: any, idx: number) => ({
          question_id: questionId,
          option_letter: opt.letter || String.fromCharCode(65 + idx),
          option_text: opt.text ? String(opt.text).trim() : null,
          option_image_url: opt.imageUrl ? String(opt.imageUrl).trim() : null,
          is_correct: Boolean(opt.isCorrect),
          display_order: idx,
        }));

        const { error: optErr } = await supabase.from("question_options").insert(optionsToInsert);
        if (optErr) {
          console.error("[Question Options Insert Error]:", optErr);
        }
      }
    }

    return NextResponse.json({
      success: true,
      message: `Question #${questionOrder} saved successfully.`,
      questionId,
      questionOrder,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to save question slot";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  const token = request.cookies.get(ADMIN_COOKIE_NAME)?.value;
  if (!verifyAdminSessionToken(token)) {
    return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  }

  const supabase = getSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ success: false, error: "Database not configured" }, { status: 500 });
  }

  const { searchParams } = new URL(request.url);
  const testId = searchParams.get("test_id")?.trim();
  const questionOrder = parseInt(searchParams.get("question_order") || "", 10);

  if (!testId || isNaN(questionOrder)) {
    return NextResponse.json({ success: false, error: "test_id and question_order are required" }, { status: 400 });
  }

  try {
    const { data: tq } = await supabase
      .from("test_questions")
      .select("id, question_id")
      .eq("test_id", testId)
      .eq("question_order", questionOrder)
      .maybeSingle();

    if (tq) {
      await supabase.from("test_questions").delete().eq("id", tq.id);
      if (tq.question_id) {
        await supabase.from("question_options").delete().eq("question_id", tq.question_id);
        await supabase.from("questions").delete().eq("id", tq.question_id);
      }
    }

    return NextResponse.json({
      success: true,
      message: `Question #${questionOrder} cleared successfully.`,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to clear question slot";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

