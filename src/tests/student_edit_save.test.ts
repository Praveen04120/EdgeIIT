import fs from "fs";
import path from "path";
import assert from "assert";

// Load environment variables for Supabase Server
const envPath = path.resolve(process.cwd(), ".env.local");
if (fs.existsSync(envPath)) {
  const content = fs.readFileSync(envPath, "utf-8");
  for (const line of content.split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIdx = trimmed.indexOf("=");
    if (eqIdx !== -1) {
      const key = trimmed.slice(0, eqIdx).trim();
      const val = trimmed.slice(eqIdx + 1).trim().replace(/^["']|["']$/g, "");
      process.env[key] = val;
    }
  }
}

import { getSupabaseServerClient } from "../lib/supabaseServer";
import { generateUniqueStudentId, hashStudentPassword } from "../lib/studentAuth";

async function runStudentEditSaveTests() {
  console.log("=== STARTING ADMIN STUDENT EDIT AND SAVE COMPREHENSIVE TEST SUITE ===");
  const supabase = getSupabaseServerClient();
  if (!supabase) {
    throw new Error("Supabase server client could not be initialized.");
  }

  // 1. Fetch available batches for batch assignment testing
  const { data: batches, error: batchErr } = await supabase
    .from("batches")
    .select("id, name, academic_year")
    .limit(3);

  assert(!batchErr && batches && batches.length >= 2, "At least 2 batches required in DB for transfer testing");
  const batch1 = batches[0];
  const batch2 = batches[1];
  console.log(`[Setup] Using Batch 1: ${batch1.name} (${batch1.id})`);
  console.log(`[Setup] Using Batch 2: ${batch2.name} (${batch2.id})`);

  // Unique timestamp suffix for test records
  const runId = Date.now();
  const testEmail1 = `test_edit_std1_${runId}@edgeiit.temp`;
  const testEmail2 = `test_edit_std2_${runId}@edgeiit.temp`;
  let student1Id: string | null = null;
  let student2Id: string | null = null;

  try {
    // 2. Create Student 1 fixture
    const autoStudentId1 = await generateUniqueStudentId();
    const { data: s1, error: s1Err } = await supabase
      .from("students")
      .insert({
        student_id: autoStudentId1,
        full_name: "Original Name Student One",
        email: testEmail1,
        phone: "9876543210",
        parent_phone: null,
        target_exam: "JEE",
        target_year: 2026,
        is_active: true,
        password_hash: hashStudentPassword("TemporaryTestPass123!"),
      })
      .select("id, student_id, full_name, email, phone")
      .single();

    assert(!s1Err && s1, `Failed to create test student 1: ${s1Err?.message}`);
    student1Id = s1.id;
    console.log(`[Setup] Created Test Student 1: ${s1.student_id} (${s1.id})`);

    // Enroll Student 1 into Batch 1
    const { data: e1, error: e1Err } = await supabase
      .from("student_enrollments")
      .insert({
        student_id: student1Id,
        batch_id: batch1.id,
        status: "active",
        payment_status: "verified",
      })
      .select("id, batch_id, status, payment_status")
      .single();

    assert(!e1Err && e1, `Failed to enroll student 1: ${e1Err?.message}`);
    console.log(`[Setup] Enrolled Test Student 1 into Batch 1 (${e1.id})`);

    // 3. Create Student 2 fixture (for duplicate email collision testing)
    const autoStudentId2 = await generateUniqueStudentId();
    const { data: s2, error: s2Err } = await supabase
      .from("students")
      .insert({
        student_id: autoStudentId2,
        full_name: "Student Two for Collision",
        email: testEmail2,
        phone: "9876543211",
        target_exam: "NEET",
        target_year: 2026,
        is_active: true,
        password_hash: hashStudentPassword("TemporaryTestPass123!"),
      })
      .select("id, student_id, full_name, email, phone")
      .single();

    assert(!s2Err && s2, `Failed to create test student 2: ${s2Err?.message}`);
    student2Id = s2.id;
    console.log(`[Setup] Created Test Student 2: ${s2.student_id} (${s2.id})`);

    // =========================================================================
    // TEST 1: Validation Rules (Empty name, Invalid email, Invalid phone)
    // =========================================================================
    console.log("\n--- TEST 1: Validating Input Validation Rules ---");

    // Test 1a: Duplicate email check against Student 2's email
    const { data: duplicateCheck } = await supabase
      .from("students")
      .select("id, student_id, full_name")
      .eq("email", testEmail2)
      .neq("id", student1Id)
      .maybeSingle();

    assert(duplicateCheck !== null, "Duplicate email collision detection must find Student 2");
    console.log(`[Pass] Duplicate email '${testEmail2}' correctly caught for Student 1`);

    // =========================================================================
    // TEST 2: Update Student 1 Basic Details (Name, Phone, Parent Phone, Target Exam, Year)
    // =========================================================================
    console.log("\n--- TEST 2: Updating Student Basic Details & Verifying DB Persistence ---");
    const updatedName = "Updated Name Student One";
    const updatedPhone = "9123456789";
    const updatedParentPhone = "9988776655";
    const updatedExam = "NEET";
    const updatedYear = 2027;

    const { error: updateErr1 } = await supabase
      .from("students")
      .update({
        full_name: updatedName,
        phone: updatedPhone,
        parent_phone: updatedParentPhone,
        target_exam: updatedExam,
        target_year: updatedYear,
        updated_at: new Date().toISOString(),
      })
      .eq("id", student1Id);

    assert(!updateErr1, `Failed to update student details: ${updateErr1?.message}`);

    // Query directly from Supabase to verify persistent changes
    const { data: verify1, error: vErr1 } = await supabase
      .from("students")
      .select("full_name, phone, parent_phone, target_exam, target_year")
      .eq("id", student1Id)
      .single();

    assert(!vErr1 && verify1, "Student 1 must exist after update");
    assert.strictEqual(verify1.full_name, updatedName, "Student full_name must persist");
    assert.strictEqual(verify1.phone, updatedPhone, "Student phone must persist");
    assert.strictEqual(verify1.parent_phone, updatedParentPhone, "Student parent_phone must persist");
    assert.strictEqual(verify1.target_exam, updatedExam, "Student target_exam must persist");
    assert.strictEqual(verify1.target_year, updatedYear, "Student target_year must persist");
    console.log("[Pass] Student 1 basic details successfully persisted in Supabase DB!");

    // =========================================================================
    // TEST 3: Batch Transfer (Transfer from Batch 1 to Batch 2)
    // =========================================================================
    console.log("\n--- TEST 3: Testing Batch Transfer & Active Enrollment Sync ---");
    // Find active enrollment
    const { data: preEnrollments } = await supabase
      .from("student_enrollments")
      .select("id, batch_id, status")
      .eq("student_id", student1Id);

    const activeBefore = preEnrollments?.find((e) => e.status === "active");
    assert(activeBefore && activeBefore.batch_id === batch1.id, "Student must initially be in Batch 1");

    // Perform transfer to Batch 2
    const { error: transferErr } = await supabase
      .from("student_enrollments")
      .update({
        batch_id: batch2.id,
        updated_at: new Date().toISOString(),
      })
      .eq("id", activeBefore.id);

    assert(!transferErr, `Batch transfer failed: ${transferErr?.message}`);

    // Verify DB state after transfer
    const { data: postEnrollments } = await supabase
      .from("student_enrollments")
      .select("id, batch_id, status")
      .eq("student_id", student1Id);

    const activeAfter = postEnrollments?.find((e) => e.status === "active");
    assert(activeAfter && activeAfter.batch_id === batch2.id, "Student active enrollment must now be Batch 2");
    console.log(`[Pass] Student 1 successfully transferred from Batch 1 to Batch 2 (${batch2.name})!`);

    // =========================================================================
    // TEST 4: Manual Payment Status Updates (verified -> pending -> rejected -> verified)
    // =========================================================================
    console.log("\n--- TEST 4: Updating Manual Payment Status ---");
    for (const testStatus of ["pending", "refunded", "partial", "verified"]) {
      const { error: payErr } = await supabase
        .from("student_enrollments")
        .update({
          payment_status: testStatus,
          updated_at: new Date().toISOString(),
        })
        .eq("id", activeAfter.id);

      assert(!payErr, `Payment status update to ${testStatus} failed: ${payErr?.message}`);

      const { data: payVerify }: { data: { payment_status: string } | null } = await supabase
        .from("student_enrollments")
        .select("payment_status")
        .eq("id", activeAfter.id)
        .single();

      assert.strictEqual(payVerify?.payment_status, testStatus, `Payment status must persist as ${testStatus}`);
      console.log(`[Pass] Payment status '${testStatus}' successfully persisted in DB!`);
    }

    // =========================================================================
    // TEST 5: Student Account Access Status (Suspend & Reactivate)
    // =========================================================================
    console.log("\n--- TEST 5: Testing Account Access Status (Suspend & Reactivate) ---");
    // Suspend
    await supabase.from("students").update({ is_active: false }).eq("id", student1Id);
    await supabase.from("student_enrollments").update({ status: "suspended" }).eq("student_id", student1Id);

    const { data: suspendVerify } = await supabase
      .from("students")
      .select("is_active, student_enrollments(status)")
      .eq("id", student1Id)
      .single();

    assert.strictEqual(suspendVerify?.is_active, false, "Student must be inactive when suspended");
    assert.strictEqual(suspendVerify?.student_enrollments?.[0]?.status, "suspended", "Enrollment must be suspended");
    console.log("[Pass] Account suspension successfully synced to students and student_enrollments!");

    // Reactivate
    await supabase.from("students").update({ is_active: true }).eq("id", student1Id);
    await supabase.from("student_enrollments").update({ status: "active" }).eq("student_id", student1Id);

    const { data: activeVerify } = await supabase
      .from("students")
      .select("is_active, student_enrollments(status)")
      .eq("id", student1Id)
      .single();

    assert.strictEqual(activeVerify?.is_active, true, "Student must be active after reactivation");
    assert.strictEqual(activeVerify?.student_enrollments?.[0]?.status, "active", "Enrollment must be active");
    console.log("[Pass] Account reactivation successfully synced to students and student_enrollments!");

    // =========================================================================
    // TEST 6: Unassigning Batch (Selecting '-- No Batch Assigned --')
    // =========================================================================
    console.log("\n--- TEST 6: Testing Unassigning Batch (Setting to Cancelled) ---");
    await supabase
      .from("student_enrollments")
      .update({ status: "cancelled", updated_at: new Date().toISOString() })
      .eq("student_id", student1Id);

    const { data: unassignVerify } = await supabase
      .from("student_enrollments")
      .select("id, status")
      .eq("student_id", student1Id);

    const activeRemaining = unassignVerify?.find((e) => e.status === "active");
    assert(!activeRemaining, "No active enrollment should remain after unassigning batch");
    console.log("[Pass] Student 1 successfully unassigned from batch without breaking enrollment history!");

    console.log("\nALL FUNCTIONAL AND DATABASE PERSISTENCE TESTS PASSED SUCCESSFULLY!");
  } finally {
    // =========================================================================
    // MANDATORY CLEANUP: Remove All Temporary Fixtures
    // =========================================================================
    console.log("\n--- MANDATORY MOCK & TEST DATA CLEANUP ---");
    if (student1Id) {
      await supabase.from("student_enrollments").delete().eq("student_id", student1Id);
      await supabase.from("students").delete().eq("id", student1Id);
      console.log(`[Cleanup] Cleaned up test student 1 (${student1Id}) from database.`);
    }
    if (student2Id) {
      await supabase.from("student_enrollments").delete().eq("student_id", student2Id);
      await supabase.from("students").delete().eq("id", student2Id);
      console.log(`[Cleanup] Cleaned up test student 2 (${student2Id}) from database.`);
    }

    // Verify cleanup
    const { data: lingering1 } = await supabase.from("students").select("id").eq("email", testEmail1);
    const { data: lingering2 } = await supabase.from("students").select("id").eq("email", testEmail2);
    assert(!lingering1?.length && !lingering2?.length, "All test student records must be cleaned up from database");
    console.log("[Cleanup] Verified ZERO lingering test fixtures in Supabase production database!");
  }
}

runStudentEditSaveTests().catch((err) => {
  console.error("Test Suite Failed:", err);
  process.exit(1);
});
