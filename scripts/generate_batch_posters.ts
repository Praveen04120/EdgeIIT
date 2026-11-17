import sharp from 'sharp';
import fs from 'fs';
import path from 'path';

interface BatchConfig {
  id: string;
  stream: 'JEE' | 'NEET';
  badge: string;
  title: string;
  subtitle: string;
  otherExams: string;
  duration: string;
  validity: string;
  primaryColor: string;
  accentColor: string;
  glowColor: string;
  refundBadge: string;
}

const BATCHES: BatchConfig[] = [
  {
    id: 'poster-jee-11',
    stream: 'JEE',
    badge: 'CLASS 11 • TARGET JANUARY 2028',
    title: 'JEE Class 11 Batch',
    subtitle: 'Optimized for JEE Main January Attempt 2028',
    otherExams: 'JEE + VITEEE + BITSAT + Other Engineering Exams',
    duration: 'Class 11 Academic Year',
    validity: 'Valid till April 2027',
    primaryColor: '#2563EB',
    accentColor: '#38BDF8',
    glowColor: 'rgba(37, 99, 235, 0.4)',
    refundBadge: 'Score above 97 percentile and get a 100% fee refund.',
  },
  {
    id: 'poster-jee-12',
    stream: 'JEE',
    badge: 'CLASS 12 • TARGET JANUARY 2027',
    title: 'JEE Class 12 Batch',
    subtitle: 'Board + JEE Main Preparation & Test Series',
    otherExams: 'JEE + VITEEE + BITSAT + Other Engineering Exams',
    duration: 'Class 12 Academic Year',
    validity: 'Valid till April 2027',
    primaryColor: '#1D4ED8',
    accentColor: '#60A5FA',
    glowColor: 'rgba(29, 78, 216, 0.4)',
    refundBadge: 'Score above 97 percentile and get a 100% fee refund.',
  },
  {
    id: 'poster-jee-dropper',
    stream: 'JEE',
    badge: 'DROPPER / REPEATER • TARGET 2027',
    title: 'JEE Dropper Batch',
    subtitle: 'Optimized for JEE Main January Attempt 2027',
    otherExams: 'JEE + VITEEE + BITSAT + Other Engineering Exams',
    duration: 'Full Dropper Academic Year',
    validity: 'Valid till April 2027',
    primaryColor: '#4F46E5',
    accentColor: '#818CF8',
    glowColor: 'rgba(79, 70, 229, 0.4)',
    refundBadge: 'Score above 97 percentile and get a 100% fee refund.',
  },
  {
    id: 'poster-neet-11',
    stream: 'NEET',
    badge: 'CLASS 11 • TARGET MAY 2028',
    title: 'NEET Class 11 Batch',
    subtitle: 'Optimized for NEET May 2028',
    otherExams: 'NEET + NISER + Other Relevant Entrance Exams',
    duration: 'Class 11 Academic Year',
    validity: 'Valid till May 2027',
    primaryColor: '#059669',
    accentColor: '#34D399',
    glowColor: 'rgba(5, 150, 105, 0.4)',
    refundBadge: 'Secure a rank under 50,000 and get a 100% fee refund.',
  },
  {
    id: 'poster-neet-12',
    stream: 'NEET',
    badge: 'CLASS 12 • TARGET MAY 2027',
    title: 'NEET Class 12 Batch',
    subtitle: 'Board + NEET May 2027 Preparation Batch',
    otherExams: 'NEET + NISER + Other Relevant Entrance Exams',
    duration: 'Class 12 Academic Year',
    validity: 'Valid till May 2027',
    primaryColor: '#0D9488',
    accentColor: '#2DD4BF',
    glowColor: 'rgba(13, 148, 136, 0.4)',
    refundBadge: 'Secure a rank under 50,000 and get a 100% fee refund.',
  },
  {
    id: 'poster-neet-dropper',
    stream: 'NEET',
    badge: 'DROPPER / REPEATER • TARGET MAY 2027',
    title: 'NEET Dropper Batch',
    subtitle: 'Optimized for NEET May 2027 Repeater Preparation',
    otherExams: 'NEET + NISER + Other Relevant Entrance Exams',
    duration: 'Full Dropper Academic Year',
    validity: 'Valid till May 2027',
    primaryColor: '#10B981',
    accentColor: '#6EE7B7',
    glowColor: 'rgba(16, 185, 129, 0.4)',
    refundBadge: 'Secure a rank under 50,000 and get a 100% fee refund.',
  },
];

function xmlEscape(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

async function generatePosters() {
  const counsellorPath = path.join(process.cwd(), 'public/images/hero-counsellor-authentic.jpg');
  const logoPath = path.join(process.cwd(), 'public/images/logo-horizontal-transparent.png');
  const outputDir = path.join(process.cwd(), 'public/images/posters');

  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
  }

  // Pre-process counsellor image to 506x675 (exactly 768x1024 native ratio: zero cropping)
  // Complete chest, emblem, head, shoulders 100% preserved
  const counselorBuffer = await sharp(counsellorPath)
    .resize(506, 675, { fit: 'contain' })
    .toBuffer();

  // Create a soft gradient fade mask ONLY on the left 8% edge so the wall background blends into the dark canvas
  const fadeMaskSvg = `
    <svg width="506" height="675" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="fade" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stop-color="#000" stop-opacity="0" />
          <stop offset="8%" stop-color="#fff" stop-opacity="1" />
          <stop offset="100%" stop-color="#fff" stop-opacity="1" />
        </linearGradient>
      </defs>
      <rect width="506" height="675" fill="url(#fade)" />
    </svg>
  `;

  const maskedCounselor = await sharp(counselorBuffer)
    .composite([
      {
        input: Buffer.from(fadeMaskSvg),
        blend: 'dest-in',
      },
    ])
    .png()
    .toBuffer();

  // Resize logo for poster (height: 36px)
  let logoBuffer: Buffer | null = null;
  if (fs.existsSync(logoPath)) {
    logoBuffer = await sharp(logoPath)
      .resize({ height: 36 })
      .toBuffer();
  }

  for (const batch of BATCHES) {
    const escapedTitle = xmlEscape(batch.title);
    const escapedSubtitle = xmlEscape(batch.subtitle);
    const escapedBadge = xmlEscape(batch.badge);
    const escapedOtherExams = xmlEscape(batch.otherExams);
    const escapedRefundBadge = xmlEscape(batch.refundBadge);
    const escapedValidity = xmlEscape(batch.validity);

    // 1. Background SVG (Base Canvas)
    const backgroundSvg = `
      <svg width="1200" height="675" viewBox="0 0 1200 675" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="bgGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#070D18" />
            <stop offset="50%" stop-color="#0A1526" />
            <stop offset="100%" stop-color="#0D1E36" />
          </linearGradient>
        </defs>
        <rect width="1200" height="675" fill="url(#bgGrad)" />
        <circle cx="150" cy="120" r="300" fill="${batch.glowColor}" filter="blur(90px)" opacity="0.45" />
        <circle cx="680" cy="500" r="280" fill="${batch.glowColor}" filter="blur(90px)" opacity="0.3" />
      </svg>
    `;

    // 2. Foreground Transparent Overlay SVG (Text, Cards, Badges - NO solid background rect)
    const svgOverlay = `
      <svg width="1200" height="675" viewBox="0 0 1200 675" fill="none" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="primaryGrad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stop-color="${batch.primaryColor}" />
            <stop offset="100%" stop-color="${batch.accentColor}" />
          </linearGradient>
          <linearGradient id="goldGrad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stop-color="#F59E0B" />
            <stop offset="100%" stop-color="#FBBF24" />
          </linearGradient>
        </defs>

        <!-- Stream Badge & Target Attempt (Top Left) -->
        <g transform="translate(230, 44)">
          <rect width="320" height="34" rx="17" fill="${batch.primaryColor}" fill-opacity="0.25" stroke="${batch.accentColor}" stroke-width="1.5" />
          <circle cx="18" cy="17" r="5" fill="${batch.accentColor}" />
          <text x="32" y="22" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif" font-size="12" font-weight="700" fill="#FFFFFF" letter-spacing="1">
            ${escapedBadge}
          </text>
        </g>

        <!-- Batch Title -->
        <text x="60" y="145" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif" font-size="44" font-weight="800" fill="#FFFFFF" letter-spacing="-0.5">
          ${escapedTitle}
        </text>

        <!-- Subtitle -->
        <text x="60" y="185" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif" font-size="19" font-weight="500" fill="#94A3B8">
          ${escapedSubtitle}
        </text>

        <!-- Other Entrance Exams Included Pill -->
        <g transform="translate(60, 215)">
          <rect width="610" height="38" rx="8" fill="#1E293B" fill-opacity="0.9" stroke="#334155" stroke-width="1.2" />
          <text x="18" y="24" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif" font-size="13" font-weight="600" fill="#E2E8F0">
            🎯 Comprehensive Coverage: <tspan fill="${batch.accentColor}" font-weight="700">${escapedOtherExams}</tspan>
          </text>
        </g>

        <!-- 3 Core Pillars (Clean, uncrowded) -->
        <g transform="translate(60, 275)">
          <!-- Item 1 -->
          <g transform="translate(0, 0)">
            <rect width="295" height="66" rx="10" fill="#0F172A" fill-opacity="0.85" stroke="#1E293B" stroke-width="1.2" />
            <rect x="12" y="14" width="38" height="38" rx="8" fill="${batch.primaryColor}" fill-opacity="0.25" />
            <text x="31" y="38" font-size="20" text-anchor="middle">🎓</text>
            <text x="60" y="30" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif" font-size="13" font-weight="700" fill="#FFFFFF">100+ Hours with an IITian</text>
            <text x="60" y="47" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif" font-size="11" font-weight="400" fill="#94A3B8">Personal 1:1 Mentorship / Mo</text>
          </g>

          <!-- Item 2 -->
          <g transform="translate(315, 0)">
            <rect width="295" height="66" rx="10" fill="#0F172A" fill-opacity="0.85" stroke="#1E293B" stroke-width="1.2" />
            <rect x="12" y="14" width="38" height="38" rx="8" fill="${batch.primaryColor}" fill-opacity="0.25" />
            <text x="31" y="38" font-size="20" text-anchor="middle">💻</text>
            <text x="60" y="30" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif" font-size="13" font-weight="700" fill="#FFFFFF">6 Full CBT Mock Tests</text>
            <text x="60" y="47" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif" font-size="11" font-weight="400" fill="#94A3B8">Exact NTA Exam Simulation</text>
          </g>

          <!-- Item 3 -->
          <g transform="translate(0, 80)">
            <rect width="610" height="66" rx="10" fill="#0F172A" fill-opacity="0.85" stroke="#1E293B" stroke-width="1.2" />
            <rect x="12" y="14" width="38" height="38" rx="8" fill="${batch.primaryColor}" fill-opacity="0.25" />
            <text x="31" y="38" font-size="20" text-anchor="middle">🗺️</text>
            <text x="60" y="30" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif" font-size="13" font-weight="700" fill="#FFFFFF">Chapter-Wise High-Yield Mind Maps</text>
            <text x="60" y="47" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif" font-size="11" font-weight="400" fill="#94A3B8">Instant Formula Summaries &amp; Visual Flowcharts</text>
          </g>
        </g>

        <!-- Money-Back Guarantee Banner -->
        <g transform="translate(60, 445)">
          <rect width="610" height="54" rx="10" fill="#451A03" fill-opacity="0.8" stroke="#F59E0B" stroke-width="1.5" />
          <rect x="10" y="10" width="34" height="34" rx="17" fill="url(#goldGrad)" />
          <text x="27" y="33" font-size="18" text-anchor="middle">🛡️</text>
          <text x="56" y="27" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif" font-size="11" font-weight="800" fill="#FBBF24" letter-spacing="1">
            100% MONEY-BACK OFFER
          </text>
          <text x="56" y="44" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif" font-size="14" font-weight="700" fill="#FFFFFF">
            ${escapedRefundBadge}
          </text>
        </g>

        <!-- Validity & Access Tag -->
        <g transform="translate(60, 520)">
          <rect width="610" height="42" rx="8" fill="#0F172A" fill-opacity="0.8" stroke="#334155" stroke-width="1" />
          <text x="20" y="26" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif" font-size="12" font-weight="600" fill="#94A3B8">
            Access Validity: <tspan fill="#38BDF8" font-weight="700">${escapedValidity}</tspan> • Instant Student Portal Access
          </text>
        </g>

        <!-- Clean Pill Below Mentor (Positioned at bottom right without covering chest or emblem) -->
        <g transform="translate(710, 615)">
          <rect width="460" height="36" rx="8" fill="#0A1120" fill-opacity="0.95" stroke="#334155" stroke-width="1.2" />
          <text x="230" y="23" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif" font-size="13" font-weight="700" fill="#FFFFFF" text-anchor="middle">
            ★ Learn with IITians • Official 1:1 Mentorship
          </text>
        </g>

        <!-- Bottom Border Accent Line -->
        <rect x="0" y="667" width="1200" height="8" fill="url(#primaryGrad)" />
      </svg>
    `;

    const bgBuffer = await sharp(Buffer.from(backgroundSvg)).png().toBuffer();

    const compositeList: any[] = [
      {
        input: maskedCounselor,
        top: 0,
        left: 694,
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
        top: 42,
        left: 60,
      });
    }

    const finalBuffer = await sharp(bgBuffer)
      .composite(compositeList)
      .webp({ quality: 90 })
      .toBuffer();

    const outWebp = path.join(outputDir, `${batch.id}.webp`);
    const outPng = path.join(outputDir, `${batch.id}.png`);

    fs.writeFileSync(outWebp, finalBuffer);
    await sharp(finalBuffer).png().toFile(outPng);

    console.log(`✓ Generated ${batch.id}.webp and ${batch.id}.png`);
  }
}

generatePosters()
  .then(() => console.log('All 6 corrected batch posters generated successfully.'))
  .catch((err) => {
    console.error('Error generating posters:', err);
    process.exit(1);
  });
