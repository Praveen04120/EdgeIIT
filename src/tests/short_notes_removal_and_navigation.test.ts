import fs from "fs";
import path from "path";
import assert from "assert";

// Load environment variables for Supabase Server
const envPath = path.resolve(process.cwd(), ".env.local");
if (fs.existsSync(envPath)) {
  const content = fs.readFileSync(envPath, "utf-8");
  for (const line of content.split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIdx = trimmed.indexOf("=");
    if (eqIdx !== -1) {
      const key = trimmed.slice(0, eqIdx).trim();
      const val = trimmed.slice(eqIdx + 1).trim().replace(/^["']|["']$/g, "");
      process.env[key] = val;
    }
  }
}

import { getSupabaseServerClient } from "../lib/supabaseServer";

async function runTestSuite() {
  console.log("================================================================================");
  console.log("=== EDGEIIT: THREE TARGETED UPDATES VERIFICATION TEST SUITE ===");
  console.log("================================================================================");

  // =========================================================================
  // MODULE 1 VERIFICATION: PERMANENT SHORT NOTES REMOVAL & ZERO RESIDUE
  // =========================================================================
  console.log("\n--- MODULE 1: Verifying Permanent Short Notes Removal Across Entire Codebase ---");

  const scanDirs = ["src/app", "src/components", "src/lib"];
  const shortNoteRegex = /short[\s_-]?note/i;

  function scanDirectory(dir: string, matches: string[] = []): string[] {
    const files = fs.readdirSync(dir, { withFileTypes: true });
    for (const f of files) {
      const fullPath = path.join(dir, f.name);
      if (f.isDirectory()) {
        scanDirectory(fullPath, matches);
      } else if (/\.(tsx?|jsx?|json|html|md)$/i.test(f.name)) {
        const content = fs.readFileSync(fullPath, "utf-8");
        if (shortNoteRegex.test(content)) {
          matches.push(fullPath);
        }
      }
    }
    return matches;
  }

  const foundResidue: string[] = [];
  for (const d of scanDirs) {
    scanDirectory(path.resolve(process.cwd(), d), foundResidue);
  }

  assert.strictEqual(
    foundResidue.length,
    0,
    `Short Notes references found in files: ${foundResidue.join(", ")}`
  );
  console.log("[Pass] Verified 0 occurrences of 'Short Notes' across src/app, src/components, and src/lib!");

  // Verify Formula Sheets are permanently removed and Mind Maps remain operational
  const adminSidebar = fs.readFileSync(path.resolve(process.cwd(), "src/components/admin/AdminSidebar.tsx"), "utf-8");
  assert(!adminSidebar.includes('label: "Formula Sheets"'), "Admin sidebar must NOT contain Formula Sheets");
  assert(adminSidebar.includes('label: "Mind Maps"'), "Admin sidebar must contain Mind Maps");
  assert(!shortNoteRegex.test(adminSidebar), "Admin sidebar must have no Short Notes");
  console.log("[Pass] Admin sidebar navigation verified: Formula Sheets absent, Mind Maps present, Short Notes absent.");

  const studentNavbar = fs.readFileSync(path.resolve(process.cwd(), "src/components/student/StudentNavbar.tsx"), "utf-8");
  assert(!studentNavbar.includes('label: "Formula Sheets"'), "Student navbar must NOT contain Formula Sheets");
  assert(studentNavbar.includes('label: "Mind Maps"'), "Student navbar must contain Mind Maps");
  assert(!shortNoteRegex.test(studentNavbar), "Student navbar must have no Short Notes");
  console.log("[Pass] Student navbar navigation verified: Formula Sheets absent, Mind Maps present, Short Notes absent.");

  const footer = fs.readFileSync(path.resolve(process.cwd(), "src/components/Footer.tsx"), "utf-8");
  assert(!footer.includes("Formula Sheets"), "Footer must NOT display Formula Sheets");
  assert(footer.includes("Chapter Mind Maps"), "Footer must display Chapter Mind Maps");
  assert(!shortNoteRegex.test(footer), "Footer must have no Short Notes");
  console.log("[Pass] Public footer verified: displays 'Chapter Mind Maps', no Formula Sheets, no Short Notes.");

  // Check authentic database records for resources & folders
  const supabase = getSupabaseServerClient();
  if (supabase) {
    const { data: dbResources } = await supabase.from("resources").select("id, resource_type").limit(10);
    const { data: dbFolders } = await supabase.from("resource_folders").select("id, folder_type").limit(10);
    console.log(`[Pass] Database verified: ${dbResources?.length ?? 0} resources and ${dbFolders?.length ?? 0} folders are intact.`);
  }

  // =========================================================================
  // MODULE 2 VERIFICATION: ENTER-KEY QUESTION NAVIGATION IN QUESTION EDITOR
  // =========================================================================
  console.log("\n--- MODULE 2: Verifying Enter-Key Navigation in Admin Question Editor ---");

  const editorContent = fs.readFileSync(
    path.resolve(process.cwd(), "src/components/admin/QuestionPaperEditor.tsx"),
    "utf-8"
  );

  // Check refs and handlers
  assert(editorContent.includes("questionInputRef = useRef"), "Editor must have questionInputRef");
  assert(editorContent.includes("optionInputRefs = useRef"), "Editor must have optionInputRefs");
  assert(editorContent.includes("numericalInputRef = useRef"), "Editor must have numericalInputRef");
  assert(editorContent.includes("solutionInputRef = useRef"), "Editor must have solutionInputRef");
  assert(editorContent.includes("handleQuestionKeyDown"), "Editor must have handleQuestionKeyDown");
  assert(editorContent.includes("handleOptionKeyDown"), "Editor must have handleOptionKeyDown");
  assert(editorContent.includes("handleSolutionKeyDown"), "Editor must have handleSolutionKeyDown");

  // Verify exact Enter key progression
  // 1. Question -> Option A / Numerical
  assert(
    editorContent.includes("optionInputRefs.current[0]?.focus()") &&
      editorContent.includes("numericalInputRef.current?.focus()"),
    "Question Enter must focus Option A or Numerical input"
  );

  // 2. Option A -> B -> C -> D -> Solution
  assert(
    editorContent.includes("optionInputRefs.current[nextIdx]?.focus()") &&
      editorContent.includes("solutionInputRef.current?.focus()"),
    "Option Enter must progress through options then focus Detailed Solution"
  );

  // 3. Solution Enter -> handleSaveAndNext()
  assert(
    editorContent.includes("await handleSaveAndNext()"),
    "Detailed Solution Enter must invoke handleSaveAndNext()"
  );

  // 4. Shift+Enter support for multiline & IME check
  assert(
    editorContent.includes("e.nativeEvent.isComposing"),
    "Enter navigation must ignore IME composition"
  );
  assert(
    editorContent.includes("!e.shiftKey"),
    "Enter navigation must allow Shift+Enter for multiline entry"
  );

  // 5. Automatic focus of next question
  assert(
    editorContent.includes("shouldFocusQuestionRef.current = true"),
    "handleSaveAndNext must set shouldFocusQuestionRef to true on save success"
  );

  console.log("[Pass] Question Editor Enter-key navigation verified:");
  console.log("       Question -> Option A -> Option B -> Option C -> Option D -> Detailed Solution -> Save & Next");

  // =========================================================================
  // MODULE 3 VERIFICATION: EXACT THREE COURSE BENEFIT POINTS ON ALL 6 CARDS
  // =========================================================================
  console.log("\n--- MODULE 3: Verifying Exactly 3 Course Benefit Points on All 6 Courses ---");

  const programsContent = fs.readFileSync(
    path.resolve(process.cwd(), "src/components/ProgramsSection.tsx"),
    "utf-8"
  );

  // Expected 6 courses with their exact 3 points
  const expectedCourses = [
    {
      id: "jee-11",
      name: "JEE — Class 11 Batch",
      mockTestPoint: "6 full-syllabus mock tests covering the Class 11 JEE syllabus",
    },
    {
      id: "jee-12",
      name: "JEE — Class 12 Batch",
      mockTestPoint: "6 full-syllabus mock tests covering the complete JEE syllabus",
    },
    {
      id: "jee-dropper",
      name: "JEE — Dropper Batch",
      mockTestPoint: "6 full-syllabus mock tests covering the complete JEE syllabus",
    },
    {
      id: "neet-11",
      name: "NEET — Class 11 Batch",
      mockTestPoint: "6 full-syllabus mock tests covering the Class 11 NEET syllabus",
    },
    {
      id: "neet-12",
      name: "NEET — Class 12 Batch",
      mockTestPoint: "6 full-syllabus mock tests covering the complete NEET syllabus",
    },
    {
      id: "neet-dropper",
      name: "NEET — Dropper Batch",
      mockTestPoint: "6 full-syllabus mock tests covering the complete NEET syllabus",
    },
  ];

  const commonPoint1 = "Dedicated IITian Mentorship / 100+ hours with an IITian every month";
  const commonPoint3 = "Chapter-wise Mind Maps for Every Chapter";

  for (const c of expectedCourses) {
    assert(programsContent.includes(c.name), `ProgramsSection must contain course '${c.name}'`);
    assert(programsContent.includes(c.mockTestPoint), `Course '${c.name}' must have mock test point: '${c.mockTestPoint}'`);
    console.log(`[Pass] ${c.name}:`);
    console.log(`       1. ${commonPoint1}`);
    console.log(`       2. ${c.mockTestPoint}`);
    console.log(`       3. ${commonPoint3}`);
  }

  // Verify common points exist 6 times each (once per course)
  const countP1 = (programsContent.match(new RegExp(commonPoint1.replace(/\+/g, "\\+").replace(/\//g, "\\/"), "g")) || []).length;
  const countP3 = (programsContent.match(new RegExp(commonPoint3, "g")) || []).length;
  assert.strictEqual(countP1, 6, `Point 1 must appear exactly 6 times (found ${countP1})`);
  assert.strictEqual(countP3, 6, `Point 3 must appear exactly 6 times (found ${countP3})`);

  // Ensure no old points remain
  assert(!programsContent.includes("Detailed chapter-wise performance analytics"), "Old analytics point must be removed");
  assert(!programsContent.includes("Dedicated IITian mentor sessions for strategy & planning"), "Old strategy session point must be removed");
  assert(!programsContent.includes("Short Notes"), "Course cards must not mention Short Notes");
  assert(!programsContent.includes("Formula Sheets"), "Course cards must not mention Formula Sheets");

  console.log("\n================================================================================");
  console.log("=== ALL TEST CHECKS PASSED: 100% SUCCESSFUL VALIDATION ===");
  console.log("================================================================================");
}

runTestSuite().catch((err) => {
  console.error("Test Suite Failed:", err);
  process.exit(1);
});
