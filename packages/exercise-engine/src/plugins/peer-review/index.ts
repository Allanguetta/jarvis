import { PeerReviewExerciseSchema } from '../../schemas/plugins/peer-review.schema.js';
import type { PeerReviewConfig, PeerReviewAnswer } from '../../schemas/plugins/peer-review.schema.js';
import type { ExercisePlugin } from '../../types/plugin.js';
import { PeerReviewRenderer } from './PeerReview.js';
import { gradePeerReview } from './grader.js';

export const PeerReviewPlugin: ExercisePlugin<PeerReviewConfig, PeerReviewAnswer> = {
  type: 'peer-review',
  displayName: 'Peer Review',
  description: 'Evaluate a submitted work using a rubric, then provide written constructive feedback.',
  schema: PeerReviewExerciseSchema as never,
  Renderer: PeerReviewRenderer,
  grader: gradePeerReview,
  samples: [
    {
      id: 'g7h8i9j0-0000-0000-0000-000000000001',
      type: 'peer-review',
      title: 'Essay: Argument Structure Review',
      instructions: 'Review the following essay paragraph using the rubric. Provide a score for each criterion and written feedback.',
      config: {
        submissionContent: `Social media has fundamentally changed how we communicate. Platforms like Twitter and Instagram allow instant sharing of ideas worldwide. However, these platforms also spread misinformation rapidly. Studies show that false news spreads 6x faster than true news on Twitter. Therefore, social media companies should be required to fact-check content before publication.`,
        submissionType: 'essay',
        rubric: [
          { id: 'claim', label: 'Clear Claim', description: 'Does the paragraph state a clear, arguable position?', maxPoints: 3 },
          { id: 'evidence', label: 'Evidence Quality', description: 'Is the evidence specific, credible, and relevant?', maxPoints: 3 },
          { id: 'reasoning', label: 'Reasoning', description: 'Does the author explain how the evidence supports the claim?', maxPoints: 3 },
          { id: 'clarity', label: 'Clarity', description: 'Is the writing clear and well-organized?', maxPoints: 1 },
        ],
        minFeedbackWords: 40,
        requireExamples: false,
        calibrationScores: { claim: 3, evidence: 2, reasoning: 1, clarity: 1 },
      },
      hints: [
        { level: 0, text: 'Read through the full paragraph before scoring any criterion.' },
        { level: 1, text: 'The claim is clear (3/3), but the reasoning gap is weak — the author doesn\'t explain WHY fact-checking follows from the evidence.' },
        { level: 2, text: 'Scoring guide: Claim 3/3 (clear), Evidence 2/3 (one study cited, no source), Reasoning 1/3 (logical leap), Clarity 1/1.' },
      ],
      multiAttempt: { maxAttempts: 2, hintSchedule: [0, 1], penaltyPerAttempt: 0.15 },
      metadata: { difficulty: 3, estimatedMinutes: 8, topics: ['writing', 'argumentation', 'peer-review'], prerequisites: [] },
    },
    {
      id: 'g7h8i9j0-0000-0000-0000-000000000002',
      type: 'peer-review',
      title: 'Code Review: Readability',
      instructions: 'Review this JavaScript function for code quality.',
      config: {
        submissionContent: `function x(a,b,c){
  let r=[];
  for(let i=0;i<a.length;i++){
    if(a[i]>b&&a[i]<c){
      r.push(a[i]);
    }
  }
  return r;
}`,
        submissionType: 'code',
        rubric: [
          { id: 'naming', label: 'Variable Naming', description: 'Are variables and functions named descriptively?', maxPoints: 3 },
          { id: 'readability', label: 'Code Readability', description: 'Is the code easy to understand at a glance?', maxPoints: 3 },
          { id: 'modern', label: 'Modern Patterns', description: 'Does it use modern JS features appropriately?', maxPoints: 2 },
          { id: 'correctness', label: 'Functional Correctness', description: 'Does the code appear logically correct?', maxPoints: 2 },
        ],
        minFeedbackWords: 30,
        requireExamples: true,
        calibrationScores: { naming: 0, readability: 1, modern: 0, correctness: 2 },
      },
      hints: [
        { level: 0, text: 'Focus on what the single-letter variable names communicate to a reader.' },
        { level: 1, text: 'The logic (filter array by range) is correct but every variable name needs improvement.' },
        { level: 2, text: 'This could be rewritten as: filterByRange(arr, min, max) using arr.filter(n => n > min && n < max).' },
      ],
      multiAttempt: { maxAttempts: 2, hintSchedule: [0, 1], penaltyPerAttempt: 0.15 },
      metadata: { difficulty: 2, estimatedMinutes: 6, topics: ['code-review', 'javascript', 'clean-code'], prerequisites: [] },
    },
    {
      id: 'g7h8i9j0-0000-0000-0000-000000000003',
      type: 'peer-review',
      title: 'Research Methodology Review',
      instructions: 'Evaluate this research methodology section from a student paper.',
      config: {
        submissionContent: `For this study, we surveyed 50 students from our university about their study habits. We asked them 10 questions about how many hours they study per day, what methods they use, and their GPA. We collected the data over two weeks in November. The surveys were anonymous to encourage honest responses. We then calculated the average responses for each question.`,
        submissionType: 'text',
        rubric: [
          { id: 'sample', label: 'Sample Size & Selection', description: 'Is the sample adequate and representative?', maxPoints: 3 },
          { id: 'validity', label: 'Measurement Validity', description: 'Do the measures capture what they claim to measure?', maxPoints: 3 },
          { id: 'bias', label: 'Bias Consideration', description: 'Are potential sources of bias acknowledged?', maxPoints: 2 },
          { id: 'analysis', label: 'Analysis Approach', description: 'Is the described analysis appropriate?', maxPoints: 2 },
        ],
        minFeedbackWords: 50,
        requireExamples: true,
        calibrationScores: { sample: 1, validity: 2, bias: 1, analysis: 1 },
      },
      hints: [
        { level: 0, text: 'Consider whether 50 students from one university is a representative sample.' },
        { level: 1, text: 'The convenience sample (own university) introduces selection bias not mentioned in the text.' },
        { level: 2, text: 'Issues: Small/non-representative sample (1pt), self-report bias unaddressed (1pt), "average responses" is vague for Likert-scale data (1pt).' },
      ],
      multiAttempt: { maxAttempts: 2, hintSchedule: [0, 1], penaltyPerAttempt: 0.1 },
      metadata: { difficulty: 4, estimatedMinutes: 10, topics: ['research-methods', 'critical-thinking'], prerequisites: [] },
    },
  ],
};
