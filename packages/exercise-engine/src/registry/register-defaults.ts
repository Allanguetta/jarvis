/**
 * Registers all 10 built-in exercise plugins.
 * Call this once at app startup (e.g. in layout.tsx or _app.tsx).
 *
 * To use only specific plugins, import and call registerPlugin() directly
 * instead of this function — tree-shaking will remove unused plugins.
 */
import { registerPlugin } from './plugin-registry.js';
import { MultipleChoicePlugin } from '../plugins/multiple-choice/index.js';
import { DragAndDropPlugin } from '../plugins/drag-and-drop/index.js';
import { FillInBlankPlugin } from '../plugins/fill-in-blank/index.js';
import { CodeChallengePlugin } from '../plugins/code-challenge/index.js';
import { MathInputPlugin } from '../plugins/math-input/index.js';
import { DiagramBuilderPlugin } from '../plugins/diagram-builder/index.js';
import { PeerReviewPlugin } from '../plugins/peer-review/index.js';
import { InteractiveProofPlugin } from '../plugins/interactive-proof/index.js';
import { DataAnalysisPlugin } from '../plugins/data-analysis/index.js';
import { SimulationPlugin } from '../plugins/simulation/index.js';

let registered = false;

export function registerDefaults(): void {
  if (registered) return;
  registered = true;

  registerPlugin(MultipleChoicePlugin);
  registerPlugin(DragAndDropPlugin);
  registerPlugin(FillInBlankPlugin);
  registerPlugin(CodeChallengePlugin);
  registerPlugin(MathInputPlugin);
  registerPlugin(DiagramBuilderPlugin);
  registerPlugin(PeerReviewPlugin);
  registerPlugin(InteractiveProofPlugin);
  registerPlugin(DataAnalysisPlugin);
  registerPlugin(SimulationPlugin);
}
