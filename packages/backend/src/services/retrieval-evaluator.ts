import pg from 'pg';
import Anthropic from '@anthropic-ai/sdk';
import { CLAUDE_MODEL, STUDY_BUDDY_SYSTEM_PROMPT, XP_REWARDS } from '@jarvis/shared';
import type { RetrievalEvaluation } from '@jarvis/shared';
import { env } from '../config/env.js';
import { calculateNextReview } from './spaced-repetition.js';
import { awardXP } from './gamification.js';

const client = new Anthropic({ apiKey: env.ANTHROPIC_API_KEY });

export async function evaluateRetrievalResponses(
  pool: pg.Pool,
  sessionId: string,
  responses: Array<{ promptId: string; text: string }>,
  userId: string,
): Promise<{ evaluations: RetrievalEvaluation[]; totalCoverage: number; xpEarned: number }> {
  // Load session
  const sessionResult = await pool.query(
    'SELECT * FROM retrieval_sessions WHERE id = $1 AND user_id = $2',
    [sessionId, userId]
  );
  if (sessionResult.rows.length === 0) throw new Error('Session not found');
  const session = sessionResult.rows[0];

  // Load prompt set
  const promptSetResult = await pool.query(
    'SELECT * FROM retrieval_prompt_sets WHERE id = $1',
    [session.prompt_set_id]
  );
  if (promptSetResult.rows.length === 0) throw new Error('Prompt set not found');
  const promptSet = promptSetResult.rows[0];
  const prompts = promptSet.prompts;

  // Collect all concept IDs referenced by prompts
  const allConceptIds = [...new Set(prompts.flatMap((p: any) => p.concept_ids || []))];

  // Load concepts' key_points for evaluation context
  let conceptsMap: Record<string, { title: string; key_points: string[] }> = {};
  if (allConceptIds.length > 0) {
    const conceptsResult = await pool.query(
      `SELECT id, title, key_points FROM concepts WHERE id = ANY($1)`,
      [allConceptIds]
    );
    for (const c of conceptsResult.rows) {
      const kp = typeof c.key_points === 'string' ? JSON.parse(c.key_points) : (c.key_points || []);
      conceptsMap[c.id] = { title: c.title, key_points: kp };
    }
  }

  // Build evaluation context per prompt
  const evalContext = prompts.map((prompt: any) => {
    const response = responses.find((r) => r.promptId === prompt.id);
    const referenceConcepts = (prompt.concept_ids || [])
      .map((id: string) => conceptsMap[id])
      .filter(Boolean);
    const referenceKeyPoints = referenceConcepts.flatMap((c: any) =>
      c.key_points.map((kp: string) => `[${c.title}] ${kp}`)
    );

    return {
      prompt_id: prompt.id,
      heading: prompt.heading,
      user_response: response?.text || '(no response)',
      reference_concepts: referenceConcepts.map((c: any) => c.title),
      reference_key_points: referenceKeyPoints,
    };
  });

  // Single Claude call for all evaluations
  const aiResponse = await client.messages.create({
    model: CLAUDE_MODEL,
    max_tokens: 2500,
    system: STUDY_BUDDY_SYSTEM_PROMPT,
    messages: [{
      role: 'user',
      content: `Evaluate a student's free-recall responses. For each topic heading, the student wrote what they remembered. Compare their response against the reference key points. Return valid JSON only — no markdown fences.

Be encouraging but honest. The goal is to help the student see what stuck and what to revisit.

${evalContext.map((ctx: any, i: number) => `
--- Prompt ${i + 1} ---
Heading: ${ctx.heading}
Student wrote: "${ctx.user_response}"
Reference concepts: ${ctx.reference_concepts.join(', ')}
Reference key points:
${ctx.reference_key_points.map((kp: string) => `  - ${kp}`).join('\n')}
`).join('\n')}

Return this exact JSON shape:
{
  "evaluations": [
    {
      "prompt_id": "${evalContext[0]?.prompt_id || 'id'}",
      "coverage_pct": 75,
      "recalled_concepts": ["concept titles the student clearly remembered"],
      "missed_concepts": ["concept titles or key points they forgot"],
      "accuracy_issues": ["Any factual errors, or empty array if none"],
      "feedback": "1-2 sentence encouraging feedback on what they got and what to revisit"
    }
  ]
}

Rules:
- coverage_pct is 0-100, reflecting what % of key points were recalled
- Be generous with partial recall — if they got the gist, count it
- accuracy_issues should only flag clear factual errors, not omissions
- Keep feedback warm and constructive — this is about learning, not grading`,
    }],
  });

  const text = aiResponse.content[0].type === 'text' ? aiResponse.content[0].text : '';
  let parsed: { evaluations: RetrievalEvaluation[] };
  try {
    const cleaned = text.replace(/```json?\n?/g, '').replace(/```/g, '').trim();
    parsed = JSON.parse(cleaned);
  } catch {
    // Fallback: generate basic evaluations
    parsed = {
      evaluations: evalContext.map((ctx: any) => ({
        prompt_id: ctx.prompt_id,
        coverage_pct: ctx.user_response === '(no response)' ? 0 : 50,
        recalled_concepts: [],
        missed_concepts: ctx.reference_concepts,
        accuracy_issues: [],
        feedback: 'Could not evaluate — try again.',
      })),
    };
  }

  // Calculate total coverage
  const evaluations = parsed.evaluations;
  const totalCoverage = evaluations.length > 0
    ? Math.round(evaluations.reduce((sum, e) => sum + e.coverage_pct, 0) / evaluations.length)
    : 0;

  // Determine XP
  const xpEarned: number = totalCoverage >= 90
    ? XP_REWARDS.RETRIEVAL_PERFECT
    : totalCoverage >= 70
      ? XP_REWARDS.RETRIEVAL_GOOD
      : XP_REWARDS.RETRIEVAL_ATTEMPTED;

  // Award XP
  await awardXP(pool, userId, xpEarned, 'Retrieval practice', 'retrieval', sessionId);

  // Map coverage to SM-2 quality
  let quality: number;
  if (totalCoverage >= 90) quality = 5;
  else if (totalCoverage >= 70) quality = 4;
  else if (totalCoverage >= 50) quality = 3;
  else quality = 2;

  // Calculate next review using SM-2
  const sm2 = calculateNextReview(
    quality,
    session.ease_factor,
    session.interval_days,
    session.repetitions,
  );

  // Update session
  await pool.query(
    `UPDATE retrieval_sessions SET
       responses = $1, evaluations = $2, total_coverage = $3,
       ease_factor = $4, interval_days = $5, repetitions = $6,
       next_practice_date = $7, completed_at = NOW()
     WHERE id = $8`,
    [
      JSON.stringify(responses.map((r) => ({ prompt_id: r.promptId, text: r.text }))),
      JSON.stringify(evaluations),
      totalCoverage,
      sm2.easeFactor,
      sm2.intervalDays,
      sm2.repetitions,
      sm2.nextReviewDate.toISOString(),
      sessionId,
    ]
  );

  return { evaluations, totalCoverage, xpEarned };
}
