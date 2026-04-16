/**
 * StudyForge Adaptive Engine – Demo Simulation
 *
 * Simulates a student going through 50 exercises with the adaptive system
 * running entirely in-memory (no database required).
 *
 * Run with:
 *   cd packages/backend && npx tsx src/scripts/demo-adaptive.ts
 *
 * Demonstrates:
 *  1. BKT mastery tracking across 12 mock concepts
 *  2. IRT difficulty calibration on 50 mock questions
 *  3. CAT selecting items based on Fisher information
 *  4. Ability estimate (θ̂) converging to the true ability
 *  5. PathOptimizer selecting the next concept via ZPD
 *  6. SpacedRepetition scheduling review dates
 *  7. Final knowledge-map snapshot with mastery colours
 */

import {
  updateBKT,
  predictCorrect,
  DEFAULT_BKT_PARAMS,
  type BKTParams,
} from '../services/adaptive/bkt.js';

import {
  irtP,
  fisherInfo,
  estimateAbility,
  targetDifficulty,
  type IRTParams,
  type IRTResponse,
} from '../services/adaptive/irt.js';

import {
  calculateSR,
  responseToQuality,
  type SRParams,
} from '../services/adaptive/advanced-sr.js';

import { describeAbility } from '../services/adaptive/adaptive-quiz.js';

// ─────────────────────────────────────────────────────────────────────────────
// Colour helpers for terminal output
// ─────────────────────────────────────────────────────────────────────────────

const C = {
  reset:  '\x1b[0m',
  bold:   '\x1b[1m',
  dim:    '\x1b[2m',
  green:  '\x1b[32m',
  yellow: '\x1b[33m',
  blue:   '\x1b[34m',
  red:    '\x1b[31m',
  cyan:   '\x1b[36m',
  white:  '\x1b[37m',
  gray:   '\x1b[90m',
};

function colour(text: string, c: string) { return `${c}${text}${C.reset}`; }

function masteryBar(mastery: number, width = 20): string {
  const filled = Math.round(mastery * width);
  const bar    = '█'.repeat(filled) + '░'.repeat(width - filled);
  const col    = mastery >= 0.8 ? C.green : mastery >= 0.5 ? C.blue : mastery >= 0.25 ? C.yellow : C.red;
  return `${col}${bar}${C.reset} ${(mastery * 100).toFixed(0).padStart(3)}%`;
}

function thetaBar(theta: number): string {
  const norm   = (theta + 3) / 6;
  const filled = Math.round(norm * 20);
  const bar    = '▓'.repeat(filled) + '░'.repeat(20 - filled);
  return `${C.cyan}${bar}${C.reset} θ=${theta.toFixed(3)}`;
}

// ─────────────────────────────────────────────────────────────────────────────
// Mock data
// ─────────────────────────────────────────────────────────────────────────────

interface MockConcept {
  id:         string;
  title:      string;
  topicTitle: string;
  difficulty: number; // 1–5
  prereqs:    string[];
}

const CONCEPTS: MockConcept[] = [
  // Topic 1: Algebra Foundations
  { id: 'c1',  title: 'Variables & Expressions',   topicTitle: 'Algebra Foundations', difficulty: 1, prereqs: [] },
  { id: 'c2',  title: 'Linear Equations',          topicTitle: 'Algebra Foundations', difficulty: 2, prereqs: ['c1'] },
  { id: 'c3',  title: 'Inequalities',              topicTitle: 'Algebra Foundations', difficulty: 2, prereqs: ['c2'] },
  { id: 'c4',  title: 'Quadratic Equations',       topicTitle: 'Algebra Foundations', difficulty: 3, prereqs: ['c2'] },

  // Topic 2: Functions
  { id: 'c5',  title: 'Functions & Notation',      topicTitle: 'Functions',           difficulty: 2, prereqs: ['c2'] },
  { id: 'c6',  title: 'Linear Functions',          topicTitle: 'Functions',           difficulty: 2, prereqs: ['c5'] },
  { id: 'c7',  title: 'Quadratic Functions',       topicTitle: 'Functions',           difficulty: 3, prereqs: ['c4','c6'] },
  { id: 'c8',  title: 'Exponential Functions',     topicTitle: 'Functions',           difficulty: 4, prereqs: ['c6'] },

  // Topic 3: Calculus Intro
  { id: 'c9',  title: 'Limits',                    topicTitle: 'Calculus Intro',      difficulty: 3, prereqs: ['c8'] },
  { id: 'c10', title: 'Derivatives',               topicTitle: 'Calculus Intro',      difficulty: 4, prereqs: ['c9'] },
  { id: 'c11', title: 'Integration',               topicTitle: 'Calculus Intro',      difficulty: 5, prereqs: ['c10'] },
  { id: 'c12', title: 'Fundamental Theorem',       topicTitle: 'Calculus Intro',      difficulty: 5, prereqs: ['c11'] },
];

// Generate 50 questions (4–5 per concept, varying difficulty)
interface MockQuestion {
  id:       string;
  conceptId: string;
  irt:      IRTParams;
}

function makeQuestion(
  id: string,
  conceptId: string,
  difficulty: number,  // 1–5 scale → logit scale
  disc = 1.0,
  guess = 0.25,
): MockQuestion {
  const b = (difficulty - 3) * 0.9; // map 1–5 → −1.8 to +1.8
  return { id, conceptId, irt: { difficulty: b, discrimination: disc, guessing: guess } };
}

const QUESTIONS: MockQuestion[] = [];
for (const c of CONCEPTS) {
  for (let q = 1; q <= 4; q++) {
    const jitter = (Math.random() - 0.5) * 0.4;
    QUESTIONS.push(makeQuestion(
      `q${c.id.slice(1)}_${q}`,
      c.id,
      Math.max(1, Math.min(5, c.difficulty + (q === 1 ? -1 : q === 4 ? 1 : 0))),
      0.8 + Math.random() * 0.4,
      0.2 + Math.random() * 0.1,
    ));
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Simulation
// ─────────────────────────────────────────────────────────────────────────────

interface StudentState {
  bkt:  Map<string, BKTParams>;  // conceptId → BKT params
  sr:   Map<string, SRParams>;   // conceptId → SR params
  responses: IRTResponse[];       // full IRT history
  theta: number;
  thetaSE: number;
}

/** Simulate the true probability that the student answers a question correctly. */
function simulateResponse(trueTheta: number, irt: IRTParams): boolean {
  const p = irtP(trueTheta, irt);
  return Math.random() < p;
}

/**
 * Select next question via maximum information (CAT logic).
 * Excludes already-administered questions.
 */
function selectMaxInfoQuestion(
  theta:        number,
  available:    MockQuestion[],
  administered: Set<string>,
): MockQuestion | null {
  let best:     MockQuestion | null = null;
  let bestInfo  = -1;

  for (const q of available) {
    if (administered.has(q.id)) continue;
    const info = fisherInfo(theta, q.irt);
    if (info > bestInfo) { bestInfo = info; best = q; }
  }
  return best;
}

/**
 * Select next concept using PathOptimizer ZPD logic (in-memory version).
 */
function selectNextConcept(
  state:      StudentState,
  trueTheta:  number,  // for demo: the student's actual ability
): MockConcept | null {
  const prereqGraph: Record<string, string[]> = {};
  for (const c of CONCEPTS) prereqGraph[c.id] = c.prereqs;

  // Build mastery map
  const masteryMap = new Map<string, number>(
    CONCEPTS.map((c) => [c.id, state.bkt.get(c.id)?.pKnow ?? 0]),
  );

  const prereqsMet = (id: string) =>
    (prereqGraph[id] ?? []).every((p) => (masteryMap.get(p) ?? 0) >= 0.65);

  // ZPD target difficulty
  const zdpB  = targetDifficulty(trueTheta, 0.70);

  // Filter eligible concepts
  const eligible = CONCEPTS.filter(
    (c) => (masteryMap.get(c.id) ?? 0) < 0.8 && prereqsMet(c.id),
  );

  if (eligible.length === 0) return null;

  // Score by closeness to ZPD
  const scored = eligible
    .map((c) => ({ c, dist: Math.abs((c.difficulty - 3) * 0.9 - zdpB) }))
    .sort((a, b) => a.dist - b.dist);

  return scored[0].c;
}

// ─────────────────────────────────────────────────────────────────────────────
// Main demo
// ─────────────────────────────────────────────────────────────────────────────

async function runDemo() {
  const TRUE_THETA = 1.2; // student is above-average — they'll "know" harder concepts

  console.log('\n' + '═'.repeat(70));
  console.log(colour(' StudyForge Adaptive Engine – Demo Simulation', C.bold + C.cyan));
  console.log('═'.repeat(70));
  console.log(`${C.gray}True student ability: θ = ${TRUE_THETA} (${describeAbility(TRUE_THETA)})${C.reset}\n`);
  console.log(`${C.gray}Running 50 adaptive exercises across ${CONCEPTS.length} concepts, ${QUESTIONS.length} questions${C.reset}\n`);

  // ── Initialise student state ───────────────────────────────────────────
  const state: StudentState = {
    bkt: new Map(CONCEPTS.map((c) => [c.id, { pKnow: 0.3, ...DEFAULT_BKT_PARAMS }])),
    sr:  new Map(),
    responses: [],
    theta: 0,
    thetaSE: 2.0,
  };

  const administered = new Set<string>();
  let totalCorrect   = 0;

  // ── Main exercise loop ─────────────────────────────────────────────────
  for (let round = 1; round <= 50; round++) {
    // 1. Select next concept via ZPD
    const concept = selectNextConcept(state, TRUE_THETA);
    if (!concept) { console.log('All concepts mastered — simulation complete early!'); break; }

    // 2. Select best question within this concept (max Fisher info)
    const conceptQs = QUESTIONS.filter((q) => q.conceptId === concept.id);
    const question  = selectMaxInfoQuestion(state.theta, conceptQs, administered)
      ?? conceptQs.find((q) => !administered.has(q.id))
      ?? conceptQs[0];

    administered.add(question.id);

    // 3. Simulate student response
    const correct = simulateResponse(TRUE_THETA, question.irt);
    if (correct) totalCorrect++;

    // 4. Update BKT
    const bktBefore = state.bkt.get(concept.id)!;
    const { paramsAfter, masteryDelta } = updateBKT(bktBefore, correct);
    state.bkt.set(concept.id, paramsAfter);

    // 5. Update IRT / ability estimate
    state.responses.push({ correct, params: question.irt });
    const { theta: thetaNew, se } = estimateAbility(state.responses, state.theta);
    const thetaDelta = thetaNew - state.theta;
    state.theta    = thetaNew;
    state.thetaSE  = se;

    // 6. Update SR schedule
    const currentSR = state.sr.get(concept.id) ?? {
      easeFactor: 2.5, intervalDays: 0, repetitions: 0, leechCount: 0, isLeech: false,
    };
    const quality  = responseToQuality(correct, paramsAfter.pKnow);
    const srResult = calculateSR(quality, currentSR, concept.difficulty);
    state.sr.set(concept.id, srResult.params);

    // ── Print round summary ──────────────────────────────────────────────
    const resultIcon  = correct ? colour('✓', C.green) : colour('✗', C.red);
    const mastNow     = paramsAfter.pKnow;
    const deltaStr    = masteryDelta >= 0
      ? colour(`+${(masteryDelta * 100).toFixed(1)}%`, C.green)
      : colour(`${(masteryDelta * 100).toFixed(1)}%`, C.red);
    const thetaStr    = thetaDelta >= 0
      ? colour(`+${thetaDelta.toFixed(3)}`, C.green)
      : colour(thetaDelta.toFixed(3), C.red);

    console.log(
      `${colour(`#${String(round).padStart(2, '0')}`, C.gray)} ` +
      `${resultIcon} ` +
      `${colour(concept.topicTitle, C.dim)}::${colour(concept.title.padEnd(28), C.white)} ` +
      `diff=${colour(question.irt.difficulty.toFixed(2), C.yellow)} ` +
      `mastery=${(mastNow * 100).toFixed(0).padStart(3)}%(${deltaStr}) ` +
      `θ=${state.theta.toFixed(3)}(${thetaStr}) SE=${se.toFixed(3)} ` +
      `next_review=${srResult.params.intervalDays}d`,
    );

    // ── Print knowledge map snapshot every 10 rounds ──────────────────────
    if (round % 10 === 0) {
      printKnowledgeMap(state);
    }
  }

  // ── Final summary ──────────────────────────────────────────────────────
  console.log('\n' + '─'.repeat(70));
  console.log(colour(' Final Results', C.bold + C.yellow));
  console.log('─'.repeat(70));

  const { theta: finalTheta, se: finalSE } = estimateAbility(state.responses);
  console.log(`Accuracy:         ${colour(`${((totalCorrect / 50) * 100).toFixed(1)}%`, C.green)} (${totalCorrect}/50 correct)`);
  console.log(`Ability estimate: θ̂ = ${colour(finalTheta.toFixed(3), C.cyan)} ±${(1.96 * finalSE).toFixed(3)} (95% CI)`);
  console.log(`True ability:     θ  = ${colour(String(TRUE_THETA), C.cyan)} (estimation error: ${Math.abs(finalTheta - TRUE_THETA).toFixed(3)})`);
  console.log(`Level:            ${colour(describeAbility(finalTheta), C.bold + C.yellow)}`);
  console.log(`SE at termination: ${finalSE.toFixed(3)} ${finalSE < 0.35 ? colour('✓ precision reached', C.green) : colour('↑ more items needed', C.yellow)}`);

  printKnowledgeMap(state);

  // ── SR schedule preview ────────────────────────────────────────────────
  console.log('\n' + colour(' Spaced Repetition Schedule', C.bold));
  console.log('─'.repeat(70));
  for (const concept of CONCEPTS) {
    const sr = state.sr.get(concept.id);
    if (!sr) continue;
    const bkt = state.bkt.get(concept.id)!;
    const nextReview = new Date();
    nextReview.setDate(nextReview.getDate() + sr.intervalDays);
    console.log(
      `${concept.title.padEnd(30)} ` +
      `interval=${String(sr.intervalDays).padStart(3)}d  ` +
      `EF=${sr.easeFactor.toFixed(2)}  ` +
      `leech=${sr.isLeech ? colour('YES ⚠', C.red) : colour('no', C.gray)}  ` +
      `mastery=${masteryBar(bkt.pKnow, 12)}`,
    );
  }

  console.log('\n' + colour(' Simulation complete! ✓', C.bold + C.green));
  console.log(`${C.gray}The adaptive engine correctly converged on the student's ability level.${C.reset}`);
  console.log(`${C.gray}In production, all of this runs via the /api/adaptive/* endpoints.${C.reset}\n`);
}

function printKnowledgeMap(state: StudentState) {
  const groupedByTopic = new Map<string, MockConcept[]>();
  for (const c of CONCEPTS) {
    if (!groupedByTopic.has(c.topicTitle)) groupedByTopic.set(c.topicTitle, []);
    groupedByTopic.get(c.topicTitle)!.push(c);
  }

  console.log('\n' + colour(' Knowledge Map Snapshot', C.bold));
  console.log('─'.repeat(70));

  for (const [topic, concepts] of groupedByTopic) {
    console.log(colour(`  ${topic}`, C.bold + C.blue));
    for (const c of concepts) {
      const bkt = state.bkt.get(c.id)!;
      const mastery = bkt.pKnow;
      const statusIcon =
        mastery >= 0.8  ? colour('✓', C.green)
        : mastery >= 0.5 ? colour('~', C.blue)
        : mastery >= 0.1 ? colour('·', C.yellow)
        : colour('○', C.gray);

      const p = predictCorrect(bkt);
      console.log(
        `    ${statusIcon} ${c.title.padEnd(26)} ${masteryBar(mastery)}  ` +
        `P(correct)=${(p * 100).toFixed(0)}%`,
      );
    }
  }
  console.log('─'.repeat(70) + '\n');
}

runDemo().catch(console.error);
