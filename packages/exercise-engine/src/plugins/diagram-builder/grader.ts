import type { GraderOutput } from '../../types/plugin.js';
import type { DiagramBuilderConfig, DiagramBuilderAnswer } from '../../schemas/plugins/diagram-builder.schema.js';

export function gradeDiagramBuilder(
  config: DiagramBuilderConfig,
  answer: DiagramBuilderAnswer,
): GraderOutput {
  const { requiredConnections } = config;
  const { nodes, edges } = answer;

  if (requiredConnections.length === 0) {
    return { rawScore: 0, feedback: 'No required connections defined.' };
  }

  const breakdown = requiredConnections.map((req) => {
    // Check if an edge exists connecting source -> target (label optional)
    const found = edges.some((edge) => {
      const sourceMatch =
        edge.source === req.source ||
        nodes.some((n) => n.id === edge.source && n.label === req.source);
      const targetMatch =
        edge.target === req.target ||
        nodes.some((n) => n.id === edge.target && n.label === req.target);
      const labelMatch = !req.label || !edge.label || edge.label === req.label;
      return sourceMatch && targetMatch && labelMatch;
    });

    return {
      id: `${req.source}->${req.target}`,
      label: `${req.source} → ${req.target}${req.label ? ` (${req.label})` : ''}`,
      correct: found,
      points: found ? 1 / requiredConnections.length : 0,
    };
  });

  const correctCount = breakdown.filter((b) => b.correct).length;
  const rawScore = correctCount / requiredConnections.length;

  return {
    rawScore,
    feedback:
      rawScore === 1
        ? 'Diagram complete! All required connections present.'
        : `${correctCount}/${requiredConnections.length} required connections found.`,
    breakdown,
  };
}
