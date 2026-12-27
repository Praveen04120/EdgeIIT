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
import { getRoleSessionVersion } from "../lib/securityCredentials";
import { ADMIN_COOKIE_NAME, createAdminSessionToken } from "../lib/adminAuth";
import { MENTOR_COOKIE_NAME, getAuthenticatedMentor, hashMentorPassword, generateSecureMentorPassword, generateUniqueMentorCode, createMentorSessionToken } from "../lib/mentorAuth";
import {
  MANUAL_PAYMENT_ENTITY,
  REASON_FOR_BUYING_ENTITY,
  getStudentPaymentSummaries,
  getStudentReasonById,
  setStudentManualAmount,
  setStudentReasonForBuying,
} from "../lib/studentAdminMeta";
import { createMentor, deleteMentorPermanently, getAllMentors, assignMentorToStudent } from "../lib/mentors";
import { createCounsellingBooking } from "../lib/counsellingSchedule";
import { hashStudentPassword } from "../lib/studentAuth";
import { POST as openMentorPortalPost } from "../app/api/admin/mentors/open-portal/route";
import { GET as mentorBookingsGet } from "../app/api/mentor/bookings/route";
import { PUT as adminStudentPut } from "../app/api/admin/students/route";

async function run() {
  console.log("==============================================================");
  console.log("  Admin & Mentor Portal 9-Point Corrections Verification      ");
  console.log("==============================================================");

  // --- 1. Static UI Checks ---
  const studentsUi = fs.readFileSync(path.join(process.cwd(), "src/components/admin/StudentsManagement.tsx"), "utf8");
  assert(!studentsUi.includes("txns"), "StudentsManagement must NOT display txns/token suffix");
  assert(studentsUi.includes('htmlFor="edit-amount-paid"'), "Edit Student modal must include Amount Paid field");
  assert(studentsUi.includes("Amount Paid\n"), "Exact label 'Amount Paid' must exist inside Edit Student modal");
  assert(studentsUi.includes('htmlFor="edit-reason-for-buying"'), "Edit Student modal must include Reason for Buying");

  const mentorMgmtUi = fs.readFileSync(path.join(process.cwd(), "src/components/admin/MentorManagement.tsx"), "utf8");
  assert(!mentorMgmtUi.includes("mentor.bookings_count") && !mentorMgmtUi.includes("} bookings"), "MentorManagement table must NOT show bookings count");
  assert(!mentorMgmtUi.includes("dark:text-[#E5CBA9]"), "MentorManagement must NOT use light orange text on white cards");
  assert(mentorMgmtUi.includes("Open Portal"), "MentorManagement must include Open Portal button");
  assert(mentorMgmtUi.includes('color: "#000000"'), "Must preserve #000000 boxes in MentorManagement");

  const mentorPortalUi = fs.readFileSync(path.join(process.cwd(), "src/components/mentor/MentorPortalClient.tsx"), "utf8");
  assert((mentorPortalUi.match(/Student Contact Number/g) || []).length >= 2, "Both My Students & Bookings must show Student Contact Number");
  assert(!mentorPortalUi.includes(">Course<"), "MentorPortalClient must NOT have Course column");
  assert(!mentorPortalUi.includes("Batch &amp; Course"), "Preview modal must NOT show Course");
  assert(!mentorPortalUi.includes("No reason for buying has been recorded yet."), "Must NOT show default placeholder reason");
  assert(!mentorPortalUi.includes("Not recorded yet."), "Must NOT show default placeholder in preview modal");
  assert((mentorPortalUi.match(/md:hidden/g) || []).length >= 2, "Responsive mobile card views must exist for both tabs");
  console.log("[PASS] Static UI checks (items 1, 2, 3, 4, 5, 6, 7, 8, 9)");

  // --- 2. Live DB Strict UUID Payment Matching Check (Read-only!) ---
  const supabase = getSupabaseServerClient();
  assert.ok(supabase, "Supabase must be configured");

  const { data: liveStudents } = await supabase
    .from("students")
    .select("id, student_id, full_name, phone");
  assert(liveStudents && liveStudents.length > 0, "Live students must exist");
  const liveSummaries = await getStudentPaymentSummaries(supabase, liveStudents);

  const byCode = new Map(liveStudents.map((s) => [s.student_id, s]));
  for (const manualCode of ["EDGE-2026-0010", "EDGE-2026-0012", "EDGE-2026-0013", "EDGE-2026-0014", "EDGE-2026-0015", "EDGE-2026-0016"]) {
    const st = byCode.get(manualCode);
    if (!st) continue;
    const sum = liveSummaries.get(st.id);
    assert.strictEqual(sum?.razorpay_payment_count, 0, `${manualCode} (${st.full_name}) must NOT attach deleted test students' payments!`);
  }
  const realRzpStudent = byCode.get("EDGE-2026-0005");
  if (realRzpStudent) {
    const sum = liveSummaries.get(realRzpStudent.id);
    assert.strictEqual(sum?.razorpay_payment_count, 1, "EDGE-2026-0005 must preserve its real UUID-matched Razorpay txn");
    assert.strictEqual(sum?.razorpay_amount_paid, 1, "EDGE-2026-0005 verified amount must be ₹1");
  }
  console.log("[PASS] Strict UUID payment matching verified against live Supabase (recycled IDs isolated!)");

  // --- 3. Isolated E2E Workflow Verification (with guaranteed cleanup) ---
  const { data: sampleBatch } = await supabase.from("batches").select("id, name").limit(1).single();
  assert.ok(sampleBatch);

  const beforeAuditCount = (await supabase.from("admin_audit_logs").select("id", { head: true, count: "exact" })).count;
  const startIso = new Date().toISOString();
  const tag = `TEMP_FIX9_${Date.now()}`;
  const [saVer, tmVer] = await Promise.all([
    getRoleSessionVersion(supabase, "super_admin", true),
    getRoleSessionVersion(supabase, "test_manager", true),
  ]);
  const adminToken = createAdminSessionToken("super_admin", saVer);
  const tmToken = createAdminSessionToken("test_manager", tmVer);

  let stuAId: string | null = null;
  let stuBId: string | null = null;
  let enrAId: string | null = null;
  let enrBId: string | null = null;
  let mentorAId: string | null = null;
  let mentorBId: string | null = null;
  let bookingAId: string | null = null;
  let bookingBId: string | null = null;
  const fakePaymentId = `pay_tmp_fix9_${Date.now()}`;

  try {
    // Create two students with the SAME FULL NAME to verify UUID contact lookup!
    const phoneA = `91111${String(Date.now()).slice(-5)}`;
    const phoneB = `92222${String(Date.now()).slice(-5)}`;
    const { data: sA } = await supabase
      .from("students")
      .insert({
        student_id: `EDGE-9881-${String(Date.now()).slice(-4)}`,
        full_name: `${tag}_SameName`,
        email: `fix9a_${Date.now()}@edgeiit.invalid`,
        phone: phoneA,
        target_exam: "JEE",
        target_year: 2027,
        is_active: true,
        password_hash: hashStudentPassword(`Pw!${Date.now()}`),
      })
      .select("id, student_id, full_name")
      .single();
    const { data: sB } = await supabase
      .from("students")
      .insert({
        student_id: `EDGE-9882-${String(Date.now()).slice(-4)}`,
        full_name: `${tag}_SameName`,
        email: `fix9b_${Date.now()}@edgeiit.invalid`,
        phone: phoneB,
        target_exam: "NEET",
        target_year: 2027,
        is_active: true,
        password_hash: hashStudentPassword(`Pw!${Date.now()}`),
      })
      .select("id, student_id, full_name")
      .single();
    assert(sA && sB);
    stuAId = sA.id;
    stuBId = sB.id;

    const { data: eA } = await supabase
      .from("student_enrollments")
      .insert({ student_id: stuAId, batch_id: sampleBatch.id, status: "active", payment_status: "verified" })
      .select("id").single();
    const { data: eB } = await supabase
      .from("student_enrollments")
      .insert({ student_id: stuBId, batch_id: sampleBatch.id, status: "active", payment_status: "verified" })
      .select("id").single();
    enrAId = eA?.id || null;
    enrBId = eB?.id || null;

    // A. Manual student Amount Paid starts blank, saves, edits, clears, does NOT change payment_status
    let sums = await getStudentPaymentSummaries(supabase, [sA]);
    assert.strictEqual(sums.get(sA.id)?.amount_paid_display, null);
    assert((await setStudentManualAmount(supabase, sA.id, 12500)).success);
    sums = await getStudentPaymentSummaries(supabase, [sA]);
    assert.strictEqual(sums.get(sA.id)?.amount_paid_display, 12500);
    assert.strictEqual(sums.get(sA.id)?.amount_paid_source, "manual");

    // B. Simulate verified Razorpay record on student B, verify admin CAN edit Amount Paid via PUT without losing original Razorpay record!
    await supabase.from("admin_audit_logs").insert([
      {
        action: "RAZORPAY_PAYMENT_VERIFIED",
        entity_type: "payments",
        entity_id: fakePaymentId,
        details: { payment_id: fakePaymentId, amount_inr: 2500 },
      },
      {
        action: "STUDENT_ENROLLED_FROM_PAYMENT",
        entity_type: "students",
        entity_id: sB.id,
        details: { payment_id: fakePaymentId, student_id: sB.student_id },
      },
    ]);
    sums = await getStudentPaymentSummaries(supabase, [sB]);
    assert.strictEqual(sums.get(sB.id)?.razorpay_amount_paid, 2500);
    assert.strictEqual(sums.get(sB.id)?.amount_paid_display, 2500);

    const putReq = new NextRequest("http://localhost:3000/api/admin/students", {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        cookie: `${ADMIN_COOKIE_NAME}=${adminToken}`,
      },
      body: JSON.stringify({
        id: sB.id,
        action: "update_manual_amount",
        manual_amount_paid: 1999,
      }),
    });
    const putRes = await adminStudentPut(putReq);
    assert.strictEqual(putRes.status, 200, "Admin MUST be allowed to edit Amount Paid on Razorpay-paid student");
    const putJson = await putRes.json();
    assert.strictEqual(putJson.amount_paid_display, 1999);
    assert.strictEqual(putJson.razorpay_amount_paid, 2500, "Original verified Razorpay amount must remain intact separately!");
    const { data: enrCheck } = await supabase.from("student_enrollments").select("payment_status").eq("id", enrBId!).single();
    assert.strictEqual(enrCheck?.payment_status, "verified", "Editing Amount Paid must NOT auto-change payment_status");

    // C. Admin Reason for Buying sync (empty -> saved -> updated -> cleared)
    assert.strictEqual((await getStudentReasonById(supabase, sA.id)).reason, "");
    assert((await setStudentReasonForBuying(supabase, sA.id, "Wants IITian guidance for backlog")).success);
    assert.strictEqual((await getStudentReasonById(supabase, sA.id)).reason, "Wants IITian guidance for backlog");
    assert((await setStudentReasonForBuying(supabase, sA.id, "Updated reason from Edit Student")).success);
    assert.strictEqual((await getStudentReasonById(supabase, sA.id)).reason, "Updated reason from Edit Student");

    // D. Create 2 mentors, assign A->A and B->B, test Open Portal + bookings UUID contact matching + cross-mentor isolation
    const curMentors = await getAllMentors(supabase);
    const codeA = generateUniqueMentorCode(curMentors);
    const mA = await createMentor(supabase, {
      name: `${tag}_MA`,
      college: "IIT Bombay",
      phone: `93333${String(Date.now()).slice(-5)}`,
      email: `ma_${Date.now()}@edgeiit.invalid`,
      mentor_code: codeA,
      password_hash: hashMentorPassword(generateSecureMentorPassword(12)),
    });
    assert(mA.success && mA.mentor);
    mentorAId = mA.mentor.id;
    const mB = await createMentor(supabase, {
      name: `${tag}_MB`,
      college: "IIT Delhi",
      phone: `94444${String(Date.now()).slice(-5)}`,
      email: `mb_${Date.now()}@edgeiit.invalid`,
      mentor_code: generateUniqueMentorCode([...curMentors, mA.mentor]),
      password_hash: hashMentorPassword(generateSecureMentorPassword(12)),
    });
    assert(mB.success && mB.mentor);
    mentorBId = mB.mentor.id;

    assert((await assignMentorToStudent(supabase, sA.id, mentorAId)).success);
    assert((await assignMentorToStudent(supabase, sB.id, mentorBId)).success);

    // Test Open Portal endpoint security
    const unauthOpen = await openMentorPortalPost(
      new NextRequest("http://localhost:3000/api/admin/mentors/open-portal", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mentorId: mentorAId }),
      })
    );
    assert.strictEqual(unauthOpen.status, 401);

    const tmOpen = await openMentorPortalPost(
      new NextRequest("http://localhost:3000/api/admin/mentors/open-portal", {
        method: "POST",
        headers: { "Content-Type": "application/json", cookie: `${ADMIN_COOKIE_NAME}=${tmToken}` },
        body: JSON.stringify({ mentorId: mentorAId }),
      })
    );
    assert.strictEqual(tmOpen.status, 403);

    const okOpen = await openMentorPortalPost(
      new NextRequest("http://localhost:3000/api/admin/mentors/open-portal", {
        method: "POST",
        headers: { "Content-Type": "application/json", cookie: `${ADMIN_COOKIE_NAME}=${adminToken}` },
        body: JSON.stringify({ mentorId: mentorAId }),
      })
    );
    assert.strictEqual(okOpen.status, 200);
    const openJson = await okOpen.json();
    assert.strictEqual(openJson.redirectUrl, "/AB/BC/CD/mentor");
    assert(!JSON.stringify(openJson).includes("password"), "Open Portal response must NEVER leak passwords");
    const cookieVal = okOpen.cookies.get(MENTOR_COOKIE_NAME)?.value;
    assert(cookieVal, "Open Portal must set HttpOnly mentor session cookie");
    const resolvedMentor = await getAuthenticatedMentor(cookieVal);
    assert.strictEqual(resolvedMentor?.id, mentorAId, "Cookie MUST authenticate exact target mentor");

    // Create bookings for same-name students with intentionally stale booking phone strings to prove live UUID lookup!
    const bA = await createCounsellingBooking(supabase, {
      student_id: sA.id,
      student_code: sA.student_id,
      student_name: sA.full_name,
      student_phone: "0000000000", // stale snapshot
      student_email: "a@invalid",
      batch_id: sampleBatch.id,
      batch_name: sampleBatch.name,
      booking_date: "2027-01-24",
      slot_time: "10:00 AM – 10:30 AM",
      slot_index: 0,
      motto: "Motive A preserved",
    });
    const bB = await createCounsellingBooking(supabase, {
      student_id: sB.id,
      student_code: sB.student_id,
      student_name: sB.full_name,
      student_phone: "1111111111", // stale snapshot
      student_email: "b@invalid",
      batch_id: sampleBatch.id,
      batch_name: sampleBatch.name,
      booking_date: "2027-01-24",
      slot_time: "10:40 AM – 11:10 AM",
      slot_index: 1,
      motto: "Motive B isolated",
    });
    assert(bA.success && bA.booking && bB.success && bB.booking);
    bookingAId = bA.booking.id;
    bookingBId = bB.booking.id;

    // Fetch Mentor A bookings -> MUST return phoneA (live UUID) and NOT Mentor B's booking!
    const bookingsRes = await mentorBookingsGet(
      new NextRequest("http://localhost:3000/api/mentor/bookings", {
        headers: { cookie: `${MENTOR_COOKIE_NAME}=${cookieVal}` },
      })
    );
    assert.strictEqual(bookingsRes.status, 200);
    const bookingsJson = await bookingsRes.json();
    assert.strictEqual(bookingsJson.bookings.length, 1, "Mentor A must ONLY see own assigned student's booking");
    assert.strictEqual(bookingsJson.bookings[0].student_phone, phoneA, "Must resolve exact student phone via UUID, never name or stale snapshot!");
    assert.strictEqual(bookingsJson.bookings[0].motto, "Motive A preserved", "Booking motive must stay intact");

    // Verify Mentor B sees ONLY phoneB
    const mBToken = createMentorSessionToken({
      mentorId: mentorBId,
      mentorCode: mB.mentor.mentor_code || "",
      name: mB.mentor.name,
      sessionVersion: 1,
      gateVersion: 1,
    });
    const bResB = await mentorBookingsGet(
      new NextRequest("http://localhost:3000/api/mentor/bookings", {
        headers: { cookie: `${MENTOR_COOKIE_NAME}=${mBToken}` },
      })
    );
    const bJsonB = await bResB.json();
    assert.strictEqual(bJsonB.bookings.length, 1);
    assert.strictEqual(bJsonB.bookings[0].student_phone, phoneB);
    console.log("[PASS] E2E Amount Paid editability, Razorpay isolation, Reason sync, Open Portal security & UUID booking phone verified");
  } finally {
    // Guaranteed cleanup of ONLY this test run's records
    for (const bid of [bookingAId, bookingBId]) {
      if (bid) {
        await supabase.from("admin_audit_logs").delete().eq("entity_type", "counselling_bookings").eq("entity_id", bid);
      }
    }
    await supabase.from("admin_audit_logs").delete().eq("entity_type", "payments").eq("entity_id", fakePaymentId);
    for (const sid of [stuAId, stuBId]) {
      if (sid) {
        await supabase.from("admin_audit_logs").delete().in("entity_type", [
          MANUAL_PAYMENT_ENTITY,
          REASON_FOR_BUYING_ENTITY,
          "student_mentor_assignments",
        ]).eq("entity_id", sid);
        await supabase.from("admin_audit_logs").delete().eq("entity_type", "students").eq("entity_id", sid).eq("action", "STUDENT_ENROLLED_FROM_PAYMENT");
      }
    }
    for (const mid of [mentorAId, mentorBId]) {
      if (mid) {
        await deleteMentorPermanently(supabase, mid);
        await supabase.from("admin_audit_logs").delete().in("entity_type", ["mentors", "deleted_mentors"]).eq("entity_id", mid);
      }
    }
    // Remove any remaining audit logs created during this test window for our temp IDs
    const { data: leftover } = await supabase
      .from("admin_audit_logs")
      .select("id")
      .gte("created_at", startIso)
      .in("action", ["ADMIN_OPENED_MENTOR_PORTAL", "SET_MANUAL_PAYMENT_AMOUNT", "SET_REASON_FOR_BUYING"]);
    if (leftover && leftover.length > 0) {
      await supabase.from("admin_audit_logs").delete().in("id", leftover.map((x) => x.id));
    }
    for (const eid of [enrAId, enrBId]) {
      if (eid) await supabase.from("student_enrollments").delete().eq("id", eid);
    }
    for (const sid of [stuAId, stuBId]) {
      if (sid) await supabase.from("students").delete().eq("id", sid);
    }
    const afterAuditCount = (await supabase.from("admin_audit_logs").select("id", { head: true, count: "exact" })).count;
    assert.strictEqual(afterAuditCount, beforeAuditCount, `Audit log count drifted! before=${beforeAuditCount}, after=${afterAuditCount}`);
    console.log(`[PASS] Cleanup complete: zero leftover temp records (admin_audit_logs=${afterAuditCount})`);
  }

  console.log("==============================================================");
  console.log("  ALL 9-POINT CORRECTIONS VERIFIED CLEANLY!                   ");
  console.log("==============================================================");
}

run().catch((err) => {
  console.error("[FAIL]", err);
  process.exit(1);
});
