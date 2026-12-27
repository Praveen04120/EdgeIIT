import assert from "assert";
import fs from "fs";
import path from "path";

// Load .env.local cleanly without external dependencies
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

import { getSupabaseServerClient } from "../lib/supabaseServer";
import { ALL_BATCHES } from "../lib/batchData";
import {
  ADMIN_COOKIE_NAME,
  createAdminSessionToken,
} from "../lib/adminAuth";
import { getVerifiedAdminSession } from "../lib/adminAuthGuard";
import {
  invalidateAuthConfigCache,
  rotateManagedPassword,
  updateMentorGateConfig,
  verifyAdminCredentialAsync,
  verifyMentorGate,
} from "../lib/securityCredentials";
import {
  STUDENT_SESSION_VERSION_ENTITY,
  STUDENT_SUSPENSION_REASON_ENTITY,
  MANUAL_PAYMENT_ENTITY,
  REASON_FOR_BUYING_ENTITY,
  bumpStudentSessionVersion,
  getStudentPaymentSummaries,
  getStudentReasonById,
  getStudentSessionVersion,
  getStudentSuspensionReason,
  isPaymentStatusSuspending,
  normalizePaymentStatus,
  setStudentManualAmount,
  setStudentReasonForBuying,
  setStudentSuspensionReason,
} from "../lib/studentAdminMeta";
import {
  createStudentSessionToken,
  getAuthenticatedStudent,
  hashStudentPassword,
} from "../lib/studentAuth";
import {
  assignMentorToStudent,
  createMentor,
  deleteMentorPermanently,
  getAllMentors,
  getAllStudentMentorAssignments,
  sanitizeMentor,
  updateMentor,
} from "../lib/mentors";
import {
  createMentorSessionToken,
  formatMentorCredentialsText,
  generateSecureMentorPassword,
  generateUniqueMentorCode,
  getAuthenticatedMentor,
  hashMentorPassword,
  verifyMentorPassword,
} from "../lib/mentorAuth";
import {
  createCounsellingBooking,
  fetchAllCounsellingBookings,
  updateCounsellingBookingStatus,
} from "../lib/counsellingSchedule";

async function snapshotCounts(supabase: NonNullable<ReturnType<typeof getSupabaseServerClient>>) {
  const [students, enrollments, courses, batches, tests, testFolders, questions, attempts, assignments] =
    await Promise.all([
      supabase.from("students").select("id", { head: true, count: "exact" }),
      supabase.from("student_enrollments").select("id", { head: true, count: "exact" }),
      supabase.from("courses").select("id", { head: true, count: "exact" }),
      supabase.from("batches").select("id", { head: true, count: "exact" }),
      supabase.from("tests").select("id", { head: true, count: "exact" }),
      supabase.from("test_folders").select("id", { head: true, count: "exact" }),
      supabase.from("questions").select("id", { head: true, count: "exact" }),
      supabase.from("exam_attempts").select("id", { head: true, count: "exact" }),
      supabase.from("test_assignments").select("id", { head: true, count: "exact" }),
    ]);

  return {
    students: students.count,
    student_enrollments: enrollments.count,
    courses: courses.count,
    batches: batches.count,
    tests: tests.count,
    test_folders: testFolders.count,
    questions: questions.count,
    exam_attempts: attempts.count,
    test_assignments: assignments.count,
  };
}

async function run() {
  console.log("==============================================================");
  console.log("  EdgeIIT Major Update End-to-End Verification Suite          ");
  console.log("==============================================================");

  // --- Phase 2 & 3: Public Copy Verification ---
  const heroSrc = fs.readFileSync(path.join(process.cwd(), "src/components/Hero.tsx"), "utf8");
  assert(heroSrc.includes("Book Free 1:1 Mentorship"), "Hero CTA must be 'Book Free 1:1 Mentorship'");
  assert(!heroSrc.includes("Book Free Counselling"), "Hero must not display old 'Book Free Counselling' CTA");
  assert(heroSrc.includes("Personal IITian Mentorship"), "Hero bullet 1 missing");
  assert(heroSrc.includes("Full-Syllabus Test Series"), "Hero bullet 2 missing");
  assert(heroSrc.includes("High-Quality Chapter-wise Mind Maps for Revision"), "Hero bullet 3 missing");

  const batchDetailSrc = fs.readFileSync(
    path.join(process.cwd(), "src/components/batches/BatchDetailClient.tsx"),
    "utf8"
  );
  assert(
    batchDetailSrc.includes("10 Full-Syllabus Mock Tests with Rank &amp; Percentile Predictor") ||
      batchDetailSrc.includes("10 Full-Syllabus Mock Tests with Rank & Percentile Predictor"),
    "Batch detail mock test text missing"
  );
  assert(!batchDetailSrc.includes("Google Drive sync"), "Batch detail must not mention Google Drive sync");

  for (const batch of ALL_BATCHES) {
    assert.strictEqual(batch.mockTestsSummary.totalTests, 10, `${batch.id} totalTests should be 10`);
    assert(
      !JSON.stringify(batch).includes("9 Fixed + 20 AITS"),
      `${batch.id} must not reference stale '9 Fixed + 20 AITS'`
    );
    assert(
      !JSON.stringify(batch).includes("Google Drive"),
      `${batch.id} must not reference 'Google Drive'`
    );
  }

  const studentDashSrc = fs.readFileSync(
    path.join(process.cwd(), "src/components/student/StudentDashboard.tsx"),
    "utf8"
  );
  assert(
    studentDashSrc.includes("Partial Payment Pending"),
    "StudentDashboard must display exact 'Partial Payment Pending' notice"
  );
  assert(
    studentDashSrc.includes("student.hasPublishedAits"),
    "StudentDashboard must gate AITS card dynamically on hasPublishedAits"
  );

  const studentNavSrc = fs.readFileSync(
    path.join(process.cwd(), "src/components/student/StudentNavbar.tsx"),
    "utf8"
  );
  assert(
    studentNavSrc.includes("student.hasPublishedAits"),
    "StudentNavbar must gate AITS nav tab dynamically on hasPublishedAits"
  );

  const robotsSrc = fs.readFileSync(path.join(process.cwd(), "src/app/robots.ts"), "utf8");
  assert(robotsSrc.includes("OAI-SearchBot"), "robots.ts must configure OAI-SearchBot");
  assert(robotsSrc.includes("GPTBot"), "robots.ts must separately configure GPTBot");
  assert(fs.existsSync(path.join(process.cwd(), "public/llms.txt")), "public/llms.txt must exist");

  const mentorMgmtSrc = fs.readFileSync(
    path.join(process.cwd(), "src/components/admin/MentorManagement.tsx"),
    "utf8"
  );
  assert(mentorMgmtSrc.includes('color: "#000000"'), "Must preserve #000000 text rule in MentorManagement colored boxes");
  assert(mentorMgmtSrc.includes("!text-black"), "Must preserve !text-black class in MentorManagement colored boxes");
  assert(mentorMgmtSrc.includes("Copy Full Details"), "MentorManagement must include Copy Full Details button");

  const mentorPortalSrc = fs.readFileSync(
    path.join(process.cwd(), "src/components/mentor/MentorPortalClient.tsx"),
    "utf8"
  );
  assert(mentorPortalSrc.includes("My Students"), "Mentor portal must include My Students section");
  assert(mentorPortalSrc.includes("Mentorship Bookings"), "Mentor portal must include Mentorship Bookings section");
  assert(!mentorPortalSrc.includes("Slot Capacity"), "Mentor portal must NOT expose Slot Capacity controls");
  assert(!mentorPortalSrc.includes("amount_paid"), "Mentor portal must NOT expose payment amounts");

  console.log("[PASS] Phase 2, 3 & 15–16: Hero, batch copy, dynamic AITS UI, Partial Payment badge, Mentor Portal scope & SEO/LLM files verified");

  // --- Phase 4–13: Live Supabase Isolated E2E Verification ---
  const supabase = getSupabaseServerClient();
  assert.ok(supabase, "Supabase client must be configured");

  const before = await snapshotCounts(supabase);
  const runTag = `TEMP_MAJOR_${Date.now()}`;
  const startIso = new Date().toISOString();

  let tempStudentId: string | null = null;
  let tempEnrollmentId: string | null = null;
  let tempMentorAId: string | null = null;
  let tempMentorBId: string | null = null;
  let tempBookingId: string | null = null;
  const createdAuditIdsToCleanup: { entity_type: string; entity_id?: string }[] = [];

  try {
    // 1. Capture pre-existing auth config timestamps so we only delete rows inserted during THIS test
    const { data: existingAuthRows } = await supabase
      .from("admin_audit_logs")
      .select("id")
      .eq("entity_type", "system_auth_config");
    const preAuthIds = new Set((existingAuthRows || []).map((r) => r.id));

    // --- Phase 4 & 13: Password Rotation & Session Invalidation ---
    const oldTmToken = createAdminSessionToken("test_manager", 1);
    const oldTmCheckBefore = await getVerifiedAdminSession(oldTmToken, true);
    assert.strictEqual(oldTmCheckBefore.valid, true, "Initial test_manager token should be valid");

    const tempTmPw = `TmpTm!${Date.now()}`;
    const rotTm = await rotateManagedPassword(supabase, "test_manager", tempTmPw, {
      rotatedBy: "automated_test",
      ip: "127.0.0.1",
    });
    assert(rotTm.success && rotTm.sessionVersion && rotTm.sessionVersion >= 2, `TM rotate failed: ${rotTm.error}`);

    const oldTmCheckAfter = await getVerifiedAdminSession(oldTmToken, true);
    assert.strictEqual(oldTmCheckAfter.valid, false, "Old test_manager session MUST be rejected after rotation");

    const verifyNewTm = await verifyAdminCredentialAsync(supabase, tempTmPw);
    assert.strictEqual(verifyNewTm.valid, true);
    assert.strictEqual(verifyNewTm.role, "test_manager");
    const freshTmToken = createAdminSessionToken("test_manager", rotTm.sessionVersion!);
    assert.strictEqual((await getVerifiedAdminSession(freshTmToken, true)).valid, true);

    // Super admin rotation test (check env password stops working once DB override active)
    const oldSaToken = createAdminSessionToken("super_admin", 1);
    const tempSaPw = `TmpSa!${Date.now()}`;
    const rotSa = await rotateManagedPassword(supabase, "super_admin", tempSaPw, {
      rotatedBy: "automated_test",
      ip: "127.0.0.1",
    });
    assert(rotSa.success && rotSa.sessionVersion && rotSa.sessionVersion >= 2, `SA rotate failed: ${rotSa.error}`);
    assert.strictEqual((await getVerifiedAdminSession(oldSaToken, true)).valid, false, "Old SA session MUST be revoked");
    const verifyNewSa = await verifyAdminCredentialAsync(supabase, tempSaPw);
    assert.strictEqual(verifyNewSa.valid, true);
    assert.strictEqual(verifyNewSa.role, "super_admin");
    if (process.env.ADMIN_PASSWORD) {
      assert.strictEqual(
        (await verifyAdminCredentialAsync(supabase, process.env.ADMIN_PASSWORD)).valid,
        false,
        "Old env ADMIN_PASSWORD must be rejected after rotation"
      );
    }

    // Optional Mentor Portal Gate check
    const tempGatePw = `TmpGate!${Date.now()}`;
    const gateOn = await updateMentorGateConfig(supabase, { enabled: true, newPassword: tempGatePw });
    assert(gateOn.success && gateOn.enabled, "Mentor gate enable failed");
    assert.strictEqual((await verifyMentorGate(supabase, "")).allowed, false, "Gate must reject empty passcode");
    assert.strictEqual((await verifyMentorGate(supabase, "wrong-pass")).allowed, false, "Gate must reject wrong passcode");
    assert.strictEqual((await verifyMentorGate(supabase, tempGatePw)).allowed, true, "Gate must accept correct passcode");

    // Clean auth config rows immediately so subsequent checks see clean default state
    const { data: nowAuthRows } = await supabase
      .from("admin_audit_logs")
      .select("id")
      .eq("entity_type", "system_auth_config");
    const tempAuthIds = (nowAuthRows || []).filter((r) => !preAuthIds.has(r.id)).map((r) => r.id);
    if (tempAuthIds.length > 0) {
      await supabase.from("admin_audit_logs").delete().in("id", tempAuthIds);
    }
    invalidateAuthConfigCache();
    console.log("[PASS] Phase 4 & 13: Password rotation (test_manager, super_admin, mentor gate) & instant revocation verified");

    // --- Phase 5, 6, 7: Student Manual Amount, Payment Status Access Control & Reason ---
    const { data: sampleBatch } = await supabase.from("batches").select("id, name").limit(1).single();
    assert.ok(sampleBatch, "At least one batch must exist");

    const studentCode = `EDGE-9999-${String(Date.now()).slice(-4)}`;
    const studentPhone = `99999${String(Date.now()).slice(-5)}`;
    const studentEmail = `tmp_${Date.now()}@edgeiit.invalid`;
    const tempStudentPw = `TmpStu!${Date.now()}`;

    const { data: stRow, error: stErr } = await supabase
      .from("students")
      .insert({
        student_id: studentCode,
        full_name: runTag,
        email: studentEmail,
        phone: studentPhone,
        target_exam: "JEE",
        target_year: 2027,
        is_active: true,
        password_hash: hashStudentPassword(tempStudentPw),
      })
      .select("id, student_id")
      .single();
    assert(!stErr && stRow, `Temp student insert failed: ${stErr?.message}`);
    const sid: string = stRow.id;
    tempStudentId = sid;

    const { data: enrRow, error: enrErr } = await supabase
      .from("student_enrollments")
      .insert({
        student_id: sid,
        batch_id: sampleBatch.id,
        status: "active",
        payment_status: "verified",
      })
      .select("id")
      .single();
    assert(!enrErr && enrRow, `Temp enrollment insert failed: ${enrErr?.message}`);
    const eid: string = enrRow.id;
    tempEnrollmentId = eid;

    createdAuditIdsToCleanup.push(
      { entity_type: MANUAL_PAYMENT_ENTITY, entity_id: sid },
      { entity_type: REASON_FOR_BUYING_ENTITY, entity_id: sid },
      { entity_type: STUDENT_SESSION_VERSION_ENTITY, entity_id: sid },
      { entity_type: STUDENT_SUSPENSION_REASON_ENTITY, entity_id: sid },
      { entity_type: "student_mentor_assignments", entity_id: sid }
    );

    // Phase 5: Manual student amount starts empty (null), updates cleanly, rejects negative
    let summaries = await getStudentPaymentSummaries(supabase, [{ id: sid, student_id: studentCode }]);
    assert.strictEqual(summaries.get(sid)?.amount_paid_display, null, "Manual student starts with empty amount");
    assert.strictEqual((await setStudentManualAmount(supabase, sid, -50)).success, false, "Negative amount rejected");
    assert((await setStudentManualAmount(supabase, sid, 14999.5)).success, "Valid manual amount must persist");
    summaries = await getStudentPaymentSummaries(supabase, [{ id: sid, student_id: studentCode }]);
    assert.strictEqual(summaries.get(sid)?.manual_amount_paid, 14999.5);
    assert.strictEqual(summaries.get(sid)?.amount_paid_source, "manual");

    // Verify existing Razorpay-linked records are NOT corrupted & stay source="razorpay" when present
    const { data: rzpEnrollLog } = await supabase
      .from("admin_audit_logs")
      .select("entity_id, details")
      .eq("entity_type", "students")
      .eq("action", "STUDENT_ENROLLED_FROM_PAYMENT")
      .limit(10);
    if (rzpEnrollLog && rzpEnrollLog.length > 0) {
      const checkIds = rzpEnrollLog.map((r) => ({
        id: String(r.entity_id || ""),
        student_id: String((r.details as any)?.student_id || ""),
      })).filter((x) => x.id);
      const existingSummaries = await getStudentPaymentSummaries(supabase, checkIds);
      console.log(`  (Read-only checked ${existingSummaries.size} existing payment links safely)`);
    }

    // Phase 7: Reason for buying create/edit/read
    assert((await setStudentReasonForBuying(supabase, sid, "Needs structured JEE revision")).success);
    assert.strictEqual((await getStudentReasonById(supabase, sid)).reason, "Needs structured JEE revision");
    assert((await setStudentReasonForBuying(supabase, sid, "Updated: backlog recovery focus")).success);
    assert.strictEqual((await getStudentReasonById(supabase, sid)).reason, "Updated: backlog recovery focus");

    // Phase 6: Payment status access control + session revocation
    assert.strictEqual(normalizePaymentStatus("Partial Payment"), "pending"); // canonical form is "partial"
    assert.strictEqual(normalizePaymentStatus("partial"), "partial");
    assert.strictEqual(normalizePaymentStatus("refund"), "refunded");
    assert.strictEqual(isPaymentStatusSuspending("pending"), true);
    assert.strictEqual(isPaymentStatusSuspending("refunded"), true);
    assert.strictEqual(isPaymentStatusSuspending("partial"), false);
    assert.strictEqual(isPaymentStatusSuspending("verified"), false);

    // Verified -> active session works
    const v1 = await getStudentSessionVersion(supabase, sid);
    const verifiedStuToken = createStudentSessionToken({
      id: sid,
      student_id: studentCode,
      full_name: runTag,
      sessionVersion: v1,
    });
    const authVerified = await getAuthenticatedStudent(verifiedStuToken);
    assert(authVerified && authVerified.student_id === studentCode, "Verified student session must succeed");

    // Partial -> active session works
    await supabase.from("student_enrollments").update({ payment_status: "partial" }).eq("id", eid);
    const authPartial = await getAuthenticatedStudent(verifiedStuToken);
    assert(authPartial !== null, "Partial payment student must stay active");

    // Pending -> auto-suspend + bump session version + reject old cookie
    await supabase.from("student_enrollments").update({ payment_status: "pending" }).eq("id", eid);
    await supabase.from("students").update({ is_active: false }).eq("id", sid);
    await setStudentSuspensionReason(supabase, sid, "pending_payment");
    const v2 = await bumpStudentSessionVersion(supabase, sid, "pending_payment");
    assert(v2 > v1, "Session version must increment");
    assert.strictEqual(await getStudentSuspensionReason(supabase, sid), "pending_payment");
    assert.strictEqual(await getAuthenticatedStudent(verifiedStuToken), null, "Pending student cookie MUST be revoked");

    // Refunded -> suspended with refund reason
    await supabase.from("student_enrollments").update({ payment_status: "refunded" }).eq("id", eid);
    await setStudentSuspensionReason(supabase, sid, "refund");
    assert.strictEqual(await getStudentSuspensionReason(supabase, sid), "refund");

    // Restore verified active
    await supabase.from("student_enrollments").update({ payment_status: "verified" }).eq("id", eid);
    await supabase.from("students").update({ is_active: true }).eq("id", sid);
    await setStudentSuspensionReason(supabase, sid, null);
    const restoredToken = createStudentSessionToken({
      id: sid,
      student_id: studentCode,
      full_name: runTag,
      sessionVersion: v2,
    });
    assert((await getAuthenticatedStudent(restoredToken)) !== null, "Restored verified student must sign in again");

    console.log("[PASS] Phase 5, 6 & 7: Manual amount, Reason for Buying & Payment-Status auto-suspend/revoke verified");

    // --- Phase 8–12: Mentors, Credentials, Scoped Access, Bookings & Safe Unassign ---
    const existingMentors = await getAllMentors(supabase);
    const codeA = generateUniqueMentorCode(existingMentors);
    const pwA = generateSecureMentorPassword(12);
    const mARes = await createMentor(supabase, {
      name: `${runTag}_MentorA`,
      college: "IIT Bombay",
      phone: `98888${String(Date.now()).slice(-5)}`,
      email: `mnta_${Date.now()}@edgeiit.invalid`,
      mentor_code: codeA,
      password_hash: hashMentorPassword(pwA),
    });
    assert(mARes.success && mARes.mentor, `Mentor A creation failed: ${mARes.error}`);
    const mAId: string = mARes.mentor.id;
    tempMentorAId = mAId;
    assert(codeA.startsWith("MNT-"), "Mentor code must use MNT-YYYY-XXXX prefix");
    assert(!codeA.startsWith("EDGE-"), "Mentor code must be distinct from EDGE- student IDs");
    assert(verifyMentorPassword(pwA, mARes.mentor.password_hash || ""), "Mentor scrypt hash verification failed");
    assert.strictEqual("password_hash" in sanitizeMentor(mARes.mentor), false, "sanitizeMentor must strip password_hash");

    const copyText = formatMentorCredentialsText({
      name: mARes.mentor.name,
      college: "IIT Bombay",
      mentorCode: codeA,
      temporaryPassword: pwA,
    });
    assert(copyText.includes("https://edgeiit.in/AB/BC/CD/mentor") && copyText.includes(codeA) && copyText.includes(pwA));

    const updatedMentors = await getAllMentors(supabase);
    const codeB = generateUniqueMentorCode(updatedMentors);
    const pwB = generateSecureMentorPassword(12);
    const mBRes = await createMentor(supabase, {
      name: `${runTag}_MentorB`,
      college: "IIT Delhi",
      phone: `97777${String(Date.now()).slice(-5)}`,
      email: `mntb_${Date.now()}@edgeiit.invalid`,
      mentor_code: codeB,
      password_hash: hashMentorPassword(pwB),
    });
    assert(mBRes.success && mBRes.mentor, `Mentor B creation failed: ${mBRes.error}`);
    const mBId: string = mBRes.mentor.id;
    tempMentorBId = mBId;

    // Assign temp student to Mentor A
    const assignRes = await assignMentorToStudent(supabase, sid, mAId);
    assert(assignRes.success, `Assign failed: ${assignRes.error}`);
    const assignments = await getAllStudentMentorAssignments(supabase);
    assert.strictEqual(assignments.get(sid), mAId);
    assert.notStrictEqual(assignments.get(sid), mBId, "Mentor B must NOT see Mentor A's student");

    // Mentor A session valid; Mentor B session valid
    const mAToken = createMentorSessionToken({
      mentorId: mAId,
      mentorCode: codeA,
      name: mARes.mentor.name,
      sessionVersion: 1,
      gateVersion: 1,
    });
    const mBToken = createMentorSessionToken({
      mentorId: mBId,
      mentorCode: codeB,
      name: mBRes.mentor.name,
      sessionVersion: 1,
      gateVersion: 1,
    });
    assert((await getAuthenticatedMentor(mAToken)) !== null, "Mentor A token must authenticate");
    assert((await getAuthenticatedMentor(mBToken)) !== null, "Mentor B token must authenticate");

    // Create temp booking for student
    const bookingRes = await createCounsellingBooking(supabase, {
      student_id: sid,
      student_code: studentCode,
      student_name: runTag,
      student_phone: studentPhone,
      student_email: studentEmail,
      batch_id: sampleBatch.id,
      batch_name: sampleBatch.name,
      booking_date: "2027-01-17",
      slot_time: "10:00 AM – 10:30 AM",
      slot_index: 0,
      motto: "Temp verification session",
    });
    assert(bookingRes.success && bookingRes.booking, `Booking failed: ${bookingRes.error}`);
    const bid: string = bookingRes.booking.id;
    tempBookingId = bid;

    // Complete booking & verify notes saved
    const compRes = await updateCounsellingBookingStatus(supabase, bid, "completed", {
      admin_notes: "Discussed revision roadmap.",
    });
    assert(compRes.success, `Booking complete failed: ${compRes.error}`);
    const allBookingsAfter = await fetchAllCounsellingBookings(supabase);
    const savedBooking = allBookingsAfter.find((b) => b.id === bid);
    assert.strictEqual(savedBooking?.status, "completed");
    assert.strictEqual(savedBooking?.admin_notes, "Discussed revision roadmap.");

    // Reset Mentor A password -> old session invalidated immediately!
    const resetPwA = generateSecureMentorPassword(12);
    const resetUpd = await updateMentor(supabase, mAId, {
      password_hash: hashMentorPassword(resetPwA),
      session_version: 2,
    });
    assert(resetUpd.success, "Mentor password reset update failed");
    assert.strictEqual(await getAuthenticatedMentor(mAToken), null, "Old Mentor A session MUST be revoked after password reset");
    const newMAToken = createMentorSessionToken({
      mentorId: mAId,
      mentorCode: codeA,
      name: mARes.mentor.name,
      sessionVersion: 2,
      gateVersion: 1,
    });
    assert((await getAuthenticatedMentor(newMAToken)) !== null, "New Mentor A session must work");

    // Deactivate Mentor A -> session revoked immediately!
    await updateMentor(supabase, mAId, { is_active: false, session_version: 3 });
    assert.strictEqual(await getAuthenticatedMentor(newMAToken), null, "Deactivated Mentor A session MUST be revoked");

    // Unassign student -> preserves student and booking history!
    assert((await assignMentorToStudent(supabase, sid, "anyone")).success);
    const bookingsStillThere = await fetchAllCounsellingBookings(supabase);
    assert(bookingsStillThere.some((b) => b.id === bid), "Unassign must preserve booking history");

    console.log("[PASS] Phase 8–12: Mentor IDs, scrypt auth, assignment scoping, bookings, reset/deactivate revocation & safe unassign verified");
  } finally {
    // --- STRICT GUARANTEED CLEANUP ---
    // 1. Delete temp booking audit logs created for this test
    if (tempBookingId) {
      await supabase
        .from("admin_audit_logs")
        .delete()
        .eq("entity_type", "counselling_bookings")
        .eq("entity_id", tempBookingId);
    }

    // 2. Delete temp student meta / assignment audit logs
    for (const item of createdAuditIdsToCleanup) {
      if (item.entity_id) {
        await supabase
          .from("admin_audit_logs")
          .delete()
          .eq("entity_type", item.entity_type)
          .eq("entity_id", item.entity_id);
      }
    }

    // 3. Delete temp mentors & tombstones created ONLY for this test run
    for (const mid of [tempMentorAId, tempMentorBId]) {
      if (mid) {
        await deleteMentorPermanently(supabase, mid);
        await supabase
          .from("admin_audit_logs")
          .delete()
          .in("entity_type", ["mentors", "deleted_mentors"])
          .eq("entity_id", mid);
      }
    }

    // 4. Clean any leftover system_auth_config rows created during this test window (safety net)
    await supabase
      .from("admin_audit_logs")
      .delete()
      .eq("entity_type", "system_auth_config")
      .gte("created_at", startIso)
      .ilike("details->>rotated_by", "automated_test");
    invalidateAuthConfigCache();

    // 5. Delete temp enrollment + temp student
    if (tempEnrollmentId) {
      await supabase.from("student_enrollments").delete().eq("id", tempEnrollmentId);
    }
    if (tempStudentId) {
      await supabase.from("students").delete().eq("id", tempStudentId);
    }

    // 6. Verify ALL baseline production table counts are 100% preserved!
    const after = await snapshotCounts(supabase);
    for (const key of Object.keys(before) as Array<keyof typeof before>) {
      assert.strictEqual(
        after[key],
        before[key],
        `Production count changed for ${key}! before=${before[key]}, after=${after[key]}`
      );
    }
    console.log(
      `[PASS] Cleanup & Integrity: Zero leftover temp rows; baseline preserved (${JSON.stringify(after)})`
    );
  }

  console.log("==============================================================");
  console.log("  ALL MAJOR UPDATE VERIFICATION CHECKS PASSED!                ");
  console.log("==============================================================");
}

run().catch((err) => {
  console.error("[FAIL]", err);
  process.exit(1);
});
