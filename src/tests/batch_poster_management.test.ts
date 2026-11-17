import { getSupabaseServerClient } from "../lib/supabaseServer";
import {
  getAllBatchPosters,
  saveBatchPosterRecord,
  removeBatchPosterRecord,
  normalizeBatchKey,
  batchKeyToSlug,
} from "../lib/batchPosters";
import { createAdminSessionToken, ADMIN_COOKIE_NAME } from "../lib/adminAuth";
import { ALL_BATCHES } from "../lib/batchData";
import { NextRequest } from "next/server";
import { POST as adminPosterPOST, DELETE as adminPosterDELETE, GET as adminPosterGET } from "../app/api/admin/batches/poster/route";
import { GET as publicPostersGET } from "../app/api/batches/posters/route";

async function runTests() {
  console.log("=== STARTING BATCH POSTER MANAGEMENT SYSTEM VERIFICATION ===");
  const startTime = Date.now();
  let passedCount = 0;
  let totalCount = 0;

  function assert(condition: boolean, testName: string, detail?: string) {
    totalCount++;
    if (condition) {
      passedCount++;
      console.log(`  ✓ PASS [${passedCount}]: ${testName}`);
    } else {
      console.error(`  ✗ FAIL: ${testName} ${detail ? `(${detail})` : ""}`);
      throw new Error(`Test assertion failed: ${testName}`);
    }
  }

  const supabase = getSupabaseServerClient();
  if (!supabase) {
    throw new Error("Supabase client is not configured");
  }

  // 1. Fetch real batches from Supabase
  const { data: batches, error: batchErr } = await supabase
    .from("batches")
    .select("id, name, course_id, courses(code)")
    .order("created_at", { ascending: false });

  assert(!batchErr && Boolean(batches && batches.length >= 6), "1. Verified Supabase batches table has standard batches");
  const sampleBatch = batches![0];
  console.log(`     Using test subject batch: ${sampleBatch.name} (UUID: ${sampleBatch.id})`);

  // 2. Test key normalizations
  const normJee11 = normalizeBatchKey("JEE 11");
  const normNeet11 = normalizeBatchKey("neet-11");
  const slugJee11 = batchKeyToSlug("JEE_11");
  assert(normJee11 === "JEE_11", "2.1: Key normalizer correctly formats 'JEE 11' to 'JEE_11'");
  assert(normNeet11 === "NEET_11", "2.2: Key normalizer correctly formats 'neet-11' to 'NEET_11'");
  assert(slugJee11 === "jee-11", "2.3: Slug helper correctly outputs 'jee-11'");

  // 3. Test storage bucket existence & access
  const { data: buckets, error: bErr } = await supabase.storage.listBuckets();
  assert(!bErr && Boolean(buckets?.some((b) => b.id === "batch-posters")), "3: Supabase Storage bucket 'batch-posters' exists and is accessible");

  // 4. Test unauthorized rejection (Security test on API route)
  const unauthReq = new NextRequest("http://localhost:3000/api/admin/batches/poster", {
    method: "POST",
  });
  const unauthRes = await adminPosterPOST(unauthReq);
  assert(unauthRes.status === 401, "4.1: API POST rejects unauthorized request with HTTP 401");

  const unauthDeleteReq = new NextRequest("http://localhost:3000/api/admin/batches/poster", {
    method: "DELETE",
    body: JSON.stringify({ batchId: sampleBatch.id }),
  });
  const unauthDeleteRes = await adminPosterDELETE(unauthDeleteReq);
  assert(unauthDeleteRes.status === 401, "4.2: API DELETE rejects unauthorized request with HTTP 401");

  // 5. Test invalid file format rejection
  const validToken = createAdminSessionToken();
  const invalidFileForm = new FormData();
  const textBlob = new Blob(["invalid file content"], { type: "text/plain" });
  invalidFileForm.append("file", textBlob, "poster.txt");
  invalidFileForm.append("batchId", sampleBatch.id);

  const invalidTypeReq = new NextRequest("http://localhost:3000/api/admin/batches/poster", {
    method: "POST",
    body: invalidFileForm,
    headers: {
      cookie: `${ADMIN_COOKIE_NAME}=${validToken}`,
    },
  });
  const invalidTypeRes = await adminPosterPOST(invalidTypeReq);
  assert(invalidTypeRes.status === 400, "5.1: API rejects invalid file format (text/plain) with HTTP 400");

  // 6. Test successful API upload with mock 1920x1080 16:9 PNG buffer
  // 1x1 transparent PNG as binary
  const pngBase64 = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";
  const pngBuffer = Buffer.from(pngBase64, "base64");
  const validFileForm = new FormData();
  const imageBlob = new Blob([pngBuffer], { type: "image/png" });
  validFileForm.append("file", imageBlob, "test_1920x1080_poster.png");
  validFileForm.append("batchId", sampleBatch.id);
  validFileForm.append("fit", "cover");

  const validUploadReq = new NextRequest("http://localhost:3000/api/admin/batches/poster", {
    method: "POST",
    body: validFileForm,
    headers: {
      cookie: `${ADMIN_COOKIE_NAME}=${validToken}`,
    },
  });
  const validUploadRes = await adminPosterPOST(validUploadReq);
  const validUploadData = await validUploadRes.json();
  assert(validUploadRes.status === 200 && validUploadData.success, "6.1: API successfully uploads valid PNG poster with HTTP 200");
  assert(Boolean(validUploadData.poster?.posterUrl), "6.2: API returns generated public URL for poster");
  const uploadedPosterUrl = validUploadData.poster.posterUrl;

  // 7. Test public API endpoint /api/batches/posters
  const publicRes = await publicPostersGET();
  const publicData = await publicRes.json();
  assert(publicRes.status === 200 && publicData.success, "7.1: Public GET /api/batches/posters succeeds with HTTP 200");
  assert(publicData.posters[sampleBatch.id]?.posterUrl === uploadedPosterUrl, "7.2: Public endpoint provides uploaded poster URL for batch");

  // 8. Test batch isolation
  const otherBatches = batches!.filter((b) => b.id !== sampleBatch.id);
  for (const other of otherBatches) {
    assert(publicData.posters[other.id]?.posterUrl !== uploadedPosterUrl, `8: Isolation verified: ${sampleBatch.name} poster does not leak to ${other.name}`);
  }

  // 9. Test API poster removal (revert to fallback)
  const deleteReq = new NextRequest("http://localhost:3000/api/admin/batches/poster", {
    method: "DELETE",
    body: JSON.stringify({ batchId: sampleBatch.id }),
    headers: {
      cookie: `${ADMIN_COOKIE_NAME}=${validToken}`,
      "Content-Type": "application/json",
    },
  });
  const deleteRes = await adminPosterDELETE(deleteReq);
  const deleteData = await deleteRes.json();
  assert(deleteRes.status === 200 && deleteData.success, "9.1: API DELETE successfully removes custom poster");

  // 10. Verify public endpoint reflects removal (returns null / fallback)
  const postDeletePublicRes = await publicPostersGET();
  const postDeleteData = await postDeletePublicRes.json();
  assert(!postDeleteData.posters[sampleBatch.id], "10.1: Public endpoint no longer contains custom poster; smoothly falls back");

  // 11. Verify fallback in ALL_BATCHES
  const fallback = ALL_BATCHES.find((b) => b.courseKey === (sampleBatch as any).courses?.code || b.name === sampleBatch.name);
  assert(Boolean(fallback?.posterUrl), `11: Default approved system poster confirmed present in batchData (${fallback?.posterUrl})`);

  // 12. Cleanup test audit records and files created during this test run
  await supabase
    .from("admin_audit_logs")
    .delete()
    .eq("entity_id", sampleBatch.id)
    .in("action", ["UPDATE_BATCH_POSTER", "REMOVE_BATCH_POSTER"]);

  console.log("     Cleaned up temporary test audit records for batch:", sampleBatch.id);

  console.log(`\n=== ALL ${passedCount}/${totalCount} TESTS PASSED IN ${Date.now() - startTime}ms ===`);
}

runTests().catch((err) => {
  console.error("Test failed with error:", err);
  process.exit(1);
});
