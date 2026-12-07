import type { PracticeConfig, QuestionAttempt, SATQuestion } from '../types/sat';

/**
 * Deterministic Mulberry32 PRNG for reproducible-per-seed shuffles
 * (used so Adaptive SAT pre-hydration and module start draw the exact same random set).
 */
export function createSeededRng(seed: number): () => number {
  let a = (seed >>> 0) || 1;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Unbiased Fisher-Yates shuffle returning a new array.
 */
export function shuffleArray<T>(items: readonly T[], rng: () => number = Math.random): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function buildAttemptCountMap(attempts: readonly QuestionAttempt[]): Map<string, number> {
  const counts = new Map<string, number>();
  for (const a of attempts) {
    counts.set(a.questionId, (counts.get(a.questionId) || 0) + 1);
  }
  return counts;
}

/**
 * Ranks a question pool into freshness tiers (unseen & not recently drawn first,
 * then fewer attempts, then recently drawn) while applying Fisher-Yates shuffle
 * inside every tier so consecutive drills/tests always draw fresh random questions.
 */
export function shufflePoolByFreshness(
  pool: readonly SATQuestion[],
  options?: {
    attemptCounts?: ReadonlyMap<string, number>;
    recentIds?: ReadonlySet<string>;
    preferImported?: boolean;
    rng?: () => number;
  }
): SATQuestion[] {
  const rng = options?.rng ?? Math.random;
  const attemptCounts = options?.attemptCounts;
  const recentIds = options?.recentIds;
  const preferImported = options?.preferImported ?? true;

  // Group into discrete freshness buckets: (recentlyDrawn ? 1 : 0, attemptCount, importedPriority)
  const buckets = new Map<string, { sortKey: [number, number, number]; items: SATQuestion[] }>();

  for (const q of pool) {
    const isRecent = recentIds?.has(q.id) ? 1 : 0;
    const attempts = attemptCounts?.get(q.id) || 0;
    const sourceRank = preferImported ? (q.source === 'imported' ? 0 : 1) : 0;
    const key = `${isRecent}|${attempts}|${sourceRank}`;
    let bucket = buckets.get(key);
    if (!bucket) {
      bucket = { sortKey: [isRecent, attempts, sourceRank], items: [] };
      buckets.set(key, bucket);
    }
    bucket.items.push(q);
  }

  const orderedBuckets = Array.from(buckets.values()).sort(
    (a, b) =>
      a.sortKey[0] - b.sortKey[0] ||
      a.sortKey[1] - b.sortKey[1] ||
      a.sortKey[2] - b.sortKey[2]
  );

  const result: SATQuestion[] = [];
  for (const bucket of orderedBuckets) {
    result.push(...shuffleArray(bucket.items, rng));
  }
  return result;
}

/**
 * Draws randomized questions for Custom Drills / Timed Modules / Quick Grinds.
 */
export function drawRandomPracticeQuestions(params: {
  allQuestions: readonly SATQuestion[];
  config: PracticeConfig;
  attempts?: readonly QuestionAttempt[];
  recentIds?: ReadonlySet<string>;
  rng?: () => number;
}): SATQuestion[] {
  const { allQuestions, config, attempts = [], recentIds, rng = Math.random } = params;
  const targetCount = Math.max(1, config.questionCount);

  if (config.explicitQuestions && config.explicitQuestions.length > 0) {
    const list =
      config.explicitQuestions.length > 1
        ? shuffleArray(config.explicitQuestions, rng)
        : [...config.explicitQuestions];
    return list.slice(0, targetCount);
  }

  if (config.questionIds && config.questionIds.length > 0) {
    const idSet = new Set(config.questionIds);
    const matched = allQuestions.filter((q) => idSet.has(q.id));
    return matched.length > 1 ? shuffleArray(matched, rng) : matched;
  }

  const filtered = allQuestions.filter((q) => {
    if (config.section !== 'Mixed' && q.section !== config.section) return false;
    if (config.domain && config.domain !== 'All' && q.domain !== config.domain) return false;
    if (config.difficulty && config.difficulty !== 'All' && q.difficulty !== config.difficulty) {
      return false;
    }
    return true;
  });

  if (filtered.length === 0) return [];

  const attemptCounts = buildAttemptCountMap(attempts);

  if (config.section === 'Mixed') {
    const rwPool = shufflePoolByFreshness(
      filtered.filter((q) => q.section === 'Reading and Writing'),
      { attemptCounts, recentIds, rng }
    );
    const mathPool = shufflePoolByFreshness(
      filtered.filter((q) => q.section === 'Math'),
      { attemptCounts, recentIds, rng }
    );

    const balanced: SATQuestion[] = [];
    const startWithMath = rng() >= 0.5;
    const first = startWithMath ? mathPool : rwPool;
    const second = startWithMath ? rwPool : mathPool;
    const maxLen = Math.max(first.length, second.length);
    for (let i = 0; i < maxLen && balanced.length < targetCount; i++) {
      if (i < first.length && balanced.length < targetCount) balanced.push(first[i]);
      if (i < second.length && balanced.length < targetCount) balanced.push(second[i]);
    }
    return shuffleArray(balanced, rng);
  }

  const drawn = shufflePoolByFreshness(filtered, {
    attemptCounts,
    recentIds,
    rng,
  }).slice(0, targetCount);
  return drawn;
}
