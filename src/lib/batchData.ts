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
    name: 'JEE Class 11 Batch',
    shortName: 'JEE Class 11 Batch',
    badge: 'Class 11 Preparation',
    tagline: 'Master Class 11 concepts with 1:1 IITian mentorship, official NTA-pattern CBT mock tests, and high-yield mind maps.',
    targetExam: 'JEE Main January Attempt 2028',
    targetYear: '2028',
    optimizedFor: 'Optimized for JEE Main January Attempt 2028',
    duration: 'Class 11 Academic Year',
    validity: 'Valid till April 2027',
    expiryLabel: 'Expires: April 2027',
    audience: 'For Class 11 Engineering Aspirants',
    otherExams: 'JEE + VITEEE + BITSAT + Other Engineering Exams',
    posterUrl: '/images/posters/poster-jee-11.webp',
    posterFallback: '/images/posters/poster-jee-11.png',
    isPopular: false,
    guarantee: {
      badge: '100% MONEY-BACK OFFER',
      headline: 'Score above 97 percentile and get a 100% fee refund.',
      condition: 'Achieve above 97 percentile in JEE Main. If your score is not above 97 percentile despite following the program, 100% of your course fee is refunded under existing offer conditions.',
      terms: [
        'Attempt all scheduled fixed and weekly AITS CBT mock tests on the EdgeIIT testing engine.',
        'Attend scheduled 1:1 IITian mentorship sessions.',
        'Submit official NTA score card upon results declaration for refund processing.',
      ],
    },
    mentorship: {
      hours: '100+ Hours with an IITian Every Month',
      frequency: 'Weekly 1:1 strategy calls & doubt resolution',
      mentorProfile: 'Personally guided by verified IITian mentors',
      features: [
        'Custom weekly study roadmap tailored to your school timetable',
        'Direct 1:1 question-by-question analysis of test weaknesses',
        'Real-time strategy on question selection and avoiding negative marks',
        'IITian weekly slot planner with habit accountability',
      ],
    },
    mockTestsSummary: {
      totalTests: 29,
      platform: 'Official EdgeIIT Online Testing Service (Exact NTA CBT User Interface)',
      highlights: [
        'Strict NTA JEE Main pattern (+4 / -1 marking scheme, 75 questions, 300 marks)',
        'Section A (MCQs) & Section B (Numerical value selection)',
        'Subject-wise percentile prediction and benchmarking',
        'Granular analytics on time spent per question',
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
        description: 'Diagnoses fundamental concept absorption and mechanics accuracy.',
      },
      {
        testNumber: 2,
        title: 'Class 11 Part Syllabus CBT Mock 2',
        syllabus: 'Physics: Work Energy Power, Rotational Motion, Gravitation; Chemistry: Chemical Bonding, Thermodynamics, Equilibrium; Maths: Trigonometry, Straight Lines, Conic Sections.',
        pattern: '75 Questions • 300 Marks • 180 Minutes',
        totalQuestions: 75,
        maxMarks: 300,
        durationMinutes: 180,
        description: 'Focuses on multi-concept problem solving under timer pressure.',
      },
      {
        testNumber: 3,
        title: 'Class 11 Full Syllabus Mock 1',
        syllabus: 'Comprehensive Class 11 JEE Syllabus across Physics, Chemistry, and Mathematics.',
        pattern: '75 Questions • 300 Marks • 180 Minutes',
        totalQuestions: 75,
        maxMarks: 300,
        durationMinutes: 180,
        description: 'Full Class 11 comprehensive mock test simulating exam pressure.',
      },
      {
        testNumber: 4,
        title: 'Class 11 High-Yield Mock 2',
        syllabus: 'Class 11 Syllabus with focus on Physics Mechanics and Coordinate Geometry.',
        pattern: '75 Questions • 300 Marks • 180 Minutes',
        totalQuestions: 75,
        maxMarks: 300,
        durationMinutes: 180,
        description: 'Tests stamina and question selectivity to avoid time traps.',
      },
      {
        testNumber: 5,
        title: 'All-India Benchmark CBT Mock',
        syllabus: 'Complete Class 11 Syllabus • National Rank Benchmarking',
        pattern: '75 Questions • 300 Marks • 180 Minutes',
        totalQuestions: 75,
        maxMarks: 300,
        durationMinutes: 180,
        description: 'Benchmark performance with expected percentile mapping.',
      },
      {
        testNumber: 6,
        title: 'Annual JEE Readiness Mock',
        syllabus: 'Complete Class 11 Syllabus • High-Yield Revision Focus',
        pattern: '75 Questions • 300 Marks • 180 Minutes',
        totalQuestions: 75,
        maxMarks: 300,
        durationMinutes: 180,
        description: 'Final transition test validating readiness for Class 12 progression.',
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
      'The JEE Class 11 Batch is engineered for students building strong conceptual foundations right from Class 11.',
      'EdgeIIT pairs you 1:1 with an IITian mentor who reviews your weekly hours, tracks test weaknesses, and enforces a high-rigor routine.',
      'You get the authentic EdgeIIT Online Testing Service interface — identical to official NTA software — so exam hall anxiety disappears completely.',
    ],
    learningOutcomes: [
      'Strong concept foundations across mechanics, physical chemistry, and algebra',
      'Consistent test scores of 180+ marks in Class 11 mock tests',
      'Mastery of exam time allocation across subjects',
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
    name: 'JEE Class 12 Batch',
    shortName: 'JEE Class 12 Batch',
    badge: 'Class 12 Preparation',
    tagline: 'Balance board exams with JEE Main rank acceleration under continuous 1:1 IITian mentorship.',
    targetExam: 'JEE Main January Attempt 2027',
    targetYear: '2027',
    optimizedFor: 'Optimized for JEE Main January Attempt 2027',
    duration: 'Class 12 Academic Year',
    validity: 'Valid till April 2027',
    expiryLabel: 'Expires: April 2027',
    audience: 'For Class 12 Board & JEE Aspirants',
    otherExams: 'JEE + VITEEE + BITSAT + Other Engineering Exams',
    posterUrl: '/images/posters/poster-jee-12.webp',
    posterFallback: '/images/posters/poster-jee-12.png',
    isPopular: true,
    guarantee: {
      badge: '100% MONEY-BACK OFFER',
      headline: 'Score above 97 percentile and get a 100% fee refund.',
      condition: 'Score above 97 percentile in JEE Main. If your official score does not reach above 97 percentile, 100% of your course fee is refunded under existing offer conditions.',
      terms: [
        'Attempt all scheduled fixed and weekly AITS CBT mock tests on the EdgeIIT testing engine.',
        'Attend scheduled 1:1 IITian mentorship and weakness-correction sessions.',
        'Submit official NTA score card upon declaration for refund processing.',
      ],
    },
    mentorship: {
      hours: '100+ Hours with an IITian Every Month',
      frequency: 'Dedicated 1:1 strategy calls & doubt access',
      mentorProfile: 'Guided personally by verified IITian mentors',
      features: [
        'Strategic daily balance between Board theory and JEE problem practice',
        'In-depth error analysis logs identifying negative-marking traps',
        'Formula retention checks and chapter prioritization',
        'Direct mentor access for continuous motivation',
      ],
    },
    mockTestsSummary: {
      totalTests: 29,
      platform: 'Official EdgeIIT Online Testing Service (Exact NTA CBT User Interface)',
      highlights: [
        'Full syllabus Class 11 + 12 comprehensive testing',
        'Official NTA palette states: Answered, Not Answered, Marked for Review',
        'Percentile projection calibrated to official scoring trends',
        'Accuracy profiling across MCQs and numerical questions',
      ],
    },
    mockTests: [
      {
        testNumber: 1,
        title: 'Class 12 Electromagnetism & Calculus Mock 1',
        syllabus: 'Physics: Electrostatics, Capacitance, Current Electricity; Chemistry: Solutions, Electrochemistry, Kinetics; Maths: Relations & Functions, Limits, Continuity, Derivatives.',
        pattern: '75 Questions • 300 Marks • 180 Minutes',
        totalQuestions: 75,
        maxMarks: 300,
        durationMinutes: 180,
        description: 'Tests Class 12 core syllabus accuracy and calculation efficiency.',
      },
      {
        testNumber: 2,
        title: 'Class 12 Optics, Organic & Integral Calculus Mock 2',
        syllabus: 'Physics: Magnetism, EMI, AC, Ray & Wave Optics; Chemistry: Haloalkanes, Alcohols, Carbonyl Compounds; Maths: Integrals, Differential Equations, Vectors & 3D Geometry.',
        pattern: '75 Questions • 300 Marks • 180 Minutes',
        totalQuestions: 75,
        maxMarks: 300,
        durationMinutes: 180,
        description: 'High-yield organic mechanisms and vector-3D visualization testing.',
      },
      {
        testNumber: 3,
        title: 'JEE Main Full Syllabus Grand Mock 1',
        syllabus: 'Complete Class 11 + Class 12 Syllabus (Physics, Chemistry, Mathematics).',
        pattern: '75 Questions • 300 Marks • 180 Minutes',
        totalQuestions: 75,
        maxMarks: 300,
        durationMinutes: 180,
        description: 'Full-length simulation of January JEE Main session under strict exam conditions.',
      },
      {
        testNumber: 4,
        title: 'JEE Main Full Syllabus Grand Mock 2',
        syllabus: 'Complete Class 11 + Class 12 Syllabus (High Rigor).',
        pattern: '75 Questions • 300 Marks • 180 Minutes',
        totalQuestions: 75,
        maxMarks: 300,
        durationMinutes: 180,
        description: 'Focuses on speed-accuracy optimization and negative-marking control.',
      },
      {
        testNumber: 5,
        title: 'All-India National Benchmark Mock',
        syllabus: '100% Complete JEE Syllabus • All-India Rank Calibration',
        pattern: '75 Questions • 300 Marks • 180 Minutes',
        totalQuestions: 75,
        maxMarks: 300,
        durationMinutes: 180,
        description: 'Benchmarked nationwide for realistic percentile projection.',
      },
      {
        testNumber: 6,
        title: 'Final Rank Booster CBT Mock',
        syllabus: '100% Complete JEE Syllabus • Final Dress Rehearsal',
        pattern: '75 Questions • 300 Marks • 180 Minutes',
        totalQuestions: 75,
        maxMarks: 300,
        durationMinutes: 180,
        description: 'Final rehearsal test for perfecting 180-minute pacing before exam day.',
      },
    ],
    mindMaps: {
      subjects: ['Physics', 'Chemistry', 'Mathematics'],
      chaptersCount: 'Full Class 11 & 12 Complete Syllabus (60+ Maps)',
      highlights: [
        'Rapid 15-minute complete chapter formula summaries',
        'Includes high-yield organic reactions and calculus standard forms',
        'Instant Google Drive access from student portal with subject filter',
      ],
    },
    aboutProgram: [
      'The JEE Class 12 Batch is designed for Class 12 students juggling board exams and JEE prep.',
      'Your IITian mentor helps you prioritize intelligently and test your readiness across the full syllabus.',
      'The 9 Fixed + 20 AITS Weekly CBT Mock Tests (29 total) provide an authentic rehearsal of the official NTA environment, helping you build composure and avoid silly mistakes.',
    ],
    learningOutcomes: [
      'Strong board performance alongside 97+ percentile in JEE Main',
      'Systematic reduction of negative marking',
      'Mastery over high-scoring topics across Physics, Chemistry, and Mathematics',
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
    name: 'JEE Dropper Batch',
    shortName: 'JEE Dropper Batch',
    badge: 'Dropper Preparation',
    tagline: 'Eliminate past gaps, sharpen accuracy, and jump your score under continuous 1:1 IITian mentorship.',
    targetExam: 'JEE Main January Attempt 2027',
    targetYear: '2027',
    optimizedFor: 'Optimized for JEE Main January Attempt 2027',
    duration: 'Full Year Repeater Program',
    validity: 'Valid till April 2027',
    expiryLabel: 'Expires: April 2027',
    audience: 'For Dedicated Repeat Aspirants',
    otherExams: 'JEE + VITEEE + BITSAT + Other Engineering Exams',
    posterUrl: '/images/posters/poster-jee-dropper.webp',
    posterFallback: '/images/posters/poster-jee-dropper.png',
    isPopular: false,
    guarantee: {
      badge: '100% MONEY-BACK OFFER',
      headline: 'Score above 97 percentile and get a 100% fee refund.',
      condition: 'Achieve above 97 percentile in JEE Main. If you do not cross 97 percentile, 100% of your course fee is refunded under existing offer conditions.',
      terms: [
        'Attempt all scheduled fixed and weekly AITS CBT mock tests on the EdgeIIT testing engine.',
        'Participate in scheduled 1:1 weekly mentor reviews.',
        'Submit official JEE Main score card for refund processing.',
      ],
    },
    mentorship: {
      hours: '100+ Hours with an IITian Every Month',
      frequency: 'Intensive weekly reviews & direct mentor accountability',
      mentorProfile: 'Guided personally by verified IITian mentors',
      features: [
        'Diagnostic breakdown of previous attempt mistakes and gaps',
        'Strict daily accountability schedule preventing repeater burnout',
        'Question-selection training to boost speed and accuracy',
        'Weekly IITian planner with task completion tracking',
      ],
    },
    mockTestsSummary: {
      totalTests: 29,
      platform: 'Official EdgeIIT Online Testing Service (Exact NTA CBT User Interface)',
      highlights: [
        'Designed specifically for repeaters seeking score jumps',
        'Strict timer and palette matching NTA specifications',
        'Question classification by difficulty and time requirement',
        'Percentile predictor calibrated against official benchmarks',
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
        description: 'Pinpoints exact residual weaknesses from previous preparation.',
      },
      {
        testNumber: 2,
        title: 'Syllabus Phase 1 Full Mock',
        syllabus: 'Complete Class 11 Syllabus + Class 12 Core.',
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
        description: 'Full simulation of exam duration, stress, and question balance.',
      },
      {
        testNumber: 4,
        title: 'Negative-Marking Control Mock 2',
        syllabus: '100% Complete JEE Main Syllabus with challenging questions.',
        pattern: '75 Questions • 300 Marks • 180 Minutes',
        totalQuestions: 75,
        maxMarks: 300,
        durationMinutes: 180,
        description: 'Trains disciplined skipping of doubtful questions to protect score.',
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
        description: 'Final rehearsal for peak psychological readiness before exam day.',
      },
    ],
    mindMaps: {
      subjects: ['Physics', 'Chemistry', 'Mathematics'],
      chaptersCount: 'Full Class 11 & 12 Complete Syllabus (60+ Maps)',
      highlights: [
        'Complete formula compilation for 10-minute pre-test refresher',
        'Includes high-yield exceptions and integration standard forms',
        'High-resolution PDF viewer accessible anytime in student portal',
      ],
    },
    aboutProgram: [
      'The JEE Dropper Batch is made for droppers who need to eliminate backlogs and sharpen accuracy.',
      'Your IITian mentor helps you build a realistic, structured plan to make this attempt count.',
      'The 9 Fixed + 20 AITS Weekly CBT Mock Tests (29 total) provide an authentic rehearsal of the official NTA environment, helping you build accuracy and time management.',
    ],
    learningOutcomes: [
      'Measurable score jump from previous attempt',
      'Zero hesitation during 180-minute CBT exam navigation',
      'Disciplined question selection minimizing negative marks',
      'Peak psychological readiness on exam day',
    ],
    weeklyPlannerPdf: '/downloads/EdgeIIT-IITian-Mentorship-Weekly-Planner.pdf',
  },
  {
    id: 'neet-11',
    courseKey: 'NEET_11',
    batchUuid: 'c5adffd4-48f8-4504-a690-3cb83fc80dcf',
    stream: 'NEET',
    classLevel: 'Class 11',
    name: 'NEET Class 11 Batch',
    shortName: 'NEET Class 11 Batch',
    badge: 'Class 11 Medical Preparation',
    tagline: 'Master Class 11 NCERT concepts and numerical problem solving with dedicated 1:1 IITian mentorship.',
    targetExam: 'NEET May 2028',
    targetYear: '2028',
    optimizedFor: 'Optimized for NEET May 2028',
    duration: 'Class 11 Academic Year',
    validity: 'Valid till May 2027',
    expiryLabel: 'Expires: May 2027',
    audience: 'For Class 11 Medical Aspirants',
    otherExams: 'NEET + NISER + Other Relevant Entrance Exams',
    posterUrl: '/images/posters/poster-neet-11.webp',
    posterFallback: '/images/posters/poster-neet-11.png',
    isPopular: false,
    guarantee: {
      badge: '100% MONEY-BACK OFFER',
      headline: 'Secure a rank under 50,000 and get a 100% fee refund.',
      condition: 'Secure an All-India Rank (AIR) under 50,000 in NEET. If you do not achieve a rank under 50,000 despite following the program, 100% of your course fee is refunded under existing offer conditions.',
      terms: [
        'Attempt all scheduled fixed and weekly AITS NEET CBT mock tests on EdgeIIT.',
        'Attend scheduled 1:1 mentorship and study check-in sessions.',
        'Submit official NEET NTA scorecard upon release for refund processing.',
      ],
    },
    mentorship: {
      hours: '100+ Hours with an IITian Every Month',
      frequency: 'Weekly 1:1 mentorship sessions and NCERT review',
      mentorProfile: 'Guided personally by verified IITian mentors',
      features: [
        'NCERT active recall and retention tracking in Biology',
        'Physics numerical confidence building tailored for medical students',
        'Custom weekly study plans aligned with school and self-study',
        'Weekly slot planner for disciplined daily study routine',
      ],
    },
    mockTestsSummary: {
      totalTests: 29,
      platform: 'Official EdgeIIT Online Testing Service (Exact NTA NEET CBT Format)',
      highlights: [
        'Strict NTA 200 Questions / 180 to attempt / 720 Marks format',
        'Section A (mandatory) & Section B (optional selection)',
        'Subject-wise analysis: Botany, Zoology, Physics, and Chemistry',
        'All-India Rank estimation and percentile benchmarking',
      ],
    },
    mockTests: [
      {
        testNumber: 1,
        title: 'Class 11 Medical Part Mock 1',
        syllabus: 'Botany: Diversity in Living World; Zoology: Structural Organisation; Physics: Units, Kinematics; Chemistry: Mole Concept, Periodic Table.',
        pattern: '200 Questions • 720 Marks • 200 Minutes',
        totalQuestions: 200,
        maxMarks: 720,
        durationMinutes: 200,
        description: 'Tests foundational classification memorization and calculation fluency.',
      },
      {
        testNumber: 2,
        title: 'Class 11 Medical Part Mock 2',
        syllabus: 'Botany: Cell Biology, Biomolecules; Zoology: Body Fluids, Breathing; Physics: Laws of Motion, Work Power; Chemistry: Chemical Bonding, Thermodynamics.',
        pattern: '200 Questions • 720 Marks • 200 Minutes',
        totalQuestions: 200,
        maxMarks: 720,
        durationMinutes: 200,
        description: 'Focuses on cell biology precision and physics mechanics problem solving.',
      },
      {
        testNumber: 3,
        title: 'Class 11 Medical Part Mock 3',
        syllabus: 'Botany: Plant Physiology; Zoology: Excretion, Locomotion, Neural; Physics: Gravitation, Heat; Chemistry: Equilibrium, Organic Basics.',
        pattern: '200 Questions • 720 Marks • 200 Minutes',
        totalQuestions: 200,
        maxMarks: 720,
        durationMinutes: 200,
        description: 'Comprehensive testing of human and plant physiology questions.',
      },
      {
        testNumber: 4,
        title: 'Class 11 Full Syllabus NEET Mock 1',
        syllabus: 'Complete Class 11 Syllabus across Botany, Zoology, Physics, and Chemistry.',
        pattern: '200 Questions • 720 Marks • 200 Minutes',
        totalQuestions: 200,
        maxMarks: 720,
        durationMinutes: 200,
        description: 'Full simulation of Class 11 testing speed and endurance over 200 minutes.',
      },
      {
        testNumber: 5,
        title: 'All-India Class 11 Benchmark NEET Mock',
        syllabus: 'Complete Class 11 Syllabus • Rank Projection',
        pattern: '200 Questions • 720 Marks • 200 Minutes',
        totalQuestions: 200,
        maxMarks: 720,
        durationMinutes: 200,
        description: 'Benchmark against medical aspirants nationwide with estimated score curve.',
      },
      {
        testNumber: 6,
        title: 'Annual Foundation Diagnostic Mock',
        syllabus: 'Complete Class 11 Syllabus • High-Yield Focus',
        pattern: '200 Questions • 720 Marks • 200 Minutes',
        totalQuestions: 200,
        maxMarks: 720,
        durationMinutes: 200,
        description: 'Final transition test validating retention before entering Class 12.',
      },
    ],
    mindMaps: {
      subjects: ['Botany', 'Zoology', 'Physics', 'Chemistry'],
      chaptersCount: 'Full Class 11 Medical Syllabus (35+ Maps)',
      highlights: [
        'Diagram-rich NCERT summary maps for rapid biological recall',
        'One-page formula sheets for Physics mechanics and Chemistry physical laws',
        'Direct Google Drive integration on student portal with 1-click preview',
      ],
    },
    aboutProgram: [
      'The NEET Class 11 Batch is ideal for Class 11 medical aspirants building a strong NEET foundation.',
      'IITian mentors guide you on retention strategies and structured study habits from the very start.',
      'The 9 Fixed + 20 AITS Weekly CBT Mock Tests (29 total) adhere strictly to the official NTA format across Physics, Chemistry, Botany, and Zoology.',
    ],
    learningOutcomes: [
      'High-confidence recall in Class 11 Biology',
      'Consistent accuracy in Physics numericals and Chemistry physical laws',
      'Mastery of Section B question selection (10 out of 15 optimal choices)',
      'Foundation for NISER, IAT, and state medical entrance examinations',
    ],
    weeklyPlannerPdf: '/downloads/EdgeIIT-IITian-Mentorship-Weekly-Planner.pdf',
  },
  {
    id: 'neet-12',
    courseKey: 'NEET_12',
    batchUuid: '4b07ba3f-ec0a-4713-9114-f4bc8073574c',
    stream: 'NEET',
    classLevel: 'Class 12',
    name: 'NEET Class 12 Batch',
    shortName: 'NEET Class 12 Batch',
    badge: 'Class 12 Medical Preparation',
    tagline: 'Balance Class 12 board examinations with NEET score acceleration under 1:1 IITian mentorship.',
    targetExam: 'NEET May 2027',
    targetYear: '2027',
    optimizedFor: 'Optimized for NEET May 2027',
    duration: 'Class 12 Academic Year',
    validity: 'Valid till May 2027',
    expiryLabel: 'Expires: May 2027',
    audience: 'For Class 12 Board & NEET Aspirants',
    otherExams: 'NEET + NISER + Other Relevant Entrance Exams',
    posterUrl: '/images/posters/poster-neet-12.webp',
    posterFallback: '/images/posters/poster-neet-12.png',
    isPopular: true,
    guarantee: {
      badge: '100% MONEY-BACK OFFER',
      headline: 'Secure a rank under 50,000 and get a 100% fee refund.',
      condition: 'Achieve All-India Rank (AIR) under 50,000 in NEET. If your AIR is not under 50,000 despite following the program, 100% of your course fee is refunded under existing offer conditions.',
      terms: [
        'Attempt all scheduled fixed and weekly AITS CBT mock tests on the EdgeIIT testing engine.',
        'Participate in scheduled 1:1 mentorship check-ins and error reviews.',
        'Submit official NEET NTA score card upon declaration for refund processing.',
      ],
    },
    mentorship: {
      hours: '100+ Hours with an IITian Every Month',
      frequency: 'Weekly 1:1 strategy calls & doubt management',
      mentorProfile: 'Guided personally by verified IITian mentors',
      features: [
        'Board vs NEET time allocation framework ensuring high scores in both',
        'Line-by-line Genetics, Biotechnology, and Human Physiology retention monitoring',
        'Physics problem-solving shortcuts minimizing calculation time',
        'Weekly study planner with active slot accountability',
      ],
    },
    mockTestsSummary: {
      totalTests: 29,
      platform: 'Official EdgeIIT Online Testing Service (Exact NTA NEET CBT Format)',
      highlights: [
        'Full syllabus Class 11 + Class 12 medical coverage',
        'Exact 200 Questions / 180 to attempt / 720 Marks structure',
        'High-density assertion-reason and statement-based questions',
        'Detailed question palette with instant autosave and analytics',
      ],
    },
    mockTests: [
      {
        testNumber: 1,
        title: 'Class 12 Medical Core Mock 1',
        syllabus: 'Botany: Reproduction; Zoology: Human Reproduction; Physics: Electrostatics, Current Electricity; Chemistry: Solutions, Electrochemistry.',
        pattern: '200 Questions • 720 Marks • 200 Minutes',
        totalQuestions: 200,
        maxMarks: 720,
        durationMinutes: 200,
        description: 'Tests Class 12 first half medical syllabus and high-frequency board overlap.',
      },
      {
        testNumber: 2,
        title: 'Class 12 Genetics & Modern Physics Mock 2',
        syllabus: 'Botany & Zoology: Genetics & Evolution, Biotechnology; Physics: Magnetism, Modern Physics; Chemistry: Coordination, Organic Oxygen Compounds.',
        pattern: '200 Questions • 720 Marks • 200 Minutes',
        totalQuestions: 200,
        maxMarks: 720,
        durationMinutes: 200,
        description: 'Heavy emphasis on Genetics (highest weightage in NEET) and Modern Physics.',
      },
      {
        testNumber: 3,
        title: 'Full NEET Syllabus Grand Mock 1',
        syllabus: 'Complete Class 11 & 12 Medical Syllabus across all 4 subjects.',
        pattern: '200 Questions • 720 Marks • 200 Minutes',
        totalQuestions: 200,
        maxMarks: 720,
        durationMinutes: 200,
        description: 'Complete 720-mark dress rehearsal testing endurance and negative-marking discipline.',
      },
      {
        testNumber: 4,
        title: 'Full NEET Syllabus Grand Mock 2',
        syllabus: 'Complete Medical Syllabus (Assertion-Reason Focus).',
        pattern: '200 Questions • 720 Marks • 200 Minutes',
        totalQuestions: 200,
        maxMarks: 720,
        durationMinutes: 200,
        description: 'Tackles trick statement questions and statement-based assertion reason trends.',
      },
      {
        testNumber: 5,
        title: 'All-India National Benchmark Mock',
        syllabus: 'Complete NEET Syllabus • All-India Rank Projection',
        pattern: '200 Questions • 720 Marks • 200 Minutes',
        totalQuestions: 200,
        maxMarks: 720,
        durationMinutes: 200,
        description: 'Benchmarked nationwide for accurate rank predictions.',
      },
      {
        testNumber: 6,
        title: 'Final Score Maximizer Grand Mock',
        syllabus: 'Complete Medical Syllabus • Final Dress Rehearsal',
        pattern: '200 Questions • 720 Marks • 200 Minutes',
        totalQuestions: 200,
        maxMarks: 720,
        durationMinutes: 200,
        description: 'Final rehearsal ensuring psychological calm and time mastery on exam day.',
      },
    ],
    mindMaps: {
      subjects: ['Botany', 'Zoology', 'Physics', 'Chemistry'],
      chaptersCount: 'Full Class 11 & 12 Medical Syllabus (70+ Maps)',
      highlights: [
        'Complete NCERT line summaries for rapid 1-hour subject revisions',
        'Includes genetic crosses, metabolic pathways, and reaction trees',
        'Easy Google Drive folder structure accessible directly in student portal',
      ],
    },
    aboutProgram: [
      'The NEET Class 12 Batch is designed for Class 12 students who need to ace both board exams and NEET.',
      'Your IITian mentor ensures you cover high-yield topics and build the accuracy the exam demands.',
      'The 9 Fixed + 20 AITS Weekly CBT Mock Tests (29 total) give you the real NTA examination interface, eliminating surprise on exam day.',
    ],
    learningOutcomes: [
      'Strong board percentage alongside high NEET score',
      'Mastery over Genetics, Biotechnology, and Human Physiology',
      'Fluency in solving 45 Physics questions in 45-50 minutes',
      'Readiness for Central & State Government Medical Colleges',
    ],
    weeklyPlannerPdf: '/downloads/EdgeIIT-IITian-Mentorship-Weekly-Planner.pdf',
  },
  {
    id: 'neet-dropper',
    courseKey: 'NEET_DROPPER',
    batchUuid: '3361f37f-cf12-4c27-ac85-ebf29053229b',
    stream: 'NEET',
    classLevel: 'Dropper / Repeater',
    name: 'NEET Dropper Batch',
    shortName: 'NEET Dropper Batch',
    badge: 'Dropper Medical Preparation',
    tagline: 'Eliminate weak areas, maximize NCERT retention, and secure your medical seat under 1:1 IITian mentorship.',
    targetExam: 'NEET May 2027',
    targetYear: '2027',
    optimizedFor: 'Optimized for NEET May 2027',
    duration: 'Full Year Repeater Program',
    validity: 'Valid till May 2027',
    expiryLabel: 'Expires: May 2027',
    audience: 'For Dedicated Repeat Medical Aspirants',
    otherExams: 'NEET + NISER + Other Relevant Entrance Exams',
    posterUrl: '/images/posters/poster-neet-dropper.webp',
    posterFallback: '/images/posters/poster-neet-dropper.png',
    isPopular: false,
    guarantee: {
      badge: '100% MONEY-BACK OFFER',
      headline: 'Secure a rank under 50,000 and get a 100% fee refund.',
      condition: 'Achieve an All-India Rank (AIR) under 50,000 in NEET. If your AIR is not under 50,000 despite adhering to the program guidelines, 100% of your course fee is refunded under existing offer conditions.',
      terms: [
        'Attempt all scheduled fixed and weekly AITS CBT mock tests on the EdgeIIT testing engine.',
        'Attend scheduled 1:1 weekly mentor error-correction sessions.',
        'Submit official NEET NTA score card upon declaration for refund processing.',
      ],
    },
    mentorship: {
      hours: '100+ Hours with an IITian Every Month',
      frequency: 'Intensive weekly reviews & doubt clearance',
      mentorProfile: 'Guided personally by verified IITian mentors',
      features: [
        'Audit of previous attempt errors: calculation vs memory errors',
        'Daily accountability routine preventing isolation and repeater fatigue',
        'Timed test drills to maximize questions attempted with high accuracy',
        'Weekly IITian slot planner keeping track of self-study and revision loops',
      ],
    },
    mockTestsSummary: {
      totalTests: 29,
      platform: 'Official EdgeIIT Online Testing Service (Exact NTA NEET CBT Format)',
      highlights: [
        'Strict 200 Questions / 720 Marks NTA configuration',
        'Dedicated negative marking audit flagging chronic hazard topics',
        'Subject-wise pace analysis ensuring Biology finishes in <45 minutes',
        'Percentile curve mapped to official admission benchmarks',
      ],
    },
    mockTests: [
      {
        testNumber: 1,
        title: 'Diagnostic Repeater Benchmark Mock 1',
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
        syllabus: 'Complete Class 12 High-Weightage Chapters (Genetics, Biotech, Ecology, Modern Physics).',
        pattern: '200 Questions • 720 Marks • 200 Minutes',
        totalQuestions: 200,
        maxMarks: 720,
        durationMinutes: 200,
        description: 'Maximizes accuracy on the highest-scoring topics of the NEET exam.',
      },
      {
        testNumber: 4,
        title: 'Complete NEET Full Syllabus Grand Mock 1',
        syllabus: 'Complete Medical Syllabus (720 Marks Full Simulation).',
        pattern: '200 Questions • 720 Marks • 200 Minutes',
        totalQuestions: 200,
        maxMarks: 720,
        durationMinutes: 200,
        description: 'Full exam dress rehearsal under strict timed conditions.',
      },
      {
        testNumber: 5,
        title: 'All-India National Dropper Benchmark Mock 2',
        syllabus: 'Complete NEET Syllabus • National Rank Benchmarking',
        pattern: '200 Questions • 720 Marks • 200 Minutes',
        totalQuestions: 200,
        maxMarks: 720,
        durationMinutes: 200,
        description: 'National benchmarking with repeaters across India.',
      },
      {
        testNumber: 6,
        title: 'Final Grand Dress Rehearsal Mock',
        syllabus: 'Complete NEET Syllabus • Final Confidence Builder',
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
      'The NEET Dropper Batch is for repeat medical aspirants who need to eliminate weak areas and practice NCERT-strict full-length tests.',
      'EdgeIIT gives repeaters a dedicated IITian mentor who inspects weekly progress and helps convert mistakes into consistent points.',
      'Our 9 Fixed + 20 AITS Weekly CBT Mock Tests (29 total) train you to finish Biology in 40 minutes, Chemistry in 50 minutes, and leave ample time for Physics.',
    ],
    learningOutcomes: [
      'Consistent score improvement toward target 650+ marks',
      'AIR under 50,000 for government medical seats',
      'Elimination of test anxiety and fatigue during 200-minute testing',
      'Mastery of Section B question selection for optimal scoring',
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
