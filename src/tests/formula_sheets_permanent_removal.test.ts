import fs from "fs";
import path from "path";
import assert from "assert";

// Load environment variables from .env.local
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

async function runFormulaSheetsRemovalTests() {
  console.log("================================================================================");
  console.log("=== EDGEIIT: PERMANENT FORMULA SHEETS REMOVAL AUDIT & VERIFICATION SUITE ===");
  console.log("================================================================================");

  let passed = 0;
  let failed = 0;

  function test(name: string, fn: () => void | Promise<void>) {
    try {
      fn();
      console.log(`[PASS] ${name}`);
      passed++;
    } catch (err: any) {
      console.error(`[FAIL] ${name}:`, err.message);
      failed++;
    }
  }

  // 1. Admin Sidebar Navigation Check
  test("1. Admin Sidebar has NO Formula Sheets entry and preserves Mind Maps", () => {
    const content = fs.readFileSync(path.resolve(process.cwd(), "src/components/admin/AdminSidebar.tsx"), "utf-8");
    assert(!content.includes("Formula Sheets"), "AdminSidebar must not contain 'Formula Sheets'");
    assert(!content.includes("formula-sheets"), "AdminSidebar must not contain link to formula-sheets");
    assert(content.includes("Mind Maps"), "AdminSidebar must retain Mind Maps");
    assert(content.includes("/mind-maps"), "AdminSidebar must retain /mind-maps link");
  });

  // 2. Admin formula-sheets page redirects safely to mind-maps
  test("2. Admin /formula-sheets page performs server redirect to /mind-maps", () => {
    const content = fs.readFileSync(path.resolve(process.cwd(), "src/app/AB/BC/CD/admin/formula-sheets/page.tsx"), "utf-8");
    assert(content.includes('redirect("/AB/BC/CD/admin/mind-maps")'), "Admin formula-sheets page must redirect to admin mind-maps");
  });

  // 3. FormulaSheetsManagement component is permanently removed
  test("3. FormulaSheetsManagement.tsx does not exist in codebase", () => {
    const exists = fs.existsSync(path.resolve(process.cwd(), "src/components/admin/FormulaSheetsManagement.tsx"));
    assert(!exists, "FormulaSheetsManagement.tsx should be deleted");
  });

  // 4. AssignmentsManagement UI only has 2 categories: Tests & Mind Maps
  test("4. AssignmentsManagement UI has removed Category C (Formula Sheets)", () => {
    const content = fs.readFileSync(path.resolve(process.cwd(), "src/components/admin/AssignmentsManagement.tsx"), "utf-8");
    assert(!content.includes("selectedFormulaSheetFolderId"), "Must not have selectedFormulaSheetFolderId state");
    assert(!content.includes("Category C"), "Must not have Category C");
    assert(!content.includes("FORMULA_SHEET"), "Must not reference FORMULA_SHEET filter or assignment");
    assert(!content.includes("Formula Sheets Folder"), "Must not prompt for Formula Sheets Folder");
    assert(content.includes("Grant Tests and Mind Maps"), "Must update subtitle to Grant Tests and Mind Maps");
  });

  // 5. Admin Assignment API only handles Tests and Mind Maps
  test("5. Admin Assignment API assigns only Tests and Mind Maps", () => {
    const content = fs.readFileSync(path.resolve(process.cwd(), "src/app/api/admin/resources/assignments/route.ts"), "utf-8");
    assert(!content.includes("formulaSheetsFolderId"), "Assignments API must not process formulaSheetsFolderId");
    assert(!content.includes("FORMULA_SHEET"), "Assignments API must not query or insert FORMULA_SHEET");
    assert(content.includes("mindMapsFolderId"), "Assignments API must retain mindMapsFolderId");
  });

  // 6. Student Navbar has NO Formula Sheets entry and preserves Mind Maps
  test("6. Student Navbar has NO Formula Sheets entry and preserves Mind Maps", () => {
    const content = fs.readFileSync(path.resolve(process.cwd(), "src/components/student/StudentNavbar.tsx"), "utf-8");
    assert(!content.includes("Formula Sheets"), "StudentNavbar must not contain 'Formula Sheets'");
    assert(!content.includes("formula-sheets"), "StudentNavbar must not contain formula-sheets");
    assert(content.includes("Mind Maps"), "StudentNavbar must retain Mind Maps");
    assert(content.includes("/student/mind-maps"), "StudentNavbar must retain /student/mind-maps");
  });

  // 7. Student Dashboard has removed Formula Sheets metrics and quick links
  test("7. Student Dashboard has NO Formula Sheets metrics or links", () => {
    const content = fs.readFileSync(path.resolve(process.cwd(), "src/components/student/StudentDashboard.tsx"), "utf-8");
    assert(!content.includes("formulaSheetsCount"), "StudentDashboard must not count formulaSheets");
    assert(!content.includes("formula-sheets"), "StudentDashboard must not link to formula-sheets");
    assert(!content.includes("Formula Sheets"), "StudentDashboard must not display 'Formula Sheets'");
    assert(content.includes("Mind Maps"), "StudentDashboard must retain Mind Maps");
  });

  // 8. Student formula-sheets page redirects safely to mind-maps
  test("8. Student /formula-sheets page performs server redirect to /student/mind-maps", () => {
    const content = fs.readFileSync(path.resolve(process.cwd(), "src/app/student/formula-sheets/page.tsx"), "utf-8");
    assert(content.includes('redirect("/student/mind-maps")'), "Student formula-sheets page must redirect to student mind-maps");
  });

  // 9. StudentFormulaSheetsView component is permanently removed
  test("9. StudentFormulaSheetsView.tsx does not exist in codebase", () => {
    const exists = fs.existsSync(path.resolve(process.cwd(), "src/components/student/StudentFormulaSheetsView.tsx"));
    assert(!exists, "StudentFormulaSheetsView.tsx should be deleted");
  });

  // 10. Student Resources API queries only MIND_MAP
  test("10. Student Resources API queries strictly MIND_MAP", () => {
    const content = fs.readFileSync(path.resolve(process.cwd(), "src/app/api/student/resources/route.ts"), "utf-8");
    assert(content.includes('.eq("resource_type", "MIND_MAP")'), "Student resources API must filter strictly by MIND_MAP");
    assert(!content.includes("formulaSheets:"), "Student resources API must not return formulaSheets property");
  });

  // 11. Public Footer does NOT display Formula Sheets
  test("11. Public Footer displays 'Chapter Mind Maps' without Formula Sheets", () => {
    const content = fs.readFileSync(path.resolve(process.cwd(), "src/components/Footer.tsx"), "utf-8");
    assert(!content.includes("Formula Sheets"), "Footer must not contain Formula Sheets");
    assert(content.includes("Chapter Mind Maps"), "Footer must contain Chapter Mind Maps");
  });

  // 12. Public Mind Maps page title & headings are updated
  test("12. Public Mind Maps page is focused purely on Mind Maps", () => {
    const content = fs.readFileSync(path.resolve(process.cwd(), "src/app/mind-maps-formula-sheets/page.tsx"), "utf-8");
    assert(!content.includes("Visual Mind Maps & Formula Sheets"), "Public page must not refer to Formula Sheets");
    assert(content.includes("Chapter-Wise Visual Mind Maps"), "Public page must refer to Chapter-Wise Visual Mind Maps");
  });

  // 13. Supabase Database Authenticity & Cleanliness
  const supabase = getSupabaseServerClient();
  if (supabase) {
    const { data: formulaResources, error: resErr } = await supabase
      .from("study_resources")
      .select("id")
      .eq("resource_type", "FORMULA_SHEET");
    
    test("13. Supabase database contains ZERO formula_sheet resources", () => {
      assert(!resErr, "Database query should succeed: " + resErr?.message);
      assert.strictEqual(formulaResources?.length || 0, 0, "There should be 0 formula_sheet study resources in database");
    });
  }

  console.log("\n================================================================================");
  console.log(`Audited Tests: ${passed} Passed, ${failed} Failed`);
  console.log("================================================================================");

  if (failed > 0) {
    process.exit(1);
  }
}

runFormulaSheetsRemovalTests();
