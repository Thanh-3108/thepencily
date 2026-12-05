import { supabase, isSupabaseConfigured } from '@/lib/supabaseClient';
import {
  ExamTheme,
  GrindingSession,
  QuestionAttempt,
  SATQuestion,
} from '../types/sat';
import {
  SAT_LEAN_INDEX_SELECT,
  SAT_MAX_ROWS_CAP,
  SAT_PAGE_SIZE,
  mapFullRowToQuestion,
  mapLeanRowToQuestion,
} from './satQuestionProjection';
import { CloudSatBankCache, stripRuntimeQuestionMeta } from './localDb';

export function sanitizeDocId(rawId: string): string {
  return rawId.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 140) || `q-${Date.now()}`;
}

export function deriveStudentDisplayName(
  email?: string | null,
  displayName?: string | null,
  fallback?: string
): string {
  if (displayName && displayName.trim()) return displayName.trim();
  if (email && email.includes('@')) return email.split('@')[0];
  return fallback || 'Student';
}

export interface SatFixReportMeta {
  issueSummary: string;
  resolutionSummary: string;
  previousAnswer: string;
  newAnswer: string;
  updatedFields: string[];
}

export interface SatPublicLoadResult {
  questions: SATQuestion[];
  docIds: Set<string>;
  fixCounts: Record<string, number>;
  updatedAtById: Record<string, string>;
  available: boolean;
  upToDate?: boolean;
}

export interface SatSyncProgress {
  loaded: number;
  total: number;
}

export interface SatSyncBatchUpdate {
  questions: SATQuestion[];
  docIds: Set<string>;
  fixCounts: Record<string, number>;
  updatedAtById: Record<string, string>;
  progress: SatSyncProgress;
}

interface ManifestRow {
  id: string;
  updatedAt: string;
  fixCount: number;
  hasVisual: boolean;
}

async function runWithConcurrency<T, R>(
  items: T[],
  limit: number,
  worker: (item: T, index: number) => Promise<R>
): Promise<R[]> {
  if (items.length === 0) return [];
  const results = new Array<R>(items.length);
  let nextIdx = 0;

  async function runWorker() {
    while (nextIdx < items.length) {
      const idx = nextIdx++;
      results[idx] = await worker(items[idx], idx);
    }
  }

  const count = Math.min(limit, items.length);
  await Promise.all(Array.from({ length: count }, () => runWorker()));
  return results;
}

async function fetchManifestDirect(): Promise<{
  available: boolean;
  rows: ManifestRow[];
}> {
  if (!isSupabaseConfigured || !supabase) {
    return { available: false, rows: [] };
  }
  const sb = supabase;
  try {
    const [{ count, error: countError }, visualPromptRes, visualChoiceRes] =
      await Promise.all([
        sb.from('sat_questions').select('id', { count: 'exact', head: true }),
        sb
          .from('sat_questions')
          .select('id')
          .not('payload->>imageUrl', 'is', null)
          .order('id', { ascending: true })
          .range(0, SAT_PAGE_SIZE - 1),
        sb
          .from('sat_questions')
          .select('id')
          .ilike('payload->>choices', '%"imageUrl":%')
          .order('id', { ascending: true })
          .range(0, SAT_PAGE_SIZE - 1),
      ]);

    if (countError) {
      return { available: false, rows: [] };
    }

    const visualIds = new Set<string>();
    for (const r of (visualPromptRes.data || []) as Array<{ id: string }>) {
      if (r.id) visualIds.add(String(r.id));
    }
    for (const r of (visualChoiceRes.data || []) as Array<{ id: string }>) {
      if (r.id) visualIds.add(String(r.id));
    }

    const total = Math.min(count || 0, SAT_MAX_ROWS_CAP);
    if (total === 0) {
      return { available: true, rows: [] };
    }

    const offsets: number[] = [];
    for (let off = 0; off < total; off += SAT_PAGE_SIZE) {
      offsets.push(off);
    }

    const pages = await runWithConcurrency(offsets, 6, async (off) => {
      const { data, error } = await sb
        .from('sat_questions')
        .select('id, updated_at, fix_count')
        .order('id', { ascending: true })
        .range(off, off + SAT_PAGE_SIZE - 1);
      if (error || !data) return [];
      return data as Array<{
        id: string;
        updated_at?: string | null;
        fix_count?: number | null;
      }>;
    });

    const rows: ManifestRow[] = [];
    for (const page of pages) {
      for (const r of page) {
        const id = String(r.id);
        rows.push({
          id,
          updatedAt: typeof r.updated_at === 'string' ? r.updated_at : '',
          fixCount: typeof r.fix_count === 'number' && r.fix_count > 0 ? r.fix_count : 0,
          hasVisual: visualIds.has(id),
        });
      }
    }
    return { available: true, rows };
  } catch {
    return { available: false, rows: [] };
  }
}

async function fetchManifest(): Promise<{
  available: boolean;
  viaApi: boolean;
  rows: ManifestRow[];
}> {
  if (typeof window !== 'undefined') {
    try {
      const res = await fetch('/api/sat/questions?mode=manifest', {
        cache: 'no-store',
      });
      if (res.ok) {
        const json = (await res.json()) as {
          available?: boolean;
          rows?: ManifestRow[];
        };
        if (json.available && Array.isArray(json.rows)) {
          return { available: true, viaApi: true, rows: json.rows };
        }
      }
    } catch {
      // Fallback to direct Supabase query below
    }
  }

  const direct = await fetchManifestDirect();
  return { available: direct.available, viaApi: false, rows: direct.rows };
}

async function fetchIndexPage(params: {
  offset: number;
  limit: number;
  preferApi: boolean;
  visualDocIds: ReadonlySet<string>;
}): Promise<{
  items: SATQuestion[];
  docIds: string[];
  fixCounts: Record<string, number>;
  updatedAtById: Record<string, string>;
}> {
  const { offset, limit, preferApi, visualDocIds } = params;

  if (preferApi && typeof window !== 'undefined') {
    try {
      const res = await fetch(
        `/api/sat/questions?mode=index&offset=${offset}&limit=${limit}`,
        { cache: 'no-store' }
      );
      if (res.ok) {
        const json = (await res.json()) as {
          available?: boolean;
          items?: SATQuestion[];
          docIds?: string[];
          fixCounts?: Record<string, number>;
          updatedAtById?: Record<string, string>;
        };
        if (json.available && Array.isArray(json.items)) {
          const docIds = json.docIds || [];
          const items = json.items.map((item, idx) => {
            const docId = docIds[idx] || sanitizeDocId(item.id);
            const hasVisual = Boolean(item.hasVisualAsset || visualDocIds.has(docId));
            return {
              ...item,
              hasVisualAsset: hasVisual,
              needsHydration: item.format === 'mcq' || hasVisual,
            };
          });
          return {
            items,
            docIds,
            fixCounts: json.fixCounts || {},
            updatedAtById: json.updatedAtById || {},
          };
        }
      }
    } catch {
      // Fallback to direct Supabase query below
    }
  }

  if (!isSupabaseConfigured || !supabase) {
    return { items: [], docIds: [], fixCounts: {}, updatedAtById: {} };
  }

  const { data, error } = await supabase
    .from('sat_questions')
    .select(SAT_LEAN_INDEX_SELECT)
    .order('id', { ascending: true })
    .range(offset, offset + limit - 1);

  if (error || !data) {
    return { items: [], docIds: [], fixCounts: {}, updatedAtById: {} };
  }

  const items: SATQuestion[] = [];
  const docIds: string[] = [];
  const fixCounts: Record<string, number> = {};
  const updatedAtById: Record<string, string> = {};

  for (const rawRow of data as unknown as Record<string, unknown>[]) {
    const mapped = mapLeanRowToQuestion(rawRow, visualDocIds);
    items.push(mapped.question);
    docIds.push(mapped.docId);
    if (mapped.fixCount > 0) {
      fixCounts[mapped.question.id] = mapped.fixCount;
    }
    if (mapped.updatedAt) {
      updatedAtById[mapped.docId] = mapped.updatedAt;
    }
  }

  return { items, docIds, fixCounts, updatedAtById };
}

/**
 * Hydrates full question payloads (choices A-D, passages, rationales, and baked images)
 * on demand for a small batch of selected or inspected question IDs (~80-150ms).
 */
export async function hydrateSatQuestionsByIds(rawIds: string[]): Promise<{
  questions: SATQuestion[];
  fixCounts: Record<string, number>;
  updatedAtById: Record<string, string>;
}> {
  const uniqueIds = Array.from(
    new Set(rawIds.map((id) => id.trim()).filter(Boolean))
  );
  if (uniqueIds.length === 0) {
    return { questions: [], fixCounts: {}, updatedAtById: {} };
  }

  if (typeof window !== 'undefined') {
    try {
      const chunks: string[][] = [];
      for (let i = 0; i < uniqueIds.length; i += 150) {
        chunks.push(uniqueIds.slice(i, i + 150));
      }

      const apiBatches = await runWithConcurrency(chunks, 3, async (chunk) => {
        const res = await fetch('/api/sat/questions', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ids: chunk }),
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return (await res.json()) as {
          questions?: SATQuestion[];
          fixCounts?: Record<string, number>;
          updatedAtById?: Record<string, string>;
        };
      });

      const mergedQuestions: SATQuestion[] = [];
      const fixCounts: Record<string, number> = {};
      const updatedAtById: Record<string, string> = {};
      for (const b of apiBatches) {
        if (Array.isArray(b.questions)) mergedQuestions.push(...b.questions);
        if (b.fixCounts) Object.assign(fixCounts, b.fixCounts);
        if (b.updatedAtById) Object.assign(updatedAtById, b.updatedAtById);
      }
      return { questions: mergedQuestions, fixCounts, updatedAtById };
    } catch {
      // Fallback to direct Supabase query below
    }
  }

  if (!isSupabaseConfigured || !supabase) {
    return { questions: [], fixCounts: {}, updatedAtById: {} };
  }
  const sb = supabase;

  const docIdChunks: string[][] = [];
  const cleanIds = Array.from(new Set(uniqueIds.map(sanitizeDocId)));
  for (let i = 0; i < cleanIds.length; i += 40) {
    docIdChunks.push(cleanIds.slice(i, i + 40));
  }

  const pages = await runWithConcurrency(docIdChunks, 4, async (chunk) => {
    const { data, error } = await sb
      .from('sat_questions')
      .select('id, fix_count, updated_at, payload')
      .in('id', chunk);
    if (error || !data) return [];
    return data as Record<string, unknown>[];
  });

  const questions: SATQuestion[] = [];
  const fixCounts: Record<string, number> = {};
  const updatedAtById: Record<string, string> = {};

  for (const page of pages) {
    for (const row of page) {
      const mapped = mapFullRowToQuestion(row);
      if (!mapped) continue;
      questions.push(mapped.question);
      if (mapped.fixCount > 0) {
        fixCounts[mapped.question.id] = mapped.fixCount;
      }
      if (mapped.updatedAt) {
        updatedAtById[mapped.docId] = mapped.updatedAt;
      }
    }
  }

  return { questions, fixCounts, updatedAtById };
}

/**
 * Fast 3-stage public SAT bank sync:
 * 1. Fetches lightweight manifest (~40KB) to diff against IndexedDB cache.
 * 2. When cached: hydrates ONLY changed/new rows (0 payload download when unchanged!).
 * 3. When cold: fetches lean text index pages in parallel without base64 blobs
 *    and emits `onBatch` progressively as each chunk arrives.
 */
export async function syncPublicSatQuestionsFast(options?: {
  cached?: CloudSatBankCache | null;
  onBatch?: (update: SatSyncBatchUpdate) => void;
}): Promise<SatPublicLoadResult> {
  const cached = options?.cached || null;
  const onBatch = options?.onBatch;

  const manifest = await fetchManifest();
  if (!manifest.available) {
    return {
      questions: [],
      docIds: new Set(),
      fixCounts: {},
      updatedAtById: {},
      available: false,
    };
  }

  const serverDocIds = new Set<string>();
  const serverFixCounts: Record<string, number> = {};
  const serverUpdatedAtById: Record<string, string> = {};
  const visualDocIds = new Set<string>();
  const manifestByDocId = new Map<string, ManifestRow>();

  for (const r of manifest.rows) {
    serverDocIds.add(r.id);
    manifestByDocId.set(r.id, r);
    if (r.updatedAt) serverUpdatedAtById[r.id] = r.updatedAt;
    if (r.hasVisual) visualDocIds.add(r.id);
  }

  // Build lookup of cached cloud questions by sanitized docId
  const cachedByDocId = new Map<string, SATQuestion>();
  if (cached && cached.questions.length > 0) {
    for (const q of cached.questions) {
      cachedByDocId.set(sanitizeDocId(q.id), q);
    }
  }

  if (manifest.rows.length === 0) {
    return {
      questions: [],
      docIds: serverDocIds,
      fixCounts: serverFixCounts,
      updatedAtById: serverUpdatedAtById,
      available: true,
      upToDate: true,
    };
  }

  // Delta check when we have an IndexedDB cache
  if (cached && cachedByDocId.size > 0) {
    const toFetchIds: string[] = [];
    const keptQuestions: SATQuestion[] = [];

    for (const row of manifest.rows) {
      const cachedQ = cachedByDocId.get(row.id);
      const cachedUpdated = cached.updatedAtById?.[row.id] || '';
      const cachedFixCount = cachedQ ? cached.fixCounts?.[cachedQ.id] || 0 : 0;

      if (
        !cachedQ ||
        (row.updatedAt && row.updatedAt !== cachedUpdated) ||
        row.fixCount !== cachedFixCount
      ) {
        toFetchIds.push(row.id);
      } else {
        const hasVisual = Boolean(cachedQ.hasVisualAsset || row.hasVisual);
        keptQuestions.push(
          hasVisual !== Boolean(cachedQ.hasVisualAsset)
            ? { ...cachedQ, hasVisualAsset: hasVisual }
            : cachedQ
        );
        if (row.fixCount > 0) {
          serverFixCounts[cachedQ.id] = row.fixCount;
        }
      }
    }

    if (toFetchIds.length === 0) {
      return {
        questions: keptQuestions,
        docIds: serverDocIds,
        fixCounts: serverFixCounts,
        updatedAtById: serverUpdatedAtById,
        available: true,
        upToDate: true,
      };
    }

    // Small delta update: fetch ONLY modified/added rows directly (~100ms)
    if (toFetchIds.length <= 160) {
      const hydrated = await hydrateSatQuestionsByIds(toFetchIds);
      const mergedQuestions = [...hydrated.questions, ...keptQuestions];
      Object.assign(serverFixCounts, hydrated.fixCounts);
      return {
        questions: mergedQuestions,
        docIds: serverDocIds,
        fixCounts: serverFixCounts,
        updatedAtById: serverUpdatedAtById,
        available: true,
        upToDate: false,
      };
    }
  }

  // Cold sync (or massive delta): parallel lean index fetching with progressive batch updates
  const totalCount = manifest.rows.length;
  const offsets: number[] = [];
  for (let off = 0; off < totalCount; off += SAT_PAGE_SIZE) {
    offsets.push(off);
  }

  const accumulatedByDocId = new Map<string, SATQuestion>();
  const accumulatedFixCounts: Record<string, number> = { ...serverFixCounts };
  let loadedCount = 0;

  await runWithConcurrency(offsets, 4, async (off) => {
    const page = await fetchIndexPage({
      offset: off,
      limit: SAT_PAGE_SIZE,
      preferApi: manifest.viaApi,
      visualDocIds,
    });

    for (let i = 0; i < page.items.length; i++) {
      const item = page.items[i];
      const docId = page.docIds[i] || sanitizeDocId(item.id);
      const cachedQ = cachedByDocId.get(docId);
      const manifestRow = manifestByDocId.get(docId);

      // Preserve already-hydrated full cache if row updated_at didn't change
      if (
        cachedQ &&
        !cachedQ.needsHydration &&
        manifestRow &&
        manifestRow.updatedAt === (cached?.updatedAtById?.[docId] || '')
      ) {
        accumulatedByDocId.set(docId, cachedQ);
      } else {
        accumulatedByDocId.set(docId, item);
      }
      if (page.fixCounts[item.id]) {
        accumulatedFixCounts[item.id] = page.fixCounts[item.id];
      } else if (manifestRow && manifestRow.fixCount > 0) {
        accumulatedFixCounts[item.id] = manifestRow.fixCount;
      }
    }

    loadedCount += page.items.length;
    if (onBatch && page.items.length > 0) {
      onBatch({
        questions: Array.from(accumulatedByDocId.values()),
        docIds: serverDocIds,
        fixCounts: { ...accumulatedFixCounts },
        updatedAtById: serverUpdatedAtById,
        progress: {
          loaded: Math.min(totalCount, loadedCount),
          total: totalCount,
        },
      });
    }
  });

  return {
    questions: Array.from(accumulatedByDocId.values()),
    docIds: serverDocIds,
    fixCounts: accumulatedFixCounts,
    updatedAtById: serverUpdatedAtById,
    available: true,
    upToDate: false,
  };
}

export async function fetchPublicSatQuestions(): Promise<SatPublicLoadResult> {
  return syncPublicSatQuestionsFast();
}

export async function upsertPublicSatQuestion(
  question: SATQuestion,
  userId?: string | null
): Promise<boolean> {
  if (!isSupabaseConfigured || !supabase) return false;
  try {
    const docId = sanitizeDocId(question.id);
    const cleanPayload = stripRuntimeQuestionMeta(question);
    const { error } = await supabase.from('sat_questions').upsert(
      {
        id: docId,
        external_id: cleanPayload.externalId || null,
        section: cleanPayload.section,
        domain: cleanPayload.domain,
        difficulty: cleanPayload.difficulty,
        source: cleanPayload.source || 'imported',
        payload: cleanPayload,
        updated_by: userId || null,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'id' }
    );
    return !error;
  } catch {
    return false;
  }
}

export async function savePublicSatQuestions(
  questions: SATQuestion[],
  userId?: string | null
): Promise<number> {
  if (!isSupabaseConfigured || !supabase || questions.length === 0) return 0;
  const sb = supabase;
  try {
    const nowIso = new Date().toISOString();
    const rows = questions.map((rawQ) => {
      const q = stripRuntimeQuestionMeta(rawQ);
      return {
        id: sanitizeDocId(q.id),
        external_id: q.externalId || null,
        section: q.section,
        domain: q.domain,
        difficulty: q.difficulty,
        source: q.source || 'imported',
        payload: q,
        updated_by: userId || null,
        updated_at: nowIso,
      };
    });
    const chunkSize = 100;
    const chunks: typeof rows[] = [];
    for (let i = 0; i < rows.length; i += chunkSize) {
      chunks.push(rows.slice(i, i + chunkSize));
    }

    const counts = await runWithConcurrency(chunks, 3, async (chunk) => {
      const { error } = await sb
        .from('sat_questions')
        .upsert(chunk, { onConflict: 'id' });
      return error ? 0 : chunk.length;
    });
    return counts.reduce((sum, c) => sum + c, 0);
  } catch {
    return 0;
  }
}

export async function deletePublicSatQuestion(questionId: string): Promise<boolean> {
  if (!isSupabaseConfigured || !supabase) return false;
  try {
    const docId = sanitizeDocId(questionId);
    const { error } = await supabase.from('sat_questions').delete().eq('id', docId);
    return !error;
  } catch {
    return false;
  }
}

export async function deletePublicSatQuestionsBatch(questionIds: string[]): Promise<number> {
  if (!isSupabaseConfigured || !supabase || questionIds.length === 0) return 0;
  try {
    const docIds = questionIds.map(sanitizeDocId);
    const { error } = await supabase.from('sat_questions').delete().in('id', docIds);
    return error ? 0 : docIds.length;
  } catch {
    return 0;
  }
}

export async function savePublicSatQuestionFixAndReport(
  updatedQuestion: SATQuestion,
  fixMeta: SatFixReportMeta,
  userId?: string | null
): Promise<boolean> {
  if (!isSupabaseConfigured || !supabase) return false;
  try {
    const docId = sanitizeDocId(updatedQuestion.id);
    const cleanPayload = stripRuntimeQuestionMeta(updatedQuestion);
    const { data: existing } = await supabase
      .from('sat_questions')
      .select('fix_count')
      .eq('id', docId)
      .maybeSingle();

    const nextCount = (existing?.fix_count || 0) + 1;

    const { error } = await supabase.from('sat_questions').upsert(
      {
        id: docId,
        external_id: cleanPayload.externalId || null,
        section: cleanPayload.section,
        domain: cleanPayload.domain,
        difficulty: cleanPayload.difficulty,
        source: cleanPayload.source || 'imported',
        payload: cleanPayload,
        fix_count: nextCount,
        last_fix_meta: fixMeta,
        updated_by: userId || null,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'id' }
    );
    return !error;
  } catch {
    return false;
  }
}

export async function fetchUserSatHistory(userId: string): Promise<{
  sessions: GrindingSession[];
  attempts: QuestionAttempt[];
  targetScore?: number;
  examTheme?: ExamTheme;
}> {
  if (!isSupabaseConfigured || !supabase || !userId) {
    return { sessions: [], attempts: [] };
  }
  try {
    const [sessionsRes, attemptsRes, prefRes] = await Promise.all([
      supabase
        .from('sat_sessions')
        .select('payload')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(100),
      supabase
        .from('sat_attempts')
        .select('payload')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(2000),
      supabase
        .from('sat_user_preferences')
        .select('target_score, exam_theme')
        .eq('user_id', userId)
        .maybeSingle(),
    ]);

    const sessions = (sessionsRes.data || [])
      .map((r) => r.payload as GrindingSession)
      .filter(Boolean);
    const attempts = (attemptsRes.data || [])
      .map((r) => r.payload as QuestionAttempt)
      .filter(Boolean);

    return {
      sessions,
      attempts,
      targetScore:
        typeof prefRes.data?.target_score === 'number'
          ? prefRes.data.target_score
          : undefined,
      examTheme:
        prefRes.data?.exam_theme === 'bluebook' ||
        prefRes.data?.exam_theme === 'pencily'
          ? prefRes.data.exam_theme
          : undefined,
    };
  } catch {
    return { sessions: [], attempts: [] };
  }
}

export async function saveUserSatSessionAndAttempts(
  userId: string,
  session: GrindingSession,
  newAttempts: QuestionAttempt[]
): Promise<void> {
  if (!isSupabaseConfigured || !supabase || !userId) return;
  try {
    await supabase.from('sat_sessions').upsert(
      {
        id: session.id,
        user_id: userId,
        payload: session,
        created_at: session.completedAt || new Date().toISOString(),
      },
      { onConflict: 'id' }
    );

    if (newAttempts.length > 0) {
      const attemptRows = newAttempts.map((a) => ({
        id: a.id,
        user_id: userId,
        session_id: session.id,
        question_id: a.questionId,
        payload: a,
        created_at: a.timestamp || new Date().toISOString(),
      }));
      await supabase
        .from('sat_attempts')
        .upsert(attemptRows, { onConflict: 'id' });
    }
  } catch {
    // Graceful local-first fallback when Supabase tables are not provisioned yet
  }
}

export async function updateUserSatPreferences(
  userId: string,
  prefs: { targetScore?: number; examTheme?: ExamTheme }
): Promise<void> {
  if (!isSupabaseConfigured || !supabase || !userId) return;
  try {
    await supabase.from('sat_user_preferences').upsert(
      {
        user_id: userId,
        ...(prefs.targetScore !== undefined ? { target_score: prefs.targetScore } : {}),
        ...(prefs.examTheme !== undefined ? { exam_theme: prefs.examTheme } : {}),
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'user_id' }
    );
  } catch {
    // Graceful no-op
  }
}

export async function clearUserSatHistory(userId: string): Promise<void> {
  if (!isSupabaseConfigured || !supabase || !userId) return;
  try {
    await Promise.all([
      supabase.from('sat_attempts').delete().eq('user_id', userId),
      supabase.from('sat_sessions').delete().eq('user_id', userId),
    ]);
  } catch {
    // Graceful no-op
  }
}

export function mergeCloudAndLocalSessions(
  cloud: GrindingSession[],
  local: GrindingSession[]
): GrindingSession[] {
  const byId = new Map<string, GrindingSession>();
  for (const s of local) byId.set(s.id, s);
  for (const s of cloud) byId.set(s.id, s);
  return Array.from(byId.values()).sort(
    (a, b) =>
      new Date(b.completedAt).getTime() - new Date(a.completedAt).getTime()
  );
}

export function mergeCloudAndLocalAttempts(
  cloud: QuestionAttempt[],
  local: QuestionAttempt[]
): QuestionAttempt[] {
  const byId = new Map<string, QuestionAttempt>();
  for (const a of local) byId.set(a.id, a);
  for (const a of cloud) byId.set(a.id, a);
  return Array.from(byId.values()).sort(
    (a, b) =>
      new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
  );
}
