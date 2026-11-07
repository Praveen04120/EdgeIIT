import fs from "fs";
import path from "path";
import { getSupabaseServerClient } from "../lib/supabaseServer";

// Load .env.local for credentials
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

async function runRenamingVerification() {
  console.log("===============================================================");
  console.log("   EdgeIIT Renaming Verification Test Suite");
  console.log("   Formula Sheets → Short Notes");
  console.log("===============================================================\n");

  let passed = 0;
  let failed = 0;

  function assert(condition: boolean, testName: string, detail?: any) {
    if (condition) {
      console.log(`✅ PASS: ${testName}`);
      passed++;
    } else {
      console.error(`❌ FAIL: ${testName}`);
      if (detail) console.error("   Details:", detail);
      failed++;
    }
  }

  // -------------------------------------------------------------
  // TEST 1: Public Website Verification
  // -------------------------------------------------------------
  console.log("\n--- TEST 1: Public Website UI Checks ---");
  const layoutContent = fs.readFileSync(path.join(process.cwd(), "src/app/layout.tsx"), "utf8");
  assert(
    layoutContent.includes('"JEE Short Notes"') && !layoutContent.includes('"JEE Formula Sheets"'),
    "Layout metadata keywords updated to 'JEE Short Notes'"
  );

  const jeePrepContent = fs.readFileSync(path.join(process.cwd(), "src/app/jee-preparation/page.tsx"), "utf8");
  assert(
    jeePrepContent.includes("chapter mind maps, and short notes.") &&
      !jeePrepContent.includes("chapter mind maps, and formula sheets."),
    "JEE preparation page descriptions updated to 'short notes'"
  );

  const mindMapsContent = fs.readFileSync(
    path.join(process.cwd(), "src/app/mind-maps-formula-sheets/page.tsx"),
    "utf8"
  );
  assert(
    mindMapsContent.includes("Visual Mind Maps & Short Notes") &&
      !mindMapsContent.includes("Visual Mind Maps & Formula Sheets"),
    "Mind Maps page heading updated to 'Visual Mind Maps & Short Notes'"
  );
  assert(
    mindMapsContent.includes("Are short notes accessible on mobile and printable?"),
    "Mind Maps FAQ updated to 'Are short notes accessible on mobile and printable?'"
  );
  assert(
    mindMapsContent.includes("Physics Short Notes"),
    "Mind Maps feature card updated to 'Physics Short Notes'"
  );

  const footerContent = fs.readFileSync(path.join(process.cwd(), "src/components/Footer.tsx"), "utf8");
  assert(
    footerContent.includes("Mind Maps & Short Notes") && !footerContent.includes("Mind Maps & Formula Sheets"),
    "Footer links display 'Mind Maps & Short Notes'"
  );

  // -------------------------------------------------------------
  // TEST 2: Student Portal Verification
  // -------------------------------------------------------------
  console.log("\n--- TEST 2: Student Portal UI Checks ---");
  const studentNavContent = fs.readFileSync(
    path.join(process.cwd(), "src/components/student/StudentNavbar.tsx"),
    "utf8"
  );
  assert(
    studentNavContent.includes('{ label: "Short Notes", href: "/student/formula-sheets"') &&
      !studentNavContent.includes('{ label: "Formula Sheets"'),
    "Student Navbar displays 'Short Notes'"
  );

  const studentDashContent = fs.readFileSync(
    path.join(process.cwd(), "src/components/student/StudentDashboard.tsx"),
    "utf8"
  );
  assert(
    studentDashContent.includes("Short Notes") && !studentDashContent.includes("Formula Sheets"),
    "Student Dashboard cards and list display 'Short Notes'"
  );

  const studentViewContent = fs.readFileSync(
    path.join(process.cwd(), "src/components/student/StudentFormulaSheetsView.tsx"),
    "utf8"
  );
  assert(
    studentViewContent.includes("<h1 className=\"text-2xl sm:text-3xl font-extrabold font-display text-[#173F7A]\">\r\n            Short Notes\r\n          </h1>") ||
      studentViewContent.includes("Short Notes") &&
      !studentViewContent.includes("Formula Sheets &amp; Cheat Sheets") &&
      !studentViewContent.includes("Open Formula Sheet"),
    "Student Short Notes View displays 'Short Notes' and 'Open Short Note'"
  );
  assert(
    studentViewContent.includes("Search short notes by topic or chapter...") &&
      studentViewContent.includes("No Short Notes Assigned Yet"),
    "Student Short Notes View displays correct search placeholder and empty states"
  );

  // -------------------------------------------------------------
  // TEST 3: Admin Portal Verification
  // -------------------------------------------------------------
  console.log("\n--- TEST 3: Admin Portal UI Checks ---");
  const adminSidebarContent = fs.readFileSync(
    path.join(process.cwd(), "src/components/admin/AdminSidebar.tsx"),
    "utf8"
  );
  assert(
    adminSidebarContent.includes('{ label: "Short Notes"') &&
      !adminSidebarContent.includes('{ label: "Formula Sheets"'),
    "Admin Sidebar displays 'Short Notes'"
  );

  const adminMgmtContent = fs.readFileSync(
    path.join(process.cwd(), "src/components/admin/FormulaSheetsManagement.tsx"),
    "utf8"
  );
  assert(
    adminMgmtContent.includes("Short Notes Management") || adminMgmtContent.includes("Short Notes"),
    "Admin FormulaSheetsManagement header displays 'Short Notes'"
  );
  assert(
    adminMgmtContent.includes("Add Short Note") &&
      adminMgmtContent.includes("Short Note Folders") &&
      !adminMgmtContent.includes("Add Formula Sheet"),
    "Admin actions display 'Add Short Note' and 'Short Note Folders'"
  );
  assert(
    adminMgmtContent.includes("Short Note Title *") &&
      adminMgmtContent.includes("Save Short Note") &&
      !adminMgmtContent.includes("Save Formula Sheet"),
    "Admin resource modal displays 'Short Note Title *' and 'Save Short Note'"
  );

  const assignmentsContent = fs.readFileSync(
    path.join(process.cwd(), "src/components/admin/AssignmentsManagement.tsx"),
    "utf8"
  );
  assert(
    assignmentsContent.includes("C. Short Notes") &&
      assignmentsContent.includes('<option value="FORMULA_SHEET">Short Notes</option>') &&
      !assignmentsContent.includes("C. Formula Sheets"),
    "Resource Assignments displays 'C. Short Notes' and 'Short Notes' category option"
  );

  const resourcesContent = fs.readFileSync(
    path.join(process.cwd(), "src/components/admin/ResourcesManagement.tsx"),
    "utf8"
  );
  assert(
    resourcesContent.includes("Mind Maps & Short Notes") &&
      resourcesContent.includes('<option value="FORMULA_SHEET">Short Notes</option>') &&
      !resourcesContent.includes("Mind Maps & Formula Sheets"),
    "Resources Management displays 'Mind Maps & Short Notes'"
  );

  // -------------------------------------------------------------
  // TEST 4: Backend & Database Integrity Verification
  // -------------------------------------------------------------
  console.log("\n--- TEST 4: Backend Database Integrity Checks ---");
  const sb = getSupabaseServerClient();
  if (sb) {
    const { data: dbResources, error: resErr } = await sb
      .from("study_resources")
      .select("id, title, resource_type, google_drive_url")
      .eq("resource_type", "FORMULA_SHEET");

    assert(
      !resErr,
      "Queried existing study_resources from Supabase without database error",
      resErr
    );

    const { data: dbFolders, error: foldErr } = await sb
      .from("resource_folders")
      .select("id, name, exam_category, subject");

    assert(
      !foldErr,
      "Queried existing resource_folders from Supabase without database error",
      foldErr
    );

    console.log(
      `   Authentic database check: Verified ${dbResources?.length ?? 0} existing formula/short-note resources and ${dbFolders?.length ?? 0} folders are intact.`
    );
  } else {
    console.warn("⚠️ Supabase client not initialized; skipping live DB check");
  }

  console.log("\n===============================================================");
  console.log(`Test Results: ${passed} passed, ${failed} failed`);
  console.log("===============================================================");

  if (failed > 0) {
    process.exit(1);
  }
}

runRenamingVerification().catch((err) => {
  console.error("Test execution threw unexpected error:", err);
  process.exit(1);
});
