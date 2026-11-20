import fs from "fs";
import path from "path";
import assert from "assert";

function runTests() {
  console.log("==================================================");
  console.log("   EdgeIIT Official Tagline & Branding Test       ");
  console.log("==================================================");

  // 1. Verify layout.tsx metadata title
  const layoutPath = path.join(process.cwd(), "src", "app", "layout.tsx");
  const layoutCode = fs.readFileSync(layoutPath, "utf8");

  assert(
    layoutCode.includes('default: "EdgeIIT | Learn with an IITian, Excel like an IITian"'),
    "layout.tsx must define title.default as 'EdgeIIT | Learn with an IITian, Excel like an IITian'"
  );
  assert(
    layoutCode.includes('title: "EdgeIIT | Learn with an IITian, Excel like an IITian"'),
    "layout.tsx openGraph / twitter must use official tagline title"
  );
  assert(
    !layoutCode.includes("EdgeIIT | JEE & NEET Preparation with IITian Mentorship"),
    "layout.tsx must NOT contain the old title"
  );
  console.log("[PASS] 1. Chrome homepage title correctly configured to 'EdgeIIT | Learn with an IITian, Excel like an IITian'");

  // 2. Verify Hero.tsx eyebrow badge text
  const heroPath = path.join(process.cwd(), "src", "components", "Hero.tsx");
  const heroCode = fs.readFileSync(heroPath, "utf8");

  assert(
    heroCode.includes("LEARN WITH AN IITIAN, EXCEL LIKE AN IITIAN"),
    "Hero badge must contain exact tagline 'LEARN WITH AN IITIAN, EXCEL LIKE AN IITIAN'"
  );
  assert(
    !heroCode.includes("EDGEIIT — JEE & NEET PREPARATION & IITIAN MENTORSHIP"),
    "Hero badge must NOT contain old label"
  );
  console.log("[PASS] 2. Hero eyebrow label correctly displays 'LEARN WITH AN IITIAN, EXCEL LIKE AN IITIAN'");

  // 3. Verify main heading remains unchanged
  assert(
    heroCode.includes("EdgeIIT — Crack JEE &amp; NEET with") || heroCode.includes("EdgeIIT — Crack JEE & NEET with"),
    "Main hero headline must remain 'EdgeIIT — Crack JEE & NEET with'"
  );
  assert(
    heroCode.includes("IITian Mentors in Your Corner."),
    "Main hero headline span must remain 'IITian Mentors in Your Corner.'"
  );
  console.log("[PASS] 3. Main hero heading preserved exactly as approved");

  // 4. Verify supporting paragraph text
  assert(
    heroCode.includes("With EdgeIIT, get personalised guidance from IITian mentors who conquered the exam."),
    "Supporting paragraph must begin with 'With EdgeIIT, get personalised guidance from IITian mentors who conquered the exam.'"
  );
  assert(
    !heroCode.includes("With EdgeIIT (Edge IIT)"),
    "Supporting paragraph must NOT contain '(Edge IIT)'"
  );
  console.log("[PASS] 4. Redundant '(Edge IIT)' removed and supporting paragraph preserved");

  console.log("==================================================");
  console.log("All 4 Tagline & Branding Tests Passed!            ");
  console.log("==================================================");
}

runTests();

