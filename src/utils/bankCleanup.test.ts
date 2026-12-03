import test from 'node:test';
import assert from 'node:assert/strict';
import { SATQuestion } from '../types/sat';
import {
  findDuplicateImportedQuestionIds,
  mergeImportedQuestionsNoDuplicates,
} from './bankCleanup';

function makeQ(overrides: Partial<SATQuestion>): SATQuestion {
  return {
    id: overrides.id ?? 'q-1',
    externalId: overrides.externalId ?? '3cdbf026',
    assessment: 'SAT',
    section: overrides.section ?? 'Math',
    domain: overrides.domain ?? 'Algebra',
    skill: 'Linear equations',
    difficulty: 'Medium',
    format: 'mcq',
    stem: 'Solve for x.',
    choices: [
      { label: 'A', text: '1' },
      { label: 'B', text: '2' },
      { label: 'C', text: '3' },
      { label: 'D', text: '4' },
    ],
    correctAnswer: overrides.correctAnswer ?? 'A',
    rationale: 'Choice A is correct.',
    source: overrides.source ?? 'imported',
    importedAt: overrides.importedAt,
    imageUrl: overrides.imageUrl,
  };
}

test('findDuplicateImportedQuestionIds keeps the highest-quality/newest copy and never flags built-in or unique RW items', () => {
  const bank: SATQuestion[] = [
    makeQ({ id: 'q-old', externalId: '3cdbf026', section: 'Math', correctAnswer: '0', importedAt: '2026-12-01T10:00:00Z' }),
    makeQ({ id: 'q-new', externalId: '3cdbf026', section: 'Math', correctAnswer: 'A', imageUrl: 'data:image/webp;base64,AAA', importedAt: '2026-12-01T11:00:00Z' }),
    makeQ({ id: 'q-rw1', externalId: 'RW001', section: 'Reading and Writing', domain: 'Information and Ideas' }),
    makeQ({ id: 'builtin-1', externalId: '3cdbf026', section: 'Math', source: 'built-in' }),
  ];

  const dupes = findDuplicateImportedQuestionIds(bank);
  assert.deepEqual(dupes, ['q-old']);
});

test('mergeImportedQuestionsNoDuplicates replaces existing Math PDF questions in-place instead of minting duplicates', () => {
  const existing: SATQuestion[] = [
    makeQ({ id: 'q-existing-3cdbf026', externalId: '3cdbf026', section: 'Math', correctAnswer: '0' }),
    makeQ({ id: 'q-rw-001', externalId: 'RW001', section: 'Reading and Writing', domain: 'Information and Ideas' }),
  ];

  const incoming: SATQuestion[] = [
    makeQ({ id: 'q-pdf2-3cdbf026', externalId: '3cdbf026', section: 'Math', correctAnswer: 'A', imageUrl: 'data:image/webp;base64,NEW' }),
    makeQ({ id: 'q-pdf2-00723d16', externalId: '00723d16', section: 'Math', correctAnswer: '1/4, .25' }),
  ];

  const merged = mergeImportedQuestionsNoDuplicates(existing, incoming);
  assert.equal(merged.replacedCount, 1);
  assert.equal(merged.addedCount, 1);
  assert.equal(merged.nextQuestions.length, 3);

  const updated = merged.nextQuestions.find((q) => q.externalId === '3cdbf026');
  assert.ok(updated);
  assert.equal(updated.id, 'q-existing-3cdbf026', 'Must preserve original Firestore doc ID when updating in-place');
  assert.equal(updated.correctAnswer, 'A');
  assert.equal(updated.imageUrl, 'data:image/webp;base64,NEW');
});
