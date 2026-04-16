import { InteractiveProofExerciseSchema } from '../../schemas/plugins/interactive-proof.schema.js';
import type { InteractiveProofConfig, InteractiveProofAnswer } from '../../schemas/plugins/interactive-proof.schema.js';
import type { ExercisePlugin } from '../../types/plugin.js';
import { InteractiveProofRenderer } from './InteractiveProof.js';
import { gradeInteractiveProof } from './grader.js';

const LOGIC_RULES = [
  { id: 'mp', name: 'Modus Ponens', description: 'From P and P→Q, conclude Q', latex: '\\frac{P \\quad P \\rightarrow Q}{Q}' },
  { id: 'mt', name: 'Modus Tollens', description: 'From ¬Q and P→Q, conclude ¬P', latex: '\\frac{\\neg Q \\quad P \\rightarrow Q}{\\neg P}' },
  { id: 'simp', name: 'Simplification', description: 'From P∧Q, conclude P', latex: '\\frac{P \\wedge Q}{P}' },
  { id: 'conj', name: 'Conjunction', description: 'From P and Q, conclude P∧Q', latex: '\\frac{P \\quad Q}{P \\wedge Q}' },
  { id: 'hs', name: 'Hypothetical Syllogism', description: 'From P→Q and Q→R, conclude P→R', latex: '\\frac{P \\rightarrow Q \\quad Q \\rightarrow R}{P \\rightarrow R}' },
  { id: 'premise', name: 'Premise', description: 'Given as a premise', latex: '\\text{(given)}' },
];

export const InteractiveProofPlugin: ExercisePlugin<InteractiveProofConfig, InteractiveProofAnswer> = {
  type: 'interactive-proof',
  displayName: 'Interactive Proof',
  description: 'Construct step-by-step logical proofs by applying inference rules to premises.',
  schema: InteractiveProofExerciseSchema as never,
  Renderer: InteractiveProofRenderer,
  grader: gradeInteractiveProof,
  samples: [
    {
      id: 'h8i9j0k1-0000-0000-0000-000000000001',
      type: 'interactive-proof',
      title: 'Modus Ponens Proof',
      instructions: 'Complete the proof. Fill in justifications for each step.',
      config: {
        theoremLatex: 'Q',
        premisesLatex: ['P', 'P \\rightarrow Q'],
        availableRules: LOGIC_RULES,
        stepTemplate: [
          { id: 's1', statementLatex: 'P', justificationRuleId: 'premise', dependsOn: [] },
          { id: 's2', statementLatex: 'P \\rightarrow Q', justificationRuleId: 'premise', dependsOn: [] },
          { id: 's3', statementLatex: 'Q', justificationRuleId: undefined, dependsOn: ['s1', 's2'] },
        ],
        validationMode: 'semantic',
      },
      hints: [
        { level: 0, text: 'You have P and P→Q. What inference rule lets you conclude Q from these?' },
        { level: 1, text: 'Modus Ponens: if you know P is true AND P→Q is true, then Q must be true.' },
        { level: 2, text: 'Step 3: Statement = Q, Justification = Modus Ponens (from steps 1 and 2).' },
      ],
      multiAttempt: { maxAttempts: 5, hintSchedule: [0, 1, 2], penaltyPerAttempt: 0.1 },
      metadata: { difficulty: 2, estimatedMinutes: 4, topics: ['logic', 'proofs', 'modus-ponens'], prerequisites: ['propositional-logic'] },
    },
    {
      id: 'h8i9j0k1-0000-0000-0000-000000000002',
      type: 'interactive-proof',
      title: 'Hypothetical Syllogism',
      instructions: 'Prove R using the given premises.',
      config: {
        theoremLatex: 'R',
        premisesLatex: ['P \\rightarrow Q', 'Q \\rightarrow R', 'P'],
        availableRules: LOGIC_RULES,
        stepTemplate: [
          { id: 's1', statementLatex: 'P \\rightarrow Q', justificationRuleId: 'premise', dependsOn: [] },
          { id: 's2', statementLatex: 'Q \\rightarrow R', justificationRuleId: 'premise', dependsOn: [] },
          { id: 's3', statementLatex: 'P \\rightarrow R', justificationRuleId: undefined, dependsOn: ['s1', 's2'] },
          { id: 's4', statementLatex: 'P', justificationRuleId: 'premise', dependsOn: [] },
          { id: 's5', statementLatex: 'R', justificationRuleId: undefined, dependsOn: ['s3', 's4'] },
        ],
        validationMode: 'semantic',
      },
      hints: [
        { level: 0, text: 'You can chain implications together with Hypothetical Syllogism.' },
        { level: 1, text: 'First establish P→R using HS on P→Q and Q→R. Then apply MP to conclude R.' },
        { level: 2, text: 'Steps: (1,2) HS→P→R, (3,4) MP→R.' },
      ],
      multiAttempt: { maxAttempts: 3, hintSchedule: [0, 1, 2], penaltyPerAttempt: 0.1 },
      metadata: { difficulty: 3, estimatedMinutes: 5, topics: ['logic', 'hypothetical-syllogism'], prerequisites: ['modus-ponens'] },
    },
    {
      id: 'h8i9j0k1-0000-0000-0000-000000000003',
      type: 'interactive-proof',
      title: 'Conjunction Introduction',
      instructions: 'Prove P∧Q from the individual premises.',
      config: {
        theoremLatex: 'P \\wedge Q',
        premisesLatex: ['P', 'Q'],
        availableRules: LOGIC_RULES,
        stepTemplate: [
          { id: 's1', statementLatex: 'P', justificationRuleId: 'premise', dependsOn: [] },
          { id: 's2', statementLatex: 'Q', justificationRuleId: 'premise', dependsOn: [] },
          { id: 's3', statementLatex: 'P \\wedge Q', justificationRuleId: undefined, dependsOn: ['s1', 's2'] },
        ],
        validationMode: 'semantic',
      },
      hints: [
        { level: 0, text: 'Which rule lets you combine two separate truths into a conjunction?' },
        { level: 1, text: 'The Conjunction rule says: from P and Q separately, you can conclude P∧Q.' },
        { level: 2, text: 'Apply the Conjunction rule to steps 1 and 2.' },
      ],
      multiAttempt: { maxAttempts: 3, hintSchedule: [0, 1, 2], penaltyPerAttempt: 0.1 },
      metadata: { difficulty: 1, estimatedMinutes: 3, topics: ['logic', 'conjunction'], prerequisites: ['propositional-logic'] },
    },
  ],
};
