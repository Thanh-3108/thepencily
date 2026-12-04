import { supabase, isSupabaseConfigured } from '@/lib/supabaseClient';
import {
  ExamTheme,
  GrindingSession,
  QuestionAttempt,
  SATQuestion,
} from '../types/sat';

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
  available: boolean;
}

export async function fetchPublicSatQuestions(): Promise<SatPublicLoadResult> {
  if (!isSupabaseConfigured || !supabase) {
    return { questions: [], docIds: new Set(), fixCounts: {}, available: false };
  }
  try {
    const allRows: Record<string, unknown>[] = [];
    const PAGE_SIZE = 1000;
    for (let offset = 0; offset < 20000; offset += PAGE_SIZE) {
      const { data, error } = await supabase
        .from('sat_questions')
        .select('*')
        .range(offset, offset + PAGE_SIZE - 1);

      if (error) {
        if (offset === 0) {
          return { questions: [], docIds: new Set(), fixCounts: {}, available: false };
        }
        break;
      }

      const batch = (data || []) as Record<string, unknown>[];
      allRows.push(...batch);
      if (batch.length < PAGE_SIZE) break;
    }

    const questions: SATQuestion[] = [];
    const docIds = new Set<string>();
    const fixCounts: Record<string, number> = {};

    for (const row of allRows) {
      const payload = row.payload as SATQuestion | null | undefined;
      if (payload && payload.id) {
        questions.push(payload);
        docIds.add(String(row.id));
        if (typeof row.fix_count === 'number' && row.fix_count > 0) {
          fixCounts[payload.id] = row.fix_count;
        }
      } else if (row.id && row.stem) {
        const reconstructed: SATQuestion = {
          id: String(row.id),
          externalId: String(row.external_id || row.id),
          assessment: String(row.assessment || 'SAT'),
          section: row.section as SATQuestion['section'],
          domain: row.domain as SATQuestion['domain'],
          skill: String(row.skill || ''),
          difficulty: row.difficulty as SATQuestion['difficulty'],
          format: (row.format as SATQuestion['format']) || 'mcq',
          passage: typeof row.passage === 'string' ? row.passage : undefined,
          imageUrl: typeof row.image_url === 'string' ? row.image_url : undefined,
          imageAlt: typeof row.image_alt === 'string' ? row.image_alt : undefined,
          stem: String(row.stem),
          choices: Array.isArray(row.choices) ? (row.choices as SATQuestion['choices']) : [],
          correctAnswer: String(row.correct_answer || ''),
          rationale: String(row.rationale || ''),
          source: (row.source as SATQuestion['source']) || 'imported',
          importedAt: typeof row.imported_at === 'string' ? row.imported_at : undefined,
        };
        questions.push(reconstructed);
        docIds.add(String(row.id));
        if (typeof row.fix_count === 'number' && row.fix_count > 0) {
          fixCounts[reconstructed.id] = row.fix_count;
        }
      }
    }
    return { questions, docIds, fixCounts, available: true };
  } catch {
    return { questions: [], docIds: new Set(), fixCounts: {}, available: false };
  }
}

export async function upsertPublicSatQuestion(
  question: SATQuestion,
  userId?: string | null
): Promise<boolean> {
  if (!isSupabaseConfigured || !supabase) return false;
  try {
    const docId = sanitizeDocId(question.id);
    const { error } = await supabase.from('sat_questions').upsert(
      {
        id: docId,
        external_id: question.externalId || null,
        section: question.section,
        domain: question.domain,
        difficulty: question.difficulty,
        source: question.source || 'imported',
        payload: question,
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
  try {
    const rows = questions.map((q) => ({
      id: sanitizeDocId(q.id),
      external_id: q.externalId || null,
      section: q.section,
      domain: q.domain,
      difficulty: q.difficulty,
      source: q.source || 'imported',
      payload: q,
      updated_by: userId || null,
      updated_at: new Date().toISOString(),
    }));
    const chunkSize = 100;
    let saved = 0;
    for (let i = 0; i < rows.length; i += chunkSize) {
      const chunk = rows.slice(i, i + chunkSize);
      const { error } = await supabase
        .from('sat_questions')
        .upsert(chunk, { onConflict: 'id' });
      if (!error) saved += chunk.length;
    }
    return saved;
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
    const { data: existing } = await supabase
      .from('sat_questions')
      .select('fix_count')
      .eq('id', docId)
      .maybeSingle();

    const nextCount = (existing?.fix_count || 0) + 1;

    const { error } = await supabase.from('sat_questions').upsert(
      {
        id: docId,
        external_id: updatedQuestion.externalId || null,
        section: updatedQuestion.section,
        domain: updatedQuestion.domain,
        difficulty: updatedQuestion.difficulty,
        source: updatedQuestion.source || 'imported',
        payload: updatedQuestion,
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
