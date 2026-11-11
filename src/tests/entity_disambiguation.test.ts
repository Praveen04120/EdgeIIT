import fs from "fs";
import path from "path";
import assert from "assert";

console.log("==================================================");
console.log("   EdgeIIT Entity Disambiguation Verification Suite");
console.log("==================================================");

let passed = 0;
let failed = 0;

function test(description: string, fn: () => void) {
  try {
    fn();
    console.log(`[PASS] ${description}`);
    passed++;
  } catch (err: any) {
    console.error(`[FAIL] ${description}`);
    console.error(`       Error: ${err.message}`);
    failed++;
  }
}

const rootDir = process.cwd();

// Test 1: Layout Structured Data
test("1. Root Layout contains EducationalOrganization with disambiguatingDescription and slogan", () => {
  const layoutPath = path.join(rootDir, "src", "app", "layout.tsx");
  const content = fs.readFileSync(layoutPath, "utf-8");

  assert.ok(content.includes('name: "EdgeIIT"'), "Expected name EdgeIIT");
  assert.ok(content.includes('legalName: "EdgeIIT"'), "Expected legalName EdgeIIT");
  assert.ok(content.includes('alternateName: ["Edge IIT"]'), "Expected alternateName ['Edge IIT']");
  assert.ok(!content.includes('"IITians Edge"'), "Must NOT contain 'IITians Edge' as alternate name");
  assert.ok(content.includes('slogan: "Learn with an IITian, Excel like an IITian"'), "Expected official slogan");
  assert.ok(
    content.includes("disambiguatingDescription:"),
    "Expected disambiguatingDescription in layout"
  );
  assert.ok(
    content.includes(
      "EdgeIIT is the official brand of the JEE and NEET preparation platform available at edgeiit.in. It is an independent educational platform and is not the same as similarly named tutoring profiles, teachers or unrelated businesses."
    ),
    "Expected exact disambiguation statement in layout"
  );
});

// Test 2: WebSite JSON-LD
test("2. Root Layout WebSite schema contains clean brand name and alternateName", () => {
  const layoutPath = path.join(rootDir, "src", "app", "layout.tsx");
  const content = fs.readFileSync(layoutPath, "utf-8");

  assert.ok(content.includes('"@type": "WebSite"'), "Expected WebSite type");
  assert.ok(content.includes('alternateName: ["Edge IIT"]'), "Expected alternateName ['Edge IIT']");
  assert.ok(
    content.includes("Official website of EdgeIIT"),
    "Expected official website description"
  );
});

// Test 3: About Page Disambiguation Statement & Schema
test("3. About page contains exact Disambiguation Statement and entity boundaries", () => {
  const aboutPath = path.join(rootDir, "src", "app", "about", "page.tsx");
  const content = fs.readFileSync(aboutPath, "utf-8");

  const exactStatement =
    "EdgeIIT is the official brand of the JEE and NEET preparation platform available at edgeiit.in. It is an independent educational platform and is not the same as similarly named tutoring profiles, teachers or unrelated businesses.";
  
  assert.ok(
    content.includes(exactStatement),
    "About page must contain the exact mandatory disambiguation statement"
  );
  assert.ok(
    content.includes("OFFICIAL BRAND IDENTITY &amp; DISAMBIGUATION") ||
    content.includes("OFFICIAL BRAND IDENTITY & DISAMBIGUATION"),
    "About page must contain the dedicated disambiguation section"
  );
  assert.ok(
    content.includes("https://edgeiit.in"),
    "About page must declare official domain"
  );
  assert.ok(
    content.includes("disambiguatingDescription:"),
    "About page schema must include disambiguatingDescription"
  );
});

// Test 4: FAQ Section Disambiguation
test("4. FaqSection contains explicit disambiguation Q&A", () => {
  const faqPath = path.join(rootDir, "src", "components", "FaqSection.tsx");
  const content = fs.readFileSync(faqPath, "utf-8");

  assert.ok(
    content.includes("Is EdgeIIT affiliated with \\\"IITians Edge\\\" or individual Superprof tutors?"),
    "FAQ must answer IITians Edge and Superprof affiliation"
  );
  assert.ok(
    content.includes("EdgeIIT (available at edgeiit.in) is completely independent"),
    "FAQ answer must confirm independent platform status"
  );
});

// Test 5: llms.txt Disambiguation & Canonical Boundaries
test("5. public/llms.txt declares canonical identity, tagline, and negative entity boundaries", () => {
  const llmsPath = path.join(rootDir, "public", "llms.txt");
  const content = fs.readFileSync(llmsPath, "utf-8");

  assert.ok(content.includes("Canonical URL: https://edgeiit.in"), "Expected canonical URL");
  assert.ok(
    content.includes('Tagline: "Learn with an IITian, Excel like an IITian"'),
    "Expected tagline"
  );
  assert.ok(
    content.includes("EdgeIIT is the official brand of the JEE and NEET preparation platform available at edgeiit.in"),
    "llms.txt must include formal disambiguation statement"
  );
  assert.ok(
    content.includes("EdgeIIT is NOT \"IITians Edge\""),
    "llms.txt must state negative boundary regarding IITians Edge"
  );
  assert.ok(
    content.includes("Superprof"),
    "llms.txt must clarify distinction from Superprof"
  );
});

// Test 6: Zero Misattribution in Codebase
test("6. Codebase contains no claim that EdgeIIT is an alias of IITians Edge", () => {
  const layoutPath = path.join(rootDir, "src", "app", "layout.tsx");
  const layoutContent = fs.readFileSync(layoutPath, "utf-8");
  assert.ok(!layoutContent.includes('"IITians Edge"'), "Layout should not list IITians Edge as an alternate name");
});

console.log("==================================================");
console.log(`Results: ${passed} Passed, ${failed} Failed`);
console.log("==================================================");

if (failed > 0) {
  process.exit(1);
}
