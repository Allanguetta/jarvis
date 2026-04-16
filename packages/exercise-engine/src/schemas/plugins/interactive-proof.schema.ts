import { z } from 'zod';
import { makeExerciseSchema } from '../base.schema.js';

export const InferenceRuleSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string(),
  /** LaTeX representation of the rule */
  latex: z.string(),
});

export const ProofStepSchema = z.object({
  id: z.string(),
  /** LaTeX for this step's statement */
  statementLatex: z.string(),
  /** Id of the rule applied */
  justificationRuleId: z.string(),
  /** Ids of previous steps this step depends on */
  dependsOn: z.array(z.string()),
});

export const InteractiveProofConfigSchema = z.object({
  /** The theorem to prove, in LaTeX */
  theoremLatex: z.string().min(1),
  /** Starting premises */
  premisesLatex: z.array(z.string()),
  availableRules: z.array(InferenceRuleSchema),
  /** Template steps with blanks for the student to fill */
  stepTemplate: z.array(
    z.object({
      id: z.string(),
      statementLatex: z.string().optional(), // null = student must provide
      justificationRuleId: z.string().optional(), // null = student must provide
      dependsOn: z.array(z.string()),
    }),
  ),
  validationMode: z.enum(['formal', 'semantic']).default('semantic'),
});

export const InteractiveProofExerciseSchema = makeExerciseSchema(
  'interactive-proof',
  InteractiveProofConfigSchema,
);

export type InteractiveProofConfig = z.infer<typeof InteractiveProofConfigSchema>;
export type InteractiveProofAnswer = { steps: z.infer<typeof ProofStepSchema>[] };
