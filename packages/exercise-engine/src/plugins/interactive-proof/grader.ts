import type { GraderOutput } from '../../types/plugin.js';
import type { InteractiveProofConfig, InteractiveProofAnswer } from '../../schemas/plugins/interactive-proof.schema.js';

export function gradeInteractiveProof(
  config: InteractiveProofConfig,
  answer: InteractiveProofAnswer,
): GraderOutput {
  const { steps } = answer;
  const { stepTemplate, availableRules } = config;
  const ruleIds = new Set(availableRules.map((r) => r.id));

  if (steps.length === 0) {
    return { rawScore: 0, feedback: 'No proof steps provided.' };
  }

  const breakdown = stepTemplate.map((template, i) => {
    const studentStep = steps[i];
    if (!studentStep) {
      return { id: template.id, label: `Step ${i + 1}`, correct: false, points: 0 };
    }

    // Check justification is valid
    const validRule = ruleIds.has(studentStep.justificationRuleId);

    // For semantic mode, accept any valid rule application
    // For formal mode, check against template
    let correct = validRule;
    if (config.validationMode === 'formal' && template.justificationRuleId) {
      correct = studentStep.justificationRuleId === template.justificationRuleId;
    }
    if (template.statementLatex && studentStep.statementLatex) {
      // Simple normalization check
      const normalize = (s: string) => s.replace(/\s+/g, '').toLowerCase();
      const stmtMatch = normalize(studentStep.statementLatex) === normalize(template.statementLatex);
      correct = correct && stmtMatch;
    }

    return {
      id: template.id,
      label: `Step ${i + 1}`,
      correct,
      points: correct ? 1 / stepTemplate.length : 0,
    };
  });

  const correctSteps = breakdown.filter((b) => b.correct).length;
  const rawScore = correctSteps / stepTemplate.length;

  return {
    rawScore,
    feedback:
      rawScore === 1
        ? 'Proof complete! All steps are valid.'
        : `${correctSteps}/${stepTemplate.length} steps correct. Check your justifications.`,
    breakdown,
  };
}
