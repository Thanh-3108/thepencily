import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildScoreTimeline,
  calculateRollingScore,
  computeSectionMastery,
  masteryToSectionScore,
} from './scoring';
import { GrindingSession, QuestionAttempt } from '../types/sat';

function makeAttempt(overrides: Partial<QuestionAttempt>, index: number): QuestionAttempt {
  return {
    id: `att-${index}`,
    sessionId: 'sess-1',
    questionId: `q-${index}`,
    section: 'Reading and Writing',
    domain: 'Craft and Structure',
    skill: 'Words in Context',
    difficulty: 'Medium',
    selectedAnswer: 'A',
    isCorrect: true,
    timeSpentSeconds: 60,
    flaggedForReview: false,
    timestamp: new Date(Date.UTC(2026, 10, 1, 12, index)).toISOString(),
    ...overrides,
  };
}

test('masteryToSectionScore stays within 200-800 and rounds to nearest 10', () => {
  assert.equal(masteryToSectionScore(0), 200);
  assert.equal(masteryToSectionScore(1), 800);
  const mid = masteryToSectionScore(0.5);
  assert.ok(mid >= 480 && mid <= 560);
  assert.equal(mid % 10, 0);
});

test('recency decay rewards recent grinding improvement over older misses', () => {
  // Student missed early 10 questions, then got recent 15 questions right
  const improving: QuestionAttempt[] = [
    ...Array.from({ length: 10 }, (_, i) => makeAttempt({ isCorrect: false, difficulty: 'Medium' }, i)),
    ...Array.from({ length: 15 }, (_, i) => makeAttempt({ isCorrect: true, difficulty: 'Hard' }, i + 10)),
  ];

  // Reverse order: got early 15 right, missed recent 10
  const declining: QuestionAttempt[] = [
    ...Array.from({ length: 15 }, (_, i) => makeAttempt({ isCorrect: true, difficulty: 'Hard' }, i)),
    ...Array.from({ length: 10 }, (_, i) => makeAttempt({ isCorrect: false, difficulty: 'Medium' }, i + 15)),
  ];

  const impRes = computeSectionMastery(improving);
  const decRes = computeSectionMastery(declining);

  assert.ok(impRes.score > decRes.score, `Expected improving (${impRes.score}) > declining (${decRes.score})`);
});

test('difficulty weighting gives higher score for Hard correct than Easy correct', () => {
  const hardSet = Array.from({ length: 12 }, (_, i) =>
    makeAttempt({ isCorrect: i % 4 !== 0, difficulty: 'Hard' }, i)
  );
  const easySet = Array.from({ length: 12 }, (_, i) =>
    makeAttempt({ isCorrect: i % 4 !== 0, difficulty: 'Easy' }, i)
  );

  const hardScore = computeSectionMastery(hardSet).score;
  const easyScore = computeSectionMastery(easySet).score;
  assert.ok(hardScore > easyScore, `Expected hard (${hardScore}) > easy (${easyScore})`);
});

test('calculateRollingScore aggregates both sections, identifies weakest domain, and shrinks confidence band', () => {
  const attempts: QuestionAttempt[] = [
    ...Array.from({ length: 8 }, (_, i) =>
      makeAttempt({ section: 'Reading and Writing', domain: 'Craft and Structure', isCorrect: true }, i)
    ),
    ...Array.from({ length: 6 }, (_, i) =>
      makeAttempt(
        {
          section: 'Math',
          domain: 'Geometry and Trigonometry',
          isCorrect: i < 2,
          timeSpentSeconds: 110,
        },
        i + 20
      )
    ),
  ];

  const report = calculateRollingScore(attempts);
  assert.equal(report.totalScore, report.rwScore + report.mathScore);
  assert.ok(report.totalScore >= 400 && report.totalScore <= 1600);
  assert.equal(report.weakestDomain?.domain, 'Geometry and Trigonometry');
  assert.equal(report.strongestDomain?.domain, 'Craft and Structure');
  assert.equal(report.mathAvgPaceSeconds, 110);
  assert.ok(report.confidenceBand <= 40);
});

test('buildScoreTimeline sorts sessions chronologically', () => {
  const sessions: GrindingSession[] = [
    {
      id: 's2',
      title: 'Later Drill',
      mode: 'grind',
      sectionFilter: 'Math',
      startedAt: '2026-11-25T10:00:00Z',
      completedAt: '2026-11-25T10:15:00Z',
      totalQuestions: 5,
      correctCount: 5,
      durationSeconds: 420,
      estimatedTotalAfter: 1410,
      estimatedRWAfter: 700,
      estimatedMathAfter: 710,
      questionIds: [],
    },
    {
      id: 's1',
      title: 'Earlier Drill',
      mode: 'grind',
      sectionFilter: 'Reading and Writing',
      startedAt: '2026-11-20T10:00:00Z',
      completedAt: '2026-11-20T10:12:00Z',
      totalQuestions: 5,
      correctCount: 3,
      durationSeconds: 380,
      estimatedTotalAfter: 1290,
      estimatedRWAfter: 640,
      estimatedMathAfter: 650,
      questionIds: [],
    },
  ];

  const timeline = buildScoreTimeline(sessions);
  assert.equal(timeline.length, 2);
  assert.equal(timeline[0].id, 's1');
  assert.equal(timeline[1].id, 's2');
  assert.equal(timeline[1].totalScore, 1410);
});

test('calculateRollingScore reports hasData=false on empty attempts and tracks section presence accurately', () => {
  const emptyReport = calculateRollingScore([], []);
  assert.equal(emptyReport.hasData, false);
  assert.equal(emptyReport.hasRWData, false);
  assert.equal(emptyReport.hasMathData, false);
  assert.equal(emptyReport.totalAttempts, 0);

  const rwOnlyReport = calculateRollingScore([
    makeAttempt({ section: 'Reading and Writing', isCorrect: true }, 1),
  ]);
  assert.equal(rwOnlyReport.hasData, true);
  assert.equal(rwOnlyReport.hasRWData, true);
  assert.equal(rwOnlyReport.hasMathData, false);
});

