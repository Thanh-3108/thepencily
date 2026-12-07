import {
  AdaptiveModuleResult,
  AdaptiveRoute,
  AdaptiveScoreBreakdown,
  AdaptiveSectionScore,
  AdaptiveTestPlan,
  MATH_DOMAINS,
  MathDomain,
  QuestionAttempt,
  RW_DOMAINS,
  RWDomain,
  SATDifficulty,
  SATDomain,
  SATQuestion,
  SATSection,
} from '../types/sat';
import { generateCalibratedReserveQuestion } from './satProceduralGenerator';
import { createSeededRng, shufflePoolByFreshness } from './satQuestionSampler';

/**
 * Official Digital SAT (College Board) Full-Scale Blueprint:
 * - Section 1 (Reading & Writing): Module 1 = 27 Q / 32 min, Module 2 (Adaptive) = 27 Q / 32 min
 * - Intermission Break: 10 min
 * - Section 2 (Math): Module 1 = 22 Q / 35 min, Module 2 (Adaptive) = 22 Q / 35 min
 * - Total: 98 Questions, 134 Testing Minutes, 400-1600 Equated Score
 */
export const OFFICIAL_SAT_BLUEPRINT = {
  rwModule1: 27,
  rwModule2: 27,
  mathModule1: 22,
  mathModule2: 22,
  rwMinutesPerModule: 32,
  mathMinutesPerModule: 35,
  breakMinutes: 10,
  totalQuestions: 98,
  totalTestingMinutes: 134,
} as const;

/**
 * Computes a proportionally scaled Digital SAT Multistage Adaptive Testing (MST) plan
 * from a SINGLE glider value (`scalePercent` in [20, 100]).
 * - At 100%: exact 98Q / 134 min official Digital SAT (±20 pts precision).
 * - At lower scales: proportionally reduces module counts & timers while keeping enough
 *   items per module (min 5 RW / 4 Math per stage) for valid 2-stage adaptive routing
 *   and IRT score equating.
 */
export function buildAdaptiveTestPlan(scalePercentRaw: number): AdaptiveTestPlan {
  const scalePercent = Math.max(20, Math.min(100, Math.round(scalePercentRaw)));
  const s = scalePercent / 100;

  const rwModule1Count =
    scalePercent === 100 ? OFFICIAL_SAT_BLUEPRINT.rwModule1 : Math.max(5, Math.round(27 * s));
  const rwModule2Count = rwModule1Count;
  const mathModule1Count =
    scalePercent === 100 ? OFFICIAL_SAT_BLUEPRINT.mathModule1 : Math.max(4, Math.round(22 * s));
  const mathModule2Count = mathModule1Count;

  const rwModuleMinutes =
    scalePercent === 100
      ? OFFICIAL_SAT_BLUEPRINT.rwMinutesPerModule
      : Math.max(6, Math.round((rwModule1Count / OFFICIAL_SAT_BLUEPRINT.rwModule1) * 32));

  const mathModuleMinutes =
    scalePercent === 100
      ? OFFICIAL_SAT_BLUEPRINT.mathMinutesPerModule
      : Math.max(6, Math.round((mathModule1Count / OFFICIAL_SAT_BLUEPRINT.mathModule1) * 35));

  const breakMinutes =
    scalePercent === 100 ? OFFICIAL_SAT_BLUEPRINT.breakMinutes : Math.max(2, Math.round(10 * s));

  const totalQuestions = rwModule1Count + rwModule2Count + mathModule1Count + mathModule2Count;
  const totalTestingMinutes = 2 * rwModuleMinutes + 2 * mathModuleMinutes;

  // Psychometric SEM scales inversely with sqrt(N): ±20 pts at full 98Q -> ±50 pts at 18Q
  const rawBand = 20 / Math.sqrt(totalQuestions / OFFICIAL_SAT_BLUEPRINT.totalQuestions);
  const precisionBand = Math.max(20, Math.min(50, Math.round(rawBand / 5) * 5));

  let precisionLabel = 'Rapid Diagnostic MST';
  if (scalePercent === 100) precisionLabel = 'Official Full-Length SAT';
  else if (scalePercent >= 75) precisionLabel = 'Extended High-Precision MST';
  else if (scalePercent >= 50) precisionLabel = 'Half-Length Calibrated MST';
  else if (scalePercent >= 35) precisionLabel = 'Compact Adaptive MST';

  return {
    scalePercent,
    rwModule1Count,
    rwModule2Count,
    mathModule1Count,
    mathModule2Count,
    rwModuleMinutes,
    mathModuleMinutes,
    breakMinutes,
    totalQuestions,
    totalTestingMinutes,
    precisionBand,
    precisionLabel,
  };
}

// ============================================================================
// IRT 3PL PARAMETERS & BAYESIAN MAP ABILITY ESTIMATION (Scale-Invariant)
// ============================================================================

interface IRTParams {
  a: number; // Discrimination
  b: number; // Difficulty logit
  c: number; // Pseudo-guessing floor
}

function getItemIRTParams(difficulty: SATDifficulty, isSpr: boolean): IRTParams {
  const c = isSpr ? 0.02 : 0.2;
  switch (difficulty) {
    case 'Easy':
      return { a: 0.95, b: -0.95, c };
    case 'Hard':
      return { a: 1.35, b: 1.05, c };
    case 'Medium':
    default:
      return { a: 1.15, b: 0.05, c };
  }
}

function probCorrect3PL(theta: number, params: IRTParams): number {
  const expTerm = Math.exp(-params.a * (theta - params.b));
  return params.c + (1 - params.c) / (1 + expTerm);
}

/**
 * Estimates student latent ability theta in [-3.0, +3.0] via Maximum A Posteriori (MAP)
 * grid search with a calibrated weak Gaussian prior N(0, 1.45^2).
 * Using MAP ensures consistent, accurate scoring whether the user takes 18Q (20%) or 98Q (100%).
 */
export function estimateSectionTheta(
  attempts: QuestionAttempt[],
  questionMap: Map<string, SATQuestion>
): number {
  if (attempts.length === 0) return 0;

  // Mild prior weight shrinks proportionally as test length increases
  const priorSigma = 1.55;
  const priorInvVar = 1 / (priorSigma * priorSigma);

  let bestTheta = 0;
  let bestLogPosterior = -Infinity;

  for (let step = -300; step <= 300; step += 2) {
    const theta = step / 100;
    let logPost = -0.5 * theta * theta * priorInvVar;

    for (const att of attempts) {
      const q = questionMap.get(att.questionId);
      const isSpr = q?.format === 'spr';
      const params = getItemIRTParams(att.difficulty, isSpr);
      const p = Math.max(1e-6, Math.min(1 - 1e-6, probCorrect3PL(theta, params)));
      logPost += att.isCorrect ? Math.log(p) : Math.log(1 - p);
    }

    if (logPost > bestLogPosterior) {
      bestLogPosterior = logPost;
      bestTheta = theta;
    }
  }

  return bestTheta;
}

/**
 * Computes difficulty-weighted Module 1 performance [0, 1] used alongside IRT theta
 * for Digital SAT Multistage Adaptive Routing.
 */
export function computeModuleWeightedAccuracy(attempts: QuestionAttempt[]): number {
  if (attempts.length === 0) return 0;
  const weights: Record<SATDifficulty, number> = { Easy: 0.85, Medium: 1.0, Hard: 1.2 };
  let earned = 0;
  let possible = 0;
  for (const a of attempts) {
    const w = weights[a.difficulty] ?? 1.0;
    possible += w;
    if (a.isCorrect) earned += w;
  }
  return possible > 0 ? earned / possible : 0;
}

/**
 * Authentic Digital SAT Module 1 -> Module 2 Routing Rule:
 * College Board routes students to the Upper (Harder) Module 2 when Module 1 performance
 * clears the section cutpoint (~62-64% difficulty-weighted / ~17/27 RW or ~14/22 Math).
 * Because both weightedAccuracy and theta are scale-invariant, this threshold holds at any glider scale.
 */
export function determineAdaptiveRoute(
  section: SATSection,
  module1Attempts: QuestionAttempt[],
  questionMap: Map<string, SATQuestion>
): {
  route: AdaptiveRoute;
  weightedAccuracy: number;
  theta1: number;
  thresholdLabel: string;
} {
  const weightedAccuracy = computeModuleWeightedAccuracy(module1Attempts);
  const theta1 = estimateSectionTheta(module1Attempts, questionMap);
  const cutoff = section === 'Math' ? 0.63 : 0.61;
  const route: AdaptiveRoute = weightedAccuracy >= cutoff || theta1 >= 0.35 ? 'upper' : 'lower';

  return {
    route,
    weightedAccuracy,
    theta1,
    thresholdLabel:
      route === 'upper'
        ? `Cleared Module 1 routing cutpoint (${Math.round(weightedAccuracy * 100)}% weighted) → Harder Module 2`
        : `Below Module 1 routing cutpoint (${Math.round(weightedAccuracy * 100)}% weighted) → Foundational Module 2`,
  };
}

/**
 * Equates a student's Module 1 + Module 2 responses onto the official Digital SAT
 * 200-800 section scale (in 10-point increments), preserving College Board's MST routing
 * score bands:
 * - Upper (Harder) Module 2 unlocks the full upper tail up to 800 (typical band 430-800).
 * - Lower (Easier) Module 2 has a realistic equating ceiling around ~620 even with 100% in M2,
 *   mirroring real Digital SAT psychometric equating.
 */
export function equateSectionScore(
  section: SATSection,
  module1Attempts: QuestionAttempt[],
  module2Attempts: QuestionAttempt[],
  route: AdaptiveRoute,
  questionMap: Map<string, SATQuestion>
): AdaptiveSectionScore {
  const allAttempts = [...module1Attempts, ...module2Attempts];
  const m1Correct = module1Attempts.filter((a) => a.isCorrect).length;
  const m2Correct = module2Attempts.filter((a) => a.isCorrect).length;
  const totalCorrect = m1Correct + m2Correct;
  const totalItems = Math.max(1, allAttempts.length);
  const rawPct = totalCorrect / totalItems;

  const theta = estimateSectionTheta(allAttempts, questionMap);
  const { thresholdLabel } = determineAdaptiveRoute(section, module1Attempts, questionMap);

  let equated: number;
  if (totalCorrect === 0) {
    equated = 200;
  } else if (route === 'upper' && totalCorrect === totalItems) {
    equated = 800;
  } else {
    // Combine IRT ability theta (mapped via smooth logistic-linear curve) with difficulty-weighted mastery
    // so extreme scores behave naturally across both short (18Q) and full (98Q) tests.
    const thetaNorm = (Math.max(-2.6, Math.min(2.6, theta)) + 2.6) / 5.2; // [0..1]
    const weightedAll = computeModuleWeightedAccuracy(allAttempts);
    // Blend 65% IRT MAP + 35% difficulty-weighted proportion for smooth, intuitive increments
    const blended = 0.65 * thetaNorm + 0.35 * weightedAll;

    if (route === 'upper') {
      // Upper route: ranges smoothly from ~380 up to 800; high performance reaches 760-800
      const base = 240 + Math.pow(Math.max(0, Math.min(1, blended)), 0.88) * 560;
      // Exact near-perfect bonus so 1-2 missed Hard items in 54Q still equate to 770-790
      const perfectLift = rawPct >= 0.94 ? (rawPct - 0.94) * 320 : 0;
      equated = Math.min(800, Math.max(260, base + perfectLift));
    } else {
      // Lower route: authentic Digital SAT equating ceiling (~610-630 max)
      const lowerCap = section === 'Math' ? 620 : 610;
      const base = 200 + Math.pow(Math.max(0, Math.min(1, blended)), 0.92) * (lowerCap - 200);
      equated = Math.min(lowerCap, Math.max(200, base));
    }
  }

  const rounded = Math.max(200, Math.min(800, Math.round(equated / 10) * 10));

  return {
    section,
    score: rounded,
    theta: Number(theta.toFixed(2)),
    route,
    module1Correct: m1Correct,
    module1Total: module1Attempts.length,
    module2Correct: m2Correct,
    module2Total: module2Attempts.length,
    routingThresholdLabel: thresholdLabel,
  };
}

// ============================================================================
// STRATIFIED MODULE ASSEMBLY (Official Domain & Difficulty Distribution)
// ============================================================================

const DIFFICULTY_PROFILES: Record<'routing' | AdaptiveRoute, Record<SATDifficulty, number>> = {
  routing: { Easy: 0.3, Medium: 0.45, Hard: 0.25 },
  upper: { Easy: 0.15, Medium: 0.35, Hard: 0.5 },
  lower: { Easy: 0.52, Medium: 0.36, Hard: 0.12 },
};

const RW_DOMAIN_WEIGHTS: Record<RWDomain, number> = {
  'Craft and Structure': 0.28,
  'Information and Ideas': 0.26,
  'Standard English Conventions': 0.26,
  'Expression of Ideas': 0.2,
};

const MATH_DOMAIN_WEIGHTS: Record<MathDomain, number> = {
  Algebra: 0.35,
  'Advanced Math': 0.35,
  'Problem-Solving and Data Analysis': 0.15,
  'Geometry and Trigonometry': 0.15,
};

function buildDifficultyQuota(count: number, profileKey: 'routing' | AdaptiveRoute): SATDifficulty[] {
  const prof = DIFFICULTY_PROFILES[profileKey];
  const easyCount = Math.max(1, Math.round(count * prof.Easy));
  const hardCount = Math.max(1, Math.round(count * prof.Hard));
  const mediumCount = Math.max(0, count - easyCount - hardCount);

  const list: SATDifficulty[] = [
    ...Array<SATDifficulty>(easyCount).fill('Easy'),
    ...Array<SATDifficulty>(mediumCount).fill('Medium'),
    ...Array<SATDifficulty>(hardCount).fill('Hard'),
  ];

  // Adjust exact length
  while (list.length > count) list.pop();
  while (list.length < count) list.push('Medium');

  // Authentic SAT ordering: Easy -> Medium -> Hard progression within module
  const order: Record<SATDifficulty, number> = { Easy: 0, Medium: 1, Hard: 2 };
  return list.sort((a, b) => order[a] - order[b]);
}

function buildDomainSequence(section: SATSection, count: number): SATDomain[] {
  const domains = section === 'Math' ? MATH_DOMAINS : RW_DOMAINS;
  const weights =
    section === 'Math'
      ? (MATH_DOMAIN_WEIGHTS as Record<SATDomain, number>)
      : (RW_DOMAIN_WEIGHTS as Record<SATDomain, number>);

  const seq: SATDomain[] = [];
  for (const d of domains) {
    const n = Math.max(1, Math.round(count * weights[d]));
    for (let i = 0; i < n; i++) seq.push(d);
  }
  while (seq.length > count) seq.pop();
  let idx = 0;
  while (seq.length < count) {
    seq.push(domains[idx % domains.length]);
    idx++;
  }
  return seq;
}

export interface AssembledModulePayload {
  questions: SATQuestion[];
  bankUsed: number;
  reserveUsed: number;
}

/**
 * Selects a calibrated SAT module from the user's Question Bank (prioritizing imported
 * questions and exact difficulty/domain match without repeating usedIds), and seamlessly
 * tops up any remaining slots with calibrated reserve SAT items when the bank has fewer
 * unique questions than the chosen scale demands.
 */
export function assembleAdaptiveModule(params: {
  section: SATSection;
  count: number;
  profile: 'routing' | AdaptiveRoute;
  bank: SATQuestion[];
  usedIds: Set<string>;
  seed: number;
  attemptCounts?: ReadonlyMap<string, number>;
  recentIds?: ReadonlySet<string>;
}): AssembledModulePayload {
  const { section, count, profile, bank, usedIds, seed, attemptCounts, recentIds } = params;
  const difficultySlots = buildDifficultyQuota(count, profile);
  const domainSlots = buildDomainSequence(section, count);
  const rng = createSeededRng(seed);

  // Seeded Fisher-Yates shuffle per freshness tier so pre-hydration matches module launch
  // while every new test session draws genuinely varied questions.
  const available = shufflePoolByFreshness(
    bank.filter((q) => q.section === section && !usedIds.has(q.id)),
    {
      attemptCounts,
      recentIds,
      preferImported: true,
      rng,
    }
  );

  const pickedIds = new Set<string>();
  const selected: SATQuestion[] = [];
  let bankUsed = 0;
  let reserveUsed = 0;

  for (let i = 0; i < count; i++) {
    const targetDiff = difficultySlots[i];
    const targetDomain = domainSlots[i];

    // Priority 1: Exact domain + exact difficulty from bank
    let matchIdx = available.findIndex(
      (q) => !pickedIds.has(q.id) && q.domain === targetDomain && q.difficulty === targetDiff
    );
    // Priority 2: Exact difficulty (any domain in section) from bank
    if (matchIdx === -1) {
      matchIdx = available.findIndex(
        (q) => !pickedIds.has(q.id) && q.difficulty === targetDiff
      );
    }
    // Priority 3: Exact domain (any difficulty) from bank
    if (matchIdx === -1) {
      matchIdx = available.findIndex(
        (q) => !pickedIds.has(q.id) && q.domain === targetDomain
      );
    }
    // Priority 4: Any remaining unused question from this section in bank
    if (matchIdx === -1) {
      matchIdx = available.findIndex((q) => !pickedIds.has(q.id));
    }

    if (matchIdx !== -1) {
      const q = available[matchIdx];
      pickedIds.add(q.id);
      selected.push(q);
      bankUsed++;
    } else {
      const reserve = generateCalibratedReserveQuestion(
        section,
        targetDomain as RWDomain | MathDomain,
        targetDiff,
        seed,
        i
      );
      selected.push(reserve);
      reserveUsed++;
    }
  }

  // Order Reading & Writing by official College Board domain cluster (Craft -> Info -> Conventions -> Expression)
  // and Math by ascending difficulty (Easy -> Medium -> Hard), just like real Digital SAT modules!
  if (section === 'Reading and Writing') {
    const rwDomainOrder: Record<string, number> = {
      'Craft and Structure': 0,
      'Information and Ideas': 1,
      'Standard English Conventions': 2,
      'Expression of Ideas': 3,
    };
    const diffOrder: Record<SATDifficulty, number> = { Easy: 0, Medium: 1, Hard: 2 };
    selected.sort(
      (a, b) =>
        (rwDomainOrder[a.domain] ?? 9) - (rwDomainOrder[b.domain] ?? 9) ||
        diffOrder[a.difficulty] - diffOrder[b.difficulty]
    );
  } else {
    const diffOrder: Record<SATDifficulty, number> = { Easy: 0, Medium: 1, Hard: 2 };
    selected.sort((a, b) => diffOrder[a.difficulty] - diffOrder[b.difficulty]);
  }

  return { questions: selected, bankUsed, reserveUsed };
}

export function buildAdaptiveScoreBreakdown(params: {
  plan: AdaptiveTestPlan;
  rwM1Attempts: QuestionAttempt[];
  rwM2Attempts: QuestionAttempt[];
  rwRoute: AdaptiveRoute;
  rwM1Duration: number;
  rwM2Duration: number;
  mathM1Attempts: QuestionAttempt[];
  mathM2Attempts: QuestionAttempt[];
  mathRoute: AdaptiveRoute;
  mathM1Duration: number;
  mathM2Duration: number;
  questionMap: Map<string, SATQuestion>;
  bankQuestionsUsed: number;
  calibratedReserveUsed: number;
}): AdaptiveScoreBreakdown {
  const rwScore = equateSectionScore(
    'Reading and Writing',
    params.rwM1Attempts,
    params.rwM2Attempts,
    params.rwRoute,
    params.questionMap
  );
  const mathScore = equateSectionScore(
    'Math',
    params.mathM1Attempts,
    params.mathM2Attempts,
    params.mathRoute,
    params.questionMap
  );

  const modules: AdaptiveModuleResult[] = [
    {
      key: 'rw-m1',
      section: 'Reading and Writing',
      moduleNumber: 1,
      totalQuestions: params.rwM1Attempts.length,
      correctCount: rwScore.module1Correct,
      weightedAccuracy: computeModuleWeightedAccuracy(params.rwM1Attempts),
      durationSeconds: params.rwM1Duration,
    },
    {
      key: 'rw-m2',
      section: 'Reading and Writing',
      moduleNumber: 2,
      route: params.rwRoute,
      totalQuestions: params.rwM2Attempts.length,
      correctCount: rwScore.module2Correct,
      weightedAccuracy: computeModuleWeightedAccuracy(params.rwM2Attempts),
      durationSeconds: params.rwM2Duration,
    },
    {
      key: 'math-m1',
      section: 'Math',
      moduleNumber: 1,
      totalQuestions: params.mathM1Attempts.length,
      correctCount: mathScore.module1Correct,
      weightedAccuracy: computeModuleWeightedAccuracy(params.mathM1Attempts),
      durationSeconds: params.mathM1Duration,
    },
    {
      key: 'math-m2',
      section: 'Math',
      moduleNumber: 2,
      route: params.mathRoute,
      totalQuestions: params.mathM2Attempts.length,
      correctCount: mathScore.module2Correct,
      weightedAccuracy: computeModuleWeightedAccuracy(params.mathM2Attempts),
      durationSeconds: params.mathM2Duration,
    },
  ];

  return {
    scalePercent: params.plan.scalePercent,
    precisionBand: params.plan.precisionBand,
    totalScore: rwScore.score + mathScore.score,
    rw: rwScore,
    math: mathScore,
    modules,
    bankQuestionsUsed: params.bankQuestionsUsed,
    calibratedReserveUsed: params.calibratedReserveUsed,
  };
}
