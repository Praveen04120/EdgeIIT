import { NextRequest, NextResponse } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";
import { ADMIN_COOKIE_NAME, verifyAdminSessionToken, isSuperAdmin } from "@/lib/adminAuth";
import { getSupabaseServerClient } from "@/lib/supabaseServer";
import { getAllCoursePricing, updateCoursePricing, normalizeCourseCode } from "@/lib/coursePricing";

export async function GET(request: NextRequest) {
  const token = request.cookies.get(ADMIN_COOKIE_NAME)?.value;
  if (!verifyAdminSessionToken(token)) {
    return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  }
  if (!isSuperAdmin(token)) {
    return NextResponse.json(
      { success: false, error: "Access denied: Test Manager role does not have permission for Course & Pricing Management." },
      { status: 403 }
    );
  }

  const supabase = getSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ success: false, error: "Database not configured" }, { status: 500 });
  }

  try {
    const { data: courses, error } = await supabase
      .from("courses")
      .select(
        `
        id,
        code,
        name,
        exam_category,
        description,
        is_active,
        created_at,
        batches (
          id,
          name,
          academic_year,
          is_active
        )
      `
      )
      .order("created_at", { ascending: true });

    if (error) {
      return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }

    const pricingMap = await getAllCoursePricing(supabase);

    const enrichedCourses = (courses || []).map((c) => {
      const p = pricingMap[normalizeCourseCode(c.code)] || {
        actualPrice: 750,
        discountedPrice: 750,
        hasDiscount: false,
        courseDiscount: 0,
        sellingPrice: 750,
      };
      return {
        ...c,
        actual_price: p.actualPrice,
        discounted_price: p.discountedPrice,
        has_discount: p.hasDiscount,
        course_discount: p.courseDiscount,
        selling_price: p.sellingPrice,
      };
    });

    return NextResponse.json({ success: true, courses: enrichedCourses });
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
  if (!isSuperAdmin(token)) {
    return NextResponse.json(
      { success: false, error: "Access denied: Test Manager role does not have permission for Course & Pricing Management." },
      { status: 403 }
    );
  }

  const supabase = getSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ success: false, error: "Database not configured" }, { status: 500 });
  }

  try {
    const body = await request.json();
    const code = String(body.code || "").trim().toUpperCase();
    const name = String(body.name || "").trim();
    const examCategory = String(body.examCategory || "JEE").toUpperCase();
    const description = String(body.description || "").trim();

    if (!code || !name) {
      return NextResponse.json({ success: false, error: "Course code and name are required" }, { status: 400 });
    }

    const { data: newCourse, error } = await supabase
      .from("courses")
      .insert({
        code,
        name,
        exam_category: examCategory,
        description: description || null,
        is_active: true,
      })
      .select()
      .single();

    if (error) {
      return NextResponse.json({ success: false, error: error.message }, { status: 400 });
    }

    await supabase.from("admin_audit_logs").insert({
      action: "CREATE_COURSE",
      entity_type: "courses",
      entity_id: newCourse.id,
      details: { code, name, exam_category: examCategory },
    });

    return NextResponse.json({ success: true, course: newCourse });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to create course";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  const token = request.cookies.get(ADMIN_COOKIE_NAME)?.value;
  if (!verifyAdminSessionToken(token)) {
    return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  }
  if (!isSuperAdmin(token)) {
    return NextResponse.json(
      { success: false, error: "Access denied: Test Manager role does not have permission for Course & Pricing Management." },
      { status: 403 }
    );
  }

  const supabase = getSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ success: false, error: "Database not configured" }, { status: 500 });
  }

  try {
    const body = await request.json();
    const id = body.id;
    if (!id) {
      return NextResponse.json({ success: false, error: "Course ID is required" }, { status: 400 });
    }

    const updates: Record<string, unknown> = { updated_at: new Date().toISOString() };
    if (body.name) updates.name = body.name.trim();
    if (body.description !== undefined) updates.description = body.description.trim();
    if (body.exam_category) updates.exam_category = body.exam_category;
    if (body.is_active !== undefined) updates.is_active = Boolean(body.is_active);

    // Handle course pricing updates
    let updatedPricing = null;
    if (body.actual_price !== undefined || body.discounted_price !== undefined) {
      const actualPrice = body.actual_price !== undefined ? Number(body.actual_price) : 750;
      const discountedPrice = body.discounted_price !== undefined ? (body.discounted_price === null ? null : Number(body.discounted_price)) : actualPrice;

      const pResult = await updateCoursePricing(id, actualPrice, discountedPrice, supabase);
      if (!pResult.success) {
        return NextResponse.json({ success: false, error: pResult.error }, { status: 400 });
      }
      updatedPricing = pResult.pricing;
      updates.actual_price = pResult.pricing?.actualPrice;
      updates.discounted_price = pResult.pricing?.discountedPrice;
    }

    const { data: updatedCourse, error } = await supabase
      .from("courses")
      .update(updates)
      .eq("id", id)
      .select()
      .single();

    if (error && !updatedPricing) {
      return NextResponse.json({ success: false, error: error.message }, { status: 400 });
    }

    // Trigger immediate ISR & data cache invalidation across all public pages displaying pricing
    try {
      revalidateTag("course-pricing");
      revalidatePath("/", "layout");
      revalidatePath("/");
      revalidatePath("/batches");
      revalidatePath("/batches/[batchId]", "page");
      revalidatePath("/courses/[courseId]", "page");
      for (const slug of ["jee-11", "jee-12", "jee-dropper", "neet-11", "neet-12", "neet-dropper"]) {
        revalidatePath(`/batches/${slug}`);
        revalidatePath(`/courses/${slug}`);
      }
      revalidatePath("/api/courses/pricing");
      revalidatePath("/jee-preparation");
      revalidatePath("/neet-preparation");
      revalidatePath("/iitian-mentorship");
      revalidatePath("/jee-test-series");
      revalidatePath("/neet-test-series");
      revalidatePath("/mind-maps-formula-sheets");
    } catch (revErr) {
      console.warn("[Course Pricing Cache Invalidation Warning]:", revErr);
    }

    const finalCourse = {
      ...(updatedCourse || { id }),
      actual_price: updatedPricing?.actualPrice ?? updatedCourse?.actual_price ?? 750,
      discounted_price: updatedPricing?.discountedPrice ?? updatedCourse?.discounted_price ?? 750,
      has_discount: updatedPricing?.hasDiscount ?? (updatedCourse?.discounted_price < updatedCourse?.actual_price),
      selling_price: updatedPricing?.sellingPrice ?? updatedCourse?.discounted_price ?? 750,
    };

    const latestPricingMap = await getAllCoursePricing(supabase);

    return NextResponse.json({ success: true, course: finalCourse, pricing: latestPricingMap });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to update course";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
