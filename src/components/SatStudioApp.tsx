"use client";

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { usePencily } from '@/context/PencilyContext';
import { AnalyticsView } from './AnalyticsView';
import { BluebookExam } from './BluebookExam';
import { PracticeHub } from './PracticeHub';
import { QuestionBankView } from './QuestionBankView';
import { PencilyAssistantLauncher } from './PencilyAssistantDrawer';
import { SATAssistantDrawer } from './SATAssistantDrawer';
import { AppTab, TopNav } from './TopNav';
import {
  ExamTheme,
  GrindingSession,
  PracticeConfig,
  QuestionAttempt,
  SATQuestion,
  SatUser,
} from '../types/sat';
import {
  clearUserSatHistory,
  deletePublicSatQuestion,
  deletePublicSatQuestionsBatch,
  deriveStudentDisplayName,
  fetchUserSatHistory,
  hydrateSatQuestionsByIds,
  mergeCloudAndLocalAttempts,
  mergeCloudAndLocalSessions,
  sanitizeDocId,
  savePublicSatQuestionFixAndReport,
  savePublicSatQuestions,
  saveUserSatSessionAndAttempts,
  SatSyncProgress,
  syncPublicSatQuestionsFast,
  updateUserSatPreferences,
  upsertPublicSatQuestion,
} from '../utils/satSupabaseSync';
import { mergeImportedQuestionsNoDuplicates } from '../utils/bankCleanup';
import {
  loadCloudSatBankCache,
  loadImportedQuestionsFromDb,
  patchCloudSatBankCache,
  saveCloudSatBankCache,
  saveImportedQuestionsToDb,
} from '../utils/localDb';
import { calculateRollingScore } from '../utils/scoring';
import {
  loadPersistedState,
  mergeBuiltInQuestions,
  savePersistedState,
} from '../utils/storage';

interface FixMeta {
  issueSummary: string;
  resolutionSummary: string;
  previousAnswer: string;
  newAnswer: string;
  updatedFields: string[];
}

function mergeCloudQuestionWithLocalVisuals(
  cloudQ: SATQuestion,
  localMatch?: SATQuestion
): SATQuestion {
  if (!localMatch) return cloudQ;
  return {
    ...cloudQ,
    imageUrl: cloudQ.imageUrl || localMatch.imageUrl,
    imageAlt: cloudQ.imageAlt || localMatch.imageAlt,
    figureRegion: localMatch.figureRegion,
    promptRegions: localMatch.promptRegions,
    rationaleRegions: localMatch.rationaleRegions,
    choices: cloudQ.choices.map((c) => {
      const origChoice = localMatch.choices.find((lc) => lc.label === c.label);
      return origChoice?.imageRegion ? { ...c, imageRegion: origChoice.imageRegion } : c;
    }),
  };
}

export function SatStudioApp() {
  const router = useRouter();
  const { user: pencilyUser, isLoggedIn, authChecked, logout } = usePencily();
  const initialState = useMemo(() => loadPersistedState(), []);

  const [questions, setQuestions] = useState<SATQuestion[]>(initialState.questions);
  const [dbHydrated, setDbHydrated] = useState(false);
  const [attempts, setAttempts] = useState<QuestionAttempt[]>(initialState.attempts);
  const [sessions, setSessions] = useState<GrindingSession[]>(initialState.sessions);
  const [targetScore, setTargetScore] = useState<number>(initialState.targetScore);
  const [studentName, setStudentName] = useState<string>(initialState.studentName);
  const [examTheme, setExamTheme] = useState<ExamTheme>(initialState.examTheme);

  const [activeTab, setActiveTab] = useState<AppTab>('practice');
  const [activeSession, setActiveSession] = useState<{
    config: PracticeConfig;
    questions: SATQuestion[];
  } | null>(null);

  const satUser: SatUser | null = useMemo(() => {
    if (!isLoggedIn || !pencilyUser?.id) return null;
    return {
      uid: pencilyUser.id,
      email: pencilyUser.email || null,
      displayName: pencilyUser.name || null,
    };
  }, [isLoggedIn, pencilyUser]);

  const isAdmin =
    pencilyUser?.platformRole === 'admin' ||
    pencilyUser?.platformRole === 'academic' ||
    pencilyUser?.role === 'admin' ||
    pencilyUser?.role === 'academic';
  const authReady = true;

  const [cloudDocIds, setCloudDocIds] = useState<Set<string>>(new Set());
  const [cloudFixCounts, setCloudFixCounts] = useState<Record<string, number>>({});
  const [isSyncingCloud, setIsSyncingCloud] = useState(false);
  const [isLoadingCloudBank, setIsLoadingCloudBank] = useState(false);
  const [cloudSyncProgress, setCloudSyncProgress] = useState<SatSyncProgress | null>(null);
  const [cloudSyncNote, setCloudSyncNote] = useState<string>('');
  const [accountSyncNote, setAccountSyncNote] = useState<string>('');
  const questionsRef = useRef<SATQuestion[]>(questions);
  const cloudDocIdsRef = useRef<Set<string>>(cloudDocIds);
  const cloudUpdatedAtRef = useRef<Record<string, string>>({});
  const hydrationInFlightRef = useRef<Map<string, Promise<void>>>(new Map());

  useEffect(() => {
    questionsRef.current = questions;
    cloudDocIdsRef.current = cloudDocIds;
  }, [questions, cloudDocIds]);

  const [assistantOpen, setAssistantOpen] = useState(false);
  const [assistantQuestionId, setAssistantQuestionId] = useState<string | null>(null);

  const assistantQuestion = useMemo(
    () =>
      assistantQuestionId
        ? questions.find((q) => q.id === assistantQuestionId) || null
        : null,
    [questions, assistantQuestionId]
  );

  const effectiveStudentName = useMemo(
    () => deriveStudentDisplayName(satUser?.email, satUser?.displayName, studentName),
    [satUser, studentName]
  );

  const hydrateQuestionsByIds = async (rawIds: string[]): Promise<SATQuestion[]> => {
    const cleanRequested = Array.from(new Set(rawIds.map((id) => id.trim()).filter(Boolean)));
    if (cleanRequested.length === 0) return [];

    // Wait on any already in-flight hydration requests for overlapping IDs
    const waitPromises: Promise<void>[] = [];
    const missingIds: string[] = [];

    for (const id of cleanRequested) {
      const existing = questionsRef.current.find(
        (q) => q.id === id || sanitizeDocId(q.id) === sanitizeDocId(id)
      );
      if (existing && !existing.needsHydration) continue;

      const inFlight = hydrationInFlightRef.current.get(id);
      if (inFlight) {
        waitPromises.push(inFlight);
      } else {
        missingIds.push(id);
      }
    }

    if (missingIds.length > 0) {
      const fetchPromise = (async () => {
        const res = await hydrateSatQuestionsByIds(missingIds);
        if (res.questions.length > 0) {
          const hydratedById = new Map<string, SATQuestion>();
          for (const hq of res.questions) {
            hydratedById.set(hq.id, hq);
            hydratedById.set(sanitizeDocId(hq.id), hq);
          }

          setQuestions((prev) =>
            prev.map((q) => {
              const match = hydratedById.get(q.id) || hydratedById.get(sanitizeDocId(q.id));
              return match ? mergeCloudQuestionWithLocalVisuals(match, q) : q;
            })
          );

          setActiveSession((prev) =>
            prev
              ? {
                  ...prev,
                  questions: prev.questions.map((q) => {
                    const match =
                      hydratedById.get(q.id) || hydratedById.get(sanitizeDocId(q.id));
                    return match ? mergeCloudQuestionWithLocalVisuals(match, q) : q;
                  }),
                }
              : null
          );

          if (Object.keys(res.fixCounts).length > 0) {
            setCloudFixCounts((prev) => ({ ...prev, ...res.fixCounts }));
          }
          if (Object.keys(res.updatedAtById).length > 0) {
            cloudUpdatedAtRef.current = {
              ...cloudUpdatedAtRef.current,
              ...res.updatedAtById,
            };
          }

          void patchCloudSatBankCache({
            upsertQuestions: res.questions,
            fixCountsPatch: res.fixCounts,
            updatedAtPatch: res.updatedAtById,
            sanitizeId: sanitizeDocId,
          });
        }
      })();

      for (const id of missingIds) {
        hydrationInFlightRef.current.set(id, fetchPromise);
      }
      try {
        await fetchPromise;
      } finally {
        for (const id of missingIds) {
          if (hydrationInFlightRef.current.get(id) === fetchPromise) {
            hydrationInFlightRef.current.delete(id);
          }
        }
      }
    }

    if (waitPromises.length > 0) {
      await Promise.all(waitPromises);
    }

    const wantedSet = new Set(cleanRequested.map(sanitizeDocId));
    return questionsRef.current.filter(
      (q) => wantedSet.has(sanitizeDocId(q.id)) || cleanRequested.includes(q.id)
    );
  };

  useEffect(() => {
    if (assistantOpen && assistantQuestion?.needsHydration) {
      void hydrateQuestionsByIds([assistantQuestion.id]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [assistantOpen, assistantQuestion?.id, assistantQuestion?.needsHydration]);

  // Boot SAT Question Bank: instant IndexedDB hydration (<100ms) + fast delta/parallel Supabase sync
  useEffect(() => {
    let active = true;

    const bootBank = async () => {
      const [cloudCache, dbImported] = await Promise.all([
        loadCloudSatBankCache(),
        loadImportedQuestionsFromDb(),
      ]);
      if (!active) return;

      const localImportedOnly = Array.isArray(dbImported) ? dbImported : [];
      if (cloudCache && cloudCache.questions.length > 0) {
        const cachedDocSet = new Set(cloudCache.docIds);
        cloudUpdatedAtRef.current = cloudCache.updatedAtById || {};
        setCloudDocIds(cachedDocSet);
        setCloudFixCounts(cloudCache.fixCounts || {});

        const cloudByDocId = new Map(
          cloudCache.questions.map((q) => [sanitizeDocId(q.id), q])
        );
        const unsyncedLocal = localImportedOnly.filter(
          (q) => !cloudByDocId.has(sanitizeDocId(q.id))
        );
        setQuestions(mergeBuiltInQuestions([...cloudCache.questions, ...unsyncedLocal]));
      } else if (localImportedOnly.length > 0) {
        setQuestions((prev) => {
          const existingIds = new Set(prev.map((q) => q.id));
          return mergeBuiltInQuestions([
            ...prev.filter((q) => q.source === 'imported'),
            ...localImportedOnly.filter((q) => !existingIds.has(q.id)),
          ]);
        });
      }
      setDbHydrated(true);

      setIsLoadingCloudBank(true);
      const mergeCloudListIntoState = (
        cloudList: SATQuestion[],
        docIdSet: Set<string>,
        fixCountsMap: Record<string, number>
      ) => {
        if (!active) return;
        setCloudDocIds(docIdSet);
        setCloudFixCounts(fixCountsMap);

        setQuestions((prev) => {
          const prevById = new Map(prev.map((q) => [q.id, q]));
          const cloudIds = new Set<string>();
          const cloudMerged = cloudList.map((cq) => {
            cloudIds.add(cq.id);
            cloudIds.add(sanitizeDocId(cq.id));
            return mergeCloudQuestionWithLocalVisuals(cq, prevById.get(cq.id));
          });
          // Keep purely local unsynced imported questions (not yet in server manifest)
          const remainingLocal = prev.filter(
            (q) =>
              q.source === 'imported' &&
              !cloudIds.has(q.id) &&
              !docIdSet.has(sanitizeDocId(q.id))
          );
          return mergeBuiltInQuestions([...cloudMerged, ...remainingLocal]);
        });
      };

      const res = await syncPublicSatQuestionsFast({
        cached: cloudCache,
        onBatch: (batch) => {
          if (!active) return;
          setCloudSyncProgress(batch.progress);
          cloudUpdatedAtRef.current = batch.updatedAtById;
          mergeCloudListIntoState(batch.questions, batch.docIds, batch.fixCounts);
        },
      });

      if (!active) return;
      setIsLoadingCloudBank(false);
      setCloudSyncProgress(null);

      if (!res.available) return;

      cloudUpdatedAtRef.current = res.updatedAtById;
      if (!res.upToDate || !cloudCache) {
        mergeCloudListIntoState(res.questions, res.docIds, res.fixCounts);
        void saveCloudSatBankCache({
          questions: res.questions,
          docIds: Array.from(res.docIds),
          fixCounts: res.fixCounts,
          updatedAtById: res.updatedAtById,
          syncedAt: new Date().toISOString(),
        });
      } else {
        setCloudDocIds(res.docIds);
        setCloudFixCounts(res.fixCounts);
      }
    };

    void bootBank();
    return () => {
      active = false;
    };
  }, []);

  // Sync user's SAT sessions, attempts & preferences with Supabase when signed in
  useEffect(() => {
    if (!satUser?.uid) {
      setAccountSyncNote('');
      return;
    }
    let active = true;
    void fetchUserSatHistory(satUser.uid).then((cloud) => {
      if (!active) return;
      if (cloud.targetScore !== undefined) setTargetScore(cloud.targetScore);
      if (cloud.examTheme) setExamTheme(cloud.examTheme);
      if (cloud.sessions.length > 0) {
        setSessions((prev) => mergeCloudAndLocalSessions(cloud.sessions, prev));
      }
      if (cloud.attempts.length > 0) {
        setAttempts((prev) => mergeCloudAndLocalAttempts(cloud.attempts, prev));
      }
      setAccountSyncNote('Score history synced to your Pencily account.');
    });
    return () => {
      active = false;
    };
  }, [satUser?.uid]);

  // Persist user progress & preferences locally (never serialize 4000+ cloud questions into 5MB localStorage)
  useEffect(() => {
    savePersistedState({
      questions: [],
      attempts,
      sessions,
      targetScore,
      studentName: effectiveStudentName,
      examTheme,
    });
  }, [attempts, sessions, targetScore, effectiveStudentName, examTheme, dbHydrated]);

  const scoreReport = useMemo(
    () => calculateRollingScore(attempts, sessions),
    [attempts, sessions]
  );

  const handleSignIn = () => {
    router.push('/signin?redirect=/sat');
  };

  const handleSignOut = () => {
    logout();
  };

  const handleChangeExamTheme = (nextTheme: ExamTheme) => {
    setExamTheme(nextTheme);
    if (satUser) {
      void updateUserSatPreferences(satUser.uid, { examTheme: nextTheme });
    }
  };

  const handleUpdateTargetScore = (nextScore: number) => {
    setTargetScore(nextScore);
    if (satUser) {
      void updateUserSatPreferences(satUser.uid, { targetScore: nextScore });
    }
  };

  const handleSyncLocalToCloud = async () => {
    if (!satUser || !isAdmin) return;
    const imported = questionsRef.current.filter((q) => q.source === 'imported');
    if (imported.length === 0) return;
    setIsSyncingCloud(true);
    setCloudSyncNote(`Publishing ${imported.length} questions to Supabase...`);
    const saved = await savePublicSatQuestions(imported, satUser.uid);
    if (saved > 0) {
      const nowIso = new Date().toISOString();
      const updatedAtPatch: Record<string, string> = {};
      const nextDocIds = new Set(cloudDocIdsRef.current);
      for (const q of imported) {
        const docId = sanitizeDocId(q.id);
        nextDocIds.add(docId);
        updatedAtPatch[docId] = nowIso;
      }
      setCloudDocIds(nextDocIds);
      void patchCloudSatBankCache({
        upsertQuestions: imported,
        updatedAtPatch,
        sanitizeId: sanitizeDocId,
      });
    }
    setCloudSyncNote(
      saved > 0
        ? `Published ${saved} questions to Supabase Question Bank.`
        : 'Supabase sat_questions table not ready yet; saved locally.'
    );
    setIsSyncingCloud(false);
  };

  const launchPractice = (config: PracticeConfig) => {
    if (config.isAdaptiveSAT) {
      setAssistantOpen(false);
      setActiveSession({ config, questions });
      return;
    }

    let selected: SATQuestion[] = [];
    if (config.explicitQuestions && config.explicitQuestions.length > 0) {
      selected = config.explicitQuestions.slice(0, Math.max(1, config.questionCount));
    } else if (config.questionIds && config.questionIds.length > 0) {
      const idSet = new Set(config.questionIds);
      selected = questions.filter((q) => idSet.has(q.id));
    } else {
      const pool = questions.filter((q) => {
        if (config.section !== 'Mixed' && q.section !== config.section) return false;
        if (config.domain && config.domain !== 'All' && q.domain !== config.domain) return false;
        if (
          config.difficulty &&
          config.difficulty !== 'All' &&
          q.difficulty !== config.difficulty
        ) {
          return false;
        }
        return true;
      });
      const attemptCountMap = new Map<string, number>();
      attempts.forEach((a) => {
        attemptCountMap.set(a.questionId, (attemptCountMap.get(a.questionId) || 0) + 1);
      });
      const sortPool = (list: SATQuestion[]) =>
        [...list].sort((a, b) => {
          if (a.source !== b.source) return a.source === 'imported' ? -1 : 1;
          return (attemptCountMap.get(a.id) || 0) - (attemptCountMap.get(b.id) || 0);
        });

      const targetCount = Math.max(1, config.questionCount);
      if (config.section === 'Mixed') {
        const rwPool = sortPool(pool.filter((q) => q.section === 'Reading and Writing'));
        const mathPool = sortPool(pool.filter((q) => q.section === 'Math'));
        const interleaved: SATQuestion[] = [];
        const maxLen = Math.max(rwPool.length, mathPool.length);
        for (let i = 0; i < maxLen && interleaved.length < targetCount; i++) {
          if (i < rwPool.length && interleaved.length < targetCount) interleaved.push(rwPool[i]);
          if (i < mathPool.length && interleaved.length < targetCount) interleaved.push(mathPool[i]);
        }
        selected = interleaved;
      } else {
        selected = sortPool(pool).slice(0, targetCount);
      }
    }

    if (selected.length === 0) return;

    if (typeof document !== 'undefined') {
      try {
        if (!document.pointerLockElement) {
          const res = document.body.requestPointerLock?.() as unknown as Promise<void> | undefined;
          res?.catch?.(() => {});
        }
      } catch {
        // Graceful fallback
      }

      if (config.lockdownEnabled) {
        const navWithKb = navigator as Navigator & {
          keyboard?: { lock?: (keys?: string[]) => Promise<void> };
        };
        try {
          if (!document.fullscreenElement) {
            void document.documentElement
              .requestFullscreen?.()
              .then(() => {
                void navWithKb.keyboard?.lock?.(['Escape', 'F11', 'KeyW', 'KeyT']).catch(() => {});
              })
              .catch(() => {});
          } else {
            void navWithKb.keyboard?.lock?.(['Escape', 'F11', 'KeyW', 'KeyT']).catch(() => {});
          }
        } catch {
          // Ignore fullscreen rejection
        }
      }
    }

    setAssistantOpen(false);
    setActiveSession({ config, questions: selected });

    const needsHydrationIds = selected
      .filter((q) => q.needsHydration)
      .map((q) => q.id);
    if (needsHydrationIds.length > 0) {
      void hydrateQuestionsByIds(needsHydrationIds);
    }
  };

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1' && !activeSession && questions.length > 0) {
      launchPractice({
        title: 'Mixed SAT Grind (6Q)',
        mode: 'grind',
        section: 'Mixed',
        domain: 'All',
        difficulty: 'All',
        questionCount: 6,
        timerMinutes: 12,
        lockdownEnabled: params.get('lockdown') === '1',
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleCompleteSession = (
    newAttempts: QuestionAttempt[],
    session: GrindingSession
  ) => {
    setAttempts((prev) => [...prev, ...newAttempts]);
    setSessions((prev) => [...prev, session]);

    if (satUser) {
      void saveUserSatSessionAndAttempts(satUser.uid, session, newAttempts).then(() => {
        setAccountSyncNote(`Saved "${session.title}" to your Pencily account.`);
      });
    }
  };

  const handleImportQuestions = (imported: SATQuestion[]) => {
    const merged = mergeImportedQuestionsNoDuplicates(questionsRef.current, imported);
    setQuestions(merged.nextQuestions);
    void saveImportedQuestionsToDb(merged.nextQuestions);

    if (satUser && isAdmin && merged.toPersist.length > 0) {
      setIsSyncingCloud(true);
      void savePublicSatQuestions(merged.toPersist, satUser.uid)
        .then((saved) => {
          if (saved > 0) {
            const nowIso = new Date().toISOString();
            const updatedAtPatch: Record<string, string> = {};
            const nextDocIds = new Set(cloudDocIdsRef.current);
            for (const q of merged.toPersist) {
              const docId = sanitizeDocId(q.id);
              nextDocIds.add(docId);
              updatedAtPatch[docId] = nowIso;
            }
            setCloudDocIds(nextDocIds);
            void patchCloudSatBankCache({
              upsertQuestions: merged.toPersist,
              updatedAtPatch,
              sanitizeId: sanitizeDocId,
            });
          }
          setCloudSyncNote(
            saved > 0
              ? `Published ${saved} questions to Supabase Question Bank.`
              : 'Saved locally (run SQL migration for Supabase sync).'
          );
        })
        .finally(() => setIsSyncingCloud(false));
    } else if (merged.toPersist.length > 0) {
      setCloudSyncNote(`Imported ${merged.toPersist.length} questions locally.`);
    }
  };

  const handleDeleteQuestion = (id: string) => {
    const cleanId = sanitizeDocId(id);
    setQuestions((prev) => {
      const next = prev.filter((q) => q.id !== id && sanitizeDocId(q.id) !== cleanId);
      void saveImportedQuestionsToDb(next);
      return next;
    });
    if (satUser && isAdmin && cloudDocIds.has(cleanId)) {
      setCloudDocIds((prev) => {
        const next = new Set(prev);
        next.delete(cleanId);
        return next;
      });
      void patchCloudSatBankCache({
        deleteDocIds: [cleanId],
        sanitizeId: sanitizeDocId,
      });
      void deletePublicSatQuestion(id);
    }
  };

  const handleBulkDeleteQuestions = async (ids: string[], label: string): Promise<void> => {
    if (ids.length === 0) return;
    const cleanSet = new Set(ids.map((id) => sanitizeDocId(id)));
    setQuestions((prev) => {
      const next = prev.filter((q) => !cleanSet.has(sanitizeDocId(q.id)));
      void saveImportedQuestionsToDb(next);
      return next;
    });
    if (satUser && isAdmin) {
      const cleanArr = Array.from(cleanSet);
      const deleted = await deletePublicSatQuestionsBatch(cleanArr);
      setCloudDocIds((prev) => {
        const next = new Set(prev);
        for (const cid of cleanSet) next.delete(cid);
        return next;
      });
      void patchCloudSatBankCache({
        deleteDocIds: cleanArr,
        sanitizeId: sanitizeDocId,
      });
      setCloudSyncNote(`Deleted ${deleted || ids.length} ${label}.`);
    } else {
      setCloudSyncNote(`Cleared ${ids.length} local ${label}.`);
    }
  };

  const handleUpdateQuestion = (updated: SATQuestion) => {
    const cleanUpdated: SATQuestion = { ...updated, needsHydration: false };
    setQuestions((prev) => prev.map((q) => (q.id === updated.id ? cleanUpdated : q)));
    setActiveSession((prev) =>
      prev
        ? {
            ...prev,
            questions: prev.questions.map((q) => (q.id === updated.id ? cleanUpdated : q)),
          }
        : null
    );
    if (satUser && isAdmin) {
      const docId = sanitizeDocId(updated.id);
      void patchCloudSatBankCache({
        upsertQuestions: [cleanUpdated],
        updatedAtPatch: { [docId]: new Date().toISOString() },
        sanitizeId: sanitizeDocId,
      });
      void upsertPublicSatQuestion(cleanUpdated, satUser.uid);
    }
  };

  const handleFixQuestion = (updated: SATQuestion, fixMeta: FixMeta) => {
    const cleanUpdated: SATQuestion = { ...updated, needsHydration: false };
    setQuestions((prev) => prev.map((q) => (q.id === updated.id ? cleanUpdated : q)));
    setActiveSession((prev) =>
      prev
        ? {
            ...prev,
            questions: prev.questions.map((q) => (q.id === updated.id ? cleanUpdated : q)),
          }
        : null
    );
    if (satUser && isAdmin) {
      const docId = sanitizeDocId(updated.id);
      void patchCloudSatBankCache({
        upsertQuestions: [cleanUpdated],
        updatedAtPatch: { [docId]: new Date().toISOString() },
        sanitizeId: sanitizeDocId,
      });
      void savePublicSatQuestionFixAndReport(cleanUpdated, fixMeta, satUser.uid);
    }
  };

  const handleResetAnalytics = () => {
    setAttempts([]);
    setSessions([]);
    if (satUser) {
      void clearUserSatHistory(satUser.uid).then(() => {
        setAccountSyncNote('Cleared score history from your account.');
      });
    }
  };

  if (!authChecked) {
    return (
      <div
        aria-busy="true"
        className="min-h-screen bg-[#FAF9F6] flex items-center justify-center p-4"
      >
        <div className="relative w-14 h-14 flex items-center justify-center">
          <div className="absolute inset-0 rounded-full border-[3px] border-stone-200 border-t-[#0F172A] animate-spin" />
          <img
            src="/brand/logo-badge-new.png"
            alt=""
            className="w-8 h-8 object-contain"
          />
        </div>
      </div>
    );
  }

  if (!isLoggedIn) {
    return (
      <div className="min-h-screen bg-[#FAF7EE] text-[#142B44] flex flex-col items-center justify-center p-4 text-center">
        <div className="max-w-md w-full bg-white rounded-3xl p-7 sm:p-9 border border-[#E6DEC8] shadow-pencily-soft space-y-5">
          <div className="mx-auto w-14 h-14 rounded-2xl bg-[#FFF6DC] border border-[#E6DEC8] flex items-center justify-center p-2">
            <img
              src="/brand/logo-badge-new.png"
              alt="The Pencily"
              className="w-full h-full object-contain"
            />
          </div>
          <div className="space-y-1.5">
            <h1 className="text-xl sm:text-2xl font-bold text-[#0F2747]">
              Digital SAT Studio
            </h1>
            <p className="text-xs sm:text-sm text-[#526277] leading-relaxed">
              Vui lòng đăng nhập trước.
            </p>
          </div>
          <div className="flex flex-col gap-2.5 pt-1">
            <button
              type="button"
              onClick={handleSignIn}
              className="w-full py-3 px-5 rounded-full bg-[#F7C644] hover:bg-[#F2B924] text-[#0B1F3A] font-bold text-sm border-[1.5px] border-[#0B1F3A] shadow-pencily-soft transition cursor-pointer"
            >
              Đăng nhập bằng Google để vào SAT →
            </button>
            <button
              type="button"
              onClick={() => router.push('/')}
              className="w-full py-2.5 px-5 rounded-full border border-[#E6DEC8] text-[#0F2747] hover:bg-[#FAF7EE] font-semibold text-xs sm:text-sm transition cursor-pointer"
            >
              Về Trang chủ
            </button>
          </div>
        </div>
        {!assistantOpen && (
          <PencilyAssistantLauncher
            onClick={() => {
              setAssistantQuestionId(null);
              setAssistantOpen(true);
            }}
          />
        )}
        <SATAssistantDrawer
          isOpen={assistantOpen}
          onClose={() => setAssistantOpen(false)}
          activeQuestion={null}
          isAdmin={false}
        />
      </div>
    );
  }

  if (activeSession) {
    return (
      <BluebookExam
        config={activeSession.config}
        questions={activeSession.questions}
        allBankQuestions={questions}
        studentName={effectiveStudentName}
        examTheme={examTheme}
        onChangeExamTheme={handleChangeExamTheme}
        existingAttempts={attempts}
        existingSessions={sessions}
        isAdmin={isAdmin}
        onHydrateQuestions={hydrateQuestionsByIds}
        onCompleteSession={handleCompleteSession}
        onFixQuestion={handleFixQuestion}
        onExit={() => setActiveSession(null)}
        onOpenAnalytics={() => {
          setActiveSession(null);
          setActiveTab('analytics');
        }}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#FAF7EE] text-[#142B44] flex flex-col overflow-x-hidden">
      <TopNav
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onQuickStart={() =>
          launchPractice({
            title: 'Quick Mixed Grind (5Q)',
            mode: 'grind',
            section: 'Mixed',
            domain: 'All',
            difficulty: 'All',
            questionCount: 5,
            timerMinutes: 10,
            lockdownEnabled: false,
          })
        }
        onOpenAssistant={() => {
          setAssistantQuestionId(null);
          setAssistantOpen(true);
        }}
        user={satUser}
        isAdmin={isAdmin}
        authReady={authReady}
        cloudQuestionCount={cloudDocIds.size}
        onSignIn={handleSignIn}
        onSignOut={handleSignOut}
      />

      <div className="flex-1">
        {activeTab === 'practice' && (
          <PracticeHub
            questions={questions}
            sessions={sessions}
            scoreReport={scoreReport}
            targetScore={targetScore}
            user={satUser}
            isAdmin={isAdmin}
            accountSyncNote={accountSyncNote}
            onSignIn={handleSignIn}
            onStartPractice={launchPractice}
            onOpenBank={() => setActiveTab('bank')}
            onOpenAnalytics={() => setActiveTab('analytics')}
          />
        )}

        {activeTab === 'bank' && (
          <QuestionBankView
            questions={questions}
            onImportQuestions={handleImportQuestions}
            onUpdateQuestion={handleUpdateQuestion}
            onDeleteQuestion={handleDeleteQuestion}
            onBulkDeleteQuestions={handleBulkDeleteQuestions}
            onStartPractice={launchPractice}
            user={satUser}
            isAdmin={isAdmin}
            cloudDocIds={cloudDocIds}
            isSyncingCloud={isSyncingCloud}
            isLoadingCloudBank={isLoadingCloudBank}
            cloudSyncProgress={cloudSyncProgress}
            cloudSyncNote={cloudSyncNote}
            onHydrateQuestions={hydrateQuestionsByIds}
            onSignIn={handleSignIn}
            onSignOut={handleSignOut}
            onSyncLocalToCloud={() => void handleSyncLocalToCloud()}
            onOpenAssistantForQuestion={(q) => {
              setAssistantQuestionId(q.id);
              setAssistantOpen(true);
            }}
          />
        )}

        {activeTab === 'analytics' && (
          <AnalyticsView
            scoreReport={scoreReport}
            sessions={sessions}
            targetScore={targetScore}
            user={satUser}
            accountSyncNote={accountSyncNote}
            onSignIn={handleSignIn}
            onUpdateTargetScore={handleUpdateTargetScore}
            onStartPractice={launchPractice}
            onResetAnalytics={handleResetAnalytics}
          />
        )}
      </div>

      {!assistantOpen && (
        <PencilyAssistantLauncher
          onClick={() => {
            setAssistantQuestionId(null);
            setAssistantOpen(true);
          }}
        />
      )}

      <SATAssistantDrawer
        isOpen={assistantOpen}
        onClose={() => setAssistantOpen(false)}
        activeQuestion={assistantQuestion}
        onDetachQuestion={() => setAssistantQuestionId(null)}
        isAdmin={isAdmin}
        onApplyQuestionFix={handleFixQuestion}
      />
    </div>
  );
}
