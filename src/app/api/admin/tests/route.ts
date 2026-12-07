import { NextRequest, NextResponse } from "next/server";
import { ADMIN_COOKIE_NAME, verifyAdminSessionToken } from "@/lib/adminAuth";
import { getSupabaseServerClient } from "@/lib/supabaseServer";
import { getAllTestFolderMemberships } from "@/lib/testFolders";
import { computeAuthoritativeTiming } from "@/lib/examTimer";
import {
  getAitsPaperByTestId,
  loadAitsRegistry,
  publishSingleAitsPaper,
  unpublishSingleAitsPaper,
} from "@/lib/aits";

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
  const folderId = searchParams.get("folder_id")?.trim();
  const examType = searchParams.get("exam_type")?.trim();
  const status = searchParams.get("status")?.trim();

  try {
    let query = supabase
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
        test_folders (
          id,
          name,
          exam_category
        ),
        test_questions (
          id
        ),
        test_assignments (
          id
        )
      `
      )
      .order("created_at", { ascending: false });

    if (folderId) query = query.eq("folder_id", folderId);
    if (examType) query = query.eq("exam_type", examType);
    if (status) query = query.eq("status", status);

    const { data: rawTests, error } = await query;

    if (error) {
      return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }

    // Keep Regular Tests view strictly isolated from AITS series tests
    const { aitsTestIdSet } = await loadAitsRegistry(supabase);
    const tests = (rawTests || []).filter((t) => !aitsTestIdSet.has(t.id));

    const testIds = (tests || []).map((t) => t.id);
    const attemptsCountMap = new Map<string, number>();
    if (testIds.length > 0) {
      const { data: attCounts } = await supabase
        .from("exam_attempts")
        .select("test_id")
        .in("test_id", testIds);
      (attCounts || []).forEach((row: { test_id: string }) => {
        attemptsCountMap.set(row.test_id, (attemptsCountMap.get(row.test_id) || 0) + 1);
      });
    }

    const folderMembershipsMap = await getAllTestFolderMemberships(supabase);
    const { data: allFolders } = await supabase.from("test_folders").select("id, name, exam_category");
    const folderLookup = new Map<string, { id: string; name: string; exam_category?: string }>();
    (allFolders || []).forEach((f) => folderLookup.set(f.id, f));

    const formatted = (tests || []).map((t: any) => {
      const testFolderIds = folderMembershipsMap.get(t.id) || (t.folder_id ? [t.folder_id] : []);
      const assignedFolders = testFolderIds
        .map((fId) => folderLookup.get(fId))
        .filter(Boolean) as Array<{ id: string; name: string; exam_category?: string }>;

      return {
        ...t,
        question_count: t.test_questions?.length || 0,
        assignment_count: t.test_assignments?.length || 0,
        attempt_count: attemptsCountMap.get(t.id) || 0,
        folder_ids: testFolderIds,
        folders: assignedFolders,
        test_folders:
          t.test_folders ||
          (assignedFolders.length > 0
            ? { id: assignedFolders[0].id, name: assignedFolders[0].name, exam_category: assignedFolders[0].exam_category }
            : null),
      };
    });

    return NextResponse.json({ success: true, tests: formatted });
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
    const title = String(body.title || "").trim();
    const folderId = body.folderId || null;
    const examType = String(body.examType || "JEE").toUpperCase();
    const durationMinutes = parseInt(body.durationMinutes, 10) || 180;
    const totalMarks = parseInt(body.totalMarks, 10) || 300;
    const positiveMarks = parseFloat(body.positiveMarks) || 4.0;
    const negativeMarks = parseFloat(body.negativeMarks) || 1.0;
    const description = String(body.description || "").trim();
    const instructions = String(body.instructions || "").trim();

    if (!title) {
      return NextResponse.json({ success: false, error: "Test title is required" }, { status: 400 });
    }

    const { data: newTest, error } = await supabase
      .from("tests")
      .insert({
        folder_id: folderId,
        title,
        exam_type: examType,
        duration_minutes: durationMinutes,
        total_marks: totalMarks,
        default_positive_marks: positiveMarks,
        default_negative_marks: negativeMarks,
        description: description || null,
        instructions: instructions || null,
        status: "draft",
        is_published: false,
      })
      .select()
      .single();

    if (error) {
      return NextResponse.json({ success: false, error: error.message }, { status: 400 });
    }

    await supabase.from("admin_audit_logs").insert({
      action: "CREATE_TEST",
      entity_type: "tests",
      entity_id: newTest.id,
      details: { title, exam_type: examType, duration_minutes: durationMinutes },
    });

    return NextResponse.json({ success: true, test: newTest });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to create test";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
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
    const id = body.id;
    if (!id) {
      return NextResponse.json({ success: false, error: "Test ID required" }, { status: 400 });
    }

    const updates: Record<string, unknown> = { updated_at: new Date().toISOString() };

    // If publishing, perform strict validation:
    if (body.status === "published") {
      // 1. Must have at least 1 question
      const { data: testQuestions, error: tqError } = await supabase
        .from("test_questions")
        .select(
          `
          id,
          question_order,
          questions (
            id,
            question_type,
            question_text,
            question_image_url,
            correct_numerical_value,
            question_options (
              id,
              is_correct
            )
          )
        `
        )
        .eq("test_id", id);

      if (tqError || !testQuestions || testQuestions.length === 0) {
        return NextResponse.json(
          {
            success: false,
            error: "Cannot publish test: This test has no questions. Please add questions before publishing.",
          },
          { status: 400 }
        );
      }

      // 2. Validate every question has valid content and correct answer
      for (const tq of testQuestions) {
        const q = tq.questions as unknown as {
          id: string;
          question_type: string;
          question_text?: string;
          question_image_url?: string;
          correct_numerical_value?: number | null;
          question_options?: Array<{ is_correct: boolean }>;
        } | null;

        if (!q) {
          return NextResponse.json(
            { success: false, error: `Question #${tq.question_order} reference is missing.` },
            { status: 400 }
          );
        }

        if (!q.question_text && !q.question_image_url) {
          return NextResponse.json(
            { success: false, error: `Question #${tq.question_order} has neither text nor an image.` },
            { status: 400 }
          );
        }

        if (q.question_type === "MCQ_SINGLE") {
          const hasCorrect = q.question_options?.some((opt) => opt.is_correct);
          if (!hasCorrect) {
            return NextResponse.json(
              {
                success: false,
                error: `Question #${tq.question_order} (MCQ) does not have a designated correct option.`,
              },
              { status: 400 }
            );
          }
        } else if (q.question_type === "NUMERICAL") {
          if (q.correct_numerical_value === null || q.correct_numerical_value === undefined) {
            return NextResponse.json(
              {
                success: false,
                error: `Question #${tq.question_order} (Numerical) has no correct answer value specified.`,
              },
              { status: 400 }
            );
          }
        }
      }

      updates.status = "published";
      updates.is_published = true;
    } else if (body.status) {
      updates.status = body.status;
      if (body.status === "draft" || body.status === "archived") {
        updates.is_published = false;
      }
    }

    if (body.title !== undefined) {
      const trimmedTitle = String(body.title).trim();
      if (!trimmedTitle) {
        return NextResponse.json({ success: false, error: "Test title cannot be empty." }, { status: 400 });
      }
      updates.title = trimmedTitle;
    }
    if (body.exam_type) updates.exam_type = body.exam_type;
    const rawDuration = body.duration_minutes !== undefined ? body.duration_minutes : body.durationMinutes;
    let durationUpdatedTo: number | null = null;
    if (rawDuration !== undefined) {
      const parsedDuration = parseInt(String(rawDuration), 10);
      if (isNaN(parsedDuration) || parsedDuration < 1 || parsedDuration > 720) {
        return NextResponse.json(
          { success: false, error: "Duration must be between 1 and 720 minutes." },
          { status: 400 }
        );
      }
      updates.duration_minutes = parsedDuration;
      durationUpdatedTo = parsedDuration;
    }
    if (body.total_marks !== undefined) updates.total_marks = parseInt(body.total_marks, 10);
    if (body.default_positive_marks !== undefined) updates.default_positive_marks = parseFloat(body.default_positive_marks);
    if (body.default_negative_marks !== undefined) updates.default_negative_marks = parseFloat(body.default_negative_marks);
    if (body.folder_id !== undefined) updates.folder_id = body.folder_id;
    if (body.description !== undefined) updates.description = body.description.trim();
    if (body.instructions !== undefined) updates.instructions = body.instructions.trim();

    const { data: updatedTest, error: updateError } = await supabase
      .from("tests")
      .update(updates)
      .eq("id", id)
      .select()
      .single();

    if (updateError) {
      return NextResponse.json({ success: false, error: updateError.message }, { status: 400 });
    }

    // Keep AITS paper schedule metadata synchronized if published/unpublished via QuestionPaperEditor
    const aitsPaper = await getAitsPaperByTestId(id, supabase);
    if (aitsPaper) {
      if (body.status === "published") {
        await publishSingleAitsPaper(id, { preserveExistingDate: true }, supabase);
      } else if (body.status === "draft") {
        await unpublishSingleAitsPaper(id, supabase);
      }
    }

    // Live synchronisation: update active (in_progress) attempts preserving original started_at & elapsed time
    let updatedActiveAttemptsCount = 0;
    if (durationUpdatedTo !== null) {
      const { data: inProgressAttempts } = await supabase
        .from("exam_attempts")
        .select("id, started_at, marking_snapshot")
        .eq("test_id", id)
        .eq("status", "in_progress");

      if (inProgressAttempts && inProgressAttempts.length > 0) {
        const nowIso = new Date().toISOString();
        for (const att of inProgressAttempts) {
          const timing = computeAuthoritativeTiming({
            startedAt: att.started_at,
            durationMinutes: durationUpdatedTo,
          });
          const prevSnapshot = (att.marking_snapshot as Record<string, any>) || {};
          await supabase
            .from("exam_attempts")
            .update({
              deadline_at: timing.deadlineAt,
              updated_at: nowIso,
              marking_snapshot: {
                ...prevSnapshot,
                durationMinutes: durationUpdatedTo,
                durationUpdatedAt: nowIso,
              },
            })
            .eq("id", att.id)
            .eq("status", "in_progress");
          updatedActiveAttemptsCount += 1;
        }
      }

      await supabase.from("admin_audit_logs").insert({
        action: "UPDATE_TEST_DURATION",
        entity_type: "tests",
        entity_id: id,
        details: {
          test_id: id,
          duration_minutes: durationUpdatedTo,
          updated_active_attempts: updatedActiveAttemptsCount,
          updated_at: new Date().toISOString(),
        },
      });
    }

    return NextResponse.json({
      success: true,
      test: updatedTest,
      updatedActiveAttemptsCount,
      message: "Test updated successfully.",
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to update test";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

// DELETE: Permanent delete test (or safe archival if genuine student attempts exist)
export async function DELETE(request: NextRequest) {
  const token = request.cookies.get(ADMIN_COOKIE_NAME)?.value;
  if (!verifyAdminSessionToken(token)) {
    return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  }

  const supabase = getSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ success: false, error: "Database not configured" }, { status: 500 });
  }

  try {
    const id = request.nextUrl.searchParams.get("id");
    if (!id) {
      return NextResponse.json({ success: false, error: "Missing test ID." }, { status: 400 });
    }

    const { data: test, error: fetchErr } = await supabase
      .from("tests")
      .select("id, title, status, is_published, folder_id")
      .eq("id", id)
      .maybeSingle();

    if (fetchErr || !test) {
      return NextResponse.json({ success: false, error: "Test not found or already deleted." }, { status: 404 });
    }

    // Check student attempts
    const { count: attemptsCount } = await supabase
      .from("exam_attempts")
      .select("id", { count: "exact", head: true })
      .eq("test_id", id);

    if (attemptsCount && attemptsCount > 0) {
      // Historical attempts exist: preserve student records, unpublish and archive
      await supabase
        .from("tests")
        .update({ status: "archived", is_published: false, updated_at: new Date().toISOString() })
        .eq("id", id);

      // Remove access assignments
      await supabase.from("test_assignments").delete().eq("test_id", id);

      await supabase.from("admin_audit_logs").insert({
        action: "ARCHIVE_TEST_SAFE_DELETION",
        entity_type: "tests",
        entity_id: id,
        details: {
          title: test.title,
          attempts_count: attemptsCount,
          note: "Test unassigned and archived to preserve authentic student examination results.",
          timestamp: new Date().toISOString(),
        },
      });

      return NextResponse.json({
        success: true,
        archivedInstead: true,
        message: `Test "${test.title}" has ${attemptsCount} student attempt(s). To preserve evaluation history, it has been unassigned and permanently archived.`,
      });
    }

    // No attempts: permanently delete mapping and test row
    await supabase.from("test_questions").delete().eq("test_id", id);
    await supabase.from("test_assignments").delete().eq("test_id", id);
    const { error: delErr } = await supabase.from("tests").delete().eq("id", id);

    if (delErr) {
      return NextResponse.json({ success: false, error: delErr.message }, { status: 500 });
    }

    await supabase.from("admin_audit_logs").insert({
      action: "DELETE_TEST",
      entity_type: "tests",
      entity_id: id,
      details: {
        title: test.title,
        folder_id: test.folder_id,
        timestamp: new Date().toISOString(),
      },
    });

    return NextResponse.json({
      success: true,
      archivedInstead: false,
      message: `Test "${test.title}" has been permanently deleted.`,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to delete test";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
