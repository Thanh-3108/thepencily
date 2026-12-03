import {
  ALL_DOMAINS,
  GrindingSession,
  MATH_DOMAINS,
  QuestionAttempt,
  RW_DOMAINS,
  SATDifficulty,
  SATDomain,
  SATSection,
} from '../types/sat';

export const TARGET_PACE_SECONDS: Record<SATSection, number> = {
  'Reading and Writing': 71, // 32 min / 27 questions = ~71.1s
  Math: 95, // 35 min / 22 questions = ~95.4s
};

export interface DomainPerformance {
  domain: SATDomain;
  section: SATSection;
  attempts: number;
  correct: number;
  accuracy: number; // 0-100
  weightedMastery: number; // 0-1
  avgSeconds: number;
  status: 'Strong' | 'Developing' | 'Needs Focus' | 'Not Started';
}

export interface DifficultyPerformance {
  difficulty: SATDifficulty;
  attempts: number;
  correct: number;
  accuracy: number;
  avgSeconds: number;
}

export interface RollingScoreReport {
  hasData: boolean;
  hasRWData: boolean;
  hasMathData: boolean;
  totalScore: number; // 400 - 1600 (multiple of 10)
  rwScore: number; // 200 - 800 (multiple of 10)
  mathScore: number; // 200 - 800 (multiple of 10)
  confidenceBand: number; // +/- points (tightens as sample grows)
  rwAttempts: number;
  mathAttempts: number;
  totalAttempts: number;
  overallAccuracy: number; // 0 - 100
  rwAvgPaceSeconds: number;
  mathAvgPaceSeconds: number;
  domainStats: DomainPerformance[];
  difficultyStats: DifficultyPerformance[];
  weakestDomain: DomainPerformance | null;
  strongestDomain: DomainPerformance | null;
  recentDelta: number; // change vs previous checkpoint
}

export interface TimelinePoint {
  id: string;
  label: string;
  dateIso: string;
  totalScore: number;
  rwScore: number;
  mathScore: number;
  questionsInSession: number;
  accuracy: number;
}

/**
 * Difficulty credit & penalty weights approximating Digital SAT adaptive IRT scoring.
 * Hard questions earn stronger mastery lift; missing Easy questions penalizes more.
 */
const DIFFICULTY_WEIGHT: Record<SATDifficulty, { correctWeight: number; missWeight: number }> = {
  Easy: { correctWeight: 0.78, missWeight: 1.35 },
  Medium: { correctWeight: 1.0, missWeight: 1.0 },
  Hard: { correctWeight: 1.32, missWeight: 0.72 },
};

/**
 * Maps a normalized section mastery [0, 1] onto the Digital SAT 200-800 scale (nearest 10).
 * Uses a mild S-curve matching College Board equating where 800 requires high Hard mastery
 * and midrange scores (500-650) scale cleanly with grinding accuracy.
 */
export function masteryToSectionScore(mastery: number): number {
  const clamped = Math.max(0, Math.min(1, mastery));
  // Slight non-linear calibration: mastery 0 -> 200, 0.5 -> ~510, 0.75 -> ~650, 0.9 -> ~740, 1.0 -> 800
  const curved = Math.pow(clamped, 0.92);
  const rawScore = 200 + curved * 600;
  const rounded = Math.round(rawScore / 10) * 10;
  return Math.max(200, Math.min(800, rounded));
}

/**
 * Computes exponentially decayed difficulty-weighted mastery for a chronological list of attempts.
 * Recent attempts carry higher weight (decay = 0.94 per question back) so continuous grinding
 * reflects genuine improvement over time rather than being permanently dragged down by Day 1.
 */
export function computeSectionMastery(sectionAttempts: QuestionAttempt[]): {
  mastery: number;
  score: number;
} {
  if (sectionAttempts.length === 0) {
    return { mastery: 0.5, score: 500 }; // Baseline prior before any questions answered
  }

  // Sort oldest -> newest
  const sorted = [...sectionAttempts].sort(
    (a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
  );

  // Use up to most recent 80 attempts for responsive grinding feedback
  const window = sorted.slice(-80);
  const decay = 0.94;

  // Bayesian shrinkage prior (equivalent to 3 neutral questions at 500 baseline)
  // prevents wild 800 or 200 swings after a single question
  const priorWeight = 3.0;
  let earnedPoints = priorWeight * 0.52;
  let totalWeight = priorWeight;

  const n = window.length;
  for (let i = 0; i < n; i++) {
    const attempt = window[i];
    const age = n - 1 - i; // 0 for newest
    const recencyWeight = Math.pow(decay, age);
    const diffCfg = DIFFICULTY_WEIGHT[attempt.difficulty] ?? DIFFICULTY_WEIGHT.Medium;

    if (attempt.isCorrect) {
      const w = recencyWeight * diffCfg.correctWeight;
      earnedPoints += w;
      totalWeight += w;
    } else {
      const w = recencyWeight * diffCfg.missWeight;
      totalWeight += w;
    }
  }

  const mastery = totalWeight > 0 ? earnedPoints / totalWeight : 0.5;
  return {
    mastery,
    score: masteryToSectionScore(mastery),
  };
}

export function calculateRollingScore(
  attempts: QuestionAttempt[],
  sessions: GrindingSession[] = []
): RollingScoreReport {
  const rwAttempts = attempts.filter((a) => a.section === 'Reading and Writing');
  const mathAttempts = attempts.filter((a) => a.section === 'Math');

  const rw = computeSectionMastery(rwAttempts);
  const math = computeSectionMastery(mathAttempts);

  const totalScore = rw.score + math.score;
  const totalAttempts = attempts.length;
  const totalCorrect = attempts.filter((a) => a.isCorrect).length;
  const overallAccuracy =
    totalAttempts > 0 ? Math.round((totalCorrect / totalAttempts) * 100) : 0;

  // Confidence band narrows from ±60 (very few Qs) down to ±10 (40+ Qs)
  const confidenceBand =
    totalAttempts === 0
      ? 60
      : Math.max(10, Math.round((60 / Math.sqrt(1 + totalAttempts / 4)) / 10) * 10);

  const avgTime = (list: QuestionAttempt[]) => {
    const timed = list.filter((a) => a.timeSpentSeconds > 0);
    return timed.length > 0
      ? Math.round(timed.reduce((sum, a) => sum + a.timeSpentSeconds, 0) / timed.length)
      : 0;
  };

  const domainStats: DomainPerformance[] = ALL_DOMAINS.map((domain) => {
    const section: SATSection = RW_DOMAINS.includes(domain as (typeof RW_DOMAINS)[number])
      ? 'Reading and Writing'
      : 'Math';
    const dAttempts = attempts.filter((a) => a.domain === domain);
    const dCorrect = dAttempts.filter((a) => a.isCorrect).length;
    const accuracy = dAttempts.length > 0 ? Math.round((dCorrect / dAttempts.length) * 100) : 0;
    const { mastery } = computeSectionMastery(dAttempts);

    let status: DomainPerformance['status'] = 'Not Started';
    if (dAttempts.length > 0) {
      if (accuracy >= 80) status = 'Strong';
      else if (accuracy >= 60) status = 'Developing';
      else status = 'Needs Focus';
    }

    return {
      domain,
      section,
      attempts: dAttempts.length,
      correct: dCorrect,
      accuracy,
      weightedMastery: dAttempts.length > 0 ? mastery : 0,
      avgSeconds: avgTime(dAttempts),
      status,
    };
  });

  const difficulties: SATDifficulty[] = ['Easy', 'Medium', 'Hard'];
  const difficultyStats: DifficultyPerformance[] = difficulties.map((difficulty) => {
    const list = attempts.filter((a) => a.difficulty === difficulty);
    const correct = list.filter((a) => a.isCorrect).length;
    return {
      difficulty,
      attempts: list.length,
      correct,
      accuracy: list.length > 0 ? Math.round((correct / list.length) * 100) : 0,
      avgSeconds: avgTime(list),
    };
  });

  const attemptedDomains = domainStats.filter((d) => d.attempts > 0);
  const weakestDomain =
    attemptedDomains.length > 0
      ? [...attemptedDomains].sort((a, b) => a.accuracy - b.accuracy || b.attempts - a.attempts)[0]
      : null;
  const strongestDomain =
    attemptedDomains.length > 0
      ? [...attemptedDomains].sort((a, b) => b.accuracy - a.accuracy || b.attempts - a.attempts)[0]
      : null;

  let recentDelta = 0;
  if (sessions.length >= 2) {
    const sortedSessions = [...sessions].sort(
      (a, b) => new Date(a.completedAt).getTime() - new Date(b.completedAt).getTime()
    );
    const latest = sortedSessions[sortedSessions.length - 1];
    const prev = sortedSessions[sortedSessions.length - 2];
    recentDelta = latest.estimatedTotalAfter - prev.estimatedTotalAfter;
  }

  return {
    hasData: totalAttempts > 0,
    hasRWData: rwAttempts.length > 0,
    hasMathData: mathAttempts.length > 0,
    totalScore,
    rwScore: rw.score,
    mathScore: math.score,
    confidenceBand,
    rwAttempts: rwAttempts.length,
    mathAttempts: mathAttempts.length,
    totalAttempts,
    overallAccuracy,
    rwAvgPaceSeconds: avgTime(rwAttempts),
    mathAvgPaceSeconds: avgTime(mathAttempts),
    domainStats,
    difficultyStats,
    weakestDomain,
    strongestDomain,
    recentDelta,
  };
}

export function buildScoreTimeline(sessions: GrindingSession[]): TimelinePoint[] {
  const sorted = [...sessions].sort(
    (a, b) => new Date(a.completedAt).getTime() - new Date(b.completedAt).getTime()
  );

  return sorted.map((s, idx) => {
    const d = new Date(s.completedAt);
    const label = Number.isNaN(d.getTime())
      ? `Drill ${idx + 1}`
      : d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    return {
      id: s.id,
      label,
      dateIso: s.completedAt,
      totalScore: s.estimatedTotalAfter,
      rwScore: s.estimatedRWAfter,
      mathScore: s.estimatedMathAfter,
      questionsInSession: s.totalQuestions,
      accuracy:
        s.totalQuestions > 0 ? Math.round((s.correctCount / s.totalQuestions) * 100) : 0,
    };
  });
}

export function getDomainsForSection(section: SATSection): SATDomain[] {
  return section === 'Math' ? MATH_DOMAINS : RW_DOMAINS;
}
