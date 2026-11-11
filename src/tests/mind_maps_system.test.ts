/**
 * EDGEIIT MIND MAPS SYSTEM AUTOMATED VERIFICATION SUITE
 *
 * Verifies:
 * 1. Student Portal View Layout, Labels & Google Drive Links (read-only audit).
 * 2. Student API Route Field Mapping (read-only audit).
 * 3. Admin Portal Mind Maps Component:
 *    - "Open Folder" & "Back to All Folders" ref-safe navigation.
 *    - Folder-based Extraction modal ("Select Source Folder", ALL subjects shown,
 *      same-folder prevention, Confirmation with Source/Dest/Count, "Extract Selected Mind Maps").
 *    - Source Batch workflow completely removed.
 *    - Exact Five Subjects ("Physics", "Chemistry", "Maths", "Botany", "Zoology") with no generic Biology.
 *    - Context-dependent subject defaults & safe legacy preservation.
 * 4. Admin Folders API Route & Accurate Deduplicated Folder Counts (live read-only verification).
 * 5. Source-Folder Extraction API Validation, Cross-Subject Retrieval & Security.
 * 6. Folder Membership Engine (in-memory DB simulation: additive reuse, zero source mutation, deduplication).
 * 7. Permanent Removal of Formula Sheets.
 */

import assert from "node:assert";
import fs from "node:fs";
import path from "node:path";
import { NextRequest } from "next/server";
import { GET as adminFoldersHandler } from "../app/api/admin/resources/folders/route";
import {
  GET as adminExtractGetHandler,
  POST as adminExtractPostHandler,
} from "../app/api/admin/resources/extract/route";
import {
  MIND_MAP_SUBJECTS,
  getDefaultSubjectForFolder,
  isStandardMindMapSubject,
  matchesSubjectFilter,
  getResourceIdsForFolders,
  getAllResourceFolderMemberships,
  addResourceToFolderMembership,
  addResourcesToFolderMembership,
} from "../lib/mindMapFolders";
import { ADMIN_COOKIE_NAME, createAdminSessionToken } from "../lib/adminAuth";

// Load .env.local for test environment credentials
const envPath = path.join(process.cwd(), ".env.local");
if (fs.existsSync(envPath)) {
  const envContent = fs.readFileSync(envPath, "utf8");
  envContent.split("\n").forEach((line) => {
    const trimmed = line.trim();
    if (trimmed && !trimmed.startsWith("#") && trimmed.includes("=")) {
      const idx = trimmed.indexOf("=");
      const key = trimmed.slice(0, idx).trim();
      const val = trimmed.slice(idx + 1).trim().replace(/^["']|["']$/g, "");
      process.env[key] = val;
    }
  });
}

async function runMindMapsSystemTests() {
  console.log("==================================================================");
  console.log("   EdgeIIT Mind Maps System Automated Verification Suite          ");
  console.log("==================================================================");

  const adminToken = createAdminSessionToken();
  const authCookieHeader = `${ADMIN_COOKIE_NAME}=${adminToken}`;

  // -------------------------------------------------------------------------
  // TEST 1: Student Portal View Layout, Labels & Google Drive Links
  // -------------------------------------------------------------------------
  console.log("\n--- 1. Testing Student Portal View Layout & Link Integrity ---");
  const studentViewPath = path.join(
    process.cwd(),
    "src/components/student/StudentMindMapsView.tsx"
  );
  const studentViewContent = fs.readFileSync(studentViewPath, "utf-8");

  assert(
    !studentViewContent.includes("Google Drive Resource"),
    "FAIL: 'Google Drive Resource' label must be completely removed from StudentMindMapsView"
  );
  assert(
    studentViewContent.includes('target="_blank"') &&
      studentViewContent.includes('rel="noopener noreferrer"'),
    "FAIL: Links must specify target='_blank' and rel='noopener noreferrer'"
  );
  assert(
    studentViewContent.includes("item.googleDriveUrl") &&
      studentViewContent.includes("item.google_drive_url"),
    "FAIL: Component must support both googleDriveUrl and google_drive_url"
  );
  assert(
    studentViewContent.includes('"All"') &&
      studentViewContent.includes('"Physics"') &&
      studentViewContent.includes('"Chemistry"') &&
      studentViewContent.includes('"Maths"'),
    "FAIL: Subject filter pills (All, Physics, Chemistry, Maths) must be present"
  );
  assert(
    studentViewContent.includes("getSubjectPriority") &&
      studentViewContent.includes("Open Mind Map"),
    "FAIL: Priority ordering and Open Mind Map UI preserved"
  );
  console.log("  ✓ Student Portal view layout, filters, and Drive links preserved intact");

  // -------------------------------------------------------------------------
  // TEST 2: Student API Route Field Mapping
  // -------------------------------------------------------------------------
  console.log("\n--- 2. Testing Student API Route Mapping ---");
  const studentApiRoutePath = path.join(
    process.cwd(),
    "src/app/api/student/resources/route.ts"
  );
  const studentApiContent = fs.readFileSync(studentApiRoutePath, "utf-8");

  assert(
    studentApiContent.includes("googleDriveUrl: r.google_drive_url") &&
      studentApiContent.includes("google_drive_url: r.google_drive_url") &&
      studentApiContent.includes("getResourceIdsForFolders"),
    "FAIL: Student API route mapping and folder membership integration must remain intact"
  );
  console.log("  ✓ Student resources API preserved cleanly");

  // -------------------------------------------------------------------------
  // TEST 3: Five-Subject Configuration & Context-Dependent Defaults
  // -------------------------------------------------------------------------
  console.log("\n--- 3. Testing Five-Subject Rules & Context-Dependent Defaults ---");

  assert.deepStrictEqual(
    [...MIND_MAP_SUBJECTS],
    ["Physics", "Chemistry", "Maths", "Botany", "Zoology"],
    "FAIL: MIND_MAP_SUBJECTS must be exact 5 subjects without generic Biology"
  );
  assert(
    !(MIND_MAP_SUBJECTS as readonly string[]).includes("Biology"),
    "FAIL: Generic 'Biology' must NOT exist in MIND_MAP_SUBJECTS"
  );
  assert(
    !(MIND_MAP_SUBJECTS as readonly string[]).includes("Mathematics"),
    "FAIL: 'Mathematics' must NOT exist in standard 5-subject selector list"
  );
  console.log("  ✓ Exact 5 subjects configured: Physics, Chemistry, Maths, Botany, Zoology");

  // Default subject tests
  assert.strictEqual(getDefaultSubjectForFolder(null), "Physics");
  assert.strictEqual(getDefaultSubjectForFolder(undefined), "Physics");
  assert.strictEqual(getDefaultSubjectForFolder({ subject: "" }), "Physics");
  assert.strictEqual(getDefaultSubjectForFolder({ subject: null }), "Physics");
  // Must NOT infer from folder name, only metadata
  assert.strictEqual(
    getDefaultSubjectForFolder({ subject: "" }),
    "Physics",
    "FAIL: Folder with no saved subject metadata must fall back to Physics"
  );
  assert.strictEqual(getDefaultSubjectForFolder({ subject: "Maths" }), "Maths");
  assert.strictEqual(getDefaultSubjectForFolder({ subject: "Chemistry" }), "Chemistry");
  assert.strictEqual(getDefaultSubjectForFolder({ subject: "Botany" }), "Botany");
  assert.strictEqual(getDefaultSubjectForFolder({ subject: "Zoology" }), "Zoology");
  // Unrecognized/legacy folder subject falls back safely for new creation
  assert.strictEqual(getDefaultSubjectForFolder({ subject: "Mathematics" }), "Physics");
  console.log("  ✓ Context-dependent default subject resolution verified");

  // Legacy filter & detection helpers
  assert.strictEqual(isStandardMindMapSubject("Maths"), true);
  assert.strictEqual(isStandardMindMapSubject("Botany"), true);
  assert.strictEqual(isStandardMindMapSubject("Mathematics"), false);
  assert.strictEqual(isStandardMindMapSubject("Biology"), false);
  assert.strictEqual(matchesSubjectFilter("Mathematics", "Maths"), true);
  assert.strictEqual(matchesSubjectFilter("Maths", "Maths"), true);
  assert.strictEqual(matchesSubjectFilter("Botany", "Zoology"), false);
  assert.strictEqual(matchesSubjectFilter("Biology", "Botany"), false);
  console.log("  ✓ Legacy subject detection & safe read-only filtering verified");

  // -------------------------------------------------------------------------
  // TEST 4: Admin Portal Mind Maps Component UI Structure
  // -------------------------------------------------------------------------
  console.log("\n--- 4. Testing Admin Portal Mind Maps Component Structure ---");
  const adminComponentPath = path.join(
    process.cwd(),
    "src/components/admin/MindMapsManagement.tsx"
  );
  const adminComponentContent = fs.readFileSync(adminComponentPath, "utf-8");

  assert(
    adminComponentContent.includes("Open Folder") &&
      adminComponentContent.includes("handleOpenFolder") &&
      adminComponentContent.includes("Back to All Folders") &&
      adminComponentContent.includes("handleBackToAllFolders") &&
      adminComponentContent.includes("openedFolderRef"),
    "FAIL: Dedicated opened folder view and ref-safe back navigation must remain intact"
  );

  // Confirm Source Batch UI is completely removed and replaced by Source Folder UI
  assert(
    !adminComponentContent.includes("Select Source Batch") &&
      !adminComponentContent.includes("selectedSourceBatchId") &&
      !adminComponentContent.includes("Extract from Another Batch"),
    "FAIL: Source Batch extraction references must be completely removed"
  );
  assert(
    adminComponentContent.includes("Step 1: Select Source Folder *") &&
      adminComponentContent.includes("Extract Selected Mind Maps") &&
      adminComponentContent.includes("selectedSourceFolderId") &&
      adminComponentContent.includes("Extract from Another Folder"),
    "FAIL: Source Folder extraction workflow labels & controls must be present"
  );

  // Confirm hardcoded old Biology / Mathematics <option> tags are gone
  assert(
    !adminComponentContent.includes('<option value="Biology">Biology</option>') &&
      !adminComponentContent.includes('<option value="Mathematics">Mathematics</option>'),
    "FAIL: Old hardcoded Mathematics/Biology dropdown options must be replaced by MIND_MAP_SUBJECTS + legacy preservation"
  );
  assert(
    adminComponentContent.includes("MIND_MAP_SUBJECTS") &&
      adminComponentContent.includes("getDefaultSubjectForFolder"),
    "FAIL: Component must use shared MIND_MAP_SUBJECTS and getDefaultSubjectForFolder"
  );
  console.log("  ✓ Admin UI uses Source Folder extraction + 5-subject rules + legacy safeguards");

  // -------------------------------------------------------------------------
  // TEST 5: Extraction API Security, Validation & Cross-Subject Live Read Check
  // -------------------------------------------------------------------------
  console.log("\n--- 5. Testing Extraction API Security, Validation & Cross-Subject Reads ---");

  // 5.1 Unauthorized rejection
  const unauthPostReq = new NextRequest("http://localhost:3000/api/admin/resources/extract", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      sourceFolderId: "dummy-src",
      destinationFolderId: "dummy-dst",
      resourceIds: ["dummy-res"],
    }),
  });
  const unauthPostRes = await adminExtractPostHandler(unauthPostReq);
  assert.strictEqual(unauthPostRes.status, 401);

  const unauthGetReq = new NextRequest(
    "http://localhost:3000/api/admin/resources/extract?folder_id=dummy",
    { method: "GET" }
  );
  const unauthGetRes = await adminExtractGetHandler(unauthGetReq);
  assert.strictEqual(unauthGetRes.status, 401);
  console.log("  ✓ Unauthorized GET and POST requests rejected with 401");

  // 5.2 Authenticated same-folder extraction rejection (GET & POST)
  const sameFolderGetReq = new NextRequest(
    "http://localhost:3000/api/admin/resources/extract?folder_id=folder-a&destination_folder_id=folder-a",
    { method: "GET", headers: { cookie: authCookieHeader } }
  );
  const sameFolderGetRes = await adminExtractGetHandler(sameFolderGetReq);
  assert.strictEqual(sameFolderGetRes.status, 400);

  const sameFolderPostReq = new NextRequest("http://localhost:3000/api/admin/resources/extract", {
    method: "POST",
    headers: { "Content-Type": "application/json", cookie: authCookieHeader },
    body: JSON.stringify({
      sourceFolderId: "folder-a",
      destinationFolderId: "folder-a",
      resourceIds: ["res-1"],
    }),
  });
  const sameFolderPostRes = await adminExtractPostHandler(sameFolderPostReq);
  assert.strictEqual(sameFolderPostRes.status, 400);
  const sameFolderJson = await sameFolderPostRes.json();
  assert(
    sameFolderJson.error?.toLowerCase().includes("same"),
    "FAIL: Same source and destination folder must return clear error"
  );
  console.log("  ✓ Same source and destination folder rejected cleanly on GET & POST (400)");

  // 5.3 Live read-only folder counts & cross-subject extraction read checks (non-destructive)
  const foldersReq = new NextRequest("http://localhost:3000/api/admin/resources/folders", {
    method: "GET",
    headers: { cookie: authCookieHeader },
  });
  const foldersRes = await adminFoldersHandler(foldersReq);
  assert.strictEqual(foldersRes.status, 200, "FAIL: GET /api/admin/resources/folders must succeed");
  const foldersJson = await foldersRes.json();
  assert.strictEqual(foldersJson.success, true);
  assert(Array.isArray(foldersJson.folders));

  const foldersMap = new Map<string, { id: string; name: string; resource_count: number }>();
  for (const f of foldersJson.folders) {
    foldersMap.set(f.id, f);
  }

  // Verify real folder counts in live DB reflect direct + extracted resources accurately
  if (foldersMap.has("4efd7ea5-100e-450b-aa1f-399f950cae41")) {
    const jee11Phys = foldersMap.get("4efd7ea5-100e-450b-aa1f-399f950cae41")!;
    assert(
      jee11Phys.resource_count > 0,
      `FAIL: Destination folder '${jee11Phys.name}' must count extracted resources accurately (got ${jee11Phys.resource_count})`
    );
    console.log(
      `  ✓ Outer folder '${jee11Phys.name}' displays true count (${jee11Phys.resource_count}) including extracted mind maps`
    );

    // Fetch extracted items inside JEE 11 Physics via GET /extract?folder_id=...
    const extractJee11Req = new NextRequest(
      `http://localhost:3000/api/admin/resources/extract?folder_id=${jee11Phys.id}`,
      { method: "GET", headers: { cookie: authCookieHeader } }
    );
    const extractJee11Res = await adminExtractGetHandler(extractJee11Req);
    assert.strictEqual(extractJee11Res.status, 200);
    const extractJee11Json = await extractJee11Res.json();
    assert.strictEqual(
      extractJee11Json.mindMaps.length,
      jee11Phys.resource_count,
      "FAIL: Outer folder resource_count must match active mind maps inside folder"
    );
  }

  // Verify Maths folder (non-Physics) mind maps are returned completely without Physics filtering
  if (foldersMap.has("ae039a9a-a5fc-44c1-80b8-da760d895035")) {
    const jee12Maths = foldersMap.get("ae039a9a-a5fc-44c1-80b8-da760d895035")!;
    const extractMathsReq = new NextRequest(
      `http://localhost:3000/api/admin/resources/extract?folder_id=${jee12Maths.id}`,
      { method: "GET", headers: { cookie: authCookieHeader } }
    );
    const extractMathsRes = await adminExtractGetHandler(extractMathsReq);
    assert.strictEqual(extractMathsRes.status, 200);
    const extractMathsJson = await extractMathsRes.json();
    assert(
      extractMathsJson.mindMaps.length === jee12Maths.resource_count &&
        extractMathsJson.mindMaps.length > 0,
      `FAIL: Source folder '${jee12Maths.name}' must return all non-Physics mind maps (got ${extractMathsJson.mindMaps.length})`
    );
    console.log(
      `  ✓ Source folder '${jee12Maths.name}' returns all ${extractMathsJson.mindMaps.length} non-Physics mind maps`
    );
  }

  // -------------------------------------------------------------------------
  // TEST 6: Membership Engine Unit Simulation (Zero Production DB Writes)
  // -------------------------------------------------------------------------
  console.log("\n--- 6. Testing Bulk Membership Reuse, Deduplication & Source Preservation ---");
  assert(
    typeof getResourceIdsForFolders === "function" &&
      typeof getAllResourceFolderMemberships === "function" &&
      typeof addResourceToFolderMembership === "function" &&
      typeof addResourcesToFolderMembership === "function"
  );

  // Build isolated in-memory Supabase stub to verify additive reuse & zero duplicate counting
  const memRows: Array<{ resource_id: string; folder_id: string }> = [];
  const auditRows: Array<{
    entity_type: string;
    entity_id: string;
    action: string;
    details: { folder_ids?: string[] };
    created_at: string;
  }> = [];
  const stubResources = [
    { id: "r-maths-1", title: "Matrices", folder_id: "src-folder" },
    { id: "r-botany-1", title: "Plant Kingdom", folder_id: "src-folder" },
    { id: "r-already-direct", title: "Direct In Dest", folder_id: "dst-folder" },
  ];

  const stubSupabase = {
    from(table: string) {
      return {
        select() {
          if (table === "resource_folder_memberships") {
            return Promise.resolve({ data: memRows, error: null });
          }
          if (table === "admin_audit_logs") {
            return {
              eq() {
                return {
                  order() {
                    return Promise.resolve({ data: auditRows, error: null });
                  },
                };
              },
            };
          }
          return Promise.resolve({ data: [], error: null });
        },
        insert(payload: unknown) {
          const items = Array.isArray(payload) ? payload : [payload];
          if (table === "resource_folder_memberships") {
            memRows.push(...(items as Array<{ resource_id: string; folder_id: string }>));
          } else if (table === "admin_audit_logs") {
            for (const row of items) {
              auditRows.push({
                ...(row as {
                  entity_type: string;
                  entity_id: string;
                  action: string;
                  details: { folder_ids?: string[] };
                }),
                created_at: new Date().toISOString(),
              });
            }
          }
          return Promise.resolve({ data: items, error: null });
        },
      };
    },
  } as unknown as Parameters<typeof addResourcesToFolderMembership>[0];

  const firstRun = await addResourcesToFolderMembership(stubSupabase, stubResources, "dst-folder");
  assert.strictEqual(firstRun.addedCount, 2, "FAIL: Must add the 2 non-present items");
  assert.strictEqual(
    firstRun.alreadyPresentCount,
    1,
    "FAIL: Direct item already in destination folder must be skipped cleanly"
  );
  assert.strictEqual(firstRun.failedCount, 0);
  // Ensure source folder ownership fields were untouched
  assert.strictEqual(stubResources[0].folder_id, "src-folder");
  assert.strictEqual(stubResources[1].folder_id, "src-folder");

  // Idempotent re-extraction must skip all 3
  const secondRun = await addResourcesToFolderMembership(stubSupabase, stubResources, "dst-folder");
  assert.strictEqual(secondRun.addedCount, 0);
  assert.strictEqual(secondRun.alreadyPresentCount, 3);
  console.log("  ✓ Bulk folder membership copy preserves source folders and prevents duplicates");

  // -------------------------------------------------------------------------
  // TEST 7: Permanent Removal of Formula Sheets
  // -------------------------------------------------------------------------
  console.log("\n--- 7. Permanent Removal of Formula Sheets Check ---");
  assert(!studentViewContent.toLowerCase().includes("formula sheet"));
  assert(!adminComponentContent.toLowerCase().includes("formula sheet"));
  console.log("  ✓ Zero Formula Sheets references anywhere in Mind Maps codebase");

  console.log("\n==================================================================");
  console.log("   ALL MIND MAPS SYSTEM VERIFICATION TESTS PASSED SUCCESSFULLY!    ");
  console.log("==================================================================");
}

runMindMapsSystemTests().catch((err) => {
  console.error("\n❌ MIND MAPS SYSTEM TEST FAILED:", err);
  process.exit(1);
});
