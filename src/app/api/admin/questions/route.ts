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
  const search = searchParams.get("search")?.trim();
  const sort = searchParams.get("sort")?.trim() || "newest";
  const testId = searchParams.get("test_id")?.trim();
  const pageParam = searchParams.get("page");
  const pageSizeParam = searchParams.get("pageSize") || searchParams.get("limit");

  try {
    if (testId) {
      // Fetch questions attached to a specific test (paginated in 1000-row chunks if >1000)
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

    const questionSelect = `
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
    `;

    const applyQuestionFilters = (q: any) => {
      let filtered = q;
      if (subject && subject !== "all") {
        if (subject === "Biology") {
          filtered = filtered.in("subject", ["Biology", "Botany", "Zoology"]);
        } else {
          filtered = filtered.eq("subject", subject);
        }
      }
      if (chapter) {
        filtered = filtered.ilike("chapter", `%${chapter}%`);
      }
      if (questionType && questionType !== "all") {
        filtered = filtered.eq("question_type", questionType);
      }
      if (search) {
        const sanitized = search.replace(/[%_,()]/g, " ").trim();
        if (sanitized) {
          filtered = filtered.or(
            `question_text.ilike.%${sanitized}%,chapter.ilike.%${sanitized}%,subject.ilike.%${sanitized}%`
          );
        }
      }
      return filtered;
    };

    const applyStableSort = (q: any) => {
      if (sort === "oldest") {
        return q.order("created_at", { ascending: true }).order("id", { ascending: true });
      }
      if (sort === "subject") {
        return q
          .order("subject", { ascending: true })
          .order("chapter", { ascending: true })
          .order("id", { ascending: true });
      }
      // Deterministic newest-first ordering using unique id tiebreaker
      return q.order("created_at", { ascending: false }).order("id", { ascending: true });
    };

    // Always query authoritative unfiltered database total count
    const { count: totalBankCountRaw } = await supabase
      .from("questions")
      .select("id", { count: "exact", head: true });
    const totalBankCount = typeof totalBankCountRaw === "number" ? totalBankCountRaw : 0;

    // Server-side paginated mode when ?page= or ?pageSize= is provided
    if (pageParam !== null || pageSizeParam !== null) {
      const page = Math.max(1, parseInt(pageParam || "1", 10) || 1);
      const pageSize = Math.min(200, Math.max(1, parseInt(pageSizeParam || "50", 10) || 50));
      const from = (page - 1) * pageSize;
      const to = from + pageSize - 1;

      let paginatedQuery = supabase
        .from("questions")
        .select(questionSelect, { count: "exact" });
      paginatedQuery = applyQuestionFilters(paginatedQuery);
      paginatedQuery = applyStableSort(paginatedQuery).range(from, to);

      const { data: questions, count: filteredCount, error } = await paginatedQuery;

      if (error) {
        return NextResponse.json({ success: false, error: error.message }, { status: 500 });
      }

      const totalMatching = typeof filteredCount === "number" ? filteredCount : (questions || []).length;
      const totalPages = Math.max(1, Math.ceil(totalMatching / pageSize));

      return NextResponse.json({
        success: true,
        questions: questions || [],
        pagination: {
          page,
          pageSize,
          totalCount: totalMatching,
          totalBankCount,
          totalPages,
          hasNextPage: page < totalPages,
          hasPrevPage: page > 1,
        },
        totalCount: totalMatching,
        totalBankCount,
      });
    }

    // Complete chunked retrieval when full Question Bank list is requested (never stops at 1000 rows)
    const chunkSize = 1000;
    let from = 0;
    let hasMore = true;
    const allQuestions: any[] = [];
    const seenIds = new Set<string>();

    while (hasMore) {
      let chunkQuery = supabase.from("questions").select(questionSelect);
      chunkQuery = applyQuestionFilters(chunkQuery);
      chunkQuery = applyStableSort(chunkQuery).range(from, from + chunkSize - 1);

      const { data: chunk, error } = await chunkQuery;

      if (error) {
        return NextResponse.json({ success: false, error: error.message }, { status: 500 });
      }

      if (!chunk || chunk.length === 0) {
        hasMore = false;
      } else {
        for (const item of chunk) {
          if (item?.id && !seenIds.has(item.id)) {
            seenIds.add(item.id);
            allQuestions.push(item);
          }
        }
        if (chunk.length < chunkSize) {
          hasMore = false;
        } else {
          from += chunkSize;
        }
      }
    }

    return NextResponse.json({
      success: true,
      questions: allQuestions,
      totalCount: allQuestions.length,
      totalBankCount: totalBankCount || allQuestions.length,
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
