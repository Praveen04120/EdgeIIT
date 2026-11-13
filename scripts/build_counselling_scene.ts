import sharp from 'sharp';
import fs from 'fs';
import path from 'path';

async function buildCounsellingScene() {
  const counsellorPath = path.join(process.cwd(), 'public/images/hero-counsellor-authentic.jpg');
  const studentPath = path.join(process.cwd(), 'public/images/hero-student-authentic.jpg');

  const canvasW = 960;
  const canvasH = 1080;

  // 1. Counsellor (768x1024): Scale proportionally to height 780, width 585
  // Preserves 100% of head, shoulders, chest, and IIT emblem
  const counsellorBuffer = await sharp(counsellorPath)
    .resize(585, 780, { fit: 'contain' })
    .toBuffer();

  // Counsellor fade mask: Soft feather on left and bottom edge so he blends naturally into the study room
  const counsellorMaskSvg = `
    <svg width="585" height="780" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="cMaskGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#fff" stop-opacity="1"/>
          <stop offset="70%" stop-color="#fff" stop-opacity="1"/>
          <stop offset="85%" stop-color="#fff" stop-opacity="0.8"/>
          <stop offset="100%" stop-color="#fff" stop-opacity="0.4"/>
        </linearGradient>
        <linearGradient id="cLeftFade" x1="0%" y1="0%" x2="30%" y2="0%">
          <stop offset="0%" stop-color="#fff" stop-opacity="0.2"/>
          <stop offset="100%" stop-color="#fff" stop-opacity="1"/>
        </linearGradient>
      </defs>
      <rect width="585" height="780" fill="url(#cMaskGrad)" mask="url(#cLeftFade)"/>
    </svg>
  `;

  // 2. Student (640x677): Scale proportionally to width 720, height 762
  const studentBuffer = await sharp(studentPath)
    .resize(720, 762, { fit: 'cover', position: 'top' })
    .toBuffer();

  // Student top-right feather mask to blend with counsellor's backdrop
  const studentMaskSvg = `
    <svg width="720" height="762" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="sTopGrad" x1="100%" y1="0%" x2="40%" y2="50%">
          <stop offset="0%" stop-color="#fff" stop-opacity="0"/>
          <stop offset="40%" stop-color="#fff" stop-opacity="0.7"/>
          <stop offset="80%" stop-color="#fff" stop-opacity="1"/>
          <stop offset="100%" stop-color="#fff" stop-opacity="1"/>
        </linearGradient>
      </defs>
      <rect width="720" height="762" fill="url(#sTopGrad)"/>
    </svg>
  `;

  const counsellorMasked = await sharp(counsellorBuffer)
    .png()
    .toBuffer();

  const studentMasked = await sharp(studentBuffer)
    .composite([{ input: Buffer.from(studentMaskSvg), blend: 'dest-in' }])
    .png()
    .toBuffer();

  // 3. Base background with warm ambient study room tones
  const backgroundSvg = `
    <svg width="${canvasW}" height="${canvasH}" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="roomWall" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#EAE3D2"/>
          <stop offset="40%" stop-color="#DFD4BE"/>
          <stop offset="100%" stop-color="#D1C3A5"/>
        </linearGradient>
        <radialGradient id="studyGlow" cx="50%" cy="40%" r="60%">
          <stop offset="0%" stop-color="#FFF8EB" stop-opacity="0.6"/>
          <stop offset="100%" stop-color="#000" stop-opacity="0"/>
        </radialGradient>
      </defs>
      <rect width="${canvasW}" height="${canvasH}" fill="url(#roomWall)"/>
      <rect width="${canvasW}" height="${canvasH}" fill="url(#studyGlow)"/>
    </svg>
  `;

  // 4. Subtle ambient lighting and vignette overlay
  const lightingOverlaySvg = `
    <svg width="${canvasW}" height="${canvasH}" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="ambientGrad" x1="0%" y1="100%" x2="0%" y2="0%">
          <stop offset="0%" stop-color="#070D18" stop-opacity="0.35"/>
          <stop offset="25%" stop-color="#070D18" stop-opacity="0.05"/>
          <stop offset="100%" stop-color="#000" stop-opacity="0"/>
        </linearGradient>
      </defs>
      <rect width="${canvasW}" height="${canvasH}" fill="url(#ambientGrad)"/>
    </svg>
  `;

  const baseImage = sharp(Buffer.from(backgroundSvg));

  await baseImage
    .composite([
      // Counsellor on top right (x: 375, y: 10)
      {
        input: counsellorMasked,
        top: 10,
        left: 375,
      },
      // Student at the desk on bottom left (x: 0, y: 318)
      {
        input: studentMasked,
        top: 318,
        left: 0,
      },
      // Ambient lighting overlay
      {
        input: Buffer.from(lightingOverlaySvg),
        top: 0,
        left: 0,
      },
    ])
    .jpeg({ quality: 95 })
    .toFile(path.join(process.cwd(), 'public/images/hero-counselling-composite.jpg'));

  // WebP version
  await sharp(path.join(process.cwd(), 'public/images/hero-counselling-composite.jpg'))
    .webp({ quality: 92 })
    .toFile(path.join(process.cwd(), 'public/images/hero-counselling-composite.webp'));

  console.log('✓ High-resolution counselling scene generated successfully.');
}

buildCounsellingScene().catch(console.error);
