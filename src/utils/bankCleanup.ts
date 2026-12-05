import { SATQuestion } from '../types/sat';

function sanitizeIdForBank(raw: string): string {
  const cleaned = (raw || '').replace(/[^a-zA-Z0-9_-]/g, '-').replace(/-+/g, '-');
  const trimmed = cleaned.slice(0, 128).replace(/^-+|-+$/g, '');
  return trimmed || `q-${Date.now().toString(36)}`;
}

function normalizedDuplicateKey(q: SATQuestion): string {
  const ext = (q.externalId || '').trim().toLowerCase();
  if (!ext || ext === 'q0001') return '';
  return `${q.section.toLowerCase()}::${ext}`;
}

function scoreQuestionQuality(q: SATQuestion): number {
  let score = 0;
  if ((q.imageUrl && q.imageUrl.length > 0) || q.hasVisualAsset) score += 20;
  if (q.choices.some((c) => Boolean(c.imageUrl))) score += 10;
  if (q.correctAnswer && q.correctAnswer !== '0') score += 15;
  if (q.rationale && !/^No rationale provided/i.test(q.rationale)) score += 5;
  if (q.importedAt) {
    const ts = Date.parse(q.importedAt);
    if (Number.isFinite(ts)) score += ts / 1e14; // small tiebreaker favoring newer imports
  }
  return score;
}

/**
 * Finds extra duplicate copies among imported questions sharing the same (section, externalId).
 * Keeps the richest/newest copy for each externalId and returns the IDs of all extra copies to delete.
 * Built-in sample questions are never flagged for deletion.
 */
export function findDuplicateImportedQuestionIds(questions: SATQuestion[]): string[] {
  const groups = new Map<string, SATQuestion[]>();

  for (const q of questions) {
    if (q.source !== 'imported') continue;
    const key = normalizedDuplicateKey(q);
    if (!key) continue;
    const list = groups.get(key);
    if (list) list.push(q);
    else groups.set(key, [q]);
  }

  const duplicateIds: string[] = [];
  for (const group of groups.values()) {
    if (group.length <= 1) continue;
    const sorted = [...group].sort((a, b) => scoreQuestionQuality(b) - scoreQuestionQuality(a));
    for (let i = 1; i < sorted.length; i++) {
      duplicateIds.push(sorted[i].id);
    }
  }

  return duplicateIds;
}

export interface MergeImportResult {
  nextQuestions: SATQuestion[];
  toPersist: SATQuestion[];
  addedCount: number;
  replacedCount: number;
}

/**
 * Merges newly imported questions into the existing bank WITHOUT creating duplicates.
 * If an imported question with the same (section, externalId) already exists, it updates
 * that existing document in-place (preserving its Firestore document ID!).
 */
export function mergeImportedQuestionsNoDuplicates(
  existing: SATQuestion[],
  incoming: SATQuestion[]
): MergeImportResult {
  // 1. Deduplicate incoming batch itself by (section, externalId), keeping the last/richest entry
  const incomingDeduped: SATQuestion[] = [];
  const incomingKeyIndex = new Map<string, number>();

  for (const q of incoming) {
    const key = normalizedDuplicateKey(q);
    if (key && incomingKeyIndex.has(key)) {
      const idx = incomingKeyIndex.get(key)!;
      if (scoreQuestionQuality(q) >= scoreQuestionQuality(incomingDeduped[idx])) {
        incomingDeduped[idx] = q;
      }
    } else {
      if (key) incomingKeyIndex.set(key, incomingDeduped.length);
      incomingDeduped.push(q);
    }
  }

  // 2. Index existing imported questions by (section, externalId) and track all used sanitized IDs
  const existingByKey = new Map<string, SATQuestion>();
  const usedIds = new Set<string>();
  for (const q of existing) {
    usedIds.add(sanitizeIdForBank(q.id));
    if (q.source === 'imported') {
      const key = normalizedDuplicateKey(q);
      if (key && !existingByKey.has(key)) {
        existingByKey.set(key, q);
      }
    }
  }

  const updatesById = new Map<string, SATQuestion>();
  const brandNew: SATQuestion[] = [];
  const toPersist: SATQuestion[] = [];
  let addedCount = 0;
  let replacedCount = 0;

  incomingDeduped.forEach((q, idx) => {
    const key = normalizedDuplicateKey(q);
    const match = key ? existingByKey.get(key) : undefined;

    if (match) {
      // Update existing imported question in-place using its existing Firestore doc ID
      const updated: SATQuestion = {
        ...q,
        id: match.id,
        source: 'imported',
      };
      updatesById.set(match.id, updated);
      toPersist.push(updated);
      replacedCount++;
      return;
    }

    let docId = sanitizeIdForBank(q.id);
    if (usedIds.has(docId)) {
      docId = sanitizeIdForBank(`${docId}-${Date.now().toString(36)}-${idx}`);
    }
    usedIds.add(docId);

    const created: SATQuestion = {
      ...q,
      id: docId,
      source: 'imported',
    };
    brandNew.push(created);
    toPersist.push(created);
    addedCount++;
  });

  const updatedExisting = existing.map((q) => updatesById.get(q.id) || q);
  return {
    nextQuestions: [...brandNew, ...updatedExisting],
    toPersist,
    addedCount,
    replacedCount,
  };
}
