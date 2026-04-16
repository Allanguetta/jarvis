import pg from 'pg';
import { generateResponse } from './claude.js';

export interface TeachBackEvaluation {
  accuracy: number;      // 0-100
  completeness: number;  // 0-100
  clarity: number;       // 0-100
  overallScore: number;  // 0-100
  feedback: string;
  misconceptions: string[];
}

/**
 * Evaluate a student's "teach back" explanation of a concept.
 * Compares their explanation against the lesson ground truth.
 */
export async function evaluateTeachBack(
  lessonTitle: string,
  lessonContent: string,
  keyPoints: string[],
  studentExplanation: string,
): Promise<TeachBackEvaluation> {
  const prompt = `You are evaluating a student's explanation of the concept "${lessonTitle}".

## Ground Truth (what the lesson teaches):
${lessonContent.slice(0, 4000)}

${keyPoints.length > 0 ? `## Key Points the student should cover:\n${keyPoints.map((p, i) => `${i + 1}. ${p}`).join('\n')}` : ''}

## Student's Explanation:
"${studentExplanation}"

## Your Task:
Evaluate the student's explanation on three dimensions. Be encouraging but honest.

Respond with ONLY valid JSON in this exact format:
{
  "accuracy": <0-100, how factually correct is the explanation>,
  "completeness": <0-100, how much of the key content is covered>,
  "clarity": <0-100, how clear and well-organized is the explanation>,
  "overallScore": <0-100, weighted average: 40% accuracy + 35% completeness + 25% clarity>,
  "feedback": "<2-3 sentences of constructive feedback. Start with what they got right, then suggest improvements>",
  "misconceptions": [<list of specific factual errors or misunderstandings, empty array if none>]
}`;

  const raw = await generateResponse({
    systemPrompt: 'You are an expert educational evaluator. Respond only with valid JSON. Be encouraging but accurate in your assessment.',
    messages: [{ role: 'user', content: prompt }],
    maxTokens: 512,
  });

  // Extract JSON from response
  const match = raw.match(/\{[\s\S]*\}/);
  if (!match) {
    return {
      accuracy: 50,
      completeness: 50,
      clarity: 50,
      overallScore: 50,
      feedback: 'Good effort! Keep practicing explaining concepts in your own words.',
      misconceptions: [],
    };
  }

  const parsed = JSON.parse(match[0]);
  return {
    accuracy: Math.min(100, Math.max(0, parsed.accuracy || 50)),
    completeness: Math.min(100, Math.max(0, parsed.completeness || 50)),
    clarity: Math.min(100, Math.max(0, parsed.clarity || 50)),
    overallScore: Math.min(100, Math.max(0, parsed.overallScore || 50)),
    feedback: parsed.feedback || 'Good effort!',
    misconceptions: Array.isArray(parsed.misconceptions) ? parsed.misconceptions : [],
  };
}
