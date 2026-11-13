export interface MockTestBreakdown {
  testNumber: number;
  title: string;
  syllabus: string;
  pattern: string;
  totalQuestions: number;
  maxMarks: number;
  durationMinutes: number;
  description: string;
}

export interface BatchDetail {
  id: string; // 'jee-11', 'jee-12', 'jee-dropper', 'neet-11', 'neet-12', 'neet-dropper'
  courseKey: string; // 'JEE_11', 'JEE_12', etc.
  batchUuid: string;
  stream: 'JEE' | 'NEET';
  classLevel: string;
  name: string;
  shortName: string;
  badge: string;
  tagline: string;
  targetExam: string;
  targetYear: string;
  optimizedFor: string;
  duration: string;
  validity: string;
  expiryLabel: string;
  audience: string;
  otherExams: string;
  posterUrl: string;
  posterFallback: string;
  isPopular?: boolean;
  guarantee: {
    badge: string;
    headline: string;
    condition: string;
    terms: string[];
  };
  mentorship: {
    hours: string;
    frequency: string;
    mentorProfile: string;
    features: string[];
  };
  mockTestsSummary: {
    totalTests: number;
    platform: string;
    highlights: string[];
  };
  mockTests: MockTestBreakdown[];
  mindMaps: {
    subjects: string[];
    chaptersCount: string;
    highlights: string[];
  };
  aboutProgram: string[];
  learningOutcomes: string[];
  weeklyPlannerPdf: string;
}

export const ALL_BATCHES: BatchDetail[] = [
  {
    id: 'jee-11',
    courseKey: 'JEE_11',
    batchUuid: 'de27e341-3d75-4229-8730-22c608f0a0bb',
    stream: 'JEE',
    classLevel: 'Class 11',
    name: 'JEE (Main + Advanced) 2028 — Class 11 Foundation Batch',
    shortName: 'JEE Class 11 Foundation',
    badge: '2-Year Foundation & Rigor',
    tagline: 'Build unshakeable conceptual foundations with IIT Kharagpur mentors and official NTA-standard CBT mock tests.',
    targetExam: 'JEE (Main + Advanced) 2028',
    targetYear: '2028',
    optimizedFor: 'Optimized for January attempt 2028',
    duration: '2 Years (Foundation + Advanced Mastery)',
    validity: 'Valid till JEE Advanced 2028',
    expiryLabel: 'Valid till June 2028',
    audience: 'For Class 11 Engineering Aspirants targeting Top IITs',
    otherExams: 'JEE + VITEEE + BITSAT + Other Engineering Exams',
    posterUrl: '/images/posters/poster-jee-11.webp',
    posterFallback: '/images/posters/poster-jee-11.png',
    isPopular: false,
    guarantee: {
      badge: '100% UNCONDITIONAL REFUND PROMISE',
      headline: 'Score >97 Percentile or 100% Fee Refund Guarantee',
      condition: 'Achieve >97.00 percentile in JEE Main 2028. If your score is not >97%ile despite following the program, we refund 100% of your enrollment fee.',
      terms: [
        'Attempt all 6 scheduled CBT mock tests on the EdgeIIT testing engine under official timed conditions.',
        'Attend scheduled 1:1 IITian mentorship and strategy alignment sessions.',
        'Share your official NTA JEE Main 2028 score card upon results declaration for instantaneous fee reversal.',
      ],
    },
    mentorship: {
      hours: '100+ Hours 1:1 IITian Mentorship every month',
      frequency: 'Weekly 1:1 strategy calls & doubt resolution',
      mentorProfile: 'Guided personally by top IIT Kharagpur graduates & rankers',
      features: [
        'Custom weekly study roadmap tailored to your school timetable',
        'Direct 1:1 question-by-question analysis of test weaknesses',
        'Real-time strategy on question selection and avoiding negative marks',
        'IITian weekly slot planner with habit accountability',
      ],
    },
    mockTestsSummary: {
      totalTests: 6,
      platform: 'Official EdgeIIT Online Testing Service (Exact NTA CBT User Interface)',
      highlights: [
        'Strict NTA JEE Main pattern (+4 / -1 marking scheme, 75 questions, 300 marks)',
        'Section A (MCQs) & Section B (Numerical value with 5-choice selection)',
        'Subject-wise percentile prediction and All-India Rank benchmarking',
        'Granular analytics on time spent per question and silly-error identification',
      ],
    },
    mockTests: [
      {
        testNumber: 1,
        title: 'Class 11 Part Syllabus CBT Mock 1',
        syllabus: 'Physics: Units & Dimensions, Kinematics 1D/2D, Laws of Motion; Chemistry: Some Basic Concepts, Atomic Structure, Periodic Table; Maths: Sets & Relations, Quadratic Equations, Sequences & Series.',
        pattern: '75 Questions • 300 Marks • 180 Minutes',
        totalQuestions: 75,
        maxMarks: 300,
        durationMinutes: 180,
        description: 'Diagnoses fundamental concept absorption and mathematical mechanics accuracy.',
      },
      {
        testNumber: 2,
        title: 'Class 11 Part Syllabus CBT Mock 2',
        syllabus: 'Physics: Work Energy Power, Rotational Motion, Gravitation; Chemistry: Chemical Bonding, Thermodynamics, Equilibrium; Maths: Trigonometry, Straight Lines, Conic Sections (Circles & Parabola).',
        pattern: '75 Questions • 300 Marks • 180 Minutes',
        totalQuestions: 75,
        maxMarks: 300,
        durationMinutes: 180,
        description: 'Focuses on multi-concept rotation and thermodynamics problem solving under timer pressure.',
      },
      {
        testNumber: 3,
        title: 'Class 11 Complete Syllabus Mock 1',
        syllabus: 'Comprehensive 100% Class 11 JEE Syllabus across Physics, Chemistry, and Mathematics.',
        pattern: '75 Questions • 300 Marks • 180 Minutes',
        totalQuestions: 75,
        maxMarks: 300,
        durationMinutes: 180,
        description: 'Full Class 11 comprehensive mock test simulating January session exam pressure.',
      },
      {
        testNumber: 4,
        title: 'Class 11 Advanced Rigor Mock 2',
        syllabus: 'Full Class 11 Syllabus with elevated difficulty in Physics Mechanics and Advanced Coordinate Geometry.',
        pattern: '75 Questions • 300 Marks • 180 Minutes',
        totalQuestions: 75,
        maxMarks: 300,
        durationMinutes: 180,
        description: 'Tests stamina and question selectivity to avoid time traps.',
      },
      {
        testNumber: 5,
        title: 'All-India National Benchmark CBT Mock',
        syllabus: 'Complete Class 11 Syllabus • National Rank Benchmarking',
        pattern: '75 Questions • 300 Marks • 180 Minutes',
        totalQuestions: 75,
        maxMarks: 300,
        durationMinutes: 180,
        description: 'Live benchmark against peers across India with expected percentile mapping.',
      },
      {
        testNumber: 6,
        title: 'Pre-Annual Benchmark & JEE Readiness Mock',
        syllabus: 'Complete Class 11 Syllabus • High-Yield Revision Focus',
        pattern: '75 Questions • 300 Marks • 180 Minutes',
        totalQuestions: 75,
        maxMarks: 300,
        durationMinutes: 180,
        description: 'Final transition test validating 100% readiness for Class 12 progression.',
      },
    ],
    mindMaps: {
      subjects: ['Physics', 'Chemistry', 'Mathematics'],
      chaptersCount: 'Full Class 11 Coverage (30+ High-Yield Maps)',
      highlights: [
        'Visual concept flowcharts showing formulas and derivations at a glance',
        'Direct Google Drive high-resolution viewable from student dashboard',
        'Subject-wise filters for instant revision before every mock test',
      ],
    },
    aboutProgram: [
      'The Class 11 Foundation Batch is specifically engineered for students who understand that 50% of the JEE Main and Advanced syllabus is tested directly from Class 11.',
      'Unlike impersonal mass lectures where students fall into backlogs without anyone noticing, EdgeIIT pairs you 1:1 with an IIT Kharagpur mentor who reviews your weekly hours, tracks your test weaknesses, and enforces a high-rigor routine.',
      'You get the authentic EdgeIIT Online Testing Service interface — identical to the official NTA software — so exam hall anxiety disappears completely.',
    ],
    learningOutcomes: [
      'Zero backlogs across mechanics, physical chemistry, and algebra',
      'Consistent test scores of 180+ marks in Class 11 mock tests',
      'Mastery of exam time allocation: 40m Chemistry, 60m Physics, 80m Mathematics',
      'Confidence to tackle BITSAT, VITEEE, and State Engineering exams alongside JEE',
    ],
    weeklyPlannerPdf: '/downloads/EdgeIIT-IITian-Mentorship-Weekly-Planner.pdf',
  },
  {
    id: 'jee-12',
    courseKey: 'JEE_12',
    batchUuid: '7eb7d835-f027-4a00-bfe3-f947ba94a50d',
    stream: 'JEE',
    classLevel: 'Class 12',
    name: 'JEE (Main + Advanced) 2027 — Class 12 Intensive Batch',
    shortName: 'JEE Class 12 Intensive',
    badge: '1-Year Boards + JEE Rank Accelerator',
    tagline: 'Balance board exam perfection with top 1% JEE rank acceleration under continuous 1:1 IITian mentorship.',
    targetExam: 'JEE (Main + Advanced) 2027',
    targetYear: '2027',
    optimizedFor: 'Optimized for January attempt 2027',
    duration: '1 Year Intensive',
    validity: 'Valid till JEE Advanced 2027',
    expiryLabel: 'Valid till June 2027',
    audience: 'For Class 12 Students targeting Top 10 IITs & NITs',
    otherExams: 'JEE + VITEEE + BITSAT + Other Engineering Exams',
    posterUrl: '/images/posters/poster-jee-12.webp',
    posterFallback: '/images/posters/poster-jee-12.png',
    isPopular: true,
    guarantee: {
      badge: '100% UNCONDITIONAL REFUND PROMISE',
      headline: 'Score >97 Percentile or 100% Fee Refund Guarantee',
      condition: 'Score >97.00 percentile in JEE Main 2027. If your official score does not reach >97%ile, your entire enrollment fee is refunded with zero hassle.',
      terms: [
        'Attempt all 6 scheduled CBT mock tests on the EdgeIIT testing engine.',
        'Attend scheduled 1:1 IITian mentorship and weakness-correction sessions.',
        'Share your official NTA JEE Main 2027 score card upon declaration for instant refund.',
      ],
    },
    mentorship: {
      hours: '100+ Hours 1:1 IITian Mentorship every month',
      frequency: 'Dedicated 1:1 strategy calls & daily doubt access',
      mentorProfile: 'Personally mentored by IIT Kharagpur engineers with top JEE ranks',
      features: [
        'Strategic daily balance between CBSE/State Board theory and JEE problem practice',
        'In-depth error analysis logs identifying chronic negative-marking traps',
        'Formula retention checks and chapter-wise prioritization',
        'Direct IITian mentor WhatsApp & call access for continuous motivation',
      ],
    },
    mockTestsSummary: {
      totalTests: 6,
      platform: 'Official EdgeIIT Online Testing Service (Exact NTA CBT User Interface)',
      highlights: [
        'Full syllabus Class 11 + 12 comprehensive testing',
        'Official NTA palette states: Answered, Not Answered, Marked for Review',
        'Real-time percentile projection calibrated to live NTA scoring trends',
        'Accuracy profiling across single-choice and numerical-value questions',
      ],
    },
    mockTests: [
      {
        testNumber: 1,
        title: 'Class 12 Electromagnetism & Calculus Benchmark Mock 1',
        syllabus: 'Physics: Electrostatics, Capacitance, Current Electricity; Chemistry: Solutions, Electrochemistry, Kinetics; Maths: Relations & Functions, Limits, Continuity, Differentiation, Applications of Derivatives.',
        pattern: '75 Questions • 300 Marks • 180 Minutes',
        totalQuestions: 75,
        maxMarks: 300,
        durationMinutes: 180,
        description: 'Tests Class 12 heavy-weightage core syllabus accuracy and calculation efficiency.',
      },
      {
        testNumber: 2,
        title: 'Class 12 Optics, Organic & Integral Calculus Mock 2',
        syllabus: 'Physics: Magnetism, EMI, AC, Ray & Wave Optics; Chemistry: Haloalkanes, Alcohols, Carbonyl Compounds, Amines; Maths: Indefinite & Definite Integrals, Differential Equations, Vectors & 3D Geometry.',
        pattern: '75 Questions • 300 Marks • 180 Minutes',
        totalQuestions: 75,
        maxMarks: 300,
        durationMinutes: 180,
        description: 'High-yield organic mechanisms and vector-3D visualization testing.',
      },
      {
        testNumber: 3,
        title: 'JEE Main Full Syllabus Grand CBT Mock 1',
        syllabus: 'Complete Class 11 + Class 12 Syllabus (Physics, Chemistry, Mathematics).',
        pattern: '75 Questions • 300 Marks • 180 Minutes',
        totalQuestions: 75,
        maxMarks: 300,
        durationMinutes: 180,
        description: 'Full-length simulation of January JEE Main session under strict exam hall conditions.',
      },
      {
        testNumber: 4,
        title: 'JEE Main Full Syllabus Grand CBT Mock 2',
        syllabus: 'Complete Class 11 + Class 12 Syllabus (Enhanced Rigor).',
        pattern: '75 Questions • 300 Marks • 180 Minutes',
        totalQuestions: 75,
        maxMarks: 300,
        durationMinutes: 180,
        description: 'Rigor-calibrated full mock test focusing on speed-accuracy optimization.',
      },
      {
        testNumber: 5,
        title: 'All-India Pre-JEE Main National Benchmark Mock',
        syllabus: '100% Complete JEE Syllabus • All-India Rank Calibration',
        pattern: '75 Questions • 300 Marks • 180 Minutes',
        totalQuestions: 75,
        maxMarks: 300,
        durationMinutes: 180,
        description: 'Benchmarked with thousands of aspirants nationwide for realistic percentile projection.',
      },
      {
        testNumber: 6,
        title: 'Final Rank Booster & Speed Optimization CBT Mock',
        syllabus: '100% Complete JEE Syllabus • Final Dress Rehearsal',
        pattern: '75 Questions • 300 Marks • 180 Minutes',
        totalQuestions: 75,
        maxMarks: 300,
        durationMinutes: 180,
        description: 'Final rehearsal test for perfecting 180-minute pacing before official exam day.',
      },
    ],
    mindMaps: {
      subjects: ['Physics', 'Chemistry', 'Mathematics'],
      chaptersCount: 'Full Class 11 & 12 Complete Syllabus (60+ Maps)',
      highlights: [
        'Rapid 15-minute complete chapter formula summaries',
        'Includes high-yield organic reaction pathways and calculus shortcuts',
        'Instant Google Drive access from student portal with subject filter',
      ],
    },
    aboutProgram: [
      'Class 12 is the most demanding academic year for any engineering aspirant: board practicals, pre-boards, and the January JEE Main attempt arrive simultaneously.',
      'Our Intensive Batch solves this dilemma through structured prioritization. Your IIT Kharagpur mentor guides you through targeted problem sets, eliminating low-yield distractions.',
      'The 6 CBT Mock Tests provide an authentic rehearsal of the official NTA environment, training you to stay calm, pick easy questions first, and secure a 99+ percentile.',
    ],
    learningOutcomes: [
      'Flawless board percentage (90%+) alongside 99+ percentile in JEE Main',
      'Systematic elimination of negative marking down to less than 15 marks per exam',
      'Mastery over high-scoring topics: Modern Physics, Coordination Chem, Vector-3D',
      'Automatic readiness for BITSAT and top state entrance examinations',
    ],
    weeklyPlannerPdf: '/downloads/EdgeIIT-IITian-Mentorship-Weekly-Planner.pdf',
  },
  {
    id: 'jee-dropper',
    courseKey: 'JEE_DROPPER',
    batchUuid: '9888dccd-d3f1-4df2-8cb2-a7d57ce8e727',
    stream: 'JEE',
    classLevel: 'Dropper / Repeater',
    name: 'JEE (Main + Advanced) 2027 — Dropper / Repeater Batch',
    shortName: 'JEE Dropper Batch',
    badge: 'Focused Revision & Rank Multiplier',
    tagline: 'Eliminate past gaps, sharpen accuracy, and jump from qualifying to top rank under ruthless 1:1 IITian oversight.',
    targetExam: 'JEE (Main + Advanced) 2027',
    targetYear: '2027',
    optimizedFor: 'Optimized for January attempt 2027',
    duration: 'Full-Year Repeater Accelerator',
    validity: 'Valid till JEE Advanced 2027',
    expiryLabel: 'Valid till June 2027',
    audience: 'For Dedicated Repeat Aspirants aiming for IIT/NIT conversion',
    otherExams: 'JEE + VITEEE + BITSAT + Other Engineering Exams',
    posterUrl: '/images/posters/poster-jee-dropper.webp',
    posterFallback: '/images/posters/poster-jee-dropper.png',
    isPopular: false,
    guarantee: {
      badge: '100% UNCONDITIONAL REFUND PROMISE',
      headline: 'Score >97 Percentile or 100% Fee Refund Guarantee',
      condition: 'Achieve >97.00 percentile in JEE Main 2027. If you do not cross 97%ile, we refund 100% of your course fees.',
      terms: [
        'Attempt all 6 scheduled CBT mock tests on the EdgeIIT testing engine.',
        'Participate in scheduled 1:1 weekly mentor reviews and strategy adjustments.',
        'Submit your official JEE Main 2027 score card for immediate refund processing.',
      ],
    },
    mentorship: {
      hours: '100+ Hours 1:1 IITian Mentorship every month',
      frequency: 'Intensive weekly reviews & direct mentor accountability',
      mentorProfile: 'IIT Kharagpur graduates specializing in dropper turnarounds',
      features: [
        'Diagnostic breakdown of your previous attempt mistakes & mental fatigue points',
        'Strict daily accountability schedule preventing dropper burnout',
        'Aggressive question-selection training to boost speed by 25%',
        'Weekly IITian planner with task completion tracking',
      ],
    },
    mockTestsSummary: {
      totalTests: 6,
      platform: 'Official EdgeIIT Online Testing Service (Exact NTA CBT User Interface)',
      highlights: [
        'Designed specifically for repeaters seeking score jumps of 60-100 marks',
        'Strict timer and palette matching NTA official exam specifications',
        'Comprehensive question classification: Memory, Concept, and Calculation-heavy',
        'Percentile predictor calibrated against actual historical admission cutoffs',
      ],
    },
    mockTests: [
      {
        testNumber: 1,
        title: 'Diagnostic Benchmark CBT Mock Test',
        syllabus: 'High-Weightage Core Topics (Mechanics, Electrostatics, Physical Chem, Calculus).',
        pattern: '75 Questions • 300 Marks • 180 Minutes',
        totalQuestions: 75,
        maxMarks: 300,
        durationMinutes: 180,
        description: 'Pinpoints exact residual weaknesses from previous year attempts.',
      },
      {
        testNumber: 2,
        title: 'Syllabus Phase 1 Full-Length Mock',
        syllabus: 'Complete Class 11 Syllabus + Class 12 Part 1.',
        pattern: '75 Questions • 300 Marks • 180 Minutes',
        totalQuestions: 75,
        maxMarks: 300,
        durationMinutes: 180,
        description: 'Reinforces foundation recall and eliminates conceptual ambiguity.',
      },
      {
        testNumber: 3,
        title: 'Full JEE Main Syllabus Grand Mock 1',
        syllabus: '100% Complete JEE Main Syllabus.',
        pattern: '75 Questions • 300 Marks • 180 Minutes',
        totalQuestions: 75,
        maxMarks: 300,
        durationMinutes: 180,
        description: 'Full simulation of actual exam duration, stress, and question balance.',
      },
      {
        testNumber: 4,
        title: 'High-Rigor Negative-Marking Control Mock 2',
        syllabus: '100% Complete JEE Main Syllabus with tricky distractors.',
        pattern: '75 Questions • 300 Marks • 180 Minutes',
        totalQuestions: 75,
        maxMarks: 300,
        durationMinutes: 180,
        description: 'Trains disciplined skipping of doubtful questions to prevent negative score erosion.',
      },
      {
        testNumber: 5,
        title: 'All-India National Dropper Benchmark Mock',
        syllabus: '100% Complete JEE Syllabus • National Rank Prediction',
        pattern: '75 Questions • 300 Marks • 180 Minutes',
        totalQuestions: 75,
        maxMarks: 300,
        durationMinutes: 180,
        description: 'Benchmark performance against repeaters across India.',
      },
      {
        testNumber: 6,
        title: 'Final Grand Rehearsal CBT Mock',
        syllabus: '100% Complete JEE Main Syllabus • Final Confidence Builder',
        pattern: '75 Questions • 300 Marks • 180 Minutes',
        totalQuestions: 75,
        maxMarks: 300,
        durationMinutes: 180,
        description: 'Final official-feel rehearsal for peak psychological readiness.',
      },
    ],
    mindMaps: {
      subjects: ['Physics', 'Chemistry', 'Mathematics'],
      chaptersCount: 'Full Class 11 & 12 Complete Syllabus (60+ Maps)',
      highlights: [
        'Complete formula compilation for 10-minute pre-test refresher',
        'Includes tricky exceptions in inorganic chemistry and integration standard forms',
        'High-resolution PDF viewer accessible anytime in student portal',
      ],
    },
    aboutProgram: [
      'A drop year is won or lost on discipline, psychology, and test analytics — not just re-watching hours of lectures you already saw last year.',
      'EdgeIIT provides the exact structural framework repeaters need: an experienced IIT Kharagpur mentor who keeps you accountable every week, and 6 full CBT mock tests that replicate the real NTA examination hall.',
      'Our students typically eliminate 25-40 negative marks in their first month alone by adopting our question-selection algorithm.',
    ],
    learningOutcomes: [
      'Score jump of 60 to 100+ marks from previous attempt',
      'Zero hesitation during 180-minute CBT exam navigation',
      'Solid safety-net admission in Top NITs, IIITs, BITS, and State Premier Colleges',
      'Peak psychological readiness and elimination of exam-day panic',
    ],
    weeklyPlannerPdf: '/downloads/EdgeIIT-IITian-Mentorship-Weekly-Planner.pdf',
  },
  {
    id: 'neet-11',
    courseKey: 'NEET_11',
    batchUuid: 'c5adffd4-48f8-4504-a690-3cb83fc80dcf',
    stream: 'NEET',
    classLevel: 'Class 11',
    name: 'NEET (UG) 2028 — Class 11 Medical Foundation Batch',
    shortName: 'NEET Class 11 Foundation',
    badge: '2-Year Medical Concept Retention',
    tagline: 'Master line-by-line NCERT retention and high-speed calculation accuracy with dedicated IITian & Medical mentors.',
    targetExam: 'NEET (UG) 2028',
    targetYear: '2028',
    optimizedFor: 'Optimized for NEET 2028',
    duration: '2-Year Comprehensive Medical Foundation',
    validity: 'Valid till NEET (UG) 2028',
    expiryLabel: 'Valid till June 2028',
    audience: 'For Class 11 Medical Aspirants targeting Government Medical Colleges (MBBS)',
    otherExams: 'NEET + NISER + Other Relevant Entrance Exams',
    posterUrl: '/images/posters/poster-neet-11.webp',
    posterFallback: '/images/posters/poster-neet-11.png',
    isPopular: false,
    guarantee: {
      badge: '100% UNCONDITIONAL REFUND PROMISE',
      headline: 'Rank <50,000 or 100% Fee Refund Guarantee',
      condition: 'Secure an All-India Rank (AIR) within top 50,000 in NEET (UG) 2028. If you do not achieve AIR <50,000 despite following the program, 100% of your fee is refunded.',
      terms: [
        'Attempt all 6 scheduled NEET CBT mock tests on EdgeIIT.',
        'Attend scheduled 1:1 mentorship and NCERT revision check-in sessions.',
        'Submit official NEET 2028 NTA scorecard upon release for immediate refund.',
      ],
    },
    mentorship: {
      hours: '100+ Hours 1:1 IITian Mentorship every month',
      frequency: 'Weekly 1:1 mentorship sessions and NCERT memory checks',
      mentorProfile: 'Top IITian mentors trained in rigorous competitive exam methodologies',
      features: [
        'Line-by-line NCERT active recall and retention tracking in Biology',
        'Physics numerical confidence building tailored for medical students',
        'Custom weekly study plans aligned with coaching and school classes',
        'Weekly slot planner for disciplined 6-8 hours daily self-study',
      ],
    },
    mockTestsSummary: {
      totalTests: 6,
      platform: 'Official EdgeIIT Online Testing Service (Exact NTA NEET CBT Format)',
      highlights: [
        'Strict NTA 200 Questions / 180 to attempt / 720 Marks format',
        'Section A (35 mandatory questions) & Section B (15 questions with 10 to attempt)',
        'Subject-wise analysis: Botany, Zoology, Physics, and Chemistry',
        'All-India Rank estimation and percentile benchmarking',
      ],
    },
    mockTests: [
      {
        testNumber: 1,
        title: 'Class 11 Medical Part Syllabus Mock 1',
        syllabus: 'Botany: Diversity in Living World, Plant Kingdom; Zoology: Animal Kingdom, Structural Organisation; Physics: Units, Kinematics; Chemistry: Mole Concept, Periodic Table.',
        pattern: '200 Questions (180 to attempt) • 720 Marks • 200 Minutes',
        totalQuestions: 200,
        maxMarks: 720,
        durationMinutes: 200,
        description: 'Tests foundational classification memorization and basic calculation fluency.',
      },
      {
        testNumber: 2,
        title: 'Class 11 Medical Part Syllabus Mock 2',
        syllabus: 'Botany: Cell Biology, Biomolecules, Cell Cycle; Zoology: Digestion, Breathing; Physics: Laws of Motion, Work Power Energy; Chemistry: Chemical Bonding, Thermodynamics.',
        pattern: '200 Questions • 720 Marks • 200 Minutes',
        totalQuestions: 200,
        maxMarks: 720,
        durationMinutes: 200,
        description: 'Focuses on cell biology precision and physics mechanics problem solving.',
      },
      {
        testNumber: 3,
        title: 'Class 11 Medical Part Syllabus Mock 3',
        syllabus: 'Botany: Plant Physiology; Zoology: Circulation, Excretion, Locomotion, Neural; Physics: Gravitation, Mechanical Properties, Heat; Chemistry: Equilibrium, Redox, Organic Basics.',
        pattern: '200 Questions • 720 Marks • 200 Minutes',
        totalQuestions: 200,
        maxMarks: 720,
        durationMinutes: 200,
        description: 'Comprehensive testing of human and plant physiology high-yield questions.',
      },
      {
        testNumber: 4,
        title: 'Class 11 Full Syllabus NEET Mock 1',
        syllabus: '100% Class 11 Complete Syllabus across Botany, Zoology, Physics, and Chemistry.',
        pattern: '200 Questions • 720 Marks • 200 Minutes',
        totalQuestions: 200,
        maxMarks: 720,
        durationMinutes: 200,
        description: 'Full simulation of Class 11 testing speed and endurance over 3 hours 20 minutes.',
      },
      {
        testNumber: 5,
        title: 'All-India Class 11 Benchmark NEET Mock',
        syllabus: '100% Class 11 Syllabus • All-India Rank Projection',
        pattern: '200 Questions • 720 Marks • 200 Minutes',
        totalQuestions: 200,
        maxMarks: 720,
        durationMinutes: 200,
        description: 'Benchmark against medical aspirants across India with estimated NEET score curve.',
      },
      {
        testNumber: 6,
        title: 'Annual Foundation Diagnostic & Revision Mock',
        syllabus: '100% Class 11 Syllabus • High-Yield Focus',
        pattern: '200 Questions • 720 Marks • 200 Minutes',
        totalQuestions: 200,
        maxMarks: 720,
        durationMinutes: 200,
        description: 'Final transition test validating 100% retention before entering Class 12.',
      },
    ],
    mindMaps: {
      subjects: ['Biology (Botany & Zoology)', 'Physics', 'Chemistry'],
      chaptersCount: 'Full Class 11 Complete Medical Syllabus (35+ Maps)',
      highlights: [
        'Diagram-rich NCERT summary maps for rapid biological classification recall',
        'One-page formula sheets for Physics mechanics and Chemistry physical laws',
        'Direct Google Drive integration on student portal with 1-click preview',
      ],
    },
    aboutProgram: [
      'In NEET, Biology alone accounts for 360 marks, but qualifying for a Government Medical College (MBBS) requires scoring 650+ marks, meaning Physics and Chemistry cannot be ignored.',
      'Our Class 11 Foundation Batch is built to give medical aspirants a unique edge: 1:1 IITian mentorship removes the fear of Physics numericals, while structured NCERT recall drills guarantee maximum Biology retention.',
      'The 6 CBT Mock Tests adhere strictly to the 200-question NTA format with section A and section B choices.',
    ],
    learningOutcomes: [
      '340+ marks target in Class 11 Biology through active recall',
      'Complete elimination of Physics numerical hesitation',
      'Mastery of Section B question selection (10 out of 15 optimal choices)',
      'Foundation for NISER, IAT, and state paramedical/biotech entrances',
    ],
    weeklyPlannerPdf: '/downloads/EdgeIIT-IITian-Mentorship-Weekly-Planner.pdf',
  },
  {
    id: 'neet-12',
    courseKey: 'NEET_12',
    batchUuid: '4b07ba3f-ec0a-4713-9114-f4bc8073574c',
    stream: 'NEET',
    classLevel: 'Class 12',
    name: 'NEET (UG) 2027 — Class 12 Medical Intensive Batch',
    shortName: 'NEET Class 12 Intensive',
    badge: '1-Year Boards + NEET Score Maximizer',
    tagline: 'Secure 90%+ in 12th Board examinations while securing a Top Government Medical College MBBS seat in NEET 2027.',
    targetExam: 'NEET (UG) 2027',
    targetYear: '2027',
    optimizedFor: 'Optimized for NEET 2027',
    duration: '1 Year Intensive',
    validity: 'Valid till NEET (UG) 2027',
    expiryLabel: 'Valid till June 2027',
    audience: 'For Class 12 Medical Aspirants aiming for GMC MBBS admission',
    otherExams: 'NEET + NISER + Other Relevant Entrance Exams',
    posterUrl: '/images/posters/poster-neet-12.webp',
    posterFallback: '/images/posters/poster-neet-12.png',
    isPopular: true,
    guarantee: {
      badge: '100% UNCONDITIONAL REFUND PROMISE',
      headline: 'Rank <50,000 or 100% Fee Refund Guarantee',
      condition: 'Achieve All-India Rank (AIR) under 50,000 in NEET (UG) 2027. If your AIR exceeds 50,000 despite following the study and test schedule, 100% of your enrollment fee is refunded.',
      terms: [
        'Attempt all 6 scheduled CBT mock tests on the EdgeIIT testing engine.',
        'Participate in scheduled 1:1 IITian mentorship check-ins and error reviews.',
        'Submit official NEET 2027 NTA score card upon declaration for instant refund.',
      ],
    },
    mentorship: {
      hours: '100+ Hours 1:1 IITian Mentorship every month',
      frequency: 'Weekly 1:1 strategy calls & doubt management',
      mentorProfile: 'Mentored by top IITian & academic experts in competitive exams',
      features: [
        'Board vs NEET time allocation framework ensuring high board scores without compromising NEET',
        'Line-by-line Genetics, Biotechnology, and Human Physiology retention monitoring',
        'Physics problem-solving shortcuts minimizing calculation time per question',
        'Weekly study planner with active slot accountability',
      ],
    },
    mockTestsSummary: {
      totalTests: 6,
      platform: 'Official EdgeIIT Online Testing Service (Exact NTA NEET CBT Format)',
      highlights: [
        'Full syllabus Class 11 + Class 12 medical coverage',
        'Exact 200 Questions / 180 to attempt / 720 Marks structure',
        'High-density assertion-reason and statement-based questions matching latest trends',
        'Detailed question palette with instant response saving and time analytics',
      ],
    },
    mockTests: [
      {
        testNumber: 1,
        title: 'Class 12 Medical Core Syllabus Mock 1',
        syllabus: 'Botany: Reproduction in Organisms, Sexual Reproduction in Plants; Zoology: Human Reproduction, Reproductive Health; Physics: Electrostatics, Current Electricity; Chemistry: Solutions, Electrochemistry.',
        pattern: '200 Questions • 720 Marks • 200 Minutes',
        totalQuestions: 200,
        maxMarks: 720,
        durationMinutes: 200,
        description: 'Tests Class 12 first half medical syllabus and high-frequency board overlap.',
      },
      {
        testNumber: 2,
        title: 'Class 12 Genetics & Modern Physics Mock 2',
        syllabus: 'Botany & Zoology: Genetics & Evolution, Biotechnology; Physics: Magnetism, Modern Physics, Semiconductors; Chemistry: Coordination, Organic Oxygen Compounds.',
        pattern: '200 Questions • 720 Marks • 200 Minutes',
        totalQuestions: 200,
        maxMarks: 720,
        durationMinutes: 200,
        description: 'Heavy emphasis on Genetics (highest weightage in NEET) and Modern Physics.',
      },
      {
        testNumber: 3,
        title: 'Full NEET Syllabus Grand CBT Mock 1',
        syllabus: '100% Complete Class 11 & 12 Medical Syllabus across all 4 subjects.',
        pattern: '200 Questions • 720 Marks • 200 Minutes',
        totalQuestions: 200,
        maxMarks: 720,
        durationMinutes: 200,
        description: 'Complete 720-mark dress rehearsal testing endurance and negative-marking discipline.',
      },
      {
        testNumber: 4,
        title: 'Full NEET Syllabus Grand CBT Mock 2',
        syllabus: '100% Complete Medical Syllabus (Assertion-Reason Focus).',
        pattern: '200 Questions • 720 Marks • 200 Minutes',
        totalQuestions: 200,
        maxMarks: 720,
        durationMinutes: 200,
        description: 'Tackles trick statement questions and multi-correct assertion reason trends.',
      },
      {
        testNumber: 5,
        title: 'All-India Pre-NEET National Benchmark Mock',
        syllabus: '100% Complete NEET Syllabus • All-India Rank Projection',
        pattern: '200 Questions • 720 Marks • 200 Minutes',
        totalQuestions: 200,
        maxMarks: 720,
        durationMinutes: 200,
        description: 'Calibrated with thousands of medical aspirants nationwide for accurate rank predictions.',
      },
      {
        testNumber: 6,
        title: 'Final Score Maximizer Grand Mock',
        syllabus: '100% Complete Medical Syllabus • Final Dress Rehearsal',
        pattern: '200 Questions • 720 Marks • 200 Minutes',
        totalQuestions: 200,
        maxMarks: 720,
        durationMinutes: 200,
        description: 'Final rehearsal ensuring peak psychological calm and time mastery on exam day.',
      },
    ],
    mindMaps: {
      subjects: ['Botany', 'Zoology', 'Physics', 'Chemistry'],
      chaptersCount: 'Full Class 11 & 12 Medical Syllabus (70+ Maps)',
      highlights: [
        'Complete NCERT line summaries for rapid 1-hour subject revisions',
        'Includes genetic crosses, metabolic pathways, and chemical reaction trees',
        'Easy Google Drive folder structure accessible directly in student portal',
      ],
    },
    aboutProgram: [
      'The biggest hurdle for Class 12 medical aspirants is balancing board descriptive answers with NEET speed (180 questions in 200 minutes).',
      'The EdgeIIT Class 12 Intensive Batch gives you a personal IITian mentor to structure your daily study hours, enforce high-yield revision, and analyze every mock test down to individual question seconds.',
      'You get the real NTA examination interface, eliminating surprise on exam day and helping you comfortably cross the 650+ mark threshold for Government Medical Colleges.',
    ],
    learningOutcomes: [
      '650+ target score in NEET (UG) 2027',
      'Complete mastery over Genetics, Biotechnology, and Human Physiology',
      'Fluency in solving 45 Physics questions in 45-50 minutes',
      'Confident eligibility for top Central & State Government Medical Colleges',
    ],
    weeklyPlannerPdf: '/downloads/EdgeIIT-IITian-Mentorship-Weekly-Planner.pdf',
  },
  {
    id: 'neet-dropper',
    courseKey: 'NEET_DROPPER',
    batchUuid: '3361f37f-cf12-4c27-ac85-ebf29053229b',
    stream: 'NEET',
    classLevel: 'Dropper / Repeater',
    name: 'NEET (UG) 2027 — Dropper / Repeater Batch',
    shortName: 'NEET Dropper Batch',
    badge: 'NCERT High-Yield & Rank Booster',
    tagline: 'Transform your previous score into a confirmed Government Medical College MBBS rank through ruthless error tracking and 1:1 IITian mentorship.',
    targetExam: 'NEET (UG) 2027',
    targetYear: '2027',
    optimizedFor: 'Optimized for NEET 2027',
    duration: 'Full-Year Repeater Accelerator',
    validity: 'Valid till NEET (UG) 2027',
    expiryLabel: 'Valid till June 2027',
    audience: 'For Dedicated Repeat Medical Aspirants aiming for MBBS seat confirmation',
    otherExams: 'NEET + NISER + Other Relevant Entrance Exams',
    posterUrl: '/images/posters/poster-neet-dropper.webp',
    posterFallback: '/images/posters/poster-neet-dropper.png',
    isPopular: false,
    guarantee: {
      badge: '100% UNCONDITIONAL REFUND PROMISE',
      headline: 'Rank <50,000 or 100% Fee Refund Guarantee',
      condition: 'Achieve an All-India Rank (AIR) under 50,000 in NEET (UG) 2027. If your AIR is not under 50,000 despite adhering to the program guidelines, 100% of your fee is refunded immediately.',
      terms: [
        'Attempt all 6 scheduled CBT mock tests on the EdgeIIT testing engine.',
        'Attend scheduled 1:1 weekly mentor error-correction sessions.',
        'Submit official NEET 2027 NTA score card upon declaration for immediate refund.',
      ],
    },
    mentorship: {
      hours: '100+ Hours 1:1 IITian Mentorship every month',
      frequency: 'Intensive weekly reviews & doubt clearance',
      mentorProfile: 'Specialized mentors with proven track record in dropper rank jumps',
      features: [
        'Comprehensive audit of previous attempt errors: calculation vs memory vs panic errors',
        'Daily accountability routine preventing isolation and repeater fatigue',
        'Aggressive timed test drills to maximize questions attempted with >92% accuracy',
        'Weekly IITian slot planner keeping track of self-study and revision loops',
      ],
    },
    mockTestsSummary: {
      totalTests: 6,
      platform: 'Official EdgeIIT Online Testing Service (Exact NTA NEET CBT Format)',
      highlights: [
        'Strict 200 Questions / 720 Marks NTA configuration',
        'Dedicated negative marking audit flagging chronic hazard topics',
        'Subject-wise pace analysis ensuring Biology finishes in <45 minutes',
        'Percentile curve mapped to previous years real admission data',
      ],
    },
    mockTests: [
      {
        testNumber: 1,
        title: 'Diagnostic Repeater Benchmark CBT Mock 1',
        syllabus: 'Complete Syllabus Core Diagnostic across Botany, Zoology, Physics, and Chemistry.',
        pattern: '200 Questions • 720 Marks • 200 Minutes',
        totalQuestions: 200,
        maxMarks: 720,
        durationMinutes: 200,
        description: 'Identifies exact memory leaks and conceptual gaps from previous preparation.',
      },
      {
        testNumber: 2,
        title: 'High-Yield Class 11 Medical Revision Mock 2',
        syllabus: 'Complete Class 11 High-Weightage Chapters (Human Physiology, Plant Physiology, Mechanics).',
        pattern: '200 Questions • 720 Marks • 200 Minutes',
        totalQuestions: 200,
        maxMarks: 720,
        durationMinutes: 200,
        description: 'Rebuilds speed and calculation stamina in foundational topics.',
      },
      {
        testNumber: 3,
        title: 'High-Yield Class 12 Medical Revision Mock 3',
        syllabus: 'Complete Class 12 High-Weightage Chapters (Genetics, Biotech, Ecology, Modern Physics, Electrochem).',
        pattern: '200 Questions • 720 Marks • 200 Minutes',
        totalQuestions: 200,
        maxMarks: 720,
        durationMinutes: 200,
        description: 'Maximizes accuracy on the highest-scoring 50% of the NEET exam.',
      },
      {
        testNumber: 4,
        title: 'Complete NEET Full Syllabus Grand CBT Mock 1',
        syllabus: '100% Complete Medical Syllabus (720 Marks Full Simulation).',
        pattern: '200 Questions • 720 Marks • 200 Minutes',
        totalQuestions: 200,
        maxMarks: 720,
        durationMinutes: 200,
        description: 'Full exam dress rehearsal under strict timed conditions.',
      },
      {
        testNumber: 5,
        title: 'All-India National Dropper Benchmark Mock 2',
        syllabus: '100% Complete NEET Syllabus • National Rank Benchmarking',
        pattern: '200 Questions • 720 Marks • 200 Minutes',
        totalQuestions: 200,
        maxMarks: 720,
        durationMinutes: 200,
        description: 'National benchmarking with thousands of repeaters across India.',
      },
      {
        testNumber: 6,
        title: 'Final Pre-NEET Grand Dress Rehearsal Mock',
        syllabus: '100% Complete NEET Syllabus • Peak Confidence Builder',
        pattern: '200 Questions • 720 Marks • 200 Minutes',
        totalQuestions: 200,
        maxMarks: 720,
        durationMinutes: 200,
        description: 'Final full test to lock in timing rhythm and eliminate exam anxiety.',
      },
    ],
    mindMaps: {
      subjects: ['Botany', 'Zoology', 'Physics', 'Chemistry'],
      chaptersCount: 'Full Class 11 & 12 Complete Medical Syllabus (70+ Maps)',
      highlights: [
        'Complete formula compilation and NCERT summary diagrams',
        'Direct Google Drive links for high-resolution visual revision',
        'Organized by subject tabs inside the student portal for 1-click access',
      ],
    },
    aboutProgram: [
      'In a repeat year, repeating the same methods will only produce the same result. What you need is not more lecture hours, but high-frequency testing, disciplined weakness eradication, and expert mentorship.',
      'EdgeIIT gives repeaters a dedicated IITian mentor who inspects your weekly progress and helps you convert silly mistakes into consistent points.',
      'Our 6 Full CBT Mock Tests train you to finish Biology in 40 minutes, Chemistry in 50 minutes, and have a full 70+ minutes to comfortably crack Physics.',
    ],
    learningOutcomes: [
      'Score jump from 450-550 to 650+ marks',
      'AIR under 50,000 guaranteeing Government MBBS / BDS / Top Veterinary seats',
      'Elimination of test anxiety and fatigue during 200-minute testing',
      'Mastery of Section B question selection for 100% optimal scoring',
    ],
    weeklyPlannerPdf: '/downloads/EdgeIIT-IITian-Mentorship-Weekly-Planner.pdf',
  },
];

export function getBatchById(id: string): BatchDetail | undefined {
  const normalized = id.toLowerCase().trim();
  return ALL_BATCHES.find((b) => b.id.toLowerCase() === normalized);
}

export function getBatchesByStream(stream: 'JEE' | 'NEET'): BatchDetail[] {
  return ALL_BATCHES.filter((b) => b.stream === stream);
}
