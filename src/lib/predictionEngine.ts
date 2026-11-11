import {
  CalibrationAnchor,
  ExamCalibrationConfig,
  JEE_MAIN_CALIBRATION,
  NEET_CALIBRATION,
} from "@/data/predictionCalibration";

export interface RankRange {
  min: number;
  max: number;
  display: string;
}

export interface SubjectPrediction {
  score: number;
  maxMarks: number;
  percentile: number;
}

export interface PredictionResult {
  isApplicable: boolean;
  statusMessage?: string;
  examType: "JEE" | "NEET" | "OTHER";
  modelVersion: string;
  datasetVersion: string;
  difficultyAssumption: number;
  overallPercentile: number;
  overallRankRange: RankRange;
  subjectPercentiles: Record<string, SubjectPrediction>;
  disclaimer: string;
  calculatedAt: string;
}

/**
 * Format positive integer into Indian numbering format (e.g. 1,45,000)
 */
export function formatIndianNumber(val: number): string {
  const rounded = Math.max(1, Math.round(val));
  return rounded.toLocaleString("en-IN");
}

/**
 * Deterministic piecewise monotonic interpolation between calibration anchors.
 *
 * Invariants:
 * 1. Score < 0 strictly returns 0.00 percentile.
 * 2. Guaranteed non-decreasing: M2 >= M1 implies P(M2) >= P(M1).
 * 3. Never produces NaN, Infinity, or negative values.
 * 4. Maximum percentile strictly clamped to 100.00.
 */
export function interpolatePercentile(
  score: number,
  anchors: CalibrationAnchor[]
): number {
  if (score < 0) {
    return 0.0;
  }

  if (!anchors || anchors.length === 0) {
    return 0.0;
  }

  // Ensure anchors are sorted descending by rawMarks
  const sorted = [...anchors].sort((a, b) => b.rawMarks - a.rawMarks);

  const highest = sorted[0];
  const lowest = sorted[sorted.length - 1];

  // Above highest anchor
  if (score >= highest.rawMarks) {
    return Math.min(100.0, parseFloat(highest.percentile.toFixed(2)));
  }

  // Below or at lowest anchor
  if (score <= lowest.rawMarks) {
    return Math.max(0.0, parseFloat(lowest.percentile.toFixed(2)));
  }

  // Find surrounding interval
  for (let i = 0; i < sorted.length - 1; i++) {
    const upper = sorted[i];
    const lower = sorted[i + 1];

    if (score <= upper.rawMarks && score >= lower.rawMarks) {
      const deltaMarks = upper.rawMarks - lower.rawMarks;
      if (deltaMarks <= 0) {
        return parseFloat(upper.percentile.toFixed(2));
      }

      const t = (score - lower.rawMarks) / deltaMarks;
      const interpolated = lower.percentile + t * (upper.percentile - lower.percentile);
      return Math.min(100.0, Math.max(0.0, parseFloat(interpolated.toFixed(2))));
    }
  }

  return 0.0;
}

/**
 * Monotonic rank range interpolation between calibration anchors.
 */
export function interpolateRankRange(
  score: number,
  percentile: number,
  anchors: CalibrationAnchor[],
  populationEstimate: number
): RankRange {
  // Negative score tail
  if (score < 0 || percentile <= 0) {
    const minRank = Math.round(populationEstimate * 0.95);
    const maxRank = populationEstimate;
    return {
      min: minRank,
      max: maxRank,
      display: `${formatIndianNumber(minRank)}–${formatIndianNumber(maxRank)}+`,
    };
  }

  // If anchors contain explicit rank bounds, interpolate directly
  const anchorsWithRanks = anchors.filter(
    (a) => typeof a.rankLow === "number" && typeof a.rankHigh === "number"
  );

  if (anchorsWithRanks.length >= 2) {
    const sorted = [...anchorsWithRanks].sort((a, b) => b.rawMarks - a.rawMarks);
    const highest = sorted[0];
    const lowest = sorted[sorted.length - 1];

    if (score >= highest.rawMarks) {
      const minR = Math.max(1, highest.rankLow!);
      const maxR = Math.max(minR, highest.rankHigh!);
      return { min: minR, max: maxR, display: `${formatIndianNumber(minR)}–${formatIndianNumber(maxR)}` };
    }

    if (score <= lowest.rawMarks) {
      const minR = Math.max(1, lowest.rankLow!);
      const maxR = Math.min(populationEstimate, lowest.rankHigh!);
      return { min: minR, max: maxR, display: `${formatIndianNumber(minR)}–${formatIndianNumber(maxR)}+` };
    }

    for (let i = 0; i < sorted.length - 1; i++) {
      const upper = sorted[i];
      const lower = sorted[i + 1];

      if (score <= upper.rawMarks && score >= lower.rawMarks) {
        const deltaMarks = upper.rawMarks - lower.rawMarks;
        const t = deltaMarks > 0 ? (score - lower.rawMarks) / deltaMarks : 0;

        // Invert t because higher score yields lower (better) rank
        const rankLowInterp = Math.round(lower.rankLow! - t * (lower.rankLow! - upper.rankLow!));
        const rankHighInterp = Math.round(lower.rankHigh! - t * (lower.rankHigh! - upper.rankHigh!));

        const finalLow = Math.max(1, Math.min(rankLowInterp, rankHighInterp));
        const finalHigh = Math.max(finalLow + 10, Math.max(rankLowInterp, rankHighInterp));

        return {
          min: finalLow,
          max: finalHigh,
          display: `${formatIndianNumber(finalLow)}–${formatIndianNumber(finalHigh)}`,
        };
      }
    }
  }

  // Fallback parametric population model
  const baseRank = Math.round((1 - percentile / 100) * populationEstimate);
  const uncertainty = Math.max(25, Math.round(baseRank * 0.08));
  const minRank = Math.max(1, baseRank - uncertainty);
  const maxRank = Math.min(populationEstimate, baseRank + uncertainty);

  return {
    min: minRank,
    max: maxRank,
    display: `${formatIndianNumber(minRank)}–${formatIndianNumber(maxRank)}`,
  };
}

/**
 * Predict Mock Test Performance
 *
 * Consumes authoritative final scoring from test submission pipeline.
 * Deterministic, server-side execution.
 */
export function predictMockTestPerformance(params: {
  examType: string;
  totalScore: number;
  maxMarks: number;
  subjectBreakdown?: Record<
    string,
    {
      score?: number;
      marks?: number;
      maxScore?: number;
      totalQuestions?: number;
    }
  >;
  candidatePopulationOverride?: number;
  difficultyOverride?: number;
}): PredictionResult {
  const { examType, totalScore, maxMarks, subjectBreakdown } = params;

  const normalizedExam = String(examType || "").trim().toUpperCase();

  let config: ExamCalibrationConfig | null = null;
  if (normalizedExam === "JEE" || normalizedExam === "JEE_MAIN" || normalizedExam === "JEE MAIN") {
    config = JEE_MAIN_CALIBRATION;
  } else if (normalizedExam === "NEET" || normalizedExam === "NEET_UG" || normalizedExam === "NEET UG") {
    config = NEET_CALIBRATION;
  }

  // Unsupported exam type (e.g. JEE Advanced, BITSAT, or custom format)
  if (!config) {
    return {
      isApplicable: false,
      statusMessage:
        "Percentile and rank predictions are calibrated specifically for JEE Main and NEET-UG mock test papers. Calibration is currently unavailable for this exam format.",
      examType: "OTHER",
      modelVersion: "N/A",
      datasetVersion: "N/A",
      difficultyAssumption: 3,
      overallPercentile: 0,
      overallRankRange: { min: 0, max: 0, display: "N/A" },
      subjectPercentiles: {},
      disclaimer:
        "These are statistical estimates based on historical examination trends. Actual NTA percentile and rank depend on official exam normalization.",
      calculatedAt: new Date().toISOString(),
    };
  }

  const difficulty = params.difficultyOverride ?? config.baselineDifficulty;
  const population = params.candidatePopulationOverride ?? config.candidatePopulationEstimate;

  // Scale total score to standard model maximum if paper max marks differs (e.g. partial syllabus test)
  let scaledTotalScore = totalScore;
  if (maxMarks > 0 && maxMarks !== config.maxTotalMarks) {
    scaledTotalScore = (totalScore / maxMarks) * config.maxTotalMarks;
  }

  // 1. Overall Percentile (Independently calculated from overall score distribution)
  const overallPercentile = interpolatePercentile(scaledTotalScore, config.overallAnchors);

  // 2. Overall Rank Range (Overall only; never subject-wise rank)
  const overallRankRange = interpolateRankRange(
    scaledTotalScore,
    overallPercentile,
    config.overallAnchors,
    population
  );

  // 3. Subject-wise Estimated Percentiles
  const subjectPercentiles: Record<string, SubjectPrediction> = {};

  if (subjectBreakdown && typeof subjectBreakdown === "object") {
    for (const [rawSubName, stats] of Object.entries(subjectBreakdown)) {
      const subScore = typeof stats.score === "number" ? stats.score : stats.marks ?? 0;
      const subMax = stats.maxScore || (config.examType === "JEE" ? 100 : 180);

      // Match subject to calibration config (Physics, Chemistry, Mathematics / Biology)
      const matchingKey = Object.keys(config.subjectAnchors).find((k) =>
        k.toLowerCase() === rawSubName.trim().toLowerCase()
      );

      if (matchingKey && config.subjectAnchors[matchingKey]) {
        const subConfig = config.subjectAnchors[matchingKey];
        let scaledSubScore = subScore;
        if (subMax > 0 && subMax !== subConfig.maxMarks) {
          scaledSubScore = (subScore / subMax) * subConfig.maxMarks;
        }

        const subPercentile = interpolatePercentile(scaledSubScore, subConfig.anchors);

        subjectPercentiles[matchingKey] = {
          score: subScore,
          maxMarks: subMax,
          percentile: subPercentile,
        };
      }
    }
  }

  return {
    isApplicable: true,
    examType: config.examType,
    modelVersion: config.modelVersion,
    datasetVersion: config.datasetVersion,
    difficultyAssumption: difficulty,
    overallPercentile,
    overallRankRange,
    subjectPercentiles,
    disclaimer: config.disclaimer,
    calculatedAt: new Date().toISOString(),
  };
}
