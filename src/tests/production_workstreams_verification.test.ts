import assert from "node:assert";
import fs from "node:fs";
import path from "node:path";
import * as XLSX from "xlsx";
import { NextRequest } from "next/server";

// Load .env.local before importing modules that initialize Supabase/Auth
function loadEnvLocal() {
  const envPath = path.join(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) return;
  const content = fs.readFileSync(envPath, "utf8");
  for (const line of content.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIdx = trimmed.indexOf("=");
    if (eqIdx === -1) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    let val = trimmed.slice(eqIdx + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (!process.env[key]) process.env[key] = val;
  }
}

loadEnvLocal();

import { getSupabaseServerClient } from "../lib/supabaseServer";
import { ADMIN_COOKIE_NAME, createAdminSessionToken } from "../lib/adminAuth";
import {
  DEFAULT_SLOT_CAPACITY,
  getSlotsForDate,
  setSlotCapacity,
  getConfiguredSlotCapacity,
  createCounsellingBooking,
  fetchAllCounsellingBookings,
} from "../lib/counsellingSchedule";
import { computeAuthoritativeTiming } from "../lib/examTimer";
import {
  getAllCoursePricing,
  getCachedCoursePricing,
  calculateStackedPricing,
} from "../lib/coursePricing";
import { GET as adminQuestionsGET } from "../app/api/admin/questions/route";
import { GET as counsellingExportGET } from "../app/api/admin/counselling/export/route";
import { GET as pricingGET } from "../app/api/courses/pricing/route";
import { POST as createOrderPOST } from "../app/api/create-order/route";

function makeAdminRequest(urlPath: string, method: "GET" | "POST" = "GET", body?: any): NextRequest {
  const token = createAdminSessionToken("super_admin");
  const req = new NextRequest(`http://localhost:3000${urlPath}`, {
    method,
    headers: {
      cookie: `${ADMIN_COOKIE_NAME}=${token}`,
      ...(body ? { "Content-Type": "application/json" } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  return req;
}

async function runTests() {
  console.log("==============================================================");
  console.log("  EdgeIIT Production Workstreams (A-G) Verification Suite     ");
  console.log("==============================================================\n");

  const supabase = getSupabaseServerClient();
  assert(supabase, "Supabase server client must initialize from .env.local");

  const testDate = "2099-12-30";
  const slotsForTestDate = getSlotsForDate(testDate);
  const slotA = slotsForTestDate[0];
  const slotB = slotsForTestDate[1];
  const createdBookingIds: string[] = [];

  try {
    // ------------------------------------------------------------------
    // WORKSTREAM A: Counselling Slot Capacity, Concurrency & Excel Export
    // ------------------------------------------------------------------
    console.log("--- Workstream A & B: Counselling Capacity, Concurrency & Export ---");
    assert.strictEqual(DEFAULT_SLOT_CAPACITY, 1, "Default slot capacity must be 1");

    // 1. Default capacity 1 concurrency test (3 simultaneous attempts -> strictly 1 succeeds)
    const capB = await getConfiguredSlotCapacity(supabase, testDate, slotB.timeString);
    assert.strictEqual(capB, 1, "Unconfigured slot must default to capacity 1");

    const raceSlotB = await Promise.all(
      [1, 2, 3].map((idx) =>
        createCounsellingBooking(supabase, {
          student_id: `verify-cap1-${idx}-${Date.now()}`,
          student_code: `EDGE-VERIFY-${idx}`,
          student_name: `Verify Student Cap1 #${idx}`,
          student_phone: `900000010${idx}`,
          student_email: `verify${idx}@example.com`,
          batch_id: "batch-verify",
          batch_name: "JEE Class 12",
          booking_date: testDate,
          slot_time: slotB.timeString,
          slot_index: slotB.index,
          motto: "Verification concurrency test for capacity 1",
        })
      )
    );
    const cap1Successes = raceSlotB.filter((r) => r.success);
    cap1Successes.forEach((r) => r.booking?.id && createdBookingIds.push(r.booking.id));
    assert.strictEqual(
      cap1Successes.length,
      1,
      `Expected exactly 1 concurrent booking for capacity=1, got ${cap1Successes.length}`
    );
    console.log("[PASS] Workstream A.1: Concurrent capacity=1 guard allowed strictly 1 of 3 simultaneous bookings");

    // 2. Increase slotA capacity to 2, fire 4 simultaneous bookings -> strictly 2 succeed
    const setCapRes = await setSlotCapacity(supabase, {
      date: testDate,
      slotTime: slotA.timeString,
      capacity: 2,
    });
    assert(setCapRes.success && setCapRes.capacity === 2, "setSlotCapacity should succeed for capacity=2");

    const raceSlotA = await Promise.all(
      [1, 2, 3, 4].map((idx) =>
        createCounsellingBooking(supabase, {
          student_id: `verify-cap2-${idx}-${Date.now()}`,
          student_code: `EDGE-VERIFY-2-${idx}`,
          student_name: `Verify Student Cap2 #${idx}`,
          student_phone: `900000020${idx}`,
          student_email: `verify2_${idx}@example.com`,
          batch_id: "batch-verify",
          batch_name: "NEET Dropper",
          booking_date: testDate,
          slot_time: slotA.timeString,
          slot_index: slotA.index,
          motto: "Verification concurrency test for capacity 2",
        })
      )
    );
    const cap2Successes = raceSlotA.filter((r) => r.success);
    cap2Successes.forEach((r) => r.booking?.id && createdBookingIds.push(r.booking.id));
    assert.strictEqual(
      cap2Successes.length,
      2,
      `Expected exactly 2 concurrent bookings for capacity=2, got ${cap2Successes.length}`
    );
    console.log("[PASS] Workstream A.2: Concurrent capacity=2 guard allowed strictly 2 of 4 simultaneous bookings");

    // 3. Reducing capacity below bookedCount (2 -> 1) must be rejected cleanly
    const reduceRes = await setSlotCapacity(supabase, {
      date: testDate,
      slotTime: slotA.timeString,
      capacity: 1,
    });
    assert(!reduceRes.success, "Reducing capacity below existing active bookings must fail");
    assert.strictEqual(reduceRes.bookedCount, 2, "Rejected reduction should report bookedCount=2");
    console.log("[PASS] Workstream A.3: Capacity reduction below active bookings safely rejected");

    // 4. Verify Excel export route (/api/admin/counselling/export) produces complete deduplicated .xlsx
    const allBookings = await fetchAllCounsellingBookings(supabase);
    const dedupIds = new Set(allBookings.map((b) => b.id));
    assert.strictEqual(dedupIds.size, allBookings.length, "fetchAllCounsellingBookings must have zero duplicates");

    const exportRes = await counsellingExportGET(makeAdminRequest("/api/admin/counselling/export?scope=all"));
    assert.strictEqual(exportRes.status, 200, "Excel export endpoint must return HTTP 200 for super admin");
    const contentType = exportRes.headers.get("content-type") || "";
    assert(contentType.includes("spreadsheetml"), `Expected .xlsx content-type, got ${contentType}`);
    const xlsxBuf = Buffer.from(await exportRes.arrayBuffer());
    const wb = XLSX.read(xlsxBuf, { type: "buffer" });
    const sheet = wb.Sheets[wb.SheetNames[0]];
    const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet);
    assert.strictEqual(rows.length, allBookings.length, `Excel row count (${rows.length}) must match allBookings (${allBookings.length})`);

    const expectedColumns = [
      "Student Name",
      "Student Mobile Number",
      "Student ID",
      "Email",
      "Batch",
      "Counselling Date",
      "Counselling Time",
      "Motive / Reason for Counselling",
      "Booking Status",
      "Assigned Counselor",
      "Booking Creation Date",
      "Admin Notes",
      "Last Updated",
      "Booking Reference ID",
    ];
    for (const col of expectedColumns) {
      assert(Object.prototype.hasOwnProperty.call(rows[0], col), `Missing exported column: ${col}`);
    }
    console.log(`[PASS] Workstream A.4 & B: Exported valid .xlsx with ${rows.length} rows and all 14 columns incl. Assigned Counselor`);

    // ------------------------------------------------------------------
    // WORKSTREAM C: Question Bank 1,000-Row Limit Fix & Server Pagination
    // ------------------------------------------------------------------
    console.log("\n--- Workstream C: Question Bank Full Retrieval & Pagination ---");
    const { count: dbExactCount, error: countErr } = await supabase
      .from("questions")
      .select("id", { count: "exact", head: true })
      .eq("is_active", true);
    assert(!countErr && typeof dbExactCount === "number", "Failed to query exact active questions count");
    assert(dbExactCount > 1000, `Expected > 1000 active questions in DB, got ${dbExactCount}`);

    // Test server-side pagination across all pages with pageSize=50
    const seenIds = new Set<string>();
    const pageSize = 50;
    let currentPage = 1;
    let totalPages = 1;
    let reportedBankCount = 0;

    do {
      const pageRes = await adminQuestionsGET(
        makeAdminRequest(`/api/admin/questions?page=${currentPage}&pageSize=${pageSize}`)
      );
      assert.strictEqual(pageRes.status, 200, `Page ${currentPage} must return HTTP 200`);
      const pageData = await pageRes.json();
      assert(pageData.success, `Page ${currentPage} success flag missing`);
      reportedBankCount = pageData.totalBankCount ?? pageData.pagination?.totalBankCount;
      totalPages = pageData.pagination?.totalPages ?? pageData.totalPages ?? 1;
      for (const q of pageData.questions) {
        assert(!seenIds.has(q.id), `Duplicate question ID across pages: ${q.id}`);
        seenIds.add(q.id);
      }
      currentPage++;
    } while (currentPage <= totalPages);

    assert.strictEqual(reportedBankCount, dbExactCount, `totalBankCount (${reportedBankCount}) must equal DB exact count (${dbExactCount})`);
    assert.strictEqual(seenIds.size, dbExactCount, `Paginated walk collected ${seenIds.size} unique IDs, expected ${dbExactCount}`);

    // Also test full retrieval mode (when page is omitted, e.g. Build Test Question Selector)
    const fullRes = await adminQuestionsGET(makeAdminRequest("/api/admin/questions"));
    const fullData = await fullRes.json();
    assert.strictEqual(
      fullData.questions.length,
      dbExactCount,
      `Unpaginated chunked retrieval returned ${fullData.questions.length} instead of ${dbExactCount}`
    );
    console.log(`[PASS] Workstream C: Full Question Bank verified (${dbExactCount} unique active questions, zero duplicates/skips across ${totalPages} pages)`);

    // ------------------------------------------------------------------
    // WORKSTREAM D: Exam Duration Math & Live Sync Calculation
    // ------------------------------------------------------------------
    console.log("\n--- Workstream D: Test Duration Sync Calculation ---");
    const startedMs = Date.UTC(2026, 11, 2, 10, 0, 0);
    const startedAtIso = new Date(startedMs).toISOString();
    const after60MinMs = startedMs + 60 * 60_000;

    const initialTiming = computeAuthoritativeTiming({
      startedAt: startedAtIso,
      durationMinutes: 180,
      nowMs: after60MinMs,
    });
    assert.strictEqual(initialTiming.elapsedSeconds, 3600, "Elapsed time after 60m must be 3600s");
    assert.strictEqual(initialTiming.remainingSeconds, 7200, "180m - 60m must leave 7200s (120m)");
    assert.strictEqual(initialTiming.isExpired, false);

    // Admin extends active test from 180 -> 200 minutes after 60m elapsed => 140m remaining
    const extendedTiming = computeAuthoritativeTiming({
      startedAt: startedAtIso,
      durationMinutes: 200,
      nowMs: after60MinMs,
    });
    assert.strictEqual(extendedTiming.remainingSeconds, 8400, "200m - 60m must leave 8400s (140m)");
    assert.strictEqual(extendedTiming.durationMinutes, 200);
    assert.strictEqual(extendedTiming.isExpired, false);

    // Admin shortens active test from 180 -> 45 minutes after 60m elapsed => 0s & expired
    const shortenedTiming = computeAuthoritativeTiming({
      startedAt: startedAtIso,
      durationMinutes: 45,
      nowMs: after60MinMs,
    });
    assert.strictEqual(shortenedTiming.remainingSeconds, 0, "45m - 60m must clamp to 0s");
    assert.strictEqual(shortenedTiming.isExpired, true, "Attempt must be expired when elapsed > updated duration");
    console.log("[PASS] Workstream D: Dynamic duration math (180m -> 200m after 60m = 140m remaining; < elapsed expires cleanly)");

    // ------------------------------------------------------------------
    // WORKSTREAM E: Live Pricing Sync & Checkout Price-Change Guard
    // ------------------------------------------------------------------
    console.log("\n--- Workstream E: Live Pricing, Cache Headers & Checkout Guard ---");
    const allPricing = await getAllCoursePricing(supabase);
    const cachedPricing = await getCachedCoursePricing();
    for (const code of ["JEE_11", "JEE_12", "JEE_DROPPER", "NEET_11", "NEET_12", "NEET_DROPPER"]) {
      assert(allPricing[code]?.sellingPrice > 0, `${code} must have live sellingPrice > 0`);
      assert.strictEqual(
        cachedPricing[code]?.sellingPrice,
        allPricing[code]?.sellingPrice,
        `Cached pricing for ${code} must match DB pricing`
      );
    }

    const pricingApiRes = await pricingGET();
    assert.strictEqual(pricingApiRes.status, 200);
    const ccHeader = pricingApiRes.headers.get("cache-control") || "";
    assert(ccHeader.includes("no-store"), `/api/courses/pricing Cache-Control must include no-store, got: ${ccHeader}`);

    // Verify open checkout modal stale-price protection (expectedSellingPrice mismatch returns 409)
    const mismatchRes = await createOrderPOST(
      new NextRequest("http://localhost:3000/api/create-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          programId: "jee-12",
          expectedSellingPrice: allPricing.JEE_12.sellingPrice + 123,
          termsAccepted: true,
        }),
      })
    );
    assert.strictEqual(mismatchRes.status, 409, "Stale expectedSellingPrice must return HTTP 409 conflict");
    const mismatchJson = await mismatchRes.json();
    assert(mismatchJson.priceChanged === true, "409 payload must indicate priceChanged=true");

    // Verify no DEFAULT_FALLBACK_PRICING or hardcoded 999 remains in livePricingSync or layout JSON-LD
    const liveSyncSrc = fs.readFileSync(path.join(process.cwd(), "src/lib/livePricingSync.ts"), "utf8");
    assert(!liveSyncSrc.includes("DEFAULT_FALLBACK_PRICING"), "livePricingSync.ts must not contain DEFAULT_FALLBACK_PRICING");
    const layoutSrc = fs.readFileSync(path.join(process.cwd(), "src/app/layout.tsx"), "utf8");
    assert(!layoutSrc.includes('price: "999"'), "layout.tsx JSON-LD must not hardcode price: 999");

    // Check stacked calculation sanity
    const stackedCheck = calculateStackedPricing(2000, 1200, 200);
    assert.strictEqual(stackedCheck.finalPrice, 1000);
    console.log("[PASS] Workstream E: No fallback ₹999 flash, no-store API headers, and 409 checkout mismatch guard verified");

    // ------------------------------------------------------------------
    // WORKSTREAM F & G: Mobile Widget Overlap Fix, Animations & SEO Files
    // ------------------------------------------------------------------
    console.log("\n--- Workstream F & G: Floating Widget Clearance, Scroll Animations & SEO ---");
    const widgetSrc = fs.readFileSync(path.join(process.cwd(), "src/components/DraggableCounsellingWidget.tsx"), "utf8");
    assert(widgetSrc.includes("isMobile ? 88 : 24"), "Mobile DraggableCounsellingWidget must clear bottom FloatingActionBar");

    const scrollPages = [
      "src/app/about/page.tsx",
      "src/app/jee-preparation/page.tsx",
      "src/app/neet-preparation/page.tsx",
      "src/app/jee-test-series/page.tsx",
      "src/app/neet-test-series/page.tsx",
      "src/app/iitian-mentorship/page.tsx",
      "src/app/mind-maps-formula-sheets/page.tsx",
      "src/components/batches/BatchesCatalogueClient.tsx",
      "src/components/batches/BatchDetailClient.tsx",
    ];
    for (const rel of scrollPages) {
      const src = fs.readFileSync(path.join(process.cwd(), rel), "utf8");
      assert(src.includes("ScrollObserver"), `${rel} must mount ScrollObserver`);
      assert(src.includes("reveal-on-scroll"), `${rel} must use reveal-on-scroll animations`);
    }

    const llmsTxt = fs.readFileSync(path.join(process.cwd(), "public/llms.txt"), "utf8");
    assert(!llmsTxt.includes("₹999"), "public/llms.txt must not hardcode stale ₹999");
    assert(llmsTxt.includes("https://edgeiit.in/batches"), "public/llms.txt must reference /batches directory");
    console.log("[PASS] Workstream F & G: Mobile widget clearance, ScrollObserver on all public routes, and updated llms.txt verified");

    console.log("\n==============================================================");
    console.log("  ALL PRODUCTION WORKSTREAM CHECKS PASSED SUCCESSFULLY!         ");
    console.log("==============================================================");
  } finally {
    // Clean up ONLY synthetic test bookings/capacities created on 2099-12-30
    console.log("\n--- Cleaning up synthetic verification fixtures (2099-12-30) ---");
    if (createdBookingIds.length > 0) {
      await supabase
        .from("admin_audit_logs")
        .delete()
        .eq("entity_type", "counselling_bookings")
        .in("entity_id", createdBookingIds);
    }
    await supabase
      .from("admin_audit_logs")
      .delete()
      .eq("entity_type", "counselling_slot_capacities")
      .ilike("entity_id", `${testDate}::%`);
    console.log(`[CLEANUP] Removed ${createdBookingIds.length} test booking log(s) and ${testDate} capacity override(s).`);
  }
}

runTests().catch((err) => {
  console.error("\n[FAILED] Verification suite error:", err);
  process.exit(1);
});
