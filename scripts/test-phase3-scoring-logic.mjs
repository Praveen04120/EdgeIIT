function evaluateExamSubmission({
  questions,
  responses,
  defaultPositiveMarks = 4.0,
  defaultNegativeMarks = 1.0,
}) {
  let totalScore = 0;
  let correctCount = 0;
  let incorrectCount = 0;
  let unansweredCount = 0;

  const subjectStats = {};

  questions.forEach((q) => {
    const sub = q.subject || "General";
    if (!subjectStats[sub]) {
      subjectStats[sub] = {
        totalQuestions: 0,
        attempted: 0,
        correct: 0,
        incorrect: 0,
        unanswered: 0,
        marks: 0,
      };
    }
    subjectStats[sub].totalQuestions += 1;

    const resp = responses[q.id];
    const posMarks = q.positiveMarks ?? defaultPositiveMarks;
    const negMarks = q.negativeMarks ?? defaultNegativeMarks;

    let isAnswered = false;
    let isCorrect = false;

    if (q.questionType === "MCQ_SINGLE") {
      const selectedOptionId = resp?.selectedOptionId;
      const selectedOptionLetter = resp?.selectedOptionLetter;

      if (selectedOptionId || selectedOptionLetter) {
        isAnswered = true;
        const correctOpt = q.options.find((o) => o.isCorrect);
        if (
          (selectedOptionId && correctOpt && correctOpt.id === selectedOptionId) ||
          (selectedOptionLetter && correctOpt && correctOpt.letter === selectedOptionLetter)
        ) {
          isCorrect = true;
        }
      }
    } else if (q.questionType === "NUMERICAL") {
      const numVal = resp?.numericalValue;
      if (numVal !== undefined && numVal !== null && String(numVal).trim() !== "") {
        isAnswered = true;
        const studentVal = parseFloat(String(numVal));
        const correctVal = parseFloat(String(q.correctNumericalValue));
        const tol = parseFloat(String(q.numericalTolerance || 0));

        if (!isNaN(studentVal) && !isNaN(correctVal)) {
          if (Math.abs(studentVal - correctVal) <= tol) {
            isCorrect = true;
          }
        }
      }
    }

    if (!isAnswered) {
      unansweredCount += 1;
      subjectStats[sub].unanswered += 1;
    } else if (isCorrect) {
      correctCount += 1;
      totalScore += posMarks;
      subjectStats[sub].attempted += 1;
      subjectStats[sub].correct += 1;
      subjectStats[sub].marks += posMarks;
    } else {
      incorrectCount += 1;
      totalScore -= negMarks;
      subjectStats[sub].attempted += 1;
      subjectStats[sub].incorrect += 1;
      subjectStats[sub].marks -= negMarks;
    }
  });

  const maxMarks = questions.reduce((sum, q) => sum + (q.positiveMarks ?? defaultPositiveMarks), 0);
  const percentage = maxMarks > 0 ? parseFloat(((totalScore / maxMarks) * 100).toFixed(2)) : 0;

  return {
    totalScore,
    maxMarks,
    percentage,
    correctCount,
    incorrectCount,
    unansweredCount,
    totalQuestions: questions.length,
    subjectStats,
  };
}

// Run test case:
// 10 Questions:
// 6 correct (+4 each = +24)
// 2 incorrect (-1 each = -2)
// 2 unanswered (0 each = 0)
// Expected score = 22 / 40 (55%)
const mockQuestions = [
  // Physics (4 questions)
  { id: "q1", subject: "Physics", questionType: "MCQ_SINGLE", positiveMarks: 4, negativeMarks: 1, options: [{ id: "o1", letter: "A", isCorrect: true }, { id: "o2", letter: "B", isCorrect: false }] },
  { id: "q2", subject: "Physics", questionType: "MCQ_SINGLE", positiveMarks: 4, negativeMarks: 1, options: [{ id: "o3", letter: "A", isCorrect: false }, { id: "o4", letter: "B", isCorrect: true }] },
  { id: "q3", subject: "Physics", questionType: "NUMERICAL", positiveMarks: 4, negativeMarks: 1, correctNumericalValue: 9.8, numericalTolerance: 0.1 },
  { id: "q4", subject: "Physics", questionType: "MCQ_SINGLE", positiveMarks: 4, negativeMarks: 1, options: [{ id: "o5", letter: "A", isCorrect: true }] },
  // Chemistry (3 questions)
  { id: "q5", subject: "Chemistry", questionType: "MCQ_SINGLE", positiveMarks: 4, negativeMarks: 1, options: [{ id: "o6", letter: "C", isCorrect: true }] },
  { id: "q6", subject: "Chemistry", questionType: "MCQ_SINGLE", positiveMarks: 4, negativeMarks: 1, options: [{ id: "o7", letter: "D", isCorrect: true }] },
  { id: "q7", subject: "Chemistry", questionType: "NUMERICAL", positiveMarks: 4, negativeMarks: 1, correctNumericalValue: 14, numericalTolerance: 0 },
  // Mathematics (3 questions)
  { id: "q8", subject: "Mathematics", questionType: "MCQ_SINGLE", positiveMarks: 4, negativeMarks: 1, options: [{ id: "o8", letter: "B", isCorrect: true }] },
  { id: "q9", subject: "Mathematics", questionType: "MCQ_SINGLE", positiveMarks: 4, negativeMarks: 1, options: [{ id: "o9", letter: "A", isCorrect: true }] },
  { id: "q10", subject: "Mathematics", questionType: "NUMERICAL", positiveMarks: 4, negativeMarks: 1, correctNumericalValue: 3.1416, numericalTolerance: 0.001 },
];

const mockResponses = {
  // Physics:
  q1: { selectedOptionId: "o1", selectedOptionLetter: "A" }, // Correct (+4)
  q2: { selectedOptionId: "o3", selectedOptionLetter: "A" }, // Incorrect (-1)
  q3: { numericalValue: "9.85" }, // Correct within 0.1 tolerance (+4)
  // q4 unanswered (0)
  // Chemistry:
  q5: { selectedOptionId: "o6", selectedOptionLetter: "C" }, // Correct (+4)
  q6: { selectedOptionId: "o6", selectedOptionLetter: "C" }, // Incorrect (-1)
  q7: { numericalValue: "14" }, // Correct (+4)
  // Mathematics:
  q8: { selectedOptionId: "o8", selectedOptionLetter: "B" }, // Correct (+4)
  // q9 unanswered (0)
  q10: { numericalValue: "3.1419" }, // Correct within 0.001 tolerance (+4)
};

console.log("=== TESTING NTA JEE/NEET SCORING ALGORITHM ===");
const result = evaluateExamSubmission({
  questions: mockQuestions,
  responses: mockResponses,
});

console.log("Result:", result);

// 6 Correct: q1(+4), q3(+4), q5(+4), q7(+4), q8(+4), q10(+4) = +24
// 2 Incorrect: q2(-1), q6(-1) = -2
// 2 Unanswered: q4(0), q9(0) = 0
// Net: 22 / 40 = 55.0%

if (
  result.correctCount === 6 &&
  result.incorrectCount === 2 &&
  result.unansweredCount === 2 &&
  result.totalScore === 22 &&
  result.maxMarks === 40 &&
  result.percentage === 55
) {
  console.log("✅ SCORING & NEGATIVE MARKING VERIFIED ACCURATELY!");
} else {
  console.error("❌ Scoring evaluation failed expected criteria!");
  process.exit(1);
}
