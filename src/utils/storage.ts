import { SEED_QUESTIONS } from '../data/seedData';
import { ExamTheme, GrindingSession, QuestionAttempt, SATQuestion } from '../types/sat';

const STORAGE_KEY_V2 = 'bluebook_grind_state_v2';
const LEGACY_STORAGE_KEY_V1 = 'bluebook_grind_state_v1';

export interface PersistedState {
  questions: SATQuestion[];
  attempts: QuestionAttempt[];
  sessions: GrindingSession[];
  targetScore: number;
  studentName: string;
  examTheme: ExamTheme;
}

export function mergeBuiltInQuestions(savedQuestions: SATQuestion[]): SATQuestion[] {
  const imported = savedQuestions.filter((q) => q.source === 'imported');
  const savedBuiltInById = new Map(
    savedQuestions.filter((q) => q.source === 'built-in').map((q) => [q.id, q])
  );
  // Keep any user-attached custom images on built-in questions while pulling latest built-in diagrams
  const mergedBuiltIns = SEED_QUESTIONS.map((seedQ) => {
    const existing = savedBuiltInById.get(seedQ.id);
    if (existing && existing.imageUrl && existing.imageUrl !== seedQ.imageUrl) {
      return { ...seedQ, imageUrl: existing.imageUrl, imageAlt: existing.imageAlt || seedQ.imageAlt };
    }
    return seedQ;
  });
  return [...imported, ...mergedBuiltIns];
}

export function loadPersistedState(): PersistedState {
  try {
    const rawV2 = localStorage.getItem(STORAGE_KEY_V2);
    if (rawV2) {
      const parsed = JSON.parse(rawV2) as Partial<PersistedState>;
      const questions =
        Array.isArray(parsed.questions) && parsed.questions.length > 0
          ? mergeBuiltInQuestions(parsed.questions)
          : SEED_QUESTIONS;
      return {
        questions,
        attempts: Array.isArray(parsed.attempts)
          ? parsed.attempts.filter((a) => !a.id.startsWith('seed-'))
          : [],
        sessions: Array.isArray(parsed.sessions)
          ? parsed.sessions.filter((s) => !s.id.startsWith('seed-'))
          : [],
        targetScore: typeof parsed.targetScore === 'number' ? parsed.targetScore : 1500,
        studentName:
          typeof parsed.studentName === 'string' && parsed.studentName.trim()
            ? parsed.studentName
            : 'SAT Candidate',
        examTheme: parsed.examTheme === 'bluebook' ? 'bluebook' : 'pencily',
      };
    }

    // Smoothly migrate v1 state: keep any imported questions & real attempts, strip old fake seed history
    const rawV1 = localStorage.getItem(LEGACY_STORAGE_KEY_V1);
    if (rawV1) {
      const parsed = JSON.parse(rawV1) as Partial<PersistedState>;
      const importedQuestions = Array.isArray(parsed.questions)
        ? parsed.questions.filter((q) => q.source === 'imported')
        : [];
      const realAttempts = Array.isArray(parsed.attempts)
        ? parsed.attempts.filter((a) => !a.id.startsWith('seed-'))
        : [];
      const realSessions = Array.isArray(parsed.sessions)
        ? parsed.sessions.filter((s) => !s.id.startsWith('seed-'))
        : [];

      const migrated: PersistedState = {
        questions: [...importedQuestions, ...SEED_QUESTIONS],
        attempts: realAttempts,
        sessions: realSessions,
        targetScore: typeof parsed.targetScore === 'number' ? parsed.targetScore : 1500,
        studentName:
          typeof parsed.studentName === 'string' && parsed.studentName.trim()
            ? parsed.studentName
            : 'SAT Candidate',
        examTheme: 'pencily',
      };
      savePersistedState(migrated);
      localStorage.removeItem(LEGACY_STORAGE_KEY_V1);
      return migrated;
    }
  } catch {
    // Fallback to clean empty state if storage is unavailable
  }

  return {
    questions: SEED_QUESTIONS,
    attempts: [],
    sessions: [],
    targetScore: 1500,
    studentName: 'SAT Candidate',
    examTheme: 'pencily',
  };
}

export function savePersistedState(state: PersistedState): void {
  try {
    // Always keep attempts, sessions, theme, and built-in question overrides safe in localStorage.
    // Large imported question banks (2,000+ Qs) are persisted in IndexedDB via localDb.ts.
    const serialized = JSON.stringify(state);
    if (serialized.length <= 2_500_000) {
      localStorage.setItem(STORAGE_KEY_V2, serialized);
    } else {
      const compactState: PersistedState = {
        ...state,
        questions: state.questions.filter((q) => q.source === 'built-in'),
      };
      localStorage.setItem(STORAGE_KEY_V2, JSON.stringify(compactState));
    }
  } catch {
    // Fallback: persist core analytics/settings without oversized imported bank
    try {
      const compactState: PersistedState = {
        ...state,
        questions: state.questions.filter((q) => q.source === 'built-in'),
      };
      localStorage.setItem(STORAGE_KEY_V2, JSON.stringify(compactState));
    } catch {
      // Ignore storage quota errors gracefully
    }
  }
}
