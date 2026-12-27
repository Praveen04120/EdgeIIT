import assert from "assert";
import fs from "fs";
import path from "path";

const envLocalPath = path.resolve(process.cwd(), ".env.local");
if (fs.existsSync(envLocalPath)) {
  for (const line of fs.readFileSync(envLocalPath, "utf8").split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq > 0) {
      const k = trimmed.slice(0, eq).trim();
      const v = trimmed.slice(eq + 1).trim().replace(/^["']|["']$/g, "");
      if (!process.env[k]) process.env[k] = v;
    }
  }
}

import { NextRequest } from "next/server";
import { getSupabaseServerClient } from "../lib/supabaseServer";
import { ADMIN_COOKIE_NAME, createAdminSessionToken } from "../lib/adminAuth";
import { getRoleSessionVersion } from "../lib/securityCredentials";
import {
  MENTOR_COOKIE_NAME,
  createMentorSessionToken,
  generateSecureMentorPassword,
  generateUniqueMentorCode,
  getAuthenticatedMentor,
  hashMentorPassword,
} from "../lib/mentorAuth";
import {
  STUDENT_COOKIE_NAME,
  getAuthenticatedStudent,
  hashStudentPassword,
} from "../lib/studentAuth";
import {
  assignMentorToStudent,
  createMentor,
  deleteMentorPermanently,
  getAllMentors,
} from "../lib/mentors";
import {
  createCounsellingBooking,
  fetchAllCounsellingBookings,
} from "../lib/counsellingSchedule";
import { GET as adminOpenMentorGet } from "../app/api/admin/mentors/open-portal/route";
import { GET as mentorOpenStudentGet } from "../app/api/mentor/students/[studentId]/open-portal/route";
import {
  GET as mentorBookingsGet,
  PATCH as mentorBookingsPatch,
} from "../app/api/mentor/bookings/route";

async function run() {
  console.log("==============================================================");
  console.log("  Mentor Redirection & Booking Workflow Verification Suite    ");
  console.log("==============================================================");

  const supabase = getSupabaseServerClient();
  assert.ok(supabase, "Supabase must be configured");

  const startIso = new Date().toISOString();
  const beforeAuditCount = (await supabase.from("admin_audit_logs").select("id", { head: true, count: "exact" })).count;

  const [saVer, tmVer] = await Promise.all([
    getRoleSessionVersion(supabase, "super_admin", true),
    getRoleSessionVersion(supabase, "test_manager", true),
  ]);
  const adminToken = createAdminSessionToken("super_admin", saVer);
  const tmToken = createAdminSessionToken("test_manager", tmVer);

  let tempStuId: string | null = null;
  let tempEnrId: string | null = null;
  let tempMentorAId: string | null = null;
  let tempMentorBId: string | null = null;
  let tempBookingId: string | null = null;

  try {
    // --- TEST 1: Admin Portal -> Mentor Portal (GET redirect, zero shadow corruption!) ---
    const unauthAdminOpen = await adminOpenMentorGet(
      new NextRequest("http://localhost:3000/api/admin/mentors/open-portal?mentorId=mentor_praveen")
    );
    assert.strictEqual(unauthAdminOpen.status, 401);

    const tmAdminOpen = await adminOpenMentorGet(
      new NextRequest("http://localhost:3000/api/admin/mentors/open-portal?mentorId=mentor_praveen", {
        headers: { cookie: `${ADMIN_COOKIE_NAME}=${tmToken}` },
      })
    );
    assert.strictEqual(tmAdminOpen.status, 403);

    const csrfAdminOpen = await adminOpenMentorGet(
      new NextRequest("http://localhost:3000/api/admin/mentors/open-portal?mentorId=mentor_praveen", {
        headers: { cookie: `${ADMIN_COOKIE_NAME}=${adminToken}`, "sec-fetch-site": "cross-site" },
      })
    );
    assert.strictEqual(csrfAdminOpen.status, 403);

    // Open Praveen
    const openPraveen = await adminOpenMentorGet(
      new NextRequest("http://localhost:3000/api/admin/mentors/open-portal?mentorId=mentor_praveen", {
        headers: { cookie: `${ADMIN_COOKIE_NAME}=${adminToken}` },
      })
    );
    assert.strictEqual(openPraveen.status, 302, "Admin Open Portal must return 302 redirect");
    assert(openPraveen.headers.get("location")?.endsWith("/AB/BC/CD/mentor"), "Must redirect to /AB/BC/CD/mentor");
    const praveenCookie = openPraveen.cookies.get(MENTOR_COOKIE_NAME)?.value;
    assert(praveenCookie, "Must set HttpOnly mentor session cookie");
    const resolvedPraveen = await getAuthenticatedMentor(praveenCookie);
    assert.strictEqual(resolvedPraveen?.id, "mentor_praveen");
    assert.strictEqual(resolvedPraveen?.name, "Praveen", "Mentor name must stay 'Praveen' (never shadowed to 'Mentor'!)");

    // Open Shankar
    const openShankar = await adminOpenMentorGet(
      new NextRequest("http://localhost:3000/api/admin/mentors/open-portal?mentorId=mentor_shankar", {
        headers: { cookie: `${ADMIN_COOKIE_NAME}=${adminToken}` },
      })
    );
    assert.strictEqual(openShankar.status, 302);
    const shankarCookie = openShankar.cookies.get(MENTOR_COOKIE_NAME)?.value;
    assert(shankarCookie);
    const resolvedShankar = await getAuthenticatedMentor(shankarCookie);
    assert.strictEqual(resolvedShankar?.id, "mentor_shankar");
    assert.strictEqual(resolvedShankar?.name, "Shankar", "Mentor name must stay 'Shankar'!");

    // Re-read getAllMentors() after both opens -> verify zero corruption!
    const afterOpenMentors = await getAllMentors(supabase);
    const pCheck = afterOpenMentors.find((m) => m.id === "mentor_praveen");
    const sCheck = afterOpenMentors.find((m) => m.id === "mentor_shankar");
    assert.strictEqual(pCheck?.name, "Praveen");
    assert.strictEqual(pCheck?.email, "praveen@edgeiit.in");
    assert(Boolean(pCheck?.password_hash), "Praveen password_hash must stay intact!");
    assert.strictEqual(sCheck?.name, "Shankar");
    assert.strictEqual(sCheck?.email, "shankar@edgeiit.in");
    assert(Boolean(sCheck?.password_hash), "Shankar password_hash must stay intact!");
    console.log("[PASS] Test 1: Admin -> Mentor Portal (Praveen & Shankar) 302 redirect & zero record shadowing verified");

    // --- TEST 2: Mentor Portal -> Assigned Student Portal (real /student portal redirect!) ---
    // Assigned to Praveen: Aditya Singh (3804d2fa-c23e-47f2-9dca-a915f0a1d857)
    // Assigned to Shankar: Vimal joshua P (805d55f0-5158-4b9d-a724-8757f81fe765)
    const adityaId = "3804d2fa-c23e-47f2-9dca-a915f0a1d857";
    const vimalId = "805d55f0-5158-4b9d-a724-8757f81fe765";

    const unauthStuOpen = await mentorOpenStudentGet(
      new NextRequest(`http://localhost:3000/api/mentor/students/${adityaId}/open-portal`),
      { params: Promise.resolve({ studentId: adityaId }) }
    );
    assert.strictEqual(unauthStuOpen.status, 401);

    const openAssigned = await mentorOpenStudentGet(
      new NextRequest(`http://localhost:3000/api/mentor/students/${adityaId}/open-portal`, {
        headers: { cookie: `${MENTOR_COOKIE_NAME}=${praveenCookie}` },
      }),
      { params: Promise.resolve({ studentId: adityaId }) }
    );
    assert.strictEqual(openAssigned.status, 302, "Assigned student open-portal must return 302");
    assert(openAssigned.headers.get("location")?.endsWith("/student"), "Must redirect to /student");
    const stuCookie = openAssigned.cookies.get(STUDENT_COOKIE_NAME)?.value;
    assert(stuCookie, "Must set student session cookie");
    const resolvedStu = await getAuthenticatedStudent(stuCookie);
    assert.strictEqual(resolvedStu?.id, adityaId);
    assert.strictEqual(resolvedStu?.isImpersonated, true);
    assert.strictEqual(resolvedStu?.supportMode, "mentor", "Session must carry supportMode='mentor' so Exit returns to Mentor Portal");

    // Cross-mentor attempt: Praveen tries to open Shankar's assigned student Vimal -> MUST BE 403!
    const openUnassigned = await mentorOpenStudentGet(
      new NextRequest(`http://localhost:3000/api/mentor/students/${vimalId}/open-portal`, {
        headers: { cookie: `${MENTOR_COOKIE_NAME}=${praveenCookie}` },
      }),
      { params: Promise.resolve({ studentId: vimalId }) }
    );
    assert.strictEqual(openUnassigned.status, 403, "Mentor MUST be denied (403) when opening an unassigned student's portal");
    assert(!openUnassigned.cookies.get(STUDENT_COOKIE_NAME)?.value, "Denied request must NOT set student cookie");

    // Cross-site attempt blocked
    const csrfStuOpen = await mentorOpenStudentGet(
      new NextRequest(`http://localhost:3000/api/mentor/students/${adityaId}/open-portal`, {
        headers: { cookie: `${MENTOR_COOKIE_NAME}=${praveenCookie}`, "sec-fetch-site": "cross-site" },
      }),
      { params: Promise.resolve({ studentId: adityaId }) }
    );
    assert.strictEqual(csrfStuOpen.status, 403);
    console.log("[PASS] Test 2: Mentor -> Assigned Student Portal (/student, supportMode='mentor') & 403 cross-mentor denial verified");

    // --- TEST 3 & 4: Existing Genuine Bookings + Isolated Create & Session Completion Sync ---
    const praveenBookingsRes = await mentorBookingsGet(
      new NextRequest("http://localhost:3000/api/mentor/bookings", {
        headers: { cookie: `${MENTOR_COOKIE_NAME}=${praveenCookie}` },
      })
    );
    assert.strictEqual(praveenBookingsRes.status, 200);
    const praveenBookings = (await praveenBookingsRes.json()).bookings || [];
    const shankarBookingsRes = await mentorBookingsGet(
      new NextRequest("http://localhost:3000/api/mentor/bookings", {
        headers: { cookie: `${MENTOR_COOKIE_NAME}=${shankarCookie}` },
      })
    );
    const shankarBookings = (await shankarBookingsRes.json()).bookings || [];
    assert(praveenBookings.length > 0 && shankarBookings.length > 0, "Existing genuine bookings must appear for their assigned mentors");
    console.log(`  (Verified live genuine bookings: Praveen=${praveenBookings.length}, Shankar=${shankarBookings.length})`);

    // Isolated temp student + 2 mentors + booking completion sync test
    const { data: sampleBatch } = await supabase.from("batches").select("id, name").limit(1).single();
    assert.ok(sampleBatch);
    const tag = `TEMP_MRB_${Date.now()}`;

    const { data: tStu } = await supabase
      .from("students")
      .insert({
        student_id: `EDGE-9771-${String(Date.now()).slice(-4)}`,
        full_name: tag,
        email: `mrb_${Date.now()}@edgeiit.invalid`,
        phone: `96666${String(Date.now()).slice(-5)}`,
        target_exam: "JEE",
        target_year: 2027,
        is_active: true,
        password_hash: hashStudentPassword(`Pw!${Date.now()}`),
      })
      .select("id, student_id, full_name, phone, email")
      .single();
    assert.ok(tStu);
    tempStuId = tStu.id;

    const { data: tEnr } = await supabase
      .from("student_enrollments")
      .insert({ student_id: tempStuId, batch_id: sampleBatch.id, status: "active", payment_status: "verified" })
      .select("id")
      .single();
    tempEnrId = tEnr?.id || null;

    const mList = await getAllMentors(supabase);
    const mA = await createMentor(supabase, {
      name: `${tag}_MA`,
      college: "IIT Kanpur",
      phone: `95555${String(Date.now()).slice(-5)}`,
      email: `mrb_a_${Date.now()}@edgeiit.invalid`,
      mentor_code: generateUniqueMentorCode(mList),
      password_hash: hashMentorPassword(generateSecureMentorPassword(12)),
    });
    assert(mA.success && mA.mentor);
    tempMentorAId = mA.mentor.id;
    const mB = await createMentor(supabase, {
      name: `${tag}_MB`,
      college: "IIT Madras",
      phone: `94444${String(Date.now()).slice(-5)}`,
      email: `mrb_b_${Date.now()}@edgeiit.invalid`,
      mentor_code: generateUniqueMentorCode([...mList, mA.mentor]),
      password_hash: hashMentorPassword(generateSecureMentorPassword(12)),
    });
    assert(mB.success && mB.mentor);
    tempMentorBId = mB.mentor.id;

    await assignMentorToStudent(supabase, tempStuId!, tempMentorAId!);

    const bRes = await createCounsellingBooking(supabase, {
      student_id: tempStuId!,
      student_code: tStu.student_id,
      student_name: tStu.full_name,
      student_phone: tStu.phone,
      student_email: tStu.email,
      batch_id: sampleBatch.id,
      batch_name: sampleBatch.name,
      booking_date: "2027-01-31",
      slot_time: "10:00 AM – 10:30 AM",
      slot_index: 0,
      motto: "Temp booking completion sync test",
    });
    assert(bRes.success && bRes.booking);
    tempBookingId = bRes.booking.id;

    const tokenA = createMentorSessionToken({
      mentorId: tempMentorAId!,
      mentorCode: mA.mentor.mentor_code!,
      name: mA.mentor.name,
      sessionVersion: 1,
      gateVersion: 1,
    });
    const tokenB = createMentorSessionToken({
      mentorId: tempMentorBId!,
      mentorCode: mB.mentor.mentor_code!,
      name: mB.mentor.name,
      sessionVersion: 1,
      gateVersion: 1,
    });

    // Mentor B CANNOT complete Mentor A's booking -> 403!
    const crossComplete = await mentorBookingsPatch(
      new NextRequest("http://localhost:3000/api/mentor/bookings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json", cookie: `${MENTOR_COOKIE_NAME}=${tokenB}` },
        body: JSON.stringify({ bookingId: tempBookingId, status: "completed" }),
      })
    );
    assert.strictEqual(crossComplete.status, 403);

    // Mentor A completes booking with notes -> 200!
    const okComplete = await mentorBookingsPatch(
      new NextRequest("http://localhost:3000/api/mentor/bookings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json", cookie: `${MENTOR_COOKIE_NAME}=${tokenA}` },
        body: JSON.stringify({
          bookingId: tempBookingId,
          status: "completed",
          sessionNotes: "Completed roadmap check.",
        }),
      })
    );
    assert.strictEqual(okComplete.status, 200);

    // Duplicate completion rejected -> 409!
    const dupComplete = await mentorBookingsPatch(
      new NextRequest("http://localhost:3000/api/mentor/bookings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json", cookie: `${MENTOR_COOKIE_NAME}=${tokenA}` },
        body: JSON.stringify({ bookingId: tempBookingId, status: "completed" }),
      })
    );
    assert.strictEqual(dupComplete.status, 409);

    // Admin Portal & Student Portal source-of-truth check
    const allBookings = await fetchAllCounsellingBookings(supabase);
    const synced = allBookings.find((b) => b.id === tempBookingId);
    assert.strictEqual(synced?.status, "completed");
    assert.strictEqual(synced?.admin_notes, "Completed roadmap check.");
    assert.strictEqual(allBookings.filter((b) => b.id === tempBookingId).length, 1, "No duplicate booking records");
    console.log("[PASS] Test 3 & 4: Booking sync, session completion, 403 cross-mentor guard & 409 duplicate guard verified");

    // Static navbar exit verification
    const navbarSrc = fs.readFileSync(path.join(process.cwd(), "src/components/student/StudentNavbar.tsx"), "utf8");
    assert(navbarSrc.includes('Exit & Return to Mentor Portal'));
    assert(navbarSrc.includes('isMentorView ? "/AB/BC/CD/mentor" : "/AB/BC/CD/admin/students"'));
  } finally {
    if (tempBookingId) {
      await supabase.from("admin_audit_logs").delete().eq("entity_type", "counselling_bookings").eq("entity_id", tempBookingId);
      await supabase.from("admin_audit_logs").delete().eq("entity_type", "counselling_booking_audit").eq("entity_id", tempBookingId);
    }
    if (tempStuId) {
      await supabase.from("admin_audit_logs").delete().eq("entity_type", "student_mentor_assignments").eq("entity_id", tempStuId);
    }
    for (const mid of [tempMentorAId, tempMentorBId]) {
      if (mid) {
        await deleteMentorPermanently(supabase, mid);
        await supabase.from("admin_audit_logs").delete().in("entity_type", ["mentors", "deleted_mentors"]).eq("entity_id", mid);
      }
    }
    // Remove only the mentor_portal_audit rows generated during THIS test run
    await supabase.from("admin_audit_logs").delete().eq("entity_type", "mentor_portal_audit").gte("created_at", startIso);
    if (tempEnrId) await supabase.from("student_enrollments").delete().eq("id", tempEnrId);
    if (tempStuId) await supabase.from("students").delete().eq("id", tempStuId);

    const afterAuditCount = (await supabase.from("admin_audit_logs").select("id", { head: true, count: "exact" })).count;
    assert.strictEqual(afterAuditCount, beforeAuditCount, `Audit log count drifted! before=${beforeAuditCount}, after=${afterAuditCount}`);
    console.log(`[PASS] Cleanup complete: zero leftover temp records (admin_audit_logs=${afterAuditCount})`);
  }

  console.log("==============================================================");
  console.log("  ALL MENTOR REDIRECTION & BOOKING CHECKS PASSED!             ");
  console.log("==============================================================");
}

run().catch((err) => {
  console.error("[FAIL]", err);
  process.exit(1);
});
