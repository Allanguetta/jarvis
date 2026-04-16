// Core engine
export { ExerciseRunner } from './core/ExerciseRunner.js';
export { ExerciseRenderer } from './core/ExerciseRenderer.js';
export { HintSystem } from './core/HintSystem.js';
export { gradeAttempt, gradeRubric } from './core/ScoringEngine.js';

// Registry
export { registerPlugin, resolvePlugin, listRegisteredTypes, isRegistered } from './registry/plugin-registry.js';
export { registerDefaults } from './registry/register-defaults.js';

// Plugins (individual)
export { MultipleChoicePlugin } from './plugins/multiple-choice/index.js';
export { DragAndDropPlugin } from './plugins/drag-and-drop/index.js';
export { FillInBlankPlugin } from './plugins/fill-in-blank/index.js';
export { CodeChallengePlugin } from './plugins/code-challenge/index.js';
export { MathInputPlugin } from './plugins/math-input/index.js';
export { DiagramBuilderPlugin } from './plugins/diagram-builder/index.js';
export { PeerReviewPlugin } from './plugins/peer-review/index.js';
export { InteractiveProofPlugin } from './plugins/interactive-proof/index.js';
export { DataAnalysisPlugin } from './plugins/data-analysis/index.js';
export { SimulationPlugin } from './plugins/simulation/index.js';

// Analytics
export { AnalyticsTracker, NoopAdapter } from './analytics/tracker.js';

// Schemas
export { makeExerciseSchema } from './schemas/base.schema.js';
export { MultipleChoiceExerciseSchema } from './schemas/plugins/multiple-choice.schema.js';
export { DragAndDropExerciseSchema } from './schemas/plugins/drag-and-drop.schema.js';
export { FillInBlankExerciseSchema } from './schemas/plugins/fill-in-blank.schema.js';
export { CodeChallengeExerciseSchema } from './schemas/plugins/code-challenge.schema.js';
export { MathInputExerciseSchema } from './schemas/plugins/math-input.schema.js';
export { DiagramBuilderExerciseSchema } from './schemas/plugins/diagram-builder.schema.js';
export { PeerReviewExerciseSchema } from './schemas/plugins/peer-review.schema.js';
export { InteractiveProofExerciseSchema } from './schemas/plugins/interactive-proof.schema.js';
export { DataAnalysisExerciseSchema } from './schemas/plugins/data-analysis.schema.js';
export { SimulationExerciseSchema } from './schemas/plugins/simulation.schema.js';

// Types
export type { ExerciseDefinition, ExerciseAttempt, ExerciseResult, RunnerState, HintContent, ExerciseType, Difficulty } from './types/exercise.js';
export type { ExercisePlugin, GraderOutput, RendererProps } from './types/plugin.js';
export type { ScoringConfig, ScoreBreakdown } from './types/scoring.js';
export type { AnalyticsEvent, ExerciseMetrics } from './types/analytics.js';
