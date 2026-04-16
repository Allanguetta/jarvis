// SM-2 quality ratings: 0-5
// 0: complete blackout, 1: wrong but familiar, 2: wrong, 3: correct with difficulty, 4: correct, 5: perfect

export interface SM2Result {
  easeFactor: number;
  intervalDays: number;
  repetitions: number;
  nextReviewDate: Date;
}

export function calculateNextReview(
  quality: number, // 0-5
  currentEase: number,
  currentInterval: number,
  currentRepetitions: number,
): SM2Result {
  // Clamp quality to 0-5
  const q = Math.max(0, Math.min(5, quality));

  let easeFactor = currentEase + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02));
  easeFactor = Math.max(1.3, easeFactor);

  let repetitions: number;
  let intervalDays: number;

  if (q < 3) {
    // Failed — reset
    repetitions = 0;
    intervalDays = 1;
  } else {
    repetitions = currentRepetitions + 1;
    if (repetitions === 1) {
      intervalDays = 1;
    } else if (repetitions === 2) {
      intervalDays = 6;
    } else {
      intervalDays = Math.round(currentInterval * easeFactor);
    }
  }

  const nextReviewDate = new Date();
  nextReviewDate.setDate(nextReviewDate.getDate() + intervalDays);

  return { easeFactor, intervalDays, repetitions, nextReviewDate };
}
