import type { GraderOutput } from '../../types/plugin.js';
import type { SimulationConfig, SimulationAnswer } from '../../schemas/plugins/simulation.schema.js';

export function gradeSimulation(
  config: SimulationConfig,
  answer: SimulationAnswer,
): GraderOutput {
  const reflectionBreakdown = config.reflectionQuestions.map((q) => {
    const studentAnswer = (answer.reflectionAnswers[q.id] ?? '').toLowerCase();
    const hasContent = studentAnswer.trim().split(/\s+/).length >= 5;
    // Simple keyword match against expected answer
    const expectedWords = q.expectedAnswer.toLowerCase().split(/\s+/);
    const matchCount = expectedWords.filter((w) => w.length > 3 && studentAnswer.includes(w)).length;
    const correct = hasContent && matchCount >= Math.ceil(expectedWords.length * 0.3);

    return {
      id: q.id,
      label: q.question.slice(0, 60),
      correct,
      points: correct ? 0.7 / config.reflectionQuestions.length : 0,
    };
  });

  // Bonus: ran at least 1 step
  const ranSimulation = answer.stepsRun > 0;
  const simulationPoints = ranSimulation ? 0.3 : 0;

  const rawScore =
    reflectionBreakdown.reduce((s, b) => s + b.points, 0) + simulationPoints;

  return {
    rawScore: Math.min(1, rawScore),
    feedback:
      rawScore >= 0.8
        ? 'Excellent! Your simulation and analysis are on point.'
        : ranSimulation
          ? 'You ran the simulation but your reflection could be more thorough.'
          : 'Run the simulation first, then answer the reflection questions.',
    breakdown: reflectionBreakdown,
  };
}
