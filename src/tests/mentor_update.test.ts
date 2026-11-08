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
  assert.strictEqual(m1.affiliation, "IIT Delhi", "Mentor 1 affiliation must remain IIT Delhi");
  console.log("[PASS] Mentor 1 (Shankar) remains completely unchanged");

  // Mentor 2 (Shlok)
  const m2 = IITIANS_MENTORS[1];
  assert.strictEqual(m2.name, "Shlok", "Mentor 2 name must remain Shlok");
  assert.strictEqual(m2.image, "/images/mentors/mentor-2.jpg", "Mentor 2 image must remain unchanged");
  assert.strictEqual(m2.affiliation, "IIT Delhi", "Mentor 2 affiliation must remain IIT Delhi");
  console.log("[PASS] Mentor 2 (Shlok) remains completely unchanged");

  // Mentor 3 (Arun)
  const m3 = IITIANS_MENTORS[2];
  assert.strictEqual(m3.name, "Arun", "Mentor 3 name must be Arun");
  assert.strictEqual(m3.image, "/images/mentors/arun.png", "Mentor 3 image must be /images/mentors/arun.png");
  assert.strictEqual(m3.affiliation, "IIT Delhi", "Mentor 3 affiliation must be IIT Delhi");
  assert.strictEqual(m3.objectFit, "contain", "Mentor 3 objectFit must be contain");
  assert(m3.quote && m3.quote.length > 20, "Mentor 3 quote must be preserved");
  assert.strictEqual(m3.specialization, "Revision Roadmaps & Test Composure", "Mentor 3 specialization preserved");
  console.log("[PASS] Mentor 3 updated to Arun with image /images/mentors/arun.png and objectFit contain");

  // 3. Verify MentorsPerspective component logic
  const componentPath = path.join(process.cwd(), "src", "components", "MentorsPerspective.tsx");
  const componentCode = fs.readFileSync(componentPath, "utf8");

  assert(componentCode.includes("isThirdMentor"), "MentorsPerspective must handle the third mentor specifically");
  assert(componentCode.includes("object-contain"), "MentorsPerspective must include object-contain");
  assert(componentCode.includes("objectFit: \"contain\""), "MentorsPerspective must include inline objectFit contain");
  assert(componentCode.includes("objectPosition: \"center center\""), "MentorsPerspective must center Arun's photograph");
  assert(componentCode.includes("bg-[#FAF4EC]"), "MentorsPerspective must provide a clean neutral background for third mentor");
  assert(!componentCode.includes("Himanshu"), "MentorsPerspective must NOT contain Himanshu");
  console.log("[PASS] MentorsPerspective correctly renders Mentor 3 with object-fit: contain, centered, neutral background");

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
