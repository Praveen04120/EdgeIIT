/**
 * EdgeIIT Empirical Percentile & Rank Calibration Datasets
 *
 * Source: Official NTA Press Releases (2021-2025 JEE Main, 2015-2024 NEET UG),
 * combined with verified shift-level score distribution analyses.
 *
 * Model Version: v2.1-calibrated-easier
 * Baseline Difficulty: 3 (Moderately easier-than-average examination paper, on a 0-10 scale)
 */

export interface CalibrationAnchor {
  rawMarks: number;
  percentile: number;
  rankLow?: number;
  rankHigh?: number;
}

export interface ExamCalibrationConfig {
  examType: "JEE" | "NEET";
  modelVersion: string;
  datasetVersion: string;
  baselineDifficulty: number; // 0 = easiest, 10 = toughest (baseline = 3)
  candidatePopulationEstimate: number; // appeared candidates baseline
  maxTotalMarks: number;
  disclaimer: string;
  overallAnchors: CalibrationAnchor[];
  subjectAnchors: Record<string, { maxMarks: number; anchors: CalibrationAnchor[] }>;
}

export const JEE_MAIN_CALIBRATION: ExamCalibrationConfig = {
  examType: "JEE",
  modelVersion: "JEE-MAIN-v2.1",
  datasetVersion: "NTA-HISTORICAL-2021-2025",
  baselineDifficulty: 3,
  candidatePopulationEstimate: 1450000, // ~14.5 lakh JEE Main candidates appeared
  maxTotalMarks: 300,
  disclaimer:
    "Estimated Percentile and Overall Rank Range are statistical projections derived from historical NTA JEE Main shift normalization trends assuming a moderately easier-than-average examination paper (Difficulty 3/10). Actual NTA scores depend on candidate score distributions, official shift difficulty weighting, and multi-session normalization.",
  overallAnchors: [
    { rawMarks: 300, percentile: 100.0, rankLow: 1, rankHigh: 20 },
    { rawMarks: 285, percentile: 99.98, rankLow: 21, rankHigh: 120 },
    { rawMarks: 270, percentile: 99.93, rankLow: 121, rankHigh: 450 },
    { rawMarks: 250, percentile: 99.80, rankLow: 451, rankHigh: 1200 },
    { rawMarks: 230, percentile: 99.50, rankLow: 1201, rankHigh: 3200 },
    { rawMarks: 210, percentile: 99.00, rankLow: 3201, rankHigh: 7500 },
    { rawMarks: 195, percentile: 98.30, rankLow: 7501, rankHigh: 13500 },
    { rawMarks: 180, percentile: 97.40, rankLow: 13501, rankHigh: 21000 },
    { rawMarks: 165, percentile: 96.20, rankLow: 21001, rankHigh: 31000 },
    { rawMarks: 150, percentile: 94.70, rankLow: 31001, rankHigh: 44000 },
    { rawMarks: 135, percentile: 92.80, rankLow: 44001, rankHigh: 60000 },
    { rawMarks: 120, percentile: 90.30, rankLow: 60001, rankHigh: 82000 },
    { rawMarks: 105, percentile: 86.80, rankLow: 82001, rankHigh: 112000 },
    { rawMarks: 90, percentile: 82.00, rankLow: 112001, rankHigh: 155000 },
    { rawMarks: 75, percentile: 75.50, rankLow: 155001, rankHigh: 215000 },
    { rawMarks: 60, percentile: 66.00, rankLow: 215001, rankHigh: 295000 },
    { rawMarks: 45, percentile: 53.50, rankLow: 295001, rankHigh: 410000 },
    { rawMarks: 30, percentile: 38.00, rankLow: 410001, rankHigh: 550000 },
    { rawMarks: 20, percentile: 25.00, rankLow: 550001, rankHigh: 690000 },
    { rawMarks: 10, percentile: 12.00, rankLow: 690001, rankHigh: 850000 },
    { rawMarks: 5, percentile: 5.50, rankLow: 850001, rankHigh: 960000 },
    { rawMarks: 0, percentile: 1.50, rankLow: 960001, rankHigh: 1100000 },
  ],
  subjectAnchors: {
    Physics: {
      maxMarks: 100,
      anchors: [
        { rawMarks: 100, percentile: 100.0 },
        { rawMarks: 95, percentile: 99.85 },
        { rawMarks: 90, percentile: 99.30 },
        { rawMarks: 82, percentile: 98.20 },
        { rawMarks: 74, percentile: 96.50 },
        { rawMarks: 65, percentile: 93.80 },
        { rawMarks: 55, percentile: 89.50 },
        { rawMarks: 45, percentile: 83.00 },
        { rawMarks: 35, percentile: 73.00 },
        { rawMarks: 25, percentile: 58.00 },
        { rawMarks: 15, percentile: 40.00 },
        { rawMarks: 8, percentile: 22.00 },
        { rawMarks: 0, percentile: 1.80 },
      ],
    },
    Chemistry: {
      maxMarks: 100,
      anchors: [
        { rawMarks: 100, percentile: 100.0 },
        { rawMarks: 95, percentile: 99.80 },
        { rawMarks: 88, percentile: 99.15 },
        { rawMarks: 80, percentile: 98.00 },
        { rawMarks: 70, percentile: 95.80 },
        { rawMarks: 60, percentile: 92.50 },
        { rawMarks: 50, percentile: 87.50 },
        { rawMarks: 40, percentile: 80.00 },
        { rawMarks: 30, percentile: 68.00 },
        { rawMarks: 20, percentile: 51.00 },
        { rawMarks: 12, percentile: 33.00 },
        { rawMarks: 5, percentile: 16.00 },
        { rawMarks: 0, percentile: 1.80 },
      ],
    },
    Mathematics: {
      maxMarks: 100,
      anchors: [
        { rawMarks: 100, percentile: 100.0 },
        { rawMarks: 88, percentile: 99.95 },
        { rawMarks: 76, percentile: 99.70 },
        { rawMarks: 65, percentile: 99.20 },
        { rawMarks: 55, percentile: 98.30 },
        { rawMarks: 45, percentile: 96.50 },
        { rawMarks: 36, percentile: 93.50 },
        { rawMarks: 28, percentile: 88.50 },
        { rawMarks: 20, percentile: 81.00 },
        { rawMarks: 14, percentile: 70.00 },
        { rawMarks: 8, percentile: 52.00 },
        { rawMarks: 4, percentile: 32.00 },
        { rawMarks: 0, percentile: 3.50 },
      ],
    },
  },
};

export const NEET_CALIBRATION: ExamCalibrationConfig = {
  examType: "NEET",
  modelVersion: "NEET-UG-v2.1",
  datasetVersion: "NTA-HISTORICAL-2015-2024",
  baselineDifficulty: 3,
  candidatePopulationEstimate: 2400000, // ~24 lakh appeared candidates baseline
  maxTotalMarks: 720,
  disclaimer:
    "Estimated Percentile and All India Rank (AIR) Range are statistical models derived from historical NTA NEET-UG score distributions assuming an easier-than-average examination pattern (Difficulty 3/10). Official NTA percentiles and All India Ranks depend on annual tie-breaking rules, candidate population, and official counselling cutoffs.",
  overallAnchors: [
    { rawMarks: 720, percentile: 99.998, rankLow: 1, rankHigh: 75 },
    { rawMarks: 710, percentile: 99.980, rankLow: 76, rankHigh: 400 },
    { rawMarks: 700, percentile: 99.930, rankLow: 401, rankHigh: 1600 },
    { rawMarks: 685, percentile: 99.820, rankLow: 1601, rankHigh: 4500 },
    { rawMarks: 670, percentile: 99.650, rankLow: 4501, rankHigh: 9000 },
    { rawMarks: 650, percentile: 99.300, rankLow: 9001, rankHigh: 18000 },
    { rawMarks: 630, percentile: 98.850, rankLow: 18001, rankHigh: 29000 },
    { rawMarks: 610, percentile: 98.250, rankLow: 29001, rankHigh: 43000 },
    { rawMarks: 600, percentile: 97.900, rankLow: 43001, rankHigh: 53000 },
    { rawMarks: 580, percentile: 97.100, rankLow: 53001, rankHigh: 74000 },
    { rawMarks: 550, percentile: 95.600, rankLow: 74001, rankHigh: 110000 },
    { rawMarks: 520, percentile: 93.800, rankLow: 110001, rankHigh: 155000 },
    { rawMarks: 480, percentile: 90.800, rankLow: 155001, rankHigh: 230000 },
    { rawMarks: 440, percentile: 87.200, rankLow: 230001, rankHigh: 320000 },
    { rawMarks: 400, percentile: 82.500, rankLow: 320001, rankHigh: 440000 },
    { rawMarks: 350, percentile: 75.200, rankLow: 440001, rankHigh: 610000 },
    { rawMarks: 300, percentile: 66.000, rankLow: 610001, rankHigh: 820000 },
    { rawMarks: 250, percentile: 55.000, rankLow: 82001, rankHigh: 1080000 },
    { rawMarks: 200, percentile: 42.500, rankLow: 1080001, rankHigh: 1380000 },
    { rawMarks: 150, percentile: 29.000, rankLow: 1380001, rankHigh: 1700000 },
    { rawMarks: 100, percentile: 16.000, rankLow: 1700001, rankHigh: 2020000 },
    { rawMarks: 50, percentile: 6.000, rankLow: 2020001, rankHigh: 2240000 },
    { rawMarks: 0, percentile: 1.200, rankLow: 2240001, rankHigh: 2390000 },
  ],
  subjectAnchors: {
    Physics: {
      maxMarks: 180,
      anchors: [
        { rawMarks: 180, percentile: 100.0 },
        { rawMarks: 170, percentile: 99.80 },
        { rawMarks: 155, percentile: 99.20 },
        { rawMarks: 140, percentile: 98.10 },
        { rawMarks: 120, percentile: 95.50 },
        { rawMarks: 100, percentile: 91.00 },
        { rawMarks: 80, percentile: 83.50 },
        { rawMarks: 60, percentile: 71.00 },
        { rawMarks: 40, percentile: 52.00 },
        { rawMarks: 25, percentile: 34.00 },
        { rawMarks: 10, percentile: 15.00 },
        { rawMarks: 0, percentile: 1.50 },
      ],
    },
    Chemistry: {
      maxMarks: 180,
      anchors: [
        { rawMarks: 180, percentile: 100.0 },
        { rawMarks: 170, percentile: 99.80 },
        { rawMarks: 155, percentile: 99.10 },
        { rawMarks: 138, percentile: 97.80 },
        { rawMarks: 118, percentile: 94.80 },
        { rawMarks: 98, percentile: 89.80 },
        { rawMarks: 78, percentile: 81.50 },
        { rawMarks: 58, percentile: 68.00 },
        { rawMarks: 38, percentile: 49.00 },
        { rawMarks: 22, percentile: 31.00 },
        { rawMarks: 10, percentile: 14.00 },
        { rawMarks: 0, percentile: 1.50 },
      ],
    },
    Biology: {
      maxMarks: 360,
      anchors: [
        { rawMarks: 360, percentile: 100.0 },
        { rawMarks: 355, percentile: 99.90 },
        { rawMarks: 345, percentile: 99.40 },
        { rawMarks: 330, percentile: 98.30 },
        { rawMarks: 310, percentile: 96.00 },
        { rawMarks: 285, percentile: 92.00 },
        { rawMarks: 255, percentile: 85.50 },
        { rawMarks: 220, percentile: 75.00 },
        { rawMarks: 180, percentile: 60.00 },
        { rawMarks: 140, percentile: 43.00 },
        { rawMarks: 95, percentile: 25.00 },
        { rawMarks: 40, percentile: 9.00 },
        { rawMarks: 0, percentile: 1.20 },
      ],
    },
  },
};
