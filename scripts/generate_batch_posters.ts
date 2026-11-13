import sharp from 'sharp';
import fs from 'fs';
import path from 'path';

interface BatchConfig {
  id: string;
  stream: 'JEE' | 'NEET';
  targetYear: string;
  badge: string;
  title: string;
  subtitle: string;
  otherExams: string;
  primaryColor: string;
  accentColor: string;
  glowColor: string;
  refundBadge: string;
}

const BATCHES: BatchConfig[] = [
  {
    id: 'poster-jee-11',
    stream: 'JEE',
    targetYear: '2028',
    badge: 'CLASS 11 • 2-YEAR PROGRAM',
    title: 'JEE (Main + Adv) 2028',
    subtitle: 'Foundation & Rank Accelerator Batch',
    otherExams: 'JEE + VITEEE + BITSAT + Other Engineering Exams',
    primaryColor: '#2563EB',
    accentColor: '#38BDF8',
    glowColor: 'rgba(37, 99, 235, 0.35)',
    refundBadge: 'Score >97%ile or 100% Fee Refund Guarantee',
  },
  {
    id: 'poster-jee-12',
    stream: 'JEE',
    targetYear: '2027',
    badge: 'CLASS 12 • 1-YEAR INTENSIVE',
    title: 'JEE (Main + Adv) 2027',
    subtitle: 'Board + JEE Mastery & Test Series Batch',
    otherExams: 'JEE + VITEEE + BITSAT + Other Engineering Exams',
    primaryColor: '#1D4ED8',
    accentColor: '#60A5FA',
    glowColor: 'rgba(29, 78, 216, 0.35)',
    refundBadge: 'Score >97%ile or 100% Fee Refund Guarantee',
  },
  {
    id: 'poster-jee-dropper',
    stream: 'JEE',
    targetYear: '2027',
    badge: 'DROPPER / REPEATER • FULL YEAR',
    title: 'JEE Dropper Batch 2027',
    subtitle: 'Rank Multiplier & High-Yield Mastery Batch',
    otherExams: 'JEE + VITEEE + BITSAT + Other Engineering Exams',
    primaryColor: '#4F46E5',
    accentColor: '#818CF8',
    glowColor: 'rgba(79, 70, 229, 0.35)',
    refundBadge: 'Score >97%ile or 100% Fee Refund Guarantee',
  },
  {
    id: 'poster-neet-11',
    stream: 'NEET',
    targetYear: '2028',
    badge: 'CLASS 11 • 2-YEAR MEDICAL',
    title: 'NEET (UG) 2028',
    subtitle: 'Medical Foundation & Mentorship Batch',
    otherExams: 'NEET + NISER + Other Relevant Entrance Exams',
    primaryColor: '#059669',
    accentColor: '#34D399',
    glowColor: 'rgba(5, 150, 105, 0.35)',
    refundBadge: 'Rank <50,000 or 100% Fee Refund Guarantee',
  },
  {
    id: 'poster-neet-12',
    stream: 'NEET',
    targetYear: '2027',
    badge: 'CLASS 12 • 1-YEAR INTENSIVE',
    title: 'NEET (UG) 2027',
    subtitle: 'Board + NEET Score Maximizer Batch',
    otherExams: 'NEET + NISER + Other Relevant Entrance Exams',
    primaryColor: '#0D9488',
    accentColor: '#2DD4BF',
    glowColor: 'rgba(13, 148, 136, 0.35)',
    refundBadge: 'Rank <50,000 or 100% Fee Refund Guarantee',
  },
  {
    id: 'poster-neet-dropper',
    stream: 'NEET',
    targetYear: '2027',
    badge: 'DROPPER / REPEATER • FULL YEAR',
    title: 'NEET Dropper Batch 2027',
    subtitle: 'NCERT High-Yield & Rank Booster Batch',
    otherExams: 'NEET + NISER + Other Relevant Entrance Exams',
    primaryColor: '#10B981',
    accentColor: '#6EE7B7',
    glowColor: 'rgba(16, 185, 129, 0.35)',
    refundBadge: 'Rank <50,000 or 100% Fee Refund Guarantee',
  },
];

async function generatePosters() {
  const counsellorPath = path.join(process.cwd(), 'public/images/hero-counsellor-authentic.jpg');
  const logoPath = path.join(process.cwd(), 'public/images/logo-horizontal-transparent.png');
  const outputDir = path.join(process.cwd(), 'public/images/posters');

  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
  }

  // Pre-process counsellor image to 520x675
  const counselorBuffer = await sharp(counsellorPath)
    .resize(520, 675, { fit: 'cover', position: 'top' })
    .toBuffer();

  // Create a soft gradient fade mask for the left side of counsellor
  const fadeMaskSvg = `
    <svg width="520" height="675" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="fade" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stop-color="#000" stop-opacity="0" />
          <stop offset="25%" stop-color="#fff" stop-opacity="0.85" />
          <stop offset="100%" stop-color="#fff" stop-opacity="1" />
        </linearGradient>
      </defs>
      <rect width="520" height="675" fill="url(#fade)" />
    </svg>
  `;

  // Apply fade mask
  const maskedCounselor = await sharp(counselorBuffer)
    .composite([
      {
        input: Buffer.from(fadeMaskSvg),
        blend: 'dest-in',
      },
    ])
    .png()
    .toBuffer();

  // Resize logo for poster
  let logoBuffer: Buffer | null = null;
  if (fs.existsSync(logoPath)) {
    logoBuffer = await sharp(logoPath)
      .resize({ height: 42 })
      .toBuffer();
  }

  function xmlEscape(str: string): string {
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');
  }

  for (const batch of BATCHES) {
    const escapedTitle = xmlEscape(batch.title);
    const escapedSubtitle = xmlEscape(batch.subtitle);
    const escapedBadge = xmlEscape(batch.badge);
    const escapedOtherExams = xmlEscape(batch.otherExams);
    const escapedRefundBadge = xmlEscape(batch.refundBadge);

    const svgOverlay = `
      <svg width="1200" height="675" viewBox="0 0 1200 675" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="bgGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#070d18" />
            <stop offset="60%" stop-color="#0a1526" />
            <stop offset="100%" stop-color="#0e1f38" />
          </linearGradient>
          <linearGradient id="primaryGrad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stop-color="${batch.primaryColor}" />
            <stop offset="100%" stop-color="${batch.accentColor}" />
          </linearGradient>
          <linearGradient id="goldGrad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stop-color="#F59E0B" />
            <stop offset="100%" stop-color="#FBBF24" />
          </linearGradient>
          <filter id="cardShadow" x="-10%" y="-10%" width="120%" height="120%">
            <feDropShadow dx="0" dy="6" stdDeviation="10" flood-color="#000" flood-opacity="0.4"/>
          </filter>
        </defs>

        <!-- Base Background -->
        <rect width="1200" height="675" fill="url(#bgGrad)" />

        <!-- Subtle Background Glows -->
        <circle cx="150" cy="100" r="280" fill="${batch.glowColor}" filter="blur(80px)" opacity="0.6" />
        <circle cx="1050" cy="500" r="300" fill="${batch.glowColor}" filter="blur(90px)" opacity="0.4" />

        <!-- Subtle Tech Grid Lines -->
        <g stroke="#ffffff" stroke-opacity="0.04" stroke-width="1">
          <line x1="0" y1="135" x2="1200" y2="135" />
          <line x1="0" y1="270" x2="1200" y2="270" />
          <line x1="0" y1="405" x2="1200" y2="405" />
          <line x1="0" y1="540" x2="1200" y2="540" />
          <line x1="200" y1="0" x2="200" y2="675" />
          <line x1="400" y1="0" x2="400" y2="675" />
          <line x1="600" y1="0" x2="600" y2="675" />
        </g>

        <!-- Stream Badge & Target Year (Top Left) -->
        <g transform="translate(60, 48)">
          <rect width="280" height="34" rx="17" fill="${batch.primaryColor}" fill-opacity="0.22" stroke="${batch.accentColor}" stroke-width="1.5" />
          <circle cx="18" cy="17" r="5" fill="${batch.accentColor}" />
          <text x="32" y="22" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif" font-size="13" font-weight="700" fill="#FFFFFF" letter-spacing="1.2">
            ${escapedBadge}
          </text>
        </g>

        <!-- Batch Title -->
        <text x="60" y="145" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif" font-size="46" font-weight="800" fill="#FFFFFF" letter-spacing="-0.5">
          ${escapedTitle}
        </text>

        <!-- Subtitle -->
        <text x="60" y="185" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif" font-size="20" font-weight="500" fill="#94A3B8">
          ${escapedSubtitle}
        </text>

        <!-- Other Entrance Exams Included Pill -->
        <g transform="translate(60, 215)">
          <rect width="640" height="38" rx="8" fill="#1E293B" fill-opacity="0.85" stroke="#334155" stroke-width="1.2" />
          <text x="18" y="24" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif" font-size="14" font-weight="600" fill="#E2E8F0">
            🎯 Comprehensive Coverage: <tspan fill="${batch.accentColor}" font-weight="700">${escapedOtherExams}</tspan>
          </text>
        </g>

        <!-- 4 Core Pillars Grid -->
        <g transform="translate(60, 280)">
          <!-- Item 1 -->
          <g transform="translate(0, 0)">
            <rect width="310" height="66" rx="10" fill="#0F172A" fill-opacity="0.75" stroke="#1E293B" stroke-width="1" />
            <rect x="12" y="14" width="38" height="38" rx="8" fill="${batch.primaryColor}" fill-opacity="0.25" />
            <text x="31" y="38" font-size="20" text-anchor="middle">🎓</text>
            <text x="60" y="30" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif" font-size="14" font-weight="700" fill="#FFFFFF">100+ Hours 1:1 Mentorship</text>
            <text x="60" y="47" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif" font-size="12" font-weight="400" fill="#94A3B8">Top IIT Kharagpur Mentors</text>
          </g>

          <!-- Item 2 -->
          <g transform="translate(330, 0)">
            <rect width="310" height="66" rx="10" fill="#0F172A" fill-opacity="0.75" stroke="#1E293B" stroke-width="1" />
            <rect x="12" y="14" width="38" height="38" rx="8" fill="${batch.primaryColor}" fill-opacity="0.25" />
            <text x="31" y="38" font-size="20" text-anchor="middle">💻</text>
            <text x="60" y="30" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif" font-size="14" font-weight="700" fill="#FFFFFF">6 Full CBT Mock Tests</text>
            <text x="60" y="47" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif" font-size="12" font-weight="400" fill="#94A3B8">Exact NTA Exam Simulation</text>
          </g>

          <!-- Item 3 -->
          <g transform="translate(0, 80)">
            <rect width="310" height="66" rx="10" fill="#0F172A" fill-opacity="0.75" stroke="#1E293B" stroke-width="1" />
            <rect x="12" y="14" width="38" height="38" rx="8" fill="${batch.primaryColor}" fill-opacity="0.25" />
            <text x="31" y="38" font-size="20" text-anchor="middle">🗺️</text>
            <text x="60" y="30" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif" font-size="14" font-weight="700" fill="#FFFFFF">Chapter-Wise Mind Maps</text>
            <text x="60" y="47" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif" font-size="12" font-weight="400" fill="#94A3B8">High-Yield Formula Summaries</text>
          </g>

          <!-- Item 4 -->
          <g transform="translate(330, 80)">
            <rect width="310" height="66" rx="10" fill="#0F172A" fill-opacity="0.75" stroke="#1E293B" stroke-width="1" />
            <rect x="12" y="14" width="38" height="38" rx="8" fill="${batch.primaryColor}" fill-opacity="0.25" />
            <text x="31" y="38" font-size="20" text-anchor="middle">📅</text>
            <text x="60" y="30" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif" font-size="14" font-weight="700" fill="#FFFFFF">Weekly Planner &amp; Doubt Log</text>
            <text x="60" y="47" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif" font-size="12" font-weight="400" fill="#94A3B8">Continuous Accountability</text>
          </g>
        </g>

        <!-- Money-Back Guarantee Banner -->
        <g transform="translate(60, 460)">
          <rect width="640" height="54" rx="10" fill="#451A03" fill-opacity="0.7" stroke="#F59E0B" stroke-width="1.5" />
          <rect x="10" y="10" width="34" height="34" rx="17" fill="url(#goldGrad)" />
          <text x="27" y="33" font-size="18" text-anchor="middle">🛡️</text>
          <text x="56" y="27" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif" font-size="11" font-weight="800" fill="#FBBF24" letter-spacing="1.2">
            100% UNCONDITIONAL REFUND PROMISE
          </text>
          <text x="56" y="44" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif" font-size="15" font-weight="700" fill="#FFFFFF">
            ${escapedRefundBadge}
          </text>
        </g>

        <!-- Counselor Credentials Tag (Bottom Right overlaying counselor) -->
        <g transform="translate(740, 540)" filter="url(#cardShadow)">
          <rect width="400" height="96" rx="14" fill="#0A1120" fill-opacity="0.92" stroke="#334155" stroke-width="1.5" />
          <circle cx="48" cy="48" r="28" fill="${batch.primaryColor}" fill-opacity="0.2" stroke="${batch.accentColor}" stroke-width="1.5" />
          <text x="48" y="55" font-size="24" text-anchor="middle">🏛️</text>
          <text x="90" y="38" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif" font-size="15" font-weight="700" fill="#FFFFFF">
            IIT Kharagpur Alumnus
          </text>
          <text x="90" y="58" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif" font-size="12" font-weight="500" fill="${batch.accentColor}">
            Official Student Counsellor &amp; Mentor
          </text>
          <text x="90" y="76" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif" font-size="11" font-weight="400" fill="#94A3B8">
            Polo with Authentic IIT Kharagpur Emblem
          </text>
        </g>

        <!-- Bottom Border Accent Line -->
        <rect x="0" y="667" width="1200" height="8" fill="url(#primaryGrad)" />
      </svg>
    `;

    // Composite components:
    // 1. Base dark background
    // 2. Counsellor photo on right (top: 0, left: 680)
    // 3. SVG overlay
    // 4. Logo at top right or top left
    const compositeList: any[] = [
      {
        input: maskedCounselor,
        top: 0,
        left: 680,
      },
      {
        input: Buffer.from(svgOverlay),
        top: 0,
        left: 0,
      },
    ];

    if (logoBuffer) {
      compositeList.push({
        input: logoBuffer,
        top: 44,
        left: 510,
      });
    }

    const baseImage = sharp({
      create: {
        width: 1200,
        height: 675,
        channels: 4,
        background: { r: 7, g: 13, b: 24, alpha: 1 },
      },
    });

    const finalBuffer = await baseImage
      .composite(compositeList)
      .webp({ quality: 90 })
      .toBuffer();

    const outWebp = path.join(outputDir, `${batch.id}.webp`);
    const outPng = path.join(outputDir, `${batch.id}.png`);

    fs.writeFileSync(outWebp, finalBuffer);

    // Also write PNG fallback
    await sharp(finalBuffer).png().toFile(outPng);

    console.log(`✓ Generated ${batch.id}.webp and ${batch.id}.png`);
  }
}

generatePosters()
  .then(() => console.log('All 6 batch posters generated successfully.'))
  .catch((err) => {
    console.error('Error generating posters:', err);
    process.exit(1);
  });
