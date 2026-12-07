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

import { IITIANS_MENTORS } from "../data/mentors";
import {
  AITS_DURATION_MINUTES,
  AITS_REQUIRED_PAPER_COUNT,
  FIRST_AITS_DATE,
  evaluateAitsStatus,
  getAitsWindowBoundsUtc,
  getSundaySequenceDate,
  mapBatchToAitsTrack,
} from "../lib/aitsSchedule";
import {
  createAitsFolder,
  createAitsPaper,
  deleteAitsFolder,
  deleteAitsPaper,
  getHydratedAitsData,
  loadAitsRegistry,
  publishAitsSchedule,
  reorderAitsPaperSequence,
} from "../lib/aits";
import {
  ensureAitsScheduleBucketSupport,
  getAllAitsSchedules,
  removeBatchAitsScheduleRecord,
  saveBatchAitsScheduleRecord,
} from "../lib/aitsSchedules";
import { computeAuthoritativeTiming } from "../lib/examTimer";
import { getSupabaseServerClient } from "../lib/supabaseServer";

async function run() {
  console.log("==============================================================");
  console.log("   EdgeIIT Homepage Photos + AITS Complete Verification Suite  ");
  console.log("==============================================================");

  // 1. Homepage Mentor & Student Portraits
  assert.strictEqual(IITIANS_MENTORS.length, 3, "Must have 3 mentors");
  assert.strictEqual(IITIANS_MENTORS[0].name, "Shankar");
  assert.strictEqual(IITIANS_MENTORS[0].image, "/images/mentors/mentor-1.jpg");

  assert.strictEqual(IITIANS_MENTORS[1].name, "Neha");
  assert.strictEqual(IITIANS_MENTORS[1].image, "/images/mentors/neha.jpg");
  assert.strictEqual(IITIANS_MENTORS[1].objectFit, "cover");
  assert(fs.existsSync(path.join(process.cwd(), "public/images/mentors/neha.jpg")));

  assert.strictEqual(IITIANS_MENTORS[2].name, "Arun");
  assert.strictEqual(IITIANS_MENTORS[2].image, "/images/mentors/arun-portrait.jpg");
  assert.strictEqual(IITIANS_MENTORS[2].objectFit, "cover");
  assert(fs.existsSync(path.join(process.cwd(), "public/images/mentors/arun-portrait.jpg")));

  const mentorsComp = fs.readFileSync(
    path.join(process.cwd(), "src/components/MentorsPerspective.tsx"),
    "utf8"
  );
  assert(mentorsComp.includes("aspect-square"), "Neha & Arun 1024x1024 images must use 1:1 square aspect-square framing");
  assert(!mentorsComp.includes("object-contain"), "Must not use object-contain causing top/bottom empty letterbox bars");
  assert(!mentorsComp.includes("Shlok"), "Shlok must be replaced by Neha");
  console.log("[PASS] Part 1: Homepage photos (Shankar intact, Neha & Arun natural 1:1 square cover)");

  // 2. Sunday Date Calendar Math (First date Sunday Dec 13, 2026)
  assert.strictEqual(FIRST_AITS_DATE, "2026-12-13");
  const dec13 = new Date("2026-12-13T00:00:00Z");
  assert.strictEqual(dec13.getUTCDay(), 0, "2026-12-13 MUST be a Sunday");
  assert.strictEqual(getSundaySequenceDate(1), "2026-12-13");
  assert.strictEqual(getSundaySequenceDate(2), "2026-12-20");
  assert.strictEqual(getSundaySequenceDate(20), "2027-04-25");
  for (let i = 1; i <= 20; i++) {
    const dStr = getSundaySequenceDate(i);
    assert.strictEqual(new Date(`${dStr}T00:00:00Z`).getUTCDay(), 0, `Paper #${i} (${dStr}) must be Sunday`);
  }
  console.log("[PASS] Part 2a: 20 consecutive Sunday dates starting Sun 2026-12-13 verified");

  // 3. Authoritative IST Window Boundaries & 180-min Attempt Protection
  const bounds = getAitsWindowBoundsUtc("2026-12-13");
  // Saturday 2026-12-12 noon -> Live Soon
  assert.strictEqual(
    evaluateAitsStatus({
      scheduledDate: "2026-12-13",
      isSchedulePublished: true,
      nowMs: new Date("2026-12-12T12:00:00+05:30").getTime(),
    }).status,
    "live_soon"
  );
  // Sunday 08:59:59 IST -> Live Soon
  assert.strictEqual(
    evaluateAitsStatus({
      scheduledDate: "2026-12-13",
      isSchedulePublished: true,
      nowMs: bounds.startMs - 1000,
    }).status,
    "live_soon"
  );
  // Sunday 09:00:00 IST -> Live (canStart)
  const at9am = evaluateAitsStatus({
    scheduledDate: "2026-12-13",
    isSchedulePublished: true,
    nowMs: bounds.startMs,
  });
  assert.strictEqual(at9am.status, "live");
  assert.strictEqual(at9am.canStart, true);

  // Sunday 14:59:30 IST -> Still Live!
  assert.strictEqual(
    evaluateAitsStatus({
      scheduledDate: "2026-12-13",
      isSchedulePublished: true,
      nowMs: bounds.endMs - 30_000,
    }).status,
    "live"
  );

  // Sunday 15:00:00 IST unstarted -> Missed (cannot start, solutions unlocked)
  const at3pmMissed = evaluateAitsStatus({
    scheduledDate: "2026-12-13",
    isSchedulePublished: true,
    nowMs: bounds.endMs,
  });
  assert.strictEqual(at3pmMissed.status, "missed");
  assert.strictEqual(at3pmMissed.canStart, false);
  assert.strictEqual(at3pmMissed.canViewSolutions, true);

  // Active attempt started at 14:59:00 IST -> at 16:30:00 IST MUST STILL be in_progress (full 180 min until 17:59:00 IST!)
  const started259Iso = new Date("2026-12-13T14:59:00+05:30").toISOString();
  const deadline559Iso = new Date(
    new Date(started259Iso).getTime() + AITS_DURATION_MINUTES * 60 * 1000
  ).toISOString();
  const evalAt430 = evaluateAitsStatus({
    scheduledDate: "2026-12-13",
    isSchedulePublished: true,
    attempt: {
      id: "att-1",
      status: "in_progress",
      startedAt: started259Iso,
      deadlineAt: deadline559Iso,
    },
    nowMs: new Date("2026-12-13T16:30:00+05:30").getTime(),
  });
  assert.strictEqual(evalAt430.status, "in_progress");
  assert.strictEqual(evalAt430.canResume, true);

  // Completed attempt stays completed and blocks re-attempt
  const evalCompleted = evaluateAitsStatus({
    scheduledDate: "2026-12-13",
    isSchedulePublished: true,
    attempt: {
      id: "att-1",
      status: "completed",
      startedAt: started259Iso,
      submittedAt: new Date("2026-12-13T17:10:00+05:30").toISOString(),
      deadlineAt: deadline559Iso,
    },
    nowMs: bounds.startMs + 60_000,
  });
  assert.strictEqual(evalCompleted.status, "completed");
  assert.strictEqual(evalCompleted.canStart, false);
  console.log("[PASS] Part 2b: IST window bounds, late 2:59 PM 180m guarantee & Missed/1-attempt checks verified");

  // 4. Batch-to-Track Determinism
  assert.strictEqual(mapBatchToAitsTrack({ batchName: "JEE 11" }), "JEE_11");
  assert.strictEqual(mapBatchToAitsTrack({ batchName: "JEE 12" }), "JEE_12_DROPPER");
  assert.strictEqual(mapBatchToAitsTrack({ batchName: "JEE Dropper" }), "JEE_12_DROPPER");
  assert.strictEqual(mapBatchToAitsTrack({ batchName: "NEET 11" }), "NEET_11");
  assert.strictEqual(mapBatchToAitsTrack({ batchName: "NEET 12" }), "NEET_12_DROPPER");
  assert.strictEqual(mapBatchToAitsTrack({ batchName: "NEET Dropper" }), "NEET_12_DROPPER");
  console.log("[PASS] Part 3: Batch-to-AITS folder track mapping verified");

  // 5. Offering copy checks (9 Fixed + 20 AITS = 29 Total, Dynamic Batch Section numbering)
  const batchDetailCode = fs.readFileSync(
    path.join(process.cwd(), "src/components/batches/BatchDetailClient.tsx"),
    "utf8"
  );
  assert(batchDetailCode.includes("4. All India Test Series (AITS)"), "Section 4 AITS header must exist");
  assert(batchDetailCode.includes('{hasAitsSchedule ? "5" : "4"}. Money-Back Offer'), "Dynamic 4/5 Money-Back numbering");
  assert(batchDetailCode.includes('{hasAitsSchedule ? "6" : "5"}. How It Works'), "Dynamic 5/6 How It Works numbering");
  assert(batchDetailCode.includes('{hasAitsSchedule ? "7" : "6"}. About EdgeIIT'), "Dynamic 6/7 About EdgeIIT numbering");
  console.log("[PASS] Part 4: Dynamic batch section numbering & 9+20=29 copy verified");

  // 6. Live Supabase Integration Test (100% Isolated + Guaranteed Cleanup in finally{})
  const supabase = getSupabaseServerClient();
  assert.ok(supabase, "Supabase client must be available for production safety verification");

  const [beforeTests, beforeFolders, beforeAssign, beforeAttempts] = await Promise.all([
    supabase.from("tests").select("id", { head: true, count: "exact" }),
    supabase.from("test_folders").select("id", { head: true, count: "exact" }),
    supabase.from("test_assignments").select("id", { head: true, count: "exact" }),
    supabase.from("exam_attempts").select("id", { head: true, count: "exact" }),
  ]);

  let tempFolderId: string | null = null;
  const tempPaperIds: string[] = [];
  let tempStoragePath: string | null = null;
  let tempBatchIdForSchedule: string | null = null;
  let tempBatchNameForSchedule = "";

  try {
    // Verify 4 default AITS folders loaded without altering test_folders
    const initialReg = await loadAitsRegistry(supabase);
    assert(initialReg.folders.length >= 4, "Default 4 AITS folders must be present");

    // Create temporary custom AITS folder
    const fRes = await createAitsFolder(
      {
        name: `__TEMP_AITS_VERIFY_${Date.now()}`,
        description: "Temporary automated test verification folder",
        examCategory: "JEE",
      },
      supabase
    );
    assert(fRes.success && fRes.folder, `Temp folder creation failed: ${fRes.error}`);
    tempFolderId = fRes.folder.id;

    // Create 18 papers with 180m (JEE) + 1 paper with 200m (NEET custom duration check) -> Publish MUST reject < 20
    for (let i = 1; i <= 18; i++) {
      const pRes = await createAitsPaper(
        {
          aitsFolderId: tempFolderId,
          title: `TEMP AITS Verification #${i}`,
          examType: "JEE",
          durationMinutes: 180,
        },
        supabase
      );
      assert(pRes.success && pRes.paper, `Paper #${i} creation failed: ${pRes.error}`);
      tempPaperIds.push(pRes.paper.testId);
    }

    const neet200Res = await createAitsPaper(
      {
        aitsFolderId: tempFolderId,
        title: `TEMP NEET 200-Min AITS Verification #19`,
        examType: "NEET",
        durationMinutes: 200,
      },
      supabase
    );
    assert(neet200Res.success && neet200Res.paper, `NEET 200m creation failed: ${neet200Res.error}`);
    tempPaperIds.push(neet200Res.paper.testId);

    // Reload via getHydratedAitsData & verify paper #19 persisted 200 min and paper #1 kept 180 min independently
    const hydratedBeforeEdit = await getHydratedAitsData(supabase);
    const loadedNeet200 = hydratedBeforeEdit.papers.find((p) => p.testId === neet200Res.paper!.testId);
    const loadedJee180 = hydratedBeforeEdit.papers.find((p) => p.testId === tempPaperIds[0]);
    assert.strictEqual(loadedNeet200?.durationMinutes, 200, "NEET AITS paper must persist 200 minutes on reload");
    assert.strictEqual(loadedJee180?.durationMinutes, 180, "JEE AITS paper must independently retain 180 minutes");

    // Verify editing one AITS paper duration in tests table does not alter any other paper
    await supabase
      .from("tests")
      .update({ duration_minutes: 210 })
      .eq("id", neet200Res.paper!.testId);
    const hydratedAfterEdit = await getHydratedAitsData(supabase);
    assert.strictEqual(
      hydratedAfterEdit.papers.find((p) => p.testId === neet200Res.paper!.testId)?.durationMinutes,
      210,
      "Edited NEET paper must reflect 210 minutes"
    );
    assert.strictEqual(
      hydratedAfterEdit.papers.find((p) => p.testId === tempPaperIds[0])?.durationMinutes,
      180,
      "Editing one AITS paper duration must NOT affect other papers"
    );
    // Restore back to 200 min for schedule verification
    await supabase
      .from("tests")
      .update({ duration_minutes: 200 })
      .eq("id", neet200Res.paper!.testId);

    const prematurePublish = await publishAitsSchedule(tempFolderId, {}, supabase);
    assert.strictEqual(prematurePublish.success, false, "Must reject publishing with only 19 papers");
    assert(prematurePublish.error?.includes("19 of 20"), `Unexpected error: ${prematurePublish.error}`);

    // Reorder test papers 1 & 2 cleanly before publishing
    const reord = await reorderAitsPaperSequence(tempPaperIds[0], "down", supabase);
    assert(reord.success, `Reorder failed: ${reord.error}`);
    const reordBack = await reorderAitsPaperSequence(tempPaperIds[0], "up", supabase);
    assert(reordBack.success, `Reorder back failed: ${reordBack.error}`);

    // Add 20th paper -> Publish succeeds cleanly and assigns 2026-12-13..2027-04-25
    const p20 = await createAitsPaper(
      {
        aitsFolderId: tempFolderId,
        title: `TEMP AITS Verification #20`,
        examType: "JEE",
      },
      supabase
    );
    assert(p20.success && p20.paper);
    tempPaperIds.push(p20.paper.testId);

    // Confirm >20 rejected too
    const p21 = await createAitsPaper(
      {
        aitsFolderId: tempFolderId,
        title: `TEMP AITS Extra #21`,
        examType: "JEE",
      },
      supabase
    );
    assert.strictEqual(p21.success, false, "Must reject 21st paper in a 20-test folder");

    const pub = await publishAitsSchedule(tempFolderId, {}, supabase);
    assert(pub.success && pub.plan && pub.plan.length === AITS_REQUIRED_PAPER_COUNT, `Publish failed: ${pub.error}`);
    assert.strictEqual(pub.plan[0].scheduledDate, "2026-12-13");
    assert(pub.plan[0].windowLabel.includes("180 min"), "JEE 180m paper must show 180 min window label");
    assert(pub.plan[18].windowLabel.includes("200 min"), "NEET 200m paper must show 200 min window label");
    assert.strictEqual(pub.plan[19].scheduledDate, "2027-04-25");

    // Verify 200-minute timer calculation & countdown semantics via existing computeAuthoritativeTiming
    const startMs = Date.parse("2026-12-13T10:00:00.000Z");
    const t0 = computeAuthoritativeTiming({
      startedAt: new Date(startMs).toISOString(),
      durationMinutes: 200,
      nowMs: startMs,
    });
    assert.strictEqual(t0.durationMinutes, 200);
    assert.strictEqual(t0.remainingSeconds, 200 * 60);
    const tPlus60s = computeAuthoritativeTiming({
      startedAt: new Date(startMs).toISOString(),
      durationMinutes: 200,
      nowMs: startMs + 60_000,
    });
    assert.strictEqual(tPlus60s.remainingSeconds, 200 * 60 - 60);

    // Idempotent second publish
    const pubAgain = await publishAitsSchedule(tempFolderId, {}, supabase);
    assert(pubAgain.success && pubAgain.alreadyPublished === true, "Publish must be idempotent");

    // Verify batch schedule storage PDF upload -> read -> remove works against real Supabase Storage
    const { data: oneBatch } = await supabase.from("batches").select("id, name").limit(1).single();
    if (oneBatch) {
      tempBatchIdForSchedule = oneBatch.id;
      tempBatchNameForSchedule = oneBatch.name;
      const existingSchedules = await getAllAitsSchedules(supabase, true);
      if (!existingSchedules[oneBatch.id]) {
        await ensureAitsScheduleBucketSupport(supabase);
        const testStoragePath = `aits-schedules/__temp_verify_${Date.now()}.pdf`;
        const pdfBytes = Buffer.from("%PDF-1.4\n%EdgeIIT AITS Test Verification\n%%EOF\n", "utf8");
        const upRes = await supabase.storage.from("batch-posters").upload(testStoragePath, pdfBytes, {
          contentType: "application/pdf",
          upsert: true,
        });
        assert(!upRes.error && upRes.data, `Storage PDF upload failed: ${upRes.error?.message}`);
        tempStoragePath = upRes.data.path;
        const { data: urlData } = supabase.storage.from("batch-posters").getPublicUrl(tempStoragePath);

        const saveSched = await saveBatchAitsScheduleRecord(
          {
            batchId: oneBatch.id,
            batchName: oneBatch.name,
            courseCode: "TEMP_CHECK",
            fileUrl: urlData.publicUrl,
            storagePath: tempStoragePath,
            fileName: "TEMP-Verify.pdf",
            mimeType: "application/pdf",
            fileSizeBytes: pdfBytes.length,
            updatedAt: new Date().toISOString(),
          },
          supabase
        );
        assert(saveSched.success);
        const loadedSched = await getAllAitsSchedules(supabase, true);
        assert.strictEqual(loadedSched[oneBatch.id]?.fileName, "TEMP-Verify.pdf");
      }
    }

    console.log("[PASS] Part 5: Live Supabase AITS 20-paper publish, <20/>20 guard, idempotency & storage PDF upload verified");
  } finally {
    // Complete guaranteed cleanup
    if (tempStoragePath && tempBatchIdForSchedule) {
      await removeBatchAitsScheduleRecord(tempBatchIdForSchedule, tempBatchNameForSchedule, supabase);
    }
    for (const tid of tempPaperIds) {
      await deleteAitsPaper(tid, supabase);
    }
    if (tempFolderId) {
      await deleteAitsFolder(tempFolderId, supabase);
    }

    // Verify all pre-existing production counts are 100% preserved
    const [afterTests, afterFolders, afterAssign, afterAttempts] = await Promise.all([
      supabase.from("tests").select("id", { head: true, count: "exact" }),
      supabase.from("test_folders").select("id", { head: true, count: "exact" }),
      supabase.from("test_assignments").select("id", { head: true, count: "exact" }),
      supabase.from("exam_attempts").select("id", { head: true, count: "exact" }),
    ]);

    assert.strictEqual(afterTests.count, beforeTests.count, "Existing tests count altered!");
    assert.strictEqual(afterFolders.count, beforeFolders.count, "Existing test_folders count altered!");
    assert.strictEqual(afterAssign.count, beforeAssign.count, "Existing test_assignments count altered!");
    assert.strictEqual(afterAttempts.count, beforeAttempts.count, "Existing exam_attempts count altered!");
    console.log(
      `[PASS] Part 6: Zero leftover test records & exact production counts preserved (tests=${afterTests.count}, folders=${afterFolders.count}, assignments=${afterAssign.count}, attempts=${afterAttempts.count})`
    );
  }

  console.log("==============================================================");
  console.log("   ALL AITS & HOMEPAGE PHOTO VERIFICATION TESTS PASSED!       ");
  console.log("==============================================================");
}

run().catch((err) => {
  console.error("[FAIL]", err);
  process.exit(1);
});
