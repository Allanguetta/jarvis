import type { GraderOutput } from '../../types/plugin.js';
import type { DragAndDropConfig, DragAndDropAnswer } from '../../schemas/plugins/drag-and-drop.schema.js';

export function gradeDragAndDrop(
  config: DragAndDropConfig,
  answer: DragAndDropAnswer,
): GraderOutput {
  const { correctMapping, zones } = config;
  const { userMapping } = answer;

  const breakdown = zones.map((zone) => {
    const expected = new Set(correctMapping[zone.id] ?? []);
    const actual = new Set(userMapping[zone.id] ?? []);

    // Check if sets are equal
    const correct =
      expected.size === actual.size &&
      [...expected].every((id) => actual.has(id));

    return {
      id: zone.id,
      label: zone.label,
      correct,
      points: correct ? 1 / zones.length : 0,
    };
  });

  const correctZones = breakdown.filter((b) => b.correct).length;
  const rawScore = correctZones / zones.length;

  return {
    rawScore,
    feedback:
      rawScore === 1
        ? 'Perfect! All items placed correctly.'
        : rawScore > 0
          ? `${correctZones}/${zones.length} zones correct. Keep trying!`
          : 'Not quite. Check your placements and try again.',
    breakdown,
  };
}
