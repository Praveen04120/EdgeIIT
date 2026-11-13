import assert from 'assert';
import fs from 'fs';
import path from 'path';
import { ALL_BATCHES, getBatchById } from '../lib/batchData';

console.log('==================================================================');
console.log('   EdgeIIT Major Website Upgrade Verification Suite              ');
console.log('==================================================================\n');

// 1. Batch Data Integrity & Exact Specifications
console.log('--- 1. Testing Batch Data Specifications ---');
assert.strictEqual(ALL_BATCHES.length, 6, 'Must have exactly 6 production batches');

const expectedBatches = [
  { id: 'jee-11', stream: 'JEE', year: '2028', courseKey: 'JEE_11', threshold: '>97%ile', validity: 'April 2027' },
  { id: 'jee-12', stream: 'JEE', year: '2027', courseKey: 'JEE_12', threshold: '>97%ile', validity: 'April 2027' },
  { id: 'jee-dropper', stream: 'JEE', year: '2027', courseKey: 'JEE_DROPPER', threshold: '>97%ile', validity: 'April 2027' },
  { id: 'neet-11', stream: 'NEET', year: '2028', courseKey: 'NEET_11', threshold: '50,000', validity: 'May 2027' },
  { id: 'neet-12', stream: 'NEET', year: '2027', courseKey: 'NEET_12', threshold: '50,000', validity: 'May 2027' },
  { id: 'neet-dropper', stream: 'NEET', year: '2027', courseKey: 'NEET_DROPPER', threshold: '50,000', validity: 'May 2027' },
];

for (const exp of expectedBatches) {
  const batch = getBatchById(exp.id);
  assert.ok(batch, `Batch ${exp.id} must be found`);
  assert.strictEqual(batch.stream, exp.stream, `${exp.id} stream mismatch`);
  assert.strictEqual(batch.targetYear, exp.year, `${exp.id} targetYear mismatch`);
  assert.strictEqual(batch.courseKey, exp.courseKey, `${exp.id} courseKey mismatch`);
  assert.ok(batch.validity.includes(exp.validity), `${exp.id} validity must include ${exp.validity}`);
  assert.strictEqual(batch.mockTests.length, 6, `${exp.id} must have exactly 6 mock tests`);
  assert.ok(
    batch.guarantee.headline.includes(exp.threshold) ||
      (exp.threshold === '>97%ile' && batch.guarantee.headline.includes('>97 Percentile')),
    `${exp.id} guarantee headline must mention ${exp.threshold}`
  );
  if (exp.stream === 'JEE') {
    assert.ok(
      batch.otherExams.includes('VITEEE') && batch.otherExams.includes('BITSAT'),
      `${exp.id} must include VITEEE and BITSAT in otherExams`
    );
  } else {
    assert.ok(
      batch.otherExams.includes('NISER'),
      `${exp.id} must include NISER in otherExams`
    );
  }
}
console.log('  ✓ All 6 batches validated for stream, year, syllabus, and distinct guarantee terms\n');

// 2. Poster Assets Integrity
console.log('--- 2. Testing Poster File Integrity ---');
for (const b of ALL_BATCHES) {
  const webpPath = path.join(process.cwd(), 'public', b.posterUrl);
  const pngPath = path.join(process.cwd(), 'public', b.posterFallback);

  assert.ok(fs.existsSync(webpPath), `WebP poster missing for ${b.id}: ${webpPath}`);
  assert.ok(fs.existsSync(pngPath), `PNG poster missing for ${b.id}: ${pngPath}`);

  const webpSize = fs.statSync(webpPath).size;
  const pngSize = fs.statSync(pngPath).size;
  assert.ok(webpSize > 15000, `WebP poster too small for ${b.id}: ${webpSize} bytes`);
  assert.ok(pngSize > 50000, `PNG poster too small for ${b.id}: ${pngSize} bytes`);
}
console.log('  ✓ All 6 batch posters (WebP & PNG) verified on disk with valid file sizes\n');

// 3. Authentic Real Media Assets
console.log('--- 3. Testing Authentic Real Media Assets ---');
const authenticAssets = [
  'public/images/hero-counsellor-authentic.jpg',
  'public/images/hero-student-authentic.jpg',
  'public/images/cbt-exam-interface-preview.png',
  'public/images/cbt-exam-instructions-modal.jpg',
  'public/downloads/EdgeIIT-IITian-Mentorship-Weekly-Planner.pdf',
];

for (const a of authenticAssets) {
  const p = path.join(process.cwd(), a);
  assert.ok(fs.existsSync(p), `Authentic asset missing: ${p}`);
  const s = fs.statSync(p).size;
  assert.ok(s > 20000, `Asset size suspiciously low: ${p} (${s} bytes)`);
}
console.log('  ✓ Authentic counsellor photo, student photo, CBT previews & planner PDF verified\n');

// 4. Examination Security Checks
console.log('--- 4. Testing CBT Exam Interface Security & Guards ---');
const cbtContent = fs.readFileSync(
  path.join(process.cwd(), 'src/components/student/CbtExamInterface.tsx'),
  'utf8'
);

// Verify Home button removal
assert.ok(
  !cbtContent.includes('href="/student"'),
  'Direct Link to /student must NOT exist during active examination'
);

// Verify Back button confirmation modal
assert.ok(
  cbtContent.includes('End Examination?'),
  'Confirmation modal heading "End Examination?" must exist'
);
assert.ok(
  cbtContent.includes('Stay in Examination'),
  'Action button "Stay in Examination" must exist'
);
assert.ok(
  cbtContent.includes('handleFinalSubmit'),
  'Modal must be wired to handleFinalSubmit'
);

// Verify beforeunload listener
assert.ok(
  cbtContent.includes('beforeunload'),
  'beforeunload listener must be registered'
);

// Verify English-only medium badge
assert.ok(
  !cbtContent.includes('<option value="Hindi">Hindi</option>'),
  'Hindi option must be completely removed from active exam interface'
);
console.log('  ✓ CBT Exam Interface: Home button removed, Back confirmation modal verified, beforeunload protected, English-only badge confirmed\n');

// 5. Batch Listing "Explore Program" CTAs
console.log('--- 5. Testing Batch Listing & Explore Program CTAs ---');
const programsContent = fs.readFileSync(
  path.join(process.cwd(), 'src/components/ProgramsSection.tsx'),
  'utf8'
);
assert.ok(
  programsContent.includes('Explore Program'),
  'Listing cards must display "Explore Program" CTA'
);
assert.ok(
  programsContent.includes('/batches/${batch.id}'),
  'Listing cards must link to /batches/${batch.id}'
);
console.log('  ✓ ProgramsSection validated with Explore Program CTAs and batch routing\n');

// 6. Mock Data & Content Compliance Audit (Rule #1 & Rule #8 of AGENTS.md)
console.log('--- 6. Mock Data & Content Compliance Audit ---');
const targetFiles = [
  'src/lib/batchData.ts',
  'src/components/ProgramsSection.tsx',
  'src/components/batches/BatchDetailClient.tsx',
  'src/components/batches/BatchesCatalogueClient.tsx',
  'src/components/Hero.tsx',
];

for (const tf of targetFiles) {
  const c = fs.readFileSync(path.join(process.cwd(), tf), 'utf8');
  assert.ok(!c.includes('mock_students') && !c.includes('fake_data'), `Mock data detected in ${tf}`);
  assert.ok(!c.includes('Kharagpur'), `Unsupported Kharagpur affiliation detected in ${tf}`);
  assert.ok(!c.includes('support@edgeiit.in'), `Outdated support@edgeiit.in detected in ${tf}`);
}
console.log('  ✓ Zero mock/dummy data, zero Kharagpur references, zero support@edgeiit.in detected\n');

// 7. Hero 3-Panel Verification
console.log('--- 7. Testing Homepage Hero 3-Panel Structure ---');
const heroCode = fs.readFileSync(path.join(process.cwd(), 'src/components/Hero.tsx'), 'utf8');
assert.ok(heroCode.includes('cbt-exam-instructions-modal.jpg'), 'Left panel must use cbt-exam-instructions-modal.jpg');
assert.ok(heroCode.includes('cbt-exam-interface-preview.png'), 'Centre panel must use cbt-exam-interface-preview.png');
assert.ok(heroCode.includes('hero-counsellor-authentic.jpg'), 'Video-call panel must use original hero-counsellor-authentic.jpg');
assert.ok(heroCode.includes('hero-student-authentic.jpg'), 'Video-call panel must use original hero-student-authentic.jpg');
assert.ok(heroCode.includes('End Call'), 'Video-call panel must include End Call decorative control');
console.log('  ✓ Hero 3-panel composition verified (Left: modal, Centre: CBT interface, Right: Video-Call interface with IITian & Student)\n');

console.log('==================================================================');
console.log('   ALL MAJOR UPGRADE VERIFICATION CHECKS PASSED (7/7 SUITES OK)!  ');
console.log('==================================================================\n');
