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
  const subject = searchParams.get("subject")?.trim();
  const chapter = searchParams.get("chapter")?.trim();
  const questionType = searchParams.get("question_type")?.trim();
  const testId = searchParams.get("test_id")?.trim();

  try {
    if (testId) {
      // Fetch questions attached to a specific test
      const { data: testQuestions, error } = await supabase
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

      if (error) {
        return NextResponse.json({ success: false, error: error.message }, { status: 500 });
      }

      return NextResponse.json({ success: true, questions: testQuestions || [] });
    }

    // General Question Bank query
    let query = supabase
      .from("questions")
      .select(
        `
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
        is_active,
        created_at,
        question_options (
          id,
          option_letter,
          option_text,
          option_image_url,
          is_correct,
          display_order
        )
      `
      )
      .order("created_at", { ascending: false });

    if (subject) query = query.eq("subject", subject);
    if (chapter) query = query.ilike("chapter", `%${chapter}%`);
    if (questionType) query = query.eq("question_type", questionType);

    const { data: questions, error } = await query;

    if (error) {
      return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true, questions: questions || [] });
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
    const subject = String(body.subject || "").trim();
    const chapter = String(body.chapter || "").trim();
    const questionType = String(body.questionType || "MCQ_SINGLE").toUpperCase();
    const questionText = body.questionText?.trim() || null;
    const questionImageUrl = body.questionImageUrl?.trim() || null;
    const solutionText = body.solutionText?.trim() || null;
    const solutionImageUrl = body.solutionImageUrl?.trim() || null;
    const difficultyLevel = body.difficultyLevel || "medium";
    const testId = body.testId || null;
    const sectionName = body.sectionName?.trim() || null;

    if (!subject || !chapter) {
      return NextResponse.json({ success: false, error: "Subject and Chapter are required" }, { status: 400 });
    }

    if (!questionText && !questionImageUrl) {
      return NextResponse.json(
        { success: false, error: "Question must have either text or an image." },
        { status: 400 }
      );
    }

    let correctNumerical: number | null = null;
    let tolerance: number = 0;

    if (questionType === "NUMERICAL") {
      if (body.correctNumericalValue === undefined || body.correctNumericalValue === null || body.correctNumericalValue === "") {
        return NextResponse.json({ success: false, error: "Correct numerical answer value is required." }, { status: 400 });
      }
      correctNumerical = parseFloat(body.correctNumericalValue);
      if (isNaN(correctNumerical)) {
        return NextResponse.json({ success: false, error: "Invalid numerical answer value." }, { status: 400 });
      }
      tolerance = parseFloat(body.numericalTolerance) || 0;
    }

    // 1. Insert question
    const { data: newQuestion, error: qError } = await supabase
      .from("questions")
      .insert({
        subject,
        chapter,
        question_type: questionType,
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

    if (qError) {
      return NextResponse.json({ success: false, error: qError.message }, { status: 400 });
    }

    // 2. If MCQ, insert options
    if (questionType === "MCQ_SINGLE" && Array.isArray(body.options)) {
      const optionsToInsert = body.options.map((opt: { letter: string; text?: string; imageUrl?: string; isCorrect?: boolean }, idx: number) => ({
        question_id: newQuestion.id,
        option_letter: opt.letter || String.fromCharCode(65 + idx),
        option_text: opt.text?.trim() || null,
        option_image_url: opt.imageUrl?.trim() || null,
        is_correct: Boolean(opt.isCorrect),
        display_order: idx,
      }));

      const { error: optError } = await supabase.from("question_options").insert(optionsToInsert);
      if (optError) {
        console.error("[Question Options Insert Error]:", optError);
      }
    }

    // 3. If testId provided, attach to test
    if (testId) {
      const { count: currentCount } = await supabase
        .from("test_questions")
        .select("*", { count: "exact", head: true })
        .eq("test_id", testId);

      const nextOrder = (currentCount || 0) + 1;

      await supabase.from("test_questions").insert({
        test_id: testId,
        question_id: newQuestion.id,
        question_order: nextOrder,
        section_name: sectionName,
      });
    }

    return NextResponse.json({
      success: true,
      question: newQuestion,
      message: "Question successfully added to Question Bank.",
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to create question";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

// DELETE: Remove question from test or archive in bank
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
  const testQuestionId = searchParams.get("test_question_id");

  if (testQuestionId) {
    const { error } = await supabase.from("test_questions").delete().eq("id", testQuestionId);
    if (error) {
      return NextResponse.json({ success: false, error: error.message }, { status: 400 });
    }
    return NextResponse.json({ success: true, message: "Question removed from test." });
  }

  return NextResponse.json({ success: false, error: "Missing parameter" }, { status: 400 });
}
