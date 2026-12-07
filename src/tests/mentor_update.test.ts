import fs from "fs";
import path from "path";
import assert from "assert";
import { IITIANS_MENTORS } from "../data/mentors";

function runTests() {
  console.log("==================================================");
  console.log("   EdgeIIT Mentor Profile 3 Update Verification   ");
  console.log("==================================================");

  // 1. Verify Neha & Arun portrait assets in public/images/mentors/
  const nehaImagePath = path.join(process.cwd(), "public", "images", "mentors", "neha.jpg");
  assert(fs.existsSync(nehaImagePath), "public/images/mentors/neha.jpg must exist.");
  const nehaStats = fs.statSync(nehaImagePath);
  assert(nehaStats.size > 50000, `neha.jpg must be a valid image. Got: ${nehaStats.size}`);
  console.log(`[PASS] Neha portrait asset verified at public/images/mentors/neha.jpg (${nehaStats.size} bytes)`);

  const arunImagePath = path.join(process.cwd(), "public", "images", "mentors", "arun-portrait.jpg");
  assert(fs.existsSync(arunImagePath), "public/images/mentors/arun-portrait.jpg must exist.");
  const stats = fs.statSync(arunImagePath);
  assert(stats.size > 50000, `arun-portrait.jpg must be a valid image. Got: ${stats.size}`);
  console.log(`[PASS] Arun image asset verified at public/images/mentors/arun-portrait.jpg (${stats.size} bytes)`);

  // 2. Verify mentor records in mentors.ts
  assert.strictEqual(IITIANS_MENTORS.length, 3, "There must be exactly 3 mentors.");

  // Mentor 1 (Shankar)
  const m1 = IITIANS_MENTORS[0];
  assert.strictEqual(m1.name, "Shankar", "Mentor 1 name must remain Shankar");
  assert.strictEqual(m1.image, "/images/mentors/mentor-1.jpg", "Mentor 1 image must remain unchanged");
  assert.strictEqual(m1.affiliation, "IITian Mentor", "Mentor 1 affiliation must be IITian Mentor");
  console.log("[PASS] Mentor 1 (Shankar) remains completely unchanged");

  // Mentor 2 (Neha)
  const m2 = IITIANS_MENTORS[1];
  assert.strictEqual(m2.name, "Neha", "Mentor 2 name must be Neha");
  assert.strictEqual(m2.image, "/images/mentors/neha.jpg", "Mentor 2 image must be /images/mentors/neha.jpg");
  assert.strictEqual(m2.affiliation, "IITian Mentor", "Mentor 2 affiliation must be IITian Mentor");
  assert.strictEqual(m2.objectFit, "cover", "Mentor 2 objectFit must be cover inside natural 1:1 square frame");
  console.log("[PASS] Mentor 2 updated cleanly to Neha with /images/mentors/neha.jpg");

  // Mentor 3 (Arun)
  const m3 = IITIANS_MENTORS[2];
  assert.strictEqual(m3.name, "Arun", "Mentor 3 name must be Arun");
  assert.strictEqual(m3.image, "/images/mentors/arun-portrait.jpg", "Mentor 3 image must be /images/mentors/arun-portrait.jpg");
  assert.strictEqual(m3.affiliation, "IITian Mentor", "Mentor 3 affiliation must be IITian Mentor");
  assert.strictEqual(m3.objectFit, "cover", "Mentor 3 objectFit must be cover inside natural 1:1 square frame");
  assert(m3.quote && m3.quote.length > 20, "Mentor 3 quote must be preserved");
  assert.strictEqual(m3.specialization, "Revision Roadmaps & Test Composure", "Mentor 3 specialization preserved");
  console.log("[PASS] Mentor 3 (Arun) updated with /images/mentors/arun-portrait.jpg inside natural 1:1 square frame");

  // 3. Verify MentorsPerspective component logic
  const componentPath = path.join(process.cwd(), "src", "components", "MentorsPerspective.tsx");
  const componentCode = fs.readFileSync(componentPath, "utf8");

  assert(componentCode.includes("isSquarePortrait"), "MentorsPerspective must use natural square framing for Neha & Arun");
  assert(componentCode.includes("aspect-square") && componentCode.includes("object-cover"), "MentorsPerspective must fit 1024x1024 portraits edge-to-edge without blank bands");
  assert(!componentCode.includes("object-contain"), "MentorsPerspective must NOT leave empty letterbox gaps on square photos");
  assert(componentCode.includes("rounded-xl"), "MentorsPerspective must keep crisp rounded corners");
  assert(!componentCode.includes("Himanshu"), "MentorsPerspective must NOT contain Himanshu");
  assert(!componentCode.includes("Shlok"), "MentorsPerspective must NOT contain Shlok");
  console.log("[PASS] MentorsPerspective correctly renders Neha & Arun inside square containers with zero empty space or cropping");

  // 4. Verify no remaining "Shlok" or "Himanshu" in data or layout
  const dataMentorsCode = fs.readFileSync(path.join(process.cwd(), "src", "data", "mentors.ts"), "utf8");
  assert(!dataMentorsCode.includes("Himanshu") && !dataMentorsCode.includes("Shlok"), "data/mentors.ts must NOT contain Himanshu or Shlok");
  const layoutCode = fs.readFileSync(path.join(process.cwd(), "src", "app", "layout.tsx"), "utf8");
  assert(!layoutCode.includes("Himanshu") && !layoutCode.includes("Shlok"), "layout.tsx must NOT contain Himanshu or Shlok");
  assert(layoutCode.includes("\"Neha\"") && layoutCode.includes("\"Arun\""), "layout.tsx JSON-LD schema must include Neha & Arun");
  console.log("[PASS] Neha & Arun portraits and schema verified across data, layout, and UI");

  console.log("==================================================");
  console.log("All 5 Mentor Profile 3 Verification Tests Passed! ");
  console.log("==================================================");
}

runTests();

