import test from 'node:test';
import assert from 'node:assert/strict';
import {
  assembleAdaptiveModule,
  buildAdaptiveTestPlan,
  determineAdaptiveRoute,
  equateSectionScore,
} from './satAdaptiveEngine';
import { QuestionAttempt, SATQuestion } from '../types/sat';

function makeAttempt(q: SATQuestion, isCorrect: boolean): QuestionAttempt {
  return {
    id: `att-${q.id}`,
    sessionId: 'sess-test',
    questionId: q.id,
    section: q.section,
    domain: q.domain,
    skill: q.skill,
    difficulty: q.difficulty,
    selectedAnswer: isCorrect ? q.correctAnswer : 'Z',
    isCorrect,
    timeSpentSeconds: 60,
    flaggedForReview: false,
    timestamp: new Date().toISOString(),
  };
}

test('buildAdaptiveTestPlan produces exact Official Digital SAT blueprint at 100%', () => {
  const full = buildAdaptiveTestPlan(100);
  assert.equal(full.rwModule1Count, 27);
  assert.equal(full.rwModule2Count, 27);
  assert.equal(full.mathModule1Count, 22);
  assert.equal(full.mathModule2Count, 22);
  assert.equal(full.totalQuestions, 98);
  assert.equal(full.rwModuleMinutes, 32);
  assert.equal(full.mathModuleMinutes, 35);
  assert.equal(full.breakMinutes, 10);
  assert.equal(full.totalTestingMinutes, 134);
  assert.equal(full.precisionBand, 20);
});

test('buildAdaptiveTestPlan scales smoothly down to 20% while retaining valid MST minimums', () => {
  const half = buildAdaptiveTestPlan(50);
  assert.equal(half.rwModule1Count, 14);
  assert.equal(half.mathModule1Count, 11);
  assert.equal(half.totalQuestions, 50);
  assert.ok(half.precisionBand >= 25 && half.precisionBand <= 35);

  const min = buildAdaptiveTestPlan(20);
  assert.equal(min.rwModule1Count, 5);
  assert.equal(min.mathModule1Count, 4);
  assert.equal(min.totalQuestions, 18);
  assert.ok(min.precisionBand >= 40 && min.precisionBand <= 50);
});

test('assembleAdaptiveModule fills full 27Q RW and 22Q Math modules with zero duplicate IDs', () => {
  const used = new Set<string>();
  const m1 = assembleAdaptiveModule({
    section: 'Reading and Writing',
    count: 27,
    profile: 'routing',
    bank: [],
    usedIds: used,
    seed: 101,
  });
  assert.equal(m1.questions.length, 27);
  m1.questions.forEach((q) => used.add(q.id));

  const m2 = assembleAdaptiveModule({
    section: 'Reading and Writing',
    count: 27,
    profile: 'upper',
    bank: [],
    usedIds: used,
    seed: 202,
  });
  assert.equal(m2.questions.length, 27);
  const allIds = new Set([...m1.questions.map((q) => q.id), ...m2.questions.map((q) => q.id)]);
  assert.equal(allIds.size, 54);
});

test('MST routing and IRT equating reflect real Digital SAT Upper vs Lower score bands across scales', () => {
  for (const scale of [100, 50, 20]) {
    const plan = buildAdaptiveTestPlan(scale);
    const used = new Set<string>();
    const m1 = assembleAdaptiveModule({
      section: 'Math',
      count: plan.mathModule1Count,
      profile: 'routing',
      bank: [],
      usedIds: used,
      seed: 303 + scale,
    });
    m1.questions.forEach((q) => used.add(q.id));

    const m2Upper = assembleAdaptiveModule({
      section: 'Math',
      count: plan.mathModule2Count,
      profile: 'upper',
      bank: [],
      usedIds: used,
      seed: 404 + scale,
    });
    const m2Lower = assembleAdaptiveModule({
      section: 'Math',
      count: plan.mathModule2Count,
      profile: 'lower',
      bank: [],
      usedIds: used,
      seed: 505 + scale,
    });

    const qMap = new Map<string, SATQuestion>(
      [...m1.questions, ...m2Upper.questions, ...m2Lower.questions].map((q) => [q.id, q])
    );

    // High Module 1 -> routes Upper; perfect score -> 800
    const highM1Att = m1.questions.map((q) => makeAttempt(q, true));
    const highRoute = determineAdaptiveRoute('Math', highM1Att, qMap);
    assert.equal(highRoute.route, 'upper');

    const perfectUpper = equateSectionScore(
      'Math',
      highM1Att,
      m2Upper.questions.map((q) => makeAttempt(q, true)),
      'upper',
      qMap
    );
    assert.equal(perfectUpper.score, 800);

    // Low Module 1 (e.g. 30% correct) -> routes Lower; even 100% on Lower M2 stays within Digital SAT Lower ceiling (<= 620)
    const lowM1Att = m1.questions.map((q, idx) => makeAttempt(q, idx < Math.floor(m1.questions.length * 0.3)));
    const lowRoute = determineAdaptiveRoute('Math', lowM1Att, qMap);
    assert.equal(lowRoute.route, 'lower');

    const cappedLower = equateSectionScore(
      'Math',
      lowM1Att,
      m2Lower.questions.map((q) => makeAttempt(q, true)),
      'lower',
      qMap
    );
    assert.ok(cappedLower.score <= 620 && cappedLower.score >= 420, `Expected 420..620, got ${cappedLower.score}`);

    // Zero correct -> 200
    const zeroScore = equateSectionScore(
      'Math',
      m1.questions.map((q) => makeAttempt(q, false)),
      m2Lower.questions.map((q) => makeAttempt(q, false)),
      'lower',
      qMap
    );
    assert.equal(zeroScore.score, 200);
  }
});
