import { describe, it, expect } from 'vitest';
import { MultipleChoicePlugin } from '../../plugins/multiple-choice/index.js';
import { DragAndDropPlugin } from '../../plugins/drag-and-drop/index.js';
import { FillInBlankPlugin } from '../../plugins/fill-in-blank/index.js';
import { CodeChallengePlugin } from '../../plugins/code-challenge/index.js';
import { MathInputPlugin } from '../../plugins/math-input/index.js';
import { DiagramBuilderPlugin } from '../../plugins/diagram-builder/index.js';
import { PeerReviewPlugin } from '../../plugins/peer-review/index.js';
import { InteractiveProofPlugin } from '../../plugins/interactive-proof/index.js';
import { DataAnalysisPlugin } from '../../plugins/data-analysis/index.js';
import { SimulationPlugin } from '../../plugins/simulation/index.js';

const ALL_PLUGINS = [
  MultipleChoicePlugin,
  DragAndDropPlugin,
  FillInBlankPlugin,
  CodeChallengePlugin,
  MathInputPlugin,
  DiagramBuilderPlugin,
  PeerReviewPlugin,
  InteractiveProofPlugin,
  DataAnalysisPlugin,
  SimulationPlugin,
];

describe('Exercise Schemas — fixture validation', () => {
  for (const plugin of ALL_PLUGINS) {
    describe(`${plugin.displayName} (${plugin.type})`, () => {
      it('has exactly 3 sample exercises', () => {
        expect(plugin.samples).toHaveLength(3);
      });

      it('all samples pass schema validation', () => {
        for (const sample of plugin.samples) {
          const result = plugin.schema.safeParse(sample);
          if (!result.success) {
            console.error(`Schema validation failed for ${plugin.type}:`, result.error.format());
          }
          expect(result.success).toBe(true);
        }
      });

      it('all sample IDs are unique within the plugin', () => {
        const ids = plugin.samples.map((s) => s.id);
        const unique = new Set(ids);
        expect(unique.size).toBe(ids.length);
      });

      it('all samples have at least one hint', () => {
        for (const sample of plugin.samples) {
          expect(sample.hints.length).toBeGreaterThan(0);
        }
      });
    });
  }
});
