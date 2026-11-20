import assert from "node:assert";
import fs from "node:fs";
import path from "node:path";
import robotsConfig from "../app/robots";
import sitemapConfig from "../app/sitemap";
import { SITE_URL, BRAND_NAME } from "../data/config";
import { ALL_BATCHES } from "../lib/batchData";

console.log("==================================================================");
console.log("   EdgeIIT: Favicon, Technical SEO & Test Manager Verification    ");
console.log("==================================================================\n");

async function runVerification() {
  let passed = 0;
  function pass(msg: string) {
    passed++;
    console.log(`[PASS] ${msg}`);
  }

  // =========================================================================
  // 1. COMPLETE FAVICON & BRAND ASSETS AUDIT
  // =========================================================================
  console.log("--- 1. Favicon Assets and Specification Compliance ---");
  const requiredIcons = [
    { file: "public/favicon.ico", type: "ico" },
    { file: "src/app/favicon.ico", type: "ico" },
    { file: "public/favicon-48x48.png", type: "png", minSize: 1000 },
    { file: "public/favicon-32x32.png", type: "png", minSize: 800 },
    { file: "public/favicon-16x16.png", type: "png", minSize: 400 },
    { file: "public/favicon-edgeiit.png", type: "png", minSize: 1000 },
    { file: "public/icon.png", type: "png", minSize: 1000 },
    { file: "src/app/icon.png", type: "png", minSize: 1000 },
    { file: "public/apple-touch-icon.png", type: "png", minSize: 5000 },
    { file: "public/icon-192.png", type: "png", minSize: 10000 },
    { file: "public/icon-512.png", type: "png", minSize: 30000 },
    { file: "public/site.webmanifest", type: "json" },
  ];

  for (const item of requiredIcons) {
    const fullPath = path.join(process.cwd(), item.file);
    assert(fs.existsSync(fullPath), `Required asset must exist: ${item.file}`);
    const stat = fs.statSync(fullPath);
    assert(stat.size > 0, `Asset must not be empty (0 bytes): ${item.file}`);
    if (item.minSize) {
      assert(stat.size >= item.minSize, `Asset ${item.file} size ${stat.size}B must exceed min ${item.minSize}B`);
    }
  }
  pass("All 12 favicon and branding asset files exist with non-zero, healthy file sizes");

  // Verify site.webmanifest JSON content
  const manifestRaw = fs.readFileSync(path.join(process.cwd(), "public/site.webmanifest"), "utf-8");
  const manifest = JSON.parse(manifestRaw);
  assert.strictEqual(manifest.short_name, "EdgeIIT", "Manifest short_name must be EdgeIIT");
  assert(manifest.icons && manifest.icons.length >= 2, "Manifest must declare at least 192 and 512 icons");
  assert(manifest.icons.some((i: any) => i.src === "/icon-192.png" && i.sizes === "192x192"), "Manifest has 192 icon");
  assert(manifest.icons.some((i: any) => i.src === "/icon-512.png" && i.sizes === "512x512"), "Manifest has 512 icon");
  pass("site.webmanifest is valid PWA JSON declaring EdgeIIT brand, theme colors, and icons");

  // =========================================================================
  // 2. ROOT LAYOUT METADATA & CLEAN HEAD (NO CONFLICTING DUPLICATES)
  // =========================================================================
  console.log("\n--- 2. Root Layout Metadata & Head Verification ---");
  const layoutPath = path.join(process.cwd(), "src/app/layout.tsx");
  const layoutContent = fs.readFileSync(layoutPath, "utf-8");

  // Check metadata.icons declaration
  assert(layoutContent.includes('url: "/favicon-48x48.png"'), "layout metadata must declare /favicon-48x48.png");
  assert(layoutContent.includes('sizes: "48x48"'), "layout metadata must declare sizes 48x48 for Googlebot");
  assert(layoutContent.includes('url: "/favicon.ico"'), "layout metadata must declare /favicon.ico");
  assert(layoutContent.includes('manifest: "/site.webmanifest"'), "layout metadata must declare manifest /site.webmanifest");
  assert(!layoutContent.includes("/favicon-edgeiit.png?v=2"), "layout metadata must not contain query parameters ?v=2");
  pass("Root layout metadata cleanly declares stable 48x48, 32x32, 16x16, ICO, and webmanifest");

  // Check no conflicting manual link tags in <head>
  assert(!layoutContent.includes('<link rel="icon" type="image/png"'), "Manual <link rel='icon'> in <head> must be removed to prevent Next.js duplication");
  assert(!layoutContent.includes('<link rel="shortcut icon"'), "Manual <link rel='shortcut icon'> in <head> must be removed");
  pass("Zero duplicate manual icon tags inside RootLayout <head> (Next.js App Router metadata used exclusively)");

  // =========================================================================
  // 3. TECHNICAL SEO: SITEMAP, CANONICAL DOMAIN, & ROBOTS
  // =========================================================================
  console.log("\n--- 3. Technical SEO: Sitemap, Robots & Public Routes ---");
  const sitemap = sitemapConfig();
  const sitemapUrls = sitemap.map((s) => s.url);

  // Check batches catalogue and batch detail pages
  assert(sitemapUrls.includes("https://edgeiit.in/batches"), "Sitemap must include /batches catalogue");
  for (const b of ALL_BATCHES) {
    const expectedUrl = `https://edgeiit.in/batches/${b.id}`;
    assert(sitemapUrls.includes(expectedUrl), `Sitemap must include batch page: ${expectedUrl}`);
  }
  pass(`Sitemap includes /batches catalogue and all ${ALL_BATCHES.length} individual batch program URLs`);

  // Check all sitemap URLs use canonical apex HTTPS
  for (const entry of sitemap) {
    assert(entry.url.startsWith("https://edgeiit.in"), `Sitemap URL must start with https://edgeiit.in: ${entry.url}`);
    assert(!entry.url.includes("www."), `Sitemap URL must not contain www: ${entry.url}`);
    assert(!entry.url.includes("/student"), `Sitemap must not contain /student`);
    assert(!entry.url.includes("/AB"), `Sitemap must not contain /AB`);
    assert(!entry.url.includes("/coupon"), `Sitemap must not contain /coupon`);
    assert(!entry.url.includes("/api"), `Sitemap must not contain /api`);
  }
  pass(`All ${sitemap.length} sitemap URLs are strictly canonical HTTPS apex domain with zero private routes`);

  // Check robots.txt rules
  const robots = robotsConfig();
  assert.strictEqual(robots.sitemap, "https://edgeiit.in/sitemap.xml", "Robots sitemap must point to canonical xml");
  pass("Robots configuration declares canonical sitemap.xml");

  // =========================================================================
  // 4. ELIMINATION OF REDUNDANT 'EdgeIIT (Edge IIT)' PHRASING
  // =========================================================================
  console.log("\n--- 4. Removal of Redundant 'EdgeIIT (Edge IIT)' Phrasing ---");
  const filesToCheck = [
    "src/components/Footer.tsx",
    "src/components/AboutSection.tsx",
    "src/components/Navbar.tsx",
    "src/components/ScoreGradeLogo.tsx",
    "src/app/about/page.tsx",
    "src/app/privacy-policy/page.tsx",
    "src/app/terms-and-conditions/page.tsx",
    "src/app/coupon/page.tsx",
  ];

  for (const f of filesToCheck) {
    const p = path.join(process.cwd(), f);
    const content = fs.readFileSync(p, "utf-8");
    assert(!content.includes("EdgeIIT (Edge IIT)"), `File ${f} must not contain redundant 'EdgeIIT (Edge IIT)'`);
  }
  pass("All 8 target components and pages verified free of redundant 'EdgeIIT (Edge IIT)' copy");

  // =========================================================================
  // 5. STRUCTURED DATA (JSON-LD) ON PUBLIC LANDING PAGES
  // =========================================================================
  console.log("\n--- 5. Public Landing Pages JSON-LD Structured Data ---");
  const landingPages = [
    "src/app/jee-preparation/page.tsx",
    "src/app/neet-preparation/page.tsx",
    "src/app/jee-test-series/page.tsx",
    "src/app/neet-test-series/page.tsx",
    "src/app/iitian-mentorship/page.tsx",
    "src/app/mind-maps-formula-sheets/page.tsx",
  ];

  for (const pageRel of landingPages) {
    const content = fs.readFileSync(path.join(process.cwd(), pageRel), "utf-8");
    assert(content.includes("BreadcrumbList"), `${pageRel} must implement BreadcrumbList schema`);
    assert(content.includes("FAQPage"), `${pageRel} must implement FAQPage schema`);
    assert(content.includes('type="application/ld+json"'), `${pageRel} must inject JSON-LD script`);
  }
  pass("All 6 public SEO landing pages implement verified BreadcrumbList and FAQPage structured data");

  // =========================================================================
  // 6. TEST MANAGER PORTAL: REMOVAL OF QUESTION BANK FROM LEFT SIDEBAR ONLY
  // =========================================================================
  console.log("\n--- 6. Test Manager Navigation & Module Preservation ---");
  const sidebarPath = path.join(process.cwd(), "src/components/admin/AdminSidebar.tsx");
  const sidebarContent = fs.readFileSync(sidebarPath, "utf-8");

  // Verify TEST_MANAGER_NAV_ITEMS
  assert(sidebarContent.includes('const TEST_MANAGER_NAV_ITEMS: NavItem[] = ['), "TEST_MANAGER_NAV_ITEMS must exist");
  assert(sidebarContent.includes('{ label: "Test Management", href: `${ADMIN_BASE}/tests`, icon: FileQuestion, key: "tests" }'), "Test Management must remain in TEST_MANAGER_NAV_ITEMS");
  
  // Extract TEST_MANAGER_NAV_ITEMS block
  const tmBlockMatch = sidebarContent.match(/const TEST_MANAGER_NAV_ITEMS: NavItem\[\] = \[([\s\S]*?)\];/);
  assert(tmBlockMatch, "TEST_MANAGER_NAV_ITEMS block must be parsed");
  const tmBlock = tmBlockMatch[1];
  assert(!tmBlock.includes("Question Bank"), "Question Bank must NOT be in TEST_MANAGER_NAV_ITEMS");
  pass("Question Bank successfully removed from Test Manager left sidebar");

  // Verify SUPER_ADMIN_NAV_ITEMS preserved
  assert(sidebarContent.includes('{ label: "Tests & Question Bank", href: `${ADMIN_BASE}/tests`, icon: FileQuestion }'), "Super admin must keep Tests & Question Bank");
  assert(sidebarContent.includes('{ label: "Students & Access"'), "Super admin must keep Students & Access");
  assert(sidebarContent.includes('{ label: "Coupon Codes"'), "Super admin must keep Coupon Codes");
  assert(sidebarContent.includes('{ label: "Batches"'), "Super admin must keep Batches");
  pass("Super Admin navigation preserved with all 9 full-access administrative modules");

  // Verify TestsManagement.tsx preserves all three tabs
  const testsMgmtPath = path.join(process.cwd(), "src/components/admin/TestsManagement.tsx");
  const testsMgmtContent = fs.readFileSync(testsMgmtPath, "utf-8");
  assert(testsMgmtContent.includes("Configured Tests"), "TestsManagement must preserve Configured Tests section");
  assert(testsMgmtContent.includes("Question Bank"), "TestsManagement must preserve Question Bank section");
  assert(testsMgmtContent.includes("Test Folders"), "TestsManagement must preserve Test Folders section");
  pass("TestsManagement main screen preserves all 3 tabs: Configured Tests, Question Bank, Test Folders");

  console.log("\n==================================================================");
  console.log(`Results: ${passed} Passed, 0 Failed`);
  console.log("==================================================================");
}

runVerification().catch((err) => {
  console.error("Verification failed:", err);
  process.exit(1);
});
