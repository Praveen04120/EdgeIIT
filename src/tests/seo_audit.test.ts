import assert from "node:assert";
import fs from "node:fs";
import path from "node:path";
import robotsConfig from "../app/robots";
import sitemapConfig from "../app/sitemap";
import { SITE_URL, BRAND_NAME } from "../data/config";

console.log("==================================================");
console.log("   EdgeIIT Technical SEO & Indexing Verification  ");
console.log("==================================================\n");

async function runSeoTests() {
  let passed = 0;
  function pass(msg: string) {
    passed++;
    console.log(`[PASS] ${msg}`);
  }

  // 1. Canonical Production URL Configuration
  console.log("--- 1. Canonical Domain & Production Configuration ---");
  assert.strictEqual(SITE_URL, "https://edgeiit.in", "SITE_URL must strictly be https://edgeiit.in (apex canonical)");
  pass("Canonical SITE_URL is strictly configured as https://edgeiit.in");

  assert.strictEqual(BRAND_NAME, "EdgeIIT", "BRAND_NAME must strictly be EdgeIIT");
  pass("BRAND_NAME is strictly EdgeIIT");

  // 2. Robots.txt Configuration
  console.log("\n--- 2. Robots.txt Rules & Security Directives ---");
  const robots = robotsConfig();
  assert.strictEqual(robots.sitemap, "https://edgeiit.in/sitemap.xml", "Robots sitemap must point to https://edgeiit.in/sitemap.xml");
  pass("Robots sitemap declares https://edgeiit.in/sitemap.xml");

  assert.strictEqual(robots.host, "edgeiit.in", "Robots host directive must be edgeiit.in");
  pass("Robots host directive is edgeiit.in");

  const rules = Array.isArray(robots.rules) ? robots.rules : [robots.rules];
  assert(rules.length >= 2, "Robots must declare rules for * and Googlebot");
  for (const rule of rules) {
    const disallows = Array.isArray(rule.disallow) ? rule.disallow : [rule.disallow];
    assert(disallows.includes("/student") || disallows.includes("/student/"), "Robots must disallow /student");
    assert(disallows.includes("/AB") || disallows.includes("/AB/"), "Robots must disallow /AB");
    assert(disallows.includes("/coupon") || disallows.includes("/coupon/"), "Robots must disallow /coupon");
    assert(disallows.includes("/api") || disallows.includes("/api/"), "Robots must disallow /api");
  }
  pass("Robots.txt explicitly disallows /student, /AB (admin), /coupon, and /api routes from crawl indexing");

  // 3. Sitemap.xml Configuration
  console.log("\n--- 3. Sitemap Public URL Indexing ---");
  const sitemap = sitemapConfig();
  assert(sitemap.length >= 9, "Sitemap must include at least 9 public canonical URLs");
  pass(`Sitemap includes ${sitemap.length} public canonical URLs`);

  const urls = sitemap.map((s) => s.url);
  assert(urls.includes("https://edgeiit.in"), "Sitemap must include homepage https://edgeiit.in");
  assert(urls.includes("https://edgeiit.in/jee-preparation"), "Sitemap must include /jee-preparation");
  assert(urls.includes("https://edgeiit.in/neet-preparation"), "Sitemap must include /neet-preparation");
  assert(urls.includes("https://edgeiit.in/jee-test-series"), "Sitemap must include /jee-test-series");
  assert(urls.includes("https://edgeiit.in/neet-test-series"), "Sitemap must include /neet-test-series");
  assert(urls.includes("https://edgeiit.in/iitian-mentorship"), "Sitemap must include /iitian-mentorship");
  assert(urls.includes("https://edgeiit.in/mind-maps-formula-sheets"), "Sitemap must include /mind-maps-formula-sheets");
  assert(urls.includes("https://edgeiit.in/privacy-policy"), "Sitemap must include /privacy-policy");
  assert(urls.includes("https://edgeiit.in/terms-and-conditions"), "Sitemap must include /terms-and-conditions");
  assert(urls.includes("https://edgeiit.in/about"), "Sitemap must include /about");
  pass("All 10 public content and legal pages present in sitemap.xml");

  // Validate priorities and absence of private URLs
  for (const entry of sitemap) {
    assert(!entry.url.includes("/student"), "Sitemap must NEVER contain /student");
    assert(!entry.url.includes("/AB"), "Sitemap must NEVER contain /AB (admin)");
    assert(!entry.url.includes("/api"), "Sitemap must NEVER contain /api");
    assert(!entry.url.includes("localhost"), "Sitemap must NEVER contain localhost");
    assert(!entry.url.includes("www.edgeiit.in"), "Sitemap must use canonical apex domain without www");
    assert(entry.lastModified instanceof Date, "Sitemap lastModified must be a valid Date object");
  }
  pass("Zero private or redirecting URLs present in sitemap");

  // 4. Verification of Public Landing Pages on Disk
  console.log("\n--- 4. Public Landing Pages Verification ---");
  const requiredPages = [
    "src/app/jee-preparation/page.tsx",
    "src/app/neet-preparation/page.tsx",
    "src/app/jee-test-series/page.tsx",
    "src/app/neet-test-series/page.tsx",
    "src/app/iitian-mentorship/page.tsx",
    "src/app/mind-maps-formula-sheets/page.tsx",
  ];

  for (const pageRel of requiredPages) {
    const fullPath = path.join(process.cwd(), pageRel);
    assert(fs.existsSync(fullPath), `Page file must exist: ${pageRel}`);
    const content = fs.readFileSync(fullPath, "utf-8");
    assert(content.includes("export const metadata"), `${pageRel} must export metadata`);
    assert(content.includes("BreadcrumbList"), `${pageRel} must implement BreadcrumbList schema`);
    assert(content.includes("FAQPage"), `${pageRel} must implement FAQPage schema`);
    assert(content.includes("ScoreGradeLogo"), `${pageRel} must reuse EdgeIIT brand logo`);
    assert(content.includes("Footer"), `${pageRel} must include site Footer`);
  }
  pass("All 6 public landing pages exist with metadata, Breadcrumbs, FAQs, and brand components");

  // 5. Next.js Redirects & Headers in next.config.mjs
  console.log("\n--- 5. Redirects & Security Headers in next.config.mjs ---");
  const nextConfigContent = fs.readFileSync(path.join(process.cwd(), "next.config.mjs"), "utf-8");
  assert(nextConfigContent.includes('destination: "https://edgeiit.in/:path*"'), "next.config.mjs must redirect hosts to https://edgeiit.in/:path*");
  assert(nextConfigContent.includes('value: "www.edgeiit.in"'), "next.config.mjs must redirect www.edgeiit.in");
  assert(nextConfigContent.includes('value: "edgeiit.vercel.app"'), "next.config.mjs must redirect edgeiit.vercel.app");
  assert(nextConfigContent.includes('value: "noindex, nofollow, noarchive"'), "next.config.mjs must enforce noindex header on private routes");
  pass("Permanent server-side redirects and X-Robots-Tag noindex headers verified in next.config.mjs");

  // 6. Root Layout Google Verification & Structured Data
  console.log("\n--- 6. Google Verification & Structured Data in Root Layout ---");
  const layoutContent = fs.readFileSync(path.join(process.cwd(), "src/app/layout.tsx"), "utf-8");
  assert(layoutContent.includes("CPXqAwrEmIS8dYUulPJg9Dez0KwqsexlXDJKx4H-W_s"), "Root layout must contain Google site verification token");
  pass("Google site verification token present in root layout metadata");

  assert(layoutContent.includes("EducationalOrganization"), "Root layout must declare EducationalOrganization");
  assert(layoutContent.includes("WebSite"), "Root layout must declare WebSite");
  assert(layoutContent.includes("alternateName"), "Root layout must declare brand alternateName (Edge IIT, EdgeIIT.in)");
  pass("Structured data contains EducationalOrganization and WebSite with brand alternate names");

  console.log("\n==================================================");
  console.log(`Results: ${passed} Passed, 0 Failed`);
  console.log("==================================================");
}

runSeoTests().catch((err) => {
  console.error("Test failed:", err);
  process.exit(1);
});
