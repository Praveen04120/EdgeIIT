import fs from "fs";
import path from "path";
import assert from "assert";
import { IITIANS_MENTORS } from "../data/mentors";

function runTests() {
  console.log("==================================================");
  console.log("   EdgeIIT Mentor Profile 3 Update Verification   ");
  console.log("==================================================");

  // 1. Verify Arun's image asset in public/images/mentors/
  const arunImagePath = path.join(process.cwd(), "public", "images", "mentors", "arun.png");
  assert(fs.existsSync(arunImagePath), "public/images/mentors/arun.png must exist.");
  const stats = fs.statSync(arunImagePath);
  assert(stats.size === 123736, `arun.png must match original uploaded size (123736 bytes). Got: ${stats.size}`);
  console.log(`[PASS] Arun image asset verified at public/images/mentors/arun.png (${stats.size} bytes)`);

  // 2. Verify mentor records in mentors.ts
  assert.strictEqual(IITIANS_MENTORS.length, 3, "There must be exactly 3 mentors.");

  // Mentor 1 (Shankar)
  const m1 = IITIANS_MENTORS[0];
  assert.strictEqual(m1.name, "Shankar", "Mentor 1 name must remain Shankar");
  assert.strictEqual(m1.image, "/images/mentors/mentor-1.jpg", "Mentor 1 image must remain unchanged");
  assert.strictEqual(m1.affiliation, "IITian Mentor", "Mentor 1 affiliation must be IITian Mentor");
  console.log("[PASS] Mentor 1 (Shankar) remains completely unchanged");

  // Mentor 2 (Shlok)
  const m2 = IITIANS_MENTORS[1];
  assert.strictEqual(m2.name, "Shlok", "Mentor 2 name must remain Shlok");
  assert.strictEqual(m2.image, "/images/mentors/mentor-2.jpg", "Mentor 2 image must remain unchanged");
  assert.strictEqual(m2.affiliation, "IITian Mentor", "Mentor 2 affiliation must be IITian Mentor");
  console.log("[PASS] Mentor 2 (Shlok) remains completely unchanged");

  // Mentor 3 (Arun)
  const m3 = IITIANS_MENTORS[2];
  assert.strictEqual(m3.name, "Arun", "Mentor 3 name must be Arun");
  assert.strictEqual(m3.image, "/images/mentors/arun.png", "Mentor 3 image must be /images/mentors/arun.png");
  assert.strictEqual(m3.affiliation, "IITian Mentor", "Mentor 3 affiliation must be IITian Mentor");
  assert.strictEqual(m3.objectFit, "cover", "Mentor 3 objectFit must be cover to fill the complete frame");
  assert.strictEqual(m3.objectPosition, "center 0%", "Mentor 3 objectPosition must align top to preserve full head/hair");
  assert(m3.quote && m3.quote.length > 20, "Mentor 3 quote must be preserved");
  assert.strictEqual(m3.specialization, "Revision Roadmaps & Test Composure", "Mentor 3 specialization preserved");
  console.log("[PASS] Mentor 3 updated to Arun with image /images/mentors/arun.png, objectFit cover and objectPosition center 0%");

  // 3. Verify MentorsPerspective component logic
  const componentPath = path.join(process.cwd(), "src", "components", "MentorsPerspective.tsx");
  const componentCode = fs.readFileSync(componentPath, "utf8");

  assert(componentCode.includes("isThirdMentor"), "MentorsPerspective must handle the third mentor specifically");
  assert(componentCode.includes("object-cover object-top"), "MentorsPerspective must use object-cover object-top to fill the frame without distortion");
  assert(componentCode.includes("sm:w-20 sm:h-24 rounded-xl"), "MentorsPerspective must maintain compact portrait frame dimensions with rounded corners");
  assert(!componentCode.includes("object-contain"), "MentorsPerspective must NOT use object-contain (which leaves empty side gaps)");
  assert(!componentCode.includes("Himanshu"), "MentorsPerspective must NOT contain Himanshu");
  console.log("[PASS] MentorsPerspective correctly renders Mentor 3 filling the portrait frame with object-fit: cover");

  // 4. Verify no remaining "Himanshu" in data or layout
  const dataMentorsCode = fs.readFileSync(path.join(process.cwd(), "src", "data", "mentors.ts"), "utf8");
  assert(!dataMentorsCode.includes("Himanshu"), "data/mentors.ts must NOT contain Himanshu");
  const layoutCode = fs.readFileSync(path.join(process.cwd(), "src", "app", "layout.tsx"), "utf8");
  assert(!layoutCode.includes("Himanshu"), "layout.tsx must NOT contain Himanshu");
  assert(layoutCode.includes("\"Arun\""), "layout.tsx JSON-LD schema must include Arun");
  console.log("[PASS] Himanshu successfully replaced with Arun across data, schema, and UI");

  console.log("==================================================");
  console.log("All 5 Mentor Profile 3 Verification Tests Passed! ");
  console.log("==================================================");
}

runTests();

