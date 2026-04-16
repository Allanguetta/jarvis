import type { GraderOutput } from '../../types/plugin.js';
import type { DataAnalysisConfig, DataAnalysisAnswer } from '../../schemas/plugins/data-analysis.schema.js';

export function gradeDataAnalysis(
  config: DataAnalysisConfig,
  answer: DataAnalysisAnswer,
): GraderOutput {
  const breakdown = config.questions.map((q) => {
    const studentAnswer = (answer.questionAnswers[q.id] ?? '').toLowerCase();
    if (!studentAnswer.trim()) {
      return { id: q.id, label: q.question.slice(0, 60), correct: false, points: 0 };
    }

    // Check if required keywords are present
    const keywords = q.requiredKeywords ?? [];
    const keywordsFound = keywords.length === 0
      ? true
      : keywords.some((kw) => studentAnswer.includes(kw.toLowerCase()));

    // Check answer length (must be substantive)
    const hasSubstance = studentAnswer.split(/\s+/).length >= 5;

    const correct = keywordsFound && hasSubstance;
    return {
      id: q.id,
      label: q.question.slice(0, 60),
      correct,
      points: correct ? 1 / config.questions.length : 0,
    };
  });

  const correctCount = breakdown.filter((b) => b.correct).length;
  const rawScore = correctCount / config.questions.length;

  // Bonus for creating charts
  const chartBonus = Math.min(0.1, answer.charts.length * 0.05);
  const finalRaw = Math.min(1, rawScore + chartBonus);

  return {
    rawScore: finalRaw,
    feedback:
      finalRaw >= 0.8
        ? 'Excellent analysis! Your insights are well-supported by the data.'
        : finalRaw > 0
          ? `Good start. ${correctCount}/${config.questions.length} questions answered correctly.`
          : 'Your answers need more detail. Look for patterns in the data.',
    breakdown,
  };
}
