import test from 'node:test';
import assert from 'node:assert/strict';
import type { PracticeConfig, SATQuestion } from '../types/sat';
import {
  createSeededRng,
  drawRandomPracticeQuestions,
  shufflePoolByFreshness,
} from './satQuestionSampler';
import { assembleAdaptiveModule } from './satAdaptiveEngine';

function makeMockBank(countPerSection = 30): SATQuestion[] {
  const items: SATQuestion[] = [];
  const rwDomains = [
    'Craft and Structure',
    'Information and Ideas',
    'Standard English Conventions',
    'Expression of Ideas',
  ] as const;
  const mathDomains = [
    'Algebra',
    'Advanced Math',
    'Problem-Solving and Data Analysis',
    'Geometry and Trigonometry',
  ] as const;
  const diffs = ['Easy', 'Medium', 'Hard'] as const;

  for (let i = 0; i < countPerSection; i++) {
    items.push({
      id: `rw-${String(i + 1).padStart(3, '0')}`,
      externalId: `ext-rw-${i + 1}`,
      assessment: 'SAT',
      section: 'Reading and Writing',
      domain: rwDomains[i % rwDomains.length],
      skill: 'Test Skill',
      difficulty: diffs[i % diffs.length],
      format: 'mcq',
      stem: `RW question ${i + 1}`,
      choices: [
        { label: 'A', text: '1' },
        { label: 'B', text: '2' },
        { label: 'C', text: '3' },
        { label: 'D', text: '4' },
      ],
      correctAnswer: 'A',
      rationale: 'Because A.',
      source: 'built-in',
    });

    items.push({
      id: `math-${String(i + 1).padStart(3, '0')}`,
      externalId: `ext-math-${i + 1}`,
      assessment: 'SAT',
      section: 'Math',
      domain: mathDomains[i % mathDomains.length],
      skill: 'Test Skill',
      difficulty: diffs[i % diffs.length],
      format: 'mcq',
      stem: `Math question ${i + 1}`,
      choices: [
        { label: 'A', text: '1' },
        { label: 'B', text: '2' },
        { label: 'C', text: '3' },
        { label: 'D', text: '4' },
      ],
      correctAnswer: 'B',
      rationale: 'Because B.',
      source: 'built-in',
    });
  }
  return items;
}

test('drawRandomPracticeQuestions varies across different seeds and avoids recent questions', () => {
  const bank = makeMockBank(24);
  const config: PracticeConfig = {
    title: 'Mixed Drill',
    mode: 'grind',
    section: 'Mixed',
    domain: 'All',
    difficulty: 'All',
    questionCount: 10,
    timerMinutes: 15,
    lockdownEnabled: false,
  };

  const first = drawRandomPracticeQuestions({
    allQuestions: bank,
    config,
    rng: createSeededRng(101),
  });
  const second = drawRandomPracticeQuestions({
    allQuestions: bank,
    config,
    recentIds: new Set(first.map((q) => q.id)),
    rng: createSeededRng(202),
  });

  assert.equal(first.length, 10);
  assert.equal(second.length, 10);
  const firstIds = new Set(first.map((q) => q.id));
  const overlap = second.filter((q) => firstIds.has(q.id));
  assert.equal(overlap.length, 0, 'Second drill should draw completely fresh unseen questions');
});

test('assembleAdaptiveModule draws different question sets for different seeds while matching on identical seed', () => {
  const bank = makeMockBank(40);

  const runA1 = assembleAdaptiveModule({
    section: 'Math',
    count: 10,
    profile: 'routing',
    bank,
    usedIds: new Set(),
    seed: 12345,
  });
  const runA2 = assembleAdaptiveModule({
    section: 'Math',
    count: 10,
    profile: 'routing',
    bank,
    usedIds: new Set(),
    seed: 12345,
  });
  const runB = assembleAdaptiveModule({
    section: 'Math',
    count: 10,
    profile: 'routing',
    bank,
    usedIds: new Set(),
    seed: 98765,
  });

  assert.deepEqual(
    runA1.questions.map((q) => q.id),
    runA2.questions.map((q) => q.id),
    'Same seed must remain deterministic so pre-hydration matches module launch'
  );
  assert.notDeepEqual(
    runA1.questions.map((q) => q.id),
    runB.questions.map((q) => q.id),
    'Different seeds must draw different randomized question sets'
  );
});

test('shufflePoolByFreshness places unseen questions ahead of previously attempted questions', () => {
  const bank = makeMockBank(10).filter((q) => q.section === 'Math');
  const attempted = new Map<string, number>([
    [bank[0].id, 3],
    [bank[1].id, 2],
    [bank[2].id, 1],
  ]);

  const ordered = shufflePoolByFreshness(bank, {
    attemptCounts: attempted,
    rng: createSeededRng(77),
  });

  const topSevenIds = new Set(ordered.slice(0, 7).map((q) => q.id));
  assert.equal(topSevenIds.has(bank[0].id), false);
  assert.equal(topSevenIds.has(bank[1].id), false);
  assert.equal(topSevenIds.has(bank[2].id), false);
});
