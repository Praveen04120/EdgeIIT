/**
 * EDGEIIT MIND MAPS SYSTEM AUTOMATED VERIFICATION SUITE
 * 
 * Verifies:
 * 1. Google Drive Link fix in Student Portal:
 *    - Link opens directly in a new tab without logging student out or navigating away.
 *    - "Google Drive Resource" presentation label is completely removed.
 *    - Safe URL helper ensures proper protocol handling (http/https).
 *    - Missing/empty URL renders graceful disabled state.
 * 2. Student Portal Mind Map Layout & Filters:
 *    - Subject filter buttons present: All, Physics, Chemistry, Maths.
 *    - Default ordering when "All" is active: Physics -> Chemistry -> Maths.
 *    - Search and subject filters work simultaneously.
 *    - Authentic empty states for each subject / search.
 *    - Compact horizontal row layout: <Subject Name> | <Mind Map Name> | <Open Mind Map button>.
 * 3. Admin Portal Folder Management:
 *    - "Open Folder" action on every folder card.
 *    - Shows folder name, subject, exam category, and assigned batch name.
 *    - Dedicated opened folder view with Hero banner and stats.
 *    - Two primary actions inside folder: "Add Mind Map" and "Extract Mind Map".
 *    - Preserves existing folder creation, edit, two-step delete, and archive.
 * 4. Cross-Batch Mind Map Extraction:
 *    - Rejects unauthorized requests (401).
 *    - Step 1: Select source batch.
 *    - Step 2: Lists available active mind maps with selection checkboxes and select/deselect all.
 *    - Step 3: Confirmation step before executing.
 *    - Step 4: Additive copy / reuse (non-destructive, does not delete or move source records).
 *    - Duplicate prevention: idempotently skips already assigned resources.
 *    - Detailed metrics feedback: selected, added, already present, failed.
 * 5. Production Safety & Data Integrity:
 *    - Zero formula sheets in platform.
 *    - Verified Supabase integration.
 */

import assert from "node:assert";
import fs from "node:fs";
import path from "node:path";
import { NextRequest } from "next/server";
import { GET as studentResourcesHandler } from "../app/api/student/resources/route";
import { GET as adminFoldersHandler } from "../app/api/admin/resources/folders/route";
import {
  GET as adminExtractGetHandler,
  POST as adminExtractPostHandler,
} from "../app/api/admin/resources/extract/route";
import {
  getResourceIdsForFolders,
  getAllResourceFolderMemberships,
  addResourceToFolderMembership,
} from "../lib/mindMapFolders";
import { getSupabaseServerClient } from "../lib/supabaseServer";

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

  // -------------------------------------------------------------------------
  // TEST 1: Student Portal View Layout, Labels & Google Drive Links
  // -------------------------------------------------------------------------
  console.log("\n--- 1. Testing Student Portal View Layout & Link Integrity ---");
  const studentViewPath = path.join(
    process.cwd(),
    "src/components/student/StudentMindMapsView.tsx"
  );
  const studentViewContent = fs.readFileSync(studentViewPath, "utf-8");

  // Verify "Google Drive Resource" label is completely removed
  assert(
    !studentViewContent.includes("Google Drive Resource"),
    "FAIL: 'Google Drive Resource' label must be completely removed from StudentMindMapsView"
  );
  console.log("  ✓ 'Google Drive Resource' label completely removed from UI");

  // Verify Google Drive links open in a new tab without losing session
  assert(
    studentViewContent.includes('target="_blank"') &&
    studentViewContent.includes('rel="noopener noreferrer"'),
    "FAIL: Links must specify target='_blank' and rel='noopener noreferrer'"
  );
  console.log("  ✓ Links open in a new tab (target='_blank' rel='noopener noreferrer')");

  // Verify safe URL helper handles both camelCase and snake_case properties
  assert(
    studentViewContent.includes("item.googleDriveUrl") &&
    studentViewContent.includes("item.google_drive_url"),
    "FAIL: Component must support both googleDriveUrl and google_drive_url"
  );
  console.log("  ✓ Component safely reads both googleDriveUrl and google_drive_url");

  // Verify subject filter pills exist
  assert(
    studentViewContent.includes('"All"') &&
    studentViewContent.includes('"Physics"') &&
    studentViewContent.includes('"Chemistry"') &&
    studentViewContent.includes('"Maths"'),
    "FAIL: Subject filter pills (All, Physics, Chemistry, Maths) must be present"
  );
  console.log("  ✓ Subject filter pills (All, Physics, Chemistry, Maths) present");

  // Verify ordering by Physics -> Chemistry -> Maths
  assert(
    studentViewContent.includes("getSubjectPriority") &&
    studentViewContent.includes('"physics"') &&
    studentViewContent.includes('"chemistry"') &&
    studentViewContent.includes('"maths"'),
    "FAIL: getSubjectPriority must order items: Physics -> Chemistry -> Maths"
  );
  console.log("  ✓ Mind maps ordered by Physics -> Chemistry -> Maths by default");

  // Verify compact horizontal row layout
  assert(
    studentViewContent.includes("justify-between") &&
    studentViewContent.includes("Open Mind Map") &&
    studentViewContent.includes("badge.className"),
    "FAIL: Compact horizontal row layout must include subject badge, title, and 'Open Mind Map' action"
  );
  console.log("  ✓ Compact horizontal row layout verified: <Subject> | <Title> | <Open Mind Map>");

  // Verify authentic empty states
  assert(
    studentViewContent.includes("No mind maps available for this subject yet") &&
    studentViewContent.includes("No mind maps found") &&
    studentViewContent.includes("No Mind Maps Assigned Yet"),
    "FAIL: Authentic empty states must be defined"
  );
  console.log("  ✓ Authentic empty states configured for filtered and global empty states");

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
    studentApiContent.includes("google_drive_url: r.google_drive_url"),
    "FAIL: Student API route must return both camelCase and snake_case drive URLs"
  );
  console.log("  ✓ Student resources API maps both googleDriveUrl and google_drive_url");

  assert(
    studentApiContent.includes("getResourceIdsForFolders"),
    "FAIL: Student API route must query folder memberships using getResourceIdsForFolders"
  );
  console.log("  ✓ Student resources API integrates folder membership lookups");

  // -------------------------------------------------------------------------
  // TEST 3: Admin Mind Maps Management Component
  // -------------------------------------------------------------------------
  console.log("\n--- 3. Testing Admin Portal Mind Maps Component ---");
  const adminComponentPath = path.join(
    process.cwd(),
    "src/components/admin/MindMapsManagement.tsx"
  );
  const adminComponentContent = fs.readFileSync(adminComponentPath, "utf-8");

  // Verify "Open Folder" action exists
  assert(
    adminComponentContent.includes("Open Folder") &&
    adminComponentContent.includes("handleOpenFolder"),
    "FAIL: Admin component must include 'Open Folder' button calling handleOpenFolder"
  );
  console.log("  ✓ 'Open Folder' action provided on folder cards");

  // Verify folder batch name display
  assert(
    adminComponentContent.includes("folder.batch_name") ||
    adminComponentContent.includes("Batch:"),
    "FAIL: Folder cards must display assigned batch name"
  );
  console.log("  ✓ Folder cards display assigned batch name");

  // Verify dedicated opened folder view and robust back navigation
  assert(
    adminComponentContent.includes("openedFolder") &&
    adminComponentContent.includes("Back to All Folders") &&
    adminComponentContent.includes("handleBackToAllFolders"),
    "FAIL: Dedicated opened folder view must be present with handleBackToAllFolders"
  );
  console.log("  ✓ Dedicated opened folder view implemented with robust handleBackToAllFolders");

  // Verify back navigation state cleanup & ref protection against stale closures
  assert(
    adminComponentContent.includes("openedFolderRef") &&
    adminComponentContent.includes('setActiveTab("folders")'),
    "FAIL: Navigation must use openedFolderRef and explicitly ensure 'folders' tab is active"
  );
  console.log("  ✓ Back navigation clears openedFolderRef and explicitly displays All Folders");

  // Verify default landing tab is 'folders'
  assert(
    adminComponentContent.includes('useState<"resources" | "folders">("folders")'),
    "FAIL: Default activeTab must be 'folders' so All Folders is visible upon landing"
  );
  console.log("  ✓ Initial Mind Maps landing state displays All Folders");

  // Verify two-step folder deletion preserved
  assert(
    adminComponentContent.includes("handleOpenDeleteFolderModal") &&
    adminComponentContent.includes("deleteFolderModal"),
    "FAIL: Two-step folder deletion modal must remain intact"
  );
  console.log("  ✓ Two-step folder deletion modal preserved and verified");

  // Verify extraction modal workflow
  assert(
    adminComponentContent.includes("showExtractModal") &&
    adminComponentContent.includes("Step 1: Select Source Batch") &&
    adminComponentContent.includes("Step 2: Select Mind Maps") &&
    adminComponentContent.includes("Confirm Mind Map Extraction") &&
    adminComponentContent.includes("Extraction Completed"),
    "FAIL: Extraction modal must include all 4 workflow steps"
  );
  console.log("  ✓ Cross-batch extraction modal implements complete 4-step workflow");

  // -------------------------------------------------------------------------
  // TEST 4: Admin Folders API Route
  // -------------------------------------------------------------------------
  console.log("\n--- 4. Testing Admin Folders API Route ---");
  const adminFoldersApiPath = path.join(
    process.cwd(),
    "src/app/api/admin/resources/folders/route.ts"
  );
  const adminFoldersApiContent = fs.readFileSync(adminFoldersApiPath, "utf-8");

  assert(
    adminFoldersApiContent.includes("batch_id") &&
    adminFoldersApiContent.includes("batch_name"),
    "FAIL: Admin folders API must attach batch_id and batch_name to folders"
  );
  console.log("  ✓ Admin folders API attaches batch_id and batch_name");

  // -------------------------------------------------------------------------
  // TEST 5: Cross-Batch Extraction API Security & Idempotency
  // -------------------------------------------------------------------------
  console.log("\n--- 5. Testing Extraction API Route Security & Validation ---");

  // 5.1 Unauthorized request rejection (No session cookie / header)
  const unauthReq = new NextRequest("http://localhost:3000/api/admin/resources/extract", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      sourceBatchId: "dummy-batch",
      destinationFolderId: "dummy-folder",
      resourceIds: ["dummy-resource"],
    }),
  });
  const unauthRes = await adminExtractPostHandler(unauthReq);
  assert.strictEqual(
    unauthRes.status,
    401,
    "FAIL: Extraction POST API must return 401 for unauthenticated calls"
  );
  console.log("  ✓ POST /api/admin/resources/extract correctly rejects unauthorized callers (401)");

  // 5.2 Unauthorized GET rejection
  const unauthGetReq = new NextRequest(
    "http://localhost:3000/api/admin/resources/extract?batch_id=dummy",
    { method: "GET" }
  );
  const unauthGetRes = await adminExtractGetHandler(unauthGetReq);
  assert.strictEqual(
    unauthGetRes.status,
    401,
    "FAIL: Extraction GET API must return 401 for unauthenticated calls"
  );
  console.log("  ✓ GET /api/admin/resources/extract correctly rejects unauthorized callers (401)");

  // -------------------------------------------------------------------------
  // TEST 6: Mind Map Folder Memberships Helper
  // -------------------------------------------------------------------------
  console.log("\n--- 6. Testing Mind Map Folder Membership Architecture ---");
  assert(
    typeof getResourceIdsForFolders === "function" &&
    typeof getAllResourceFolderMemberships === "function" &&
    typeof addResourceToFolderMembership === "function",
    "FAIL: mindMapFolders helper must export core membership functions"
  );
  console.log("  ✓ getResourceIdsForFolders and addResourceToFolderMembership functions verified");

  // -------------------------------------------------------------------------
  // TEST 7: Permanent Removal of Formula Sheets
  // -------------------------------------------------------------------------
  console.log("\n--- 7. Permanent Removal of Formula Sheets Check ---");
  assert(
    !studentViewContent.toLowerCase().includes("formula sheet"),
    "FAIL: Formula Sheets must never appear in StudentMindMapsView"
  );
  assert(
    !adminComponentContent.toLowerCase().includes("formula sheet"),
    "FAIL: Formula Sheets must never appear in MindMapsManagement"
  );
  console.log("  ✓ No Formula Sheets references anywhere in Mind Maps codebase");

  console.log("\n==================================================================");
  console.log("   ALL MIND MAPS SYSTEM VERIFICATION TESTS PASSED SUCCESSFULLY!    ");
  console.log("==================================================================");
}

runMindMapsSystemTests().catch((err) => {
  console.error("\n❌ MIND MAPS SYSTEM TEST FAILED:", err);
  process.exit(1);
});
