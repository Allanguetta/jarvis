import type { GraderOutput } from '../../types/plugin.js';
import type { PeerReviewConfig, PeerReviewAnswer } from '../../schemas/plugins/peer-review.schema.js';

export function gradePeerReview(
  config: PeerReviewConfig,
  answer: PeerReviewAnswer,
): GraderOutput {
  const wordCount = answer.writtenFeedback.trim().split(/\s+/).filter(Boolean).length;
  const meetsWordCount = wordCount >= config.minFeedbackWords;

  const breakdown = config.rubric.map((criterion) => {
    const score = answer.rubricScores[criterion.id] ?? 0;
    const calibrated = config.calibrationScores?.[criterion.id];
    let correct: boolean;

    if (calibrated !== undefined) {
      // Within ±1 point of the calibration score
      correct = Math.abs(score - calibrated) <= 1;
    } else {
      // Just check they scored it
      correct = score > 0;
    }

    return {
      id: criterion.id,
      label: criterion.label,
      correct,
      points: correct ? criterion.maxPoints / config.rubric.reduce((s, c) => s + c.maxPoints, 0) : 0,
    };
  });

  const rubricScore = breakdown.reduce((s, b) => s + b.points, 0);

  // Word count contributes 20% of score
  const rawScore = rubricScore * 0.8 + (meetsWordCount ? 0.2 : 0);

  const issues: string[] = [];
  if (!meetsWordCount) {
    issues.push(`Feedback must be at least ${config.minFeedbackWords} words (you wrote ${wordCount}).`);
  }
  if (config.requireExamples && !answer.writtenFeedback.match(/e\.g\.|example|for instance|such as/i)) {
    issues.push('Your feedback should include specific examples.');
  }

  return {
    rawScore,
    feedback:
      rawScore >= 0.8
        ? 'Great review! Your feedback is thorough and well-calibrated.'
        : issues.length > 0
          ? issues.join(' ')
          : 'Your rubric scores need adjustment. Review the calibration criteria.',
    breakdown,
  };
}
