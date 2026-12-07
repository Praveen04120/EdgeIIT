import assert from "node:assert";
import fs from "node:fs";
import path from "node:path";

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

import { NextRequest } from "next/server";
import { middleware } from "../middleware";
import {
  ADMIN_COOKIE_NAME,
  createAdminSessionToken,
  getAdminSession,
} from "../lib/adminAuth";
import {
  GET as aitsGet,
  POST as aitsPost,
  PUT as aitsPut,
  DELETE as aitsDelete,
} from "../app/api/admin/aits/route";
import {
  GET as testsGet,
  PUT as testsPut,
} from "../app/api/admin/tests/route";
import { getSupabaseServerClient } from "../lib/supabaseServer";

function makeRequest(
  urlPath: string,
  options: {
    method?: string;
    token?: string;
    body?: unknown;
  } = {}
): NextRequest {
  const url = `http://localhost:3000${urlPath}`;
  const headers = new Headers();
  if (options.token) {
    headers.set("cookie", `${ADMIN_COOKIE_NAME}=${options.token}`);
  }
  if (options.body !== undefined) {
    headers.set("content-type", "application/json");
  }
  return new NextRequest(url, {
    method: options.method || "GET",
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });
}

async function run() {
  console.log("=================================================================");
  console.log("   EdgeIIT Test Manager AITS Access & Sync Verification Suite    ");
  console.log("=================================================================\n");

  const superToken = createAdminSessionToken("super_admin");
  const testManagerToken = createAdminSessionToken("test_manager");

  assert.strictEqual(getAdminSession(superToken).role, "super_admin");
  assert.strictEqual(getAdminSession(testManagerToken).role, "test_manager");
  console.log("[PASS] Signed admin session tokens work for both super_admin and test_manager");

  // -------------------------------------------------------------------------
  // 1. Middleware Authorization Matrix
  // -------------------------------------------------------------------------
  console.log("\n--- 1. Edge Middleware Role & Route Enforcement ---");

  // Unauthenticated API -> 401
  {
    const res = await middleware(makeRequest("/api/admin/aits"));
    assert.strictEqual(res.status, 401, "Unauthenticated /api/admin/aits must return 401");
  }

  // Test Manager ALLOWED API routes (must pass middleware with x-middleware-next: 1)
  const allowedApiPaths = [
    "/api/admin/aits",
    "/api/admin/aits/check",
    "/api/admin/tests",
    "/api/admin/tests/folders",
    "/api/admin/tests/paper-editor",
    "/api/admin/tests/reshuffle-section",
    "/api/admin/questions",
    "/api/admin/upload-image",
    "/api/admin/session",
  ];
  for (const apiPath of allowedApiPaths) {
    for (const method of ["GET", "POST", "PUT", "DELETE"]) {
      const res = await middleware(makeRequest(apiPath, { method, token: testManagerToken }));
      assert.strictEqual(
        res.headers.get("x-middleware-next"),
        "1",
        `Test Manager must be allowed on ${method} ${apiPath} (got status=${res.status})`
      );
    }
  }
  console.log(`[PASS] Test Manager allowed across all ${allowedApiPaths.length} Test & AITS API endpoints`);

  // Test Manager DENIED API routes (must reject with 403 JSON)
  const deniedApiPaths = [
    "/api/admin/tests/assignments",
    "/api/admin/batches",
    "/api/admin/batches/aits-schedule",
    "/api/admin/students",
    "/api/admin/coupons",
    "/api/admin/counselling",
    "/api/admin/courses",
    "/api/admin/mentors",
    "/api/admin/stats",
    "/api/admin/payments",
  ];
  for (const apiPath of deniedApiPaths) {
    const res = await middleware(makeRequest(apiPath, { method: "GET", token: testManagerToken }));
    assert.strictEqual(res.status, 403, `Test Manager must get 403 on ${apiPath}`);
    const body = await res.json();
    assert.strictEqual(body.success, false);
  }
  console.log(`[PASS] Test Manager strictly blocked (403) on all ${deniedApiPaths.length} restricted APIs`);

  // Test Manager UI page boundaries
  {
    const okTests = await middleware(
      makeRequest("/AB/BC/CD/admin/tests?tab=aits", { token: testManagerToken })
    );
    assert.strictEqual(
      okTests.headers.get("x-middleware-next"),
      "1",
      "Test Manager must be allowed on /AB/BC/CD/admin/tests?tab=aits"
    );

    const deniedPages = [
      "/AB/BC/CD/admin",
      "/AB/BC/CD/admin/students",
      "/AB/BC/CD/admin/batches",
      "/AB/BC/CD/admin/coupons",
      "/AB/BC/CD/admin/counselling",
      "/AB/BC/CD/admin/mentors",
      "/AB/BC/CD/admin/settings",
    ];
    for (const pagePath of deniedPages) {
      const res = await middleware(makeRequest(pagePath, { token: testManagerToken }));
      assert.strictEqual(res.status, 307, `Test Manager UI redirect expected on ${pagePath}`);
      const location = res.headers.get("location") || "";
      assert(
        location.endsWith("/AB/BC/CD/admin/tests"),
        `Redirect target on ${pagePath} must be /AB/BC/CD/admin/tests, got ${location}`
      );
    }
    console.log("[PASS] Test Manager UI boundary enforced (/AB/BC/CD/admin/tests allowed, all other admin pages redirected)");
  }

  // -------------------------------------------------------------------------
  // 2. Real /api/admin/aits + /api/admin/tests Dual-Role Synchronization & Cleanup
  // -------------------------------------------------------------------------
  console.log("\n--- 2. Real API Route Handlers & Dual-Role Synchronization ---");

  const supabase = getSupabaseServerClient();
  assert(supabase, "Supabase client must be configured in .env.local for live API verification");

  const [{ count: baselineTestsCount }, { count: baselineFoldersCount }] = await Promise.all([
    supabase.from("tests").select("*", { count: "exact", head: true }),
    supabase.from("test_folders").select("*", { count: "exact", head: true }),
  ]);

  let tempFolderId: string | null = null;
  const tempPaperIds: string[] = [];
  const createdEntityIds: string[] = [];

  try {
    // 2A. Compare Super Admin vs Test Manager initial AITS view
    const unauthRes = await aitsGet(makeRequest("/api/admin/aits"));
    assert.strictEqual(unauthRes.status, 401, "Route handler rejects unauthenticated GET");

    const saInitRes = await aitsGet(makeRequest("/api/admin/aits", { token: superToken }));
    assert.strictEqual(saInitRes.status, 200);
    const saInitData = await saInitRes.json();
    assert.strictEqual(saInitData.success, true);

    const tmInitRes = await aitsGet(makeRequest("/api/admin/aits", { token: testManagerToken }));
    assert.strictEqual(tmInitRes.status, 200, "Test Manager GET /api/admin/aits must return 200");
    const tmInitData = await tmInitRes.json();
    assert.strictEqual(tmInitData.success, true);

    assert.strictEqual(
      tmInitData.folders.length,
      saInitData.folders.length,
      "Test Manager must see the exact same count of AITS folders as Super Admin"
    );
    assert(
      tmInitData.folders.length >= 4,
      `Expected at least 4 existing AITS folders, got ${tmInitData.folders.length}`
    );
    assert.strictEqual(
      tmInitData.papers.length,
      saInitData.papers.length,
      "Test Manager must see the exact same count of AITS papers as Super Admin"
    );
    assert.deepStrictEqual(
      tmInitData.folders.map((f: any) => f.id),
      saInitData.folders.map((f: any) => f.id),
      "Folder IDs must match between Super Admin and Test Manager"
    );
    assert.deepStrictEqual(
      tmInitData.batches,
      [],
      "Test Manager AITS API response must NOT expose batches"
    );
    assert.deepStrictEqual(
      tmInitData.schedules,
      {},
      "Test Manager AITS API response must NOT expose batch schedule attachments"
    );
    assert(
      tmInitData.folders.every((f: any) => Array.isArray(f.assignedBatchIds) && f.assignedBatchIds.length === 0),
      "Test Manager folder records must redact assignedBatchIds"
    );
    console.log(
      `[PASS] Both roles view identical AITS catalog (${tmInitData.folders.length} folders, ${tmInitData.papers.length} papers); batches redacted for Test Manager`
    );

    // 2B. Super Admin creates a temporary custom folder with batch assignment + paper 1
    const dummyBatchId = "00000000-0000-0000-0000-000000000999";
    const tempFolderName = `__TMP_AITS_SYNC_${Date.now()}`;
    const createFolderRes = await aitsPost(
      makeRequest("/api/admin/aits", {
        method: "POST",
        token: superToken,
        body: {
          action: "create_folder",
          name: tempFolderName,
          description: "Initial SA folder description",
          examCategory: "NEET",
          assignedBatchIds: [dummyBatchId],
        },
      })
    );
    assert.strictEqual(createFolderRes.status, 200);
    const createFolderJson = await createFolderRes.json();
    assert.strictEqual(createFolderJson.success, true);
    tempFolderId = createFolderJson.folder.id;
    createdEntityIds.push(tempFolderId as string);
    assert.deepStrictEqual(createFolderJson.folder.assignedBatchIds, [dummyBatchId]);

    const saCreatePaperRes = await aitsPost(
      makeRequest("/api/admin/aits", {
        method: "POST",
        token: superToken,
        body: {
          action: "create_paper",
          aitsFolderId: tempFolderId,
          title: "__TMP_SA_AITS_Paper_1",
          examType: "NEET",
          durationMinutes: 200,
          totalMarks: 720,
          defaultPositiveMarks: 4,
          defaultNegativeMarks: 1,
        },
      })
    );
    assert.strictEqual(saCreatePaperRes.status, 200);
    const saCreatePaperJson = await saCreatePaperRes.json();
    assert.strictEqual(saCreatePaperJson.success, true);
    const saPaperId = saCreatePaperJson.paper.testId;
    tempPaperIds.push(saPaperId);
    createdEntityIds.push(saPaperId);

    // Test Manager reloads GET /api/admin/aits and verifies immediate visibility + batch redaction
    const tmAfterSaRes = await aitsGet(makeRequest("/api/admin/aits", { token: testManagerToken }));
    const tmAfterSa = await tmAfterSaRes.json();
    const tmVisibleFolder = tmAfterSa.folders.find((f: any) => f.id === tempFolderId);
    const tmVisiblePaper = tmAfterSa.papers.find((p: any) => p.testId === saPaperId);
    assert(tmVisibleFolder, "Test Manager must see folder created by Super Admin");
    assert.deepStrictEqual(
      tmVisibleFolder.assignedBatchIds,
      [],
      "assignedBatchIds must stay redacted from Test Manager"
    );
    assert(tmVisiblePaper, "Test Manager must see AITS paper created by Super Admin");
    assert.strictEqual(tmVisiblePaper.durationMinutes, 200);
    console.log("[PASS] Super Admin folder/paper creation immediately visible to Test Manager (batch IDs redacted)");

    // 2C. Test Manager edits folder description (trying spoofed assignedBatchIds must not overwrite SA's!)
    const tmUpdateFolderRes = await aitsPut(
      makeRequest("/api/admin/aits", {
        method: "PUT",
        token: testManagerToken,
        body: {
          folderId: tempFolderId,
          description: "Updated cleanly by Test Manager",
          assignedBatchIds: ["spoofed-batch-id"],
        },
      })
    );
    assert.strictEqual(tmUpdateFolderRes.status, 200);
    const tmUpdateFolderJson = await tmUpdateFolderRes.json();
    assert.strictEqual(tmUpdateFolderJson.success, true);
    assert.strictEqual(tmUpdateFolderJson.folder.description, "Updated cleanly by Test Manager");
    assert.deepStrictEqual(tmUpdateFolderJson.folder.assignedBatchIds, []);

    // Verify Super Admin sees updated description AND original batch assignment preserved
    const saVerifyFolderRes = await aitsGet(makeRequest("/api/admin/aits", { token: superToken }));
    const saVerifyFolderJson = await saVerifyFolderRes.json();
    const saFolderAfterTmEdit = saVerifyFolderJson.folders.find((f: any) => f.id === tempFolderId);
    assert.strictEqual(saFolderAfterTmEdit.description, "Updated cleanly by Test Manager");
    assert.deepStrictEqual(
      saFolderAfterTmEdit.assignedBatchIds,
      [dummyBatchId],
      "Super Admin assignedBatchIds must remain intact when Test Manager edits folder"
    );
    console.log("[PASS] Test Manager folder edit synced to Super Admin while preserving Super Admin batch assignments");

    // 2D. Test Manager creates Paper 2, edits duration/title via PUT /api/admin/tests, reorders sequence
    const tmCreatePaperRes = await aitsPost(
      makeRequest("/api/admin/aits", {
        method: "POST",
        token: testManagerToken,
        body: {
          action: "create_paper",
          aitsFolderId: tempFolderId,
          title: "__TMP_TM_AITS_Paper_2",
          examType: "NEET",
          durationMinutes: 180,
          totalMarks: 720,
        },
      })
    );
    assert.strictEqual(tmCreatePaperRes.status, 200);
    const tmCreatePaperJson = await tmCreatePaperRes.json();
    assert.strictEqual(tmCreatePaperJson.success, true);
    const tmPaperId = tmCreatePaperJson.paper.testId;
    tempPaperIds.push(tmPaperId);
    createdEntityIds.push(tmPaperId);
    assert.strictEqual(tmCreatePaperJson.paper.sequenceNumber, 2);

    // Edit title + duration via PUT /api/admin/tests (same endpoint Question/AITS Edit Modal uses)
    const tmEditTestRes = await testsPut(
      makeRequest("/api/admin/tests", {
        method: "PUT",
        token: testManagerToken,
        body: {
          id: tmPaperId,
          title: "__TMP_TM_AITS_Paper_2_Updated",
          duration_minutes: 200,
        },
      })
    );
    assert.strictEqual(tmEditTestRes.status, 200);
    const tmEditTestJson = await tmEditTestRes.json();
    assert.strictEqual(tmEditTestJson.success, true);

    // Reorder paper 2 up to sequence 1
    const tmReorderRes = await aitsPost(
      makeRequest("/api/admin/aits", {
        method: "POST",
        token: testManagerToken,
        body: {
          action: "reorder_paper",
          testId: tmPaperId,
          direction: "up",
        },
      })
    );
    assert.strictEqual(tmReorderRes.status, 200);
    assert.strictEqual((await tmReorderRes.json()).success, true);

    // Regular Tests endpoint remains operational for Test Manager
    const tmRegularTestsRes = await testsGet(makeRequest("/api/admin/tests", { token: testManagerToken }));
    assert.strictEqual(tmRegularTestsRes.status, 200);
    assert.strictEqual((await tmRegularTestsRes.json()).success, true);

    // Verify Super Admin immediately sees Test Manager's paper, updated title/duration & swapped sequence
    const saFinalSyncRes = await aitsGet(makeRequest("/api/admin/aits", { token: superToken }));
    const saFinalSync = await saFinalSyncRes.json();
    const syncedTmPaper = saFinalSync.papers.find((p: any) => p.testId === tmPaperId);
    const syncedSaPaper = saFinalSync.papers.find((p: any) => p.testId === saPaperId);
    assert(syncedTmPaper && syncedSaPaper, "Both papers must appear for Super Admin");
    assert.strictEqual(syncedTmPaper.title, "__TMP_TM_AITS_Paper_2_Updated");
    assert.strictEqual(syncedTmPaper.durationMinutes, 200);
    assert.strictEqual(syncedTmPaper.sequenceNumber, 1);
    assert.strictEqual(syncedSaPaper.sequenceNumber, 2);
    console.log("[PASS] Test Manager paper create/edit/reorder cleanly synced to Super Admin + regular Tests operational");

    // 2E. Test Manager deletes papers + custom folder via DELETE /api/admin/aits
    for (const pid of [...tempPaperIds].reverse()) {
      const delPaperRes = await aitsDelete(
        makeRequest(`/api/admin/aits?test_id=${encodeURIComponent(pid)}`, {
          method: "DELETE",
          token: testManagerToken,
        })
      );
      assert.strictEqual(delPaperRes.status, 200, `Test Manager delete paper ${pid} must succeed`);
      assert.strictEqual((await delPaperRes.json()).success, true);
    }
    assert(tempFolderId, "Temporary folder ID must be present before deletion");
    const delFolderRes = await aitsDelete(
      makeRequest(`/api/admin/aits?folder_id=${encodeURIComponent(tempFolderId)}`, {
        method: "DELETE",
        token: testManagerToken,
      })
    );
    assert.strictEqual(delFolderRes.status, 200, "Test Manager delete empty custom folder must succeed");
    assert.strictEqual((await delFolderRes.json()).success, true);
    tempPaperIds.length = 0;
    tempFolderId = null;
    console.log("[PASS] Test Manager deleted temporary AITS papers & custom folder via API");
  } finally {
    // Safety cleanup in case any assertion aborted early
    for (const pid of tempPaperIds) {
      await aitsDelete(
        makeRequest(`/api/admin/aits?test_id=${encodeURIComponent(pid)}`, {
          method: "DELETE",
          token: superToken,
        })
      ).catch(() => {});
    }
    if (tempFolderId) {
      await aitsDelete(
        makeRequest(`/api/admin/aits?folder_id=${encodeURIComponent(tempFolderId)}`, {
          method: "DELETE",
          token: superToken,
        })
      ).catch(() => {});
    }

    // Remove temporary audit log entries created solely by this synthetic verification
    if (createdEntityIds.length > 0) {
      await supabase
        .from("admin_audit_logs")
        .delete()
        .in("entity_id", createdEntityIds);
    }
    await supabase
      .from("admin_audit_logs")
      .delete()
      .or("details->>name.like.__TMP_AITS_SYNC_%,details->>title.like.__TMP_%");
  }

  // Confirm DB counts match baseline verbatim
  const [{ count: afterTestsCount }, { count: afterFoldersCount }] = await Promise.all([
    supabase.from("tests").select("*", { count: "exact", head: true }),
    supabase.from("test_folders").select("*", { count: "exact", head: true }),
  ]);
  assert.strictEqual(afterTestsCount, baselineTestsCount, "tests row count must equal pre-test baseline");
  assert.strictEqual(afterFoldersCount, baselineFoldersCount, "test_folders row count must equal pre-test baseline");
  console.log(
    `[PASS] Database state verified clean (tests=${afterTestsCount}, test_folders=${afterFoldersCount})`
  );

  console.log("\n=================================================================");
  console.log("   ALL TEST MANAGER AITS PERMISSION CHECKS PASSED CLEANLY         ");
  console.log("=================================================================");
}

run().catch((err) => {
  console.error("\n[FAIL]", err);
  process.exit(1);
});
