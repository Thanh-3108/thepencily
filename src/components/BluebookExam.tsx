import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Bookmark,
  Calculator,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  FileText,
  Flag,
  Highlighter,
  MapPin,
  MoreVertical,
  MousePointerClick,
  Palette,
  Pause,
  Play,
  ShieldAlert,
  Strikethrough,
  X,
  XCircle,
  ZoomIn,
} from 'lucide-react';
import {
  AdaptiveRoute,
  ExamTheme,
  GrindingSession,
  HighlightAnnotation,
  PracticeConfig,
  QuestionAttempt,
  SATModuleKey,
  SATQuestion,
} from '../types/sat';
import { checkAnswerCorrect } from '../utils/satBankParser';
import { calculateRollingScore } from '../utils/scoring';
import {
  assembleAdaptiveModule,
  buildAdaptiveScoreBreakdown,
  buildAdaptiveTestPlan,
  determineAdaptiveRoute,
} from '../utils/satAdaptiveEngine';
import { buildAttemptCountMap } from '../utils/satQuestionSampler';
import {
  createInitialProctorState,
  dismissPenaltyModal,
  ProctorState,
  recordProctorIncident,
  toProctorAuditSummary,
} from '../utils/proctorEngine';
import {
  applyPointerDelta,
  applyVirtualSelectionRange,
  clampPointToViewport,
  detectVirtualCursorMode,
  findClickableTarget,
  findScrollableAncestor,
  getCaretPointFromCoords,
  isClickWithinTolerance,
  isSelectableTextTarget,
  selectWordAtCaret,
  type CaretPoint,
  type VirtualCursorMode,
} from '../utils/cursorCage';
import { LockdownProctorOverlay } from './LockdownProctorOverlay';
import { MathCalculatorDrawer } from './MathCalculatorDrawer';
import { MathReferenceModal } from './MathReferenceModal';
import { OwlProctorAuditCard } from './OwlProctorAuditCard';
import { PdfCropImage, PdfRegionStack } from './PdfCropImage';
import { SATAssistantDrawer } from './SATAssistantDrawer';
import {
  SATAdaptiveScoreSummary,
  SATBreakScreen,
  SATExamCheckInScreen,
  SATModuleTransitionScreen,
  SATSectionDirectionsScreen,
} from './SATExamEntryScreens';

interface BluebookExamProps {
  config: PracticeConfig;
  questions: SATQuestion[];
  allBankQuestions?: SATQuestion[];
  studentName: string;
  examTheme: ExamTheme;
  onChangeExamTheme: (theme: ExamTheme) => void;
  existingAttempts: QuestionAttempt[];
  existingSessions: GrindingSession[];
  isAdmin?: boolean;
  onHydrateQuestions?: (ids: string[]) => Promise<SATQuestion[]>;
  onCompleteSession: (
    newAttempts: QuestionAttempt[],
    session: GrindingSession
  ) => void;
  onFixQuestion?: (
    updatedQuestion: SATQuestion,
    fixMeta: {
      issueSummary: string;
      resolutionSummary: string;
      previousAnswer: string;
      newAnswer: string;
      updatedFields: string[];
    }
  ) => void;
  onExit: () => void;
  onOpenAnalytics: () => void;
}

type ExamPhase =
  | 'checkin'
  | 'section-intro'
  | 'active'
  | 'check-work'
  | 'module-transition'
  | 'break'
  | 'results'
  | 'review-rationales';

function formatClock(totalSeconds: number): string {
  const clamped = Math.max(0, totalSeconds);
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

function renderUnderlinedText(text: string, keyPrefix: string): React.ReactNode {
  const parts = text.split(/(<u>[\s\S]*?<\/u>)/g);
  if (parts.length === 1) return text;
  return parts.map((part, idx) => {
    if (part.startsWith('<u>') && part.endsWith('</u>')) {
      return (
        <u
          key={`${keyPrefix}-u-${idx}`}
          className="underline decoration-2 underline-offset-4 decoration-[#0B1F3A]"
        >
          {part.slice(3, -4)}
        </u>
      );
    }
    return <React.Fragment key={`${keyPrefix}-t-${idx}`}>{part}</React.Fragment>;
  });
}

function renderPassageWithHighlights(
  passage: string,
  highlights: HighlightAnnotation[]
): React.ReactNode {
  if (!highlights.length) return renderUnderlinedText(passage, 'p');

  const colorMap: Record<HighlightAnnotation['color'], string> = {
    yellow: 'bg-[#FEF08A] text-[#1A1D24]',
    blue: 'bg-[#BAE6FD] text-[#1A1D24]',
    pink: 'bg-[#FBCFE8] text-[#1A1D24]',
  };

  let segments: Array<{ text: string; highlight?: HighlightAnnotation }> = [
    { text: passage },
  ];

  for (const hl of highlights) {
    if (!hl.text.trim()) continue;
    const nextSegments: typeof segments = [];
    for (const seg of segments) {
      if (seg.highlight) {
        nextSegments.push(seg);
        continue;
      }
      const idx = seg.text.indexOf(hl.text);
      if (idx === -1) {
        nextSegments.push(seg);
      } else {
        if (idx > 0) nextSegments.push({ text: seg.text.slice(0, idx) });
        nextSegments.push({ text: hl.text, highlight: hl });
        const after = seg.text.slice(idx + hl.text.length);
        if (after) nextSegments.push({ text: after });
      }
    }
    segments = nextSegments;
  }

  return segments.map((seg, i) =>
    seg.highlight ? (
      <mark
        key={i}
        title={seg.highlight.note ? `Note: ${seg.highlight.note}` : 'Highlighted text'}
        className={`${colorMap[seg.highlight.color]} rounded-xs px-0.5`}
      >
        {renderUnderlinedText(seg.text, `hl-${i}`)}
      </mark>
    ) : (
      <React.Fragment key={i}>{renderUnderlinedText(seg.text, `seg-${i}`)}</React.Fragment>
    )
  );
}

function renderSPRPreview(val: string): React.ReactNode {
  const trimmed = val.trim();
  if (!trimmed) return <span className="text-[#94A3B8]">—</span>;
  const frac = /^([+-]?\d+(?:\.\d+)?)\/(\d+(?:\.\d+)?)$/.exec(trimmed);
  if (frac) {
    return (
      <span className="inline-flex flex-col items-center leading-none font-mono text-base">
        <span className="border-b border-[#1A1D24] px-1 pb-0.5">{frac[1]}</span>
        <span className="px-1 pt-0.5">{frac[2]}</span>
      </span>
    );
  }
  return <span className="font-mono text-lg font-semibold text-[#1A1D24]">{trimmed}</span>;
}

export const BluebookExam: React.FC<BluebookExamProps> = ({
  config,
  questions,
  allBankQuestions,
  studentName,
  examTheme,
  onChangeExamTheme,
  existingAttempts,
  existingSessions,
  isAdmin = false,
  onHydrateQuestions,
  onCompleteSession,
  onFixQuestion,
  onExit,
  onOpenAnalytics,
}) => {
  const isPencily = examTheme === 'pencily';
  const isAdaptiveSAT = Boolean(config.isAdaptiveSAT);
  const adaptivePlan = useMemo(
    () => (isAdaptiveSAT ? buildAdaptiveTestPlan(config.adaptiveScalePercent ?? 100) : null),
    [isAdaptiveSAT, config.adaptiveScalePercent]
  );
  const fullBankPool = allBankQuestions && allBankQuestions.length > 0 ? allBankQuestions : questions;

  // Adaptive 4-Module MST state — fresh randomized seed per test session (lazily initialized outside render)
  const adaptiveSeedRef = useRef<number>(0);
  const getAdaptiveSeed = () => {
    if (adaptiveSeedRef.current === 0) {
      adaptiveSeedRef.current =
        ((Date.now() ^ Math.floor(Math.random() * 0x7fffffff)) >>> 0) || 17;
    }
    return adaptiveSeedRef.current;
  };
  const historicalAttemptCounts = useMemo(
    () => buildAttemptCountMap(existingAttempts),
    [existingAttempts]
  );
  const adaptiveUsedIdsRef = useRef<Set<string>>(new Set());
  const adaptiveBankUsedRef = useRef<number>(0);
  const adaptiveReserveUsedRef = useRef<number>(0);
  const moduleStartElapsedRef = useRef<number>(0);
  const moduleDurationsRef = useRef<Record<SATModuleKey, number>>({
    'rw-m1': 0,
    'rw-m2': 0,
    'math-m1': 0,
    'math-m2': 0,
  });
  const moduleAttemptsRef = useRef<Record<SATModuleKey, QuestionAttempt[]>>({
    'rw-m1': [],
    'rw-m2': [],
    'math-m1': [],
    'math-m2': [],
  });
  const rwRouteRef = useRef<AdaptiveRoute>('upper');
  const mathRouteRef = useRef<AdaptiveRoute>('upper');
  const moduleAutoSubmittedRef = useRef<string>('');

  const [activeModuleKey, setActiveModuleKey] = useState<SATModuleKey>('rw-m1');
  const [moduleQuestions, setModuleQuestions] = useState<Record<SATModuleKey, SATQuestion[]>>({
    'rw-m1': [],
    'rw-m2': [],
    'math-m1': [],
    'math-m2': [],
  });

  const [phase, setPhase] = useState<ExamPhase>(isAdaptiveSAT ? 'checkin' : 'active');
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [flagged, setFlagged] = useState<Record<string, boolean>>({});
  const [eliminated, setEliminated] = useState<Record<string, Record<string, boolean>>>({});
  const [checkedIds, setCheckedIds] = useState<Record<string, boolean>>({});
  const [eliminatorMode, setEliminatorMode] = useState(false);

  const activeTimerMinutes = useMemo(() => {
    if (!isAdaptiveSAT || !adaptivePlan) return config.timerMinutes;
    return activeModuleKey.startsWith('rw')
      ? adaptivePlan.rwModuleMinutes
      : adaptivePlan.mathModuleMinutes;
  }, [isAdaptiveSAT, adaptivePlan, activeModuleKey, config.timerMinutes]);

  // Per-question time tracking (seconds)
  const [timePerQuestion, setTimePerQuestion] = useState<Record<string, number>>({});
  const [remainingSeconds, setRemainingSeconds] = useState<number>(
    isAdaptiveSAT && adaptivePlan
      ? adaptivePlan.rwModuleMinutes * 60
      : config.timerMinutes > 0
        ? config.timerMinutes * 60
        : 0
  );
  const [elapsedTotalSeconds, setElapsedTotalSeconds] = useState<number>(0);
  const [timerHidden, setTimerHidden] = useState(false);
  const [timerPaused, setTimerPaused] = useState(false);

  // Lockdown & Owl Proctoring State
  const [proctor, setProctor] = useState<ProctorState>(() => ({
    ...createInitialProctorState(Boolean(config.lockdownEnabled), 3),
    cursorCageUsed: typeof document !== 'undefined' && Boolean(document.pointerLockElement),
  }));
  const [isCursorCaged, setIsCursorCaged] = useState<boolean>(
    () => typeof document !== 'undefined' && Boolean(document.pointerLockElement)
  );
  const [perimeterFlash, setPerimeterFlash] = useState<boolean>(false);

  const lastPerimeterAlertMsRef = useRef<number>(0);
  const virtualCursorElRef = useRef<HTMLDivElement | null>(null);
  const virtualCursorRef = useRef<{ x: number; y: number }>({
    x: typeof window !== 'undefined' ? Math.round(window.innerWidth / 2) : 720,
    y: typeof window !== 'undefined' ? Math.round(window.innerHeight / 2) : 420,
  });
  const lastLockTimestampRef = useRef<number>(0);
  const lastUnlockTimestampRef = useRef<number>(0);
  const isMouseDownRef = useRef<boolean>(false);
  const mouseDownPosRef = useRef<{ x: number; y: number } | null>(null);
  const selectionAnchorRef = useRef<CaretPoint | null>(null);
  const lastTextClickRef = useRef<{ time: number; x: number; y: number } | null>(null);
  const intentionalFullscreenExitRef = useRef<boolean>(false);
  const manualUncagedRef = useRef<boolean>(false);
  const [manualUncaged, setManualUncaged] = useState<boolean>(false);
  const pointerLockBlockedRef = useRef<boolean>(false);
  const [pointerLockBlocked, setPointerLockBlocked] = useState<boolean>(false);
  const [cageBannerDismissed, setCageBannerDismissed] = useState<boolean>(false);

  const paintVirtualCursor = (
    x: number,
    y: number,
    mode?: VirtualCursorMode,
    clicking?: boolean
  ) => {
    const el = virtualCursorElRef.current;
    if (!el) return;
    el.style.transform = `translate3d(${x}px, ${y}px, 0)`;
    if (mode !== undefined) {
      el.dataset.mode = mode;
    }
    if (clicking !== undefined) {
      el.dataset.clicking = clicking ? 'true' : 'false';
    }
  };

  // Bluebook utility overlays
  const [directionsOpen, setDirectionsOpen] = useState(false);
  const [navigatorOpen, setNavigatorOpen] = useState(false);
  const [calculatorOpen, setCalculatorOpen] = useState(false);
  const [referenceOpen, setReferenceOpen] = useState(false);
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);
  const [lineReaderOn, setLineReaderOn] = useState(false);
  const [lineReaderY, setLineReaderY] = useState(210);
  const [zoomedImageUrl, setZoomedImageUrl] = useState<string | null>(null);
  const [reportFixOpen, setReportFixOpen] = useState(false);
  const [liveFixToast, setLiveFixToast] = useState<string | null>(null);

  useEffect(() => {
    if (!liveFixToast) return;
    const t = window.setTimeout(() => setLiveFixToast(null), 5000);
    return () => window.clearTimeout(t);
  }, [liveFixToast]);

  // Highlights & Notes
  const [highlights, setHighlights] = useState<HighlightAnnotation[]>([]);
  const [notesDrawerOpen, setNotesDrawerOpen] = useState(false);
  const [pendingSelection, setPendingSelection] = useState<string>('');
  const [pendingSelectionAnchor, setPendingSelectionAnchor] = useState<{
    x: number;
    y: number;
    placement: 'above' | 'below';
  } | null>(null);
  const [pendingNote, setPendingNote] = useState<string>('');

  // Clear floating highlight bar whenever moving between questions, modules, or phases
  useEffect(() => {
    setPendingSelection('');
    setPendingSelectionAnchor(null);
  }, [currentIndex, phase, activeModuleKey]);

  // Draggable split pane percentage (left width 35% - 65%)
  const [splitPercent, setSplitPercent] = useState<number>(50);
  const isDraggingRef = useRef(false);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const startedAtRef = useRef<string>(new Date().toISOString());

  // Final completed session snapshot for Results view
  const [completedSummary, setCompletedSummary] = useState<{
    session: GrindingSession;
    attempts: QuestionAttempt[];
    reviewQuestions: SATQuestion[];
    scoreBefore: number;
    hadPreviousData: boolean;
    hasRWData: boolean;
    hasMathData: boolean;
  } | null>(null);

  const fullBankById = useMemo(
    () => new Map(fullBankPool.map((q) => [q.id, q])),
    [fullBankPool]
  );

  const resolvedModuleQuestions = useMemo(() => {
    if (!isAdaptiveSAT) return moduleQuestions;
    const patchList = (list: SATQuestion[]) =>
      list.map((q) => {
        if (!q.needsHydration) return q;
        const fresh = fullBankById.get(q.id);
        return fresh && !fresh.needsHydration ? fresh : q;
      });
    return {
      'rw-m1': patchList(moduleQuestions['rw-m1']),
      'rw-m2': patchList(moduleQuestions['rw-m2']),
      'math-m1': patchList(moduleQuestions['math-m1']),
      'math-m2': patchList(moduleQuestions['math-m2']),
    };
  }, [isAdaptiveSAT, moduleQuestions, fullBankById]);

  const activeQuestions = useMemo(() => {
    if (!isAdaptiveSAT) return questions;
    if (phase === 'review-rationales' && completedSummary?.reviewQuestions?.length) {
      return completedSummary.reviewQuestions;
    }
    return resolvedModuleQuestions[activeModuleKey];
  }, [isAdaptiveSAT, questions, phase, completedSummary, resolvedModuleQuestions, activeModuleKey]);

  const currentQuestion = activeQuestions[currentIndex];
  const isMath = currentQuestion?.section === 'Math';
  const isBakedPromptImage = Boolean(
    currentQuestion?.imageUrl && currentQuestion?.imageAlt?.startsWith('Math prompt for ')
  );
  const hasStandaloneFigure =
    (Boolean(currentQuestion?.imageUrl) && !isBakedPromptImage) ||
    Boolean(currentQuestion?.figureRegion);
  const showSplitPane =
    Boolean(currentQuestion?.passage) ||
    hasStandaloneFigure ||
    currentQuestion?.format === 'spr';
  const isWarningTime = activeTimerMinutes > 0 && remainingSeconds > 0 && remainingSeconds <= 300;
  const isExamStageActive = phase === 'active' || phase === 'check-work';
  const isProctoringActive = proctor.enabled && isExamStageActive;

  const logIncident = (type: Parameters<typeof recordProctorIncident>[1], detail: string) => {
    setProctor((prev) => {
      const next = recordProctorIncident(prev, type, detail);
      const latestEvent = next.events[0];
      if (latestEvent?.issuedStrike && latestEvent.timePenaltySeconds > 0 && activeTimerMinutes > 0) {
        setRemainingSeconds((sec) => Math.max(0, sec - latestEvent.timePenaltySeconds));
      }
      return next;
    });
  };

  const requestCursorCageNow = (explicitUserClick = false) => {
    if (typeof document === 'undefined') return;
    manualUncagedRef.current = false;
    setManualUncaged(false);
    setCageBannerDismissed(false);
    if (explicitUserClick) {
      pointerLockBlockedRef.current = false;
      setPointerLockBlocked(false);
    }
    // Respect Chromium's short security cooldown for automatic attempts after Esc exits pointer lock
    if (!explicitUserClick && performance.now() - lastUnlockTimestampRef.current < 1300) return;
    try {
      if (!document.pointerLockElement) {
        const clamped = clampPointToViewport(virtualCursorRef.current, {
          width: window.innerWidth,
          height: window.innerHeight,
        });
        virtualCursorRef.current = clamped;
        const res = document.body.requestPointerLock?.() as unknown as Promise<void> | undefined;
        res?.catch?.(() => {
          if (!explicitUserClick) return;
          pointerLockBlockedRef.current = true;
          setPointerLockBlocked(true);
        });
      }
    } catch {
      // Graceful fallback if browser blocks Pointer Lock
    }
  };

  const releaseCursorCageNow = (markManual = true) => {
    if (markManual) {
      manualUncagedRef.current = true;
      setManualUncaged(true);
    }
    isMouseDownRef.current = false;
    mouseDownPosRef.current = null;
    try {
      if (typeof document !== 'undefined' && document.pointerLockElement) {
        document.exitPointerLock?.();
      }
    } catch {
      // Ignore
    }
    setIsCursorCaged(false);
  };

  const engageFullscreenLockdown = () => {
    if (typeof document === 'undefined') return;
    const navWithKb = navigator as Navigator & {
      keyboard?: { lock?: (keys?: string[]) => Promise<void>; unlock?: () => void };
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
  };

  const engageAllLockdownModes = () => {
    // Engage Pointer Lock SYNCHRONOUSLY inside user gesture FIRST before async fullscreen
    if (!manualUncagedRef.current) {
      requestCursorCageNow(true);
    }
    engageFullscreenLockdown();
  };

  const releaseFullscreenOnly = () => {
    if (typeof document === 'undefined') return;
    const navWithKb = navigator as Navigator & {
      keyboard?: { unlock?: () => void };
    };
    try {
      navWithKb.keyboard?.unlock?.();
      if (document.fullscreenElement) {
        intentionalFullscreenExitRef.current = true;
        void document.exitFullscreen?.().catch(() => {});
      }
    } catch {
      // Ignore
    }
  };

  const releaseAllLockdownModes = () => {
    releaseCursorCageNow(false);
    releaseFullscreenOnly();
  };

  // Integrated Exam Timer
  useEffect(() => {
    if (phase !== 'active' && phase !== 'check-work') return;
    if (timerPaused || currentQuestion?.needsHydration) return;

    const interval = window.setInterval(() => {
      setElapsedTotalSeconds((s) => s + 1);
      if (currentQuestion && phase === 'active') {
        setTimePerQuestion((prev) => ({
          ...prev,
          [currentQuestion.id]: (prev[currentQuestion.id] || 0) + 1,
        }));
      }
      if (activeTimerMinutes > 0) {
        setRemainingSeconds((prev) => (prev > 0 ? prev - 1 : 0));
      }
    }, 1000);

    return () => window.clearInterval(interval);
  }, [phase, timerPaused, currentQuestion, activeTimerMinutes]);

  // MANDATORY Cursor Cage Engine (Active on ALL Exam Entries — independent of Owl Proctor Strikes)
  useEffect(() => {
    if (!isExamStageActive) {
      releaseCursorCageNow(false);
      return;
    }

    manualUncagedRef.current = false;
    setManualUncaged(false);
    setCageBannerDismissed(false);

    // Sync initial locked state (if pointer lock was acquired synchronously in launchPractice)
    if (typeof document !== 'undefined' && document.pointerLockElement) {
      setIsCursorCaged(true);
      lastLockTimestampRef.current = performance.now();
      setProctor((prev) => (prev.cursorCageUsed ? prev : { ...prev, cursorCageUsed: true }));
    } else {
      // Attempt entry lock immediately; if browser requires a fresh gesture, first click inside exam locks cleanly
      requestCursorCageNow(false);
    }

    const handleCageKeyDown = (e: KeyboardEvent) => {
      // Escape hatch for Cursor Cage: Shift+Alt+U
      if (e.shiftKey && e.altKey && e.key.toLowerCase() === 'u') {
        e.preventDefault();
        releaseCursorCageNow(true);
      }
    };

    const handleMouseMoveCaged = (e: MouseEvent) => {
      // Let our own synthetic drag mousemoves pass through untouched
      if (!e.isTrusted) return;

      if (document.pointerLockElement) {
        // Block frozen-coordinate real mousemove from confusing drag listeners
        e.stopPropagation();
        const settling = performance.now() - lastLockTimestampRef.current < 140;
        const next = applyPointerDelta(
          virtualCursorRef.current,
          e.movementX,
          e.movementY,
          { width: window.innerWidth, height: window.innerHeight },
          { settling }
        );
        virtualCursorRef.current = next;

        const hovered = document.elementFromPoint(next.x, next.y);
        const mode = detectVirtualCursorMode(hovered);
        paintVirtualCursor(next.x, next.y, mode);

        // Update live text selection while dragging across passage / question text
        if (isMouseDownRef.current) {
          if (selectionAnchorRef.current) {
            const focus = getCaretPointFromCoords(next.x, next.y);
            if (focus) {
              applyVirtualSelectionRange(selectionAnchorRef.current, focus);
            }
          } else {
            // Forward synthetic mousemove during non-text drags (e.g., split-pane resize)
            const dragTarget = hovered || document.body;
            dragTarget.dispatchEvent(
              new MouseEvent('mousemove', {
                bubbles: true,
                cancelable: true,
                view: window,
                clientX: next.x,
                clientY: next.y,
                buttons: 1,
              })
            );
          }
        }
        return;
      }

      // While uncaged, track the real OS cursor so engaging Pointer Lock starts at the exact spot
      virtualCursorRef.current = clampPointToViewport(
        { x: e.clientX, y: e.clientY },
        { width: window.innerWidth, height: window.innerHeight }
      );
    };

    const handlePointerOrMouseDownCaged = (e: MouseEvent | PointerEvent) => {
      if (!e.isTrusted) return;

      // If pointer lock isn't active yet on entry (e.g., dropped during fullscreen transition),
      // auto-engage synchronously on the user's first click WITHOUT swallowing the click!
      if (!document.pointerLockElement) {
        if (
          e.type === 'pointerdown' &&
          !manualUncagedRef.current &&
          !pointerLockBlockedRef.current
        ) {
          const el = e.target as HTMLElement | null;
          if (
            !el?.closest('[data-lockdown-toggle="true"]') &&
            !el?.closest('[data-cage-dismiss="true"]')
          ) {
            virtualCursorRef.current = clampPointToViewport(
              { x: e.clientX, y: e.clientY },
              { width: window.innerWidth, height: window.innerHeight }
            );
            requestCursorCageNow(true);
          }
        }
        return;
      }

      // Block real frozen-cursor mousedown/pointerdown to prevent ghost clicks & focus theft
      e.preventDefault();
      e.stopPropagation();
      e.stopImmediatePropagation();

      if (e.type !== 'mousedown' || e.button !== 0) return;

      const { x, y } = virtualCursorRef.current;
      isMouseDownRef.current = true;
      mouseDownPosRef.current = { x, y };
      selectionAnchorRef.current = null;

      const target = document.elementFromPoint(x, y);
      paintVirtualCursor(x, y, detectVirtualCursorMode(target), true);

      if (!target) return;

      // Support live drag-to-select & double-click word selection on passage/question text
      if (isSelectableTextTarget(target)) {
        const caret = getCaretPointFromCoords(x, y);
        if (caret) {
          const now = performance.now();
          const prevClick = lastTextClickRef.current;
          const isDoubleClick =
            prevClick &&
            now - prevClick.time < 360 &&
            Math.hypot(x - prevClick.x, y - prevClick.y) <= 10;

          if (isDoubleClick) {
            selectWordAtCaret(caret);
            lastTextClickRef.current = null;
          } else {
            selectionAnchorRef.current = caret;
            applyVirtualSelectionRange(caret, caret);
            lastTextClickRef.current = { time: now, x, y };
          }
        }
      } else {
        lastTextClickRef.current = null;
        const focusable = target.closest(
          'input, textarea, select, [contenteditable="true"], button, a[href], [tabindex]'
        ) as HTMLElement | null;
        focusable?.focus?.();
      }

      target.dispatchEvent(
        new MouseEvent('mousedown', {
          bubbles: true,
          cancelable: true,
          view: window,
          clientX: x,
          clientY: y,
          button: 0,
          buttons: 1,
        })
      );
    };

    const handlePointerOrMouseUpCaged = (e: MouseEvent | PointerEvent) => {
      if (!document.pointerLockElement || !e.isTrusted) return;
      e.preventDefault();
      e.stopPropagation();
      e.stopImmediatePropagation();

      if (e.type !== 'mouseup' || e.button !== 0) return;

      const { x, y } = virtualCursorRef.current;
      const downPos = mouseDownPosRef.current;
      const hadTextAnchor = Boolean(selectionAnchorRef.current);
      isMouseDownRef.current = false;
      mouseDownPosRef.current = null;
      selectionAnchorRef.current = null;

      const target = document.elementFromPoint(x, y);
      paintVirtualCursor(x, y, detectVirtualCursorMode(target), false);

      (target || document.body).dispatchEvent(
        new MouseEvent('mouseup', {
          bubbles: true,
          cancelable: true,
          view: window,
          clientX: x,
          clientY: y,
          button: 0,
          buttons: 0,
        })
      );

      // If the user just dragged or double-clicked to highlight text, preserve the selection
      // and open the highlight popover right beside the selected text
      const activeSelectionText = window.getSelection()?.toString().trim() || '';
      if (activeSelectionText.length >= 2 && (hadTextAnchor || isSelectableTextTarget(target))) {
        captureSelectionFromWindow({ x, y });
        return;
      }

      // Fire one clean synthetic click at the virtual cursor if this wasn't a drag gesture
      if (target && isClickWithinTolerance(downPos, { x, y }, 14)) {
        const clickable = findClickableTarget(target);
        if (clickable instanceof HTMLInputElement || clickable instanceof HTMLTextAreaElement) {
          clickable.focus();
          const inputType = clickable instanceof HTMLInputElement ? clickable.type.toLowerCase() : '';
          if (['checkbox', 'radio', 'button', 'submit', 'reset'].includes(inputType)) {
            clickable.click();
          } else {
            clickable.dispatchEvent(
              new MouseEvent('click', {
                bubbles: true,
                cancelable: true,
                view: window,
                clientX: x,
                clientY: y,
                button: 0,
              })
            );
          }
        } else if (clickable instanceof HTMLElement) {
          clickable.focus?.();
          clickable.click();
        } else if (clickable) {
          clickable.dispatchEvent(
            new MouseEvent('click', {
              bubbles: true,
              cancelable: true,
              view: window,
              clientX: x,
              clientY: y,
              button: 0,
            })
          );
        }
      }
    };

    const handleNativeClickSwallowCaged = (e: MouseEvent) => {
      if (!document.pointerLockElement || !e.isTrusted) return;
      // Swallow native clicks fired at the frozen OS pointer position
      e.preventDefault();
      e.stopPropagation();
      e.stopImmediatePropagation();
    };

    const handleWheelCaged = (e: WheelEvent) => {
      if (!document.pointerLockElement || !e.isTrusted) return;
      e.preventDefault();
      e.stopPropagation();

      const { x, y } = virtualCursorRef.current;
      const target = document.elementFromPoint(x, y);
      const scroller = findScrollableAncestor(target, e.deltaX, e.deltaY);
      if (scroller) {
        scroller.scrollBy({ top: e.deltaY, left: e.deltaX, behavior: 'auto' });
      } else {
        window.scrollBy({ top: e.deltaY, left: e.deltaX, behavior: 'auto' });
      }
    };

    const handleResize = () => {
      const clamped = clampPointToViewport(virtualCursorRef.current, {
        width: window.innerWidth,
        height: window.innerHeight,
      });
      virtualCursorRef.current = clamped;
      paintVirtualCursor(clamped.x, clamped.y);
    };

    const handlePointerLockChange = () => {
      const locked = Boolean(document.pointerLockElement);
      setIsCursorCaged(locked);
      if (locked) {
        lastLockTimestampRef.current = performance.now();
        manualUncagedRef.current = false;
        setManualUncaged(false);
        pointerLockBlockedRef.current = false;
        setPointerLockBlocked(false);
        const pos = clampPointToViewport(virtualCursorRef.current, {
          width: window.innerWidth,
          height: window.innerHeight,
        });
        virtualCursorRef.current = pos;
        window.requestAnimationFrame(() => {
          const hovered = document.elementFromPoint(pos.x, pos.y);
          paintVirtualCursor(pos.x, pos.y, detectVirtualCursorMode(hovered), false);
        });
        setProctor((prev) => (prev.cursorCageUsed ? prev : { ...prev, cursorCageUsed: true }));
      } else {
        const heldMs = performance.now() - lastLockTimestampRef.current;
        lastUnlockTimestampRef.current = performance.now();
        isMouseDownRef.current = false;
        mouseDownPosRef.current = null;
        // Only treat unlock as intentional user Esc if lock was actually held >= 250ms;
        // transient browser drops during fullscreen transitions stay ready to re-engage on click.
        if (heldMs >= 250) {
          manualUncagedRef.current = true;
          setManualUncaged(true);
        }
      }
    };

    const handlePointerLockError = () => {
      setIsCursorCaged(false);
      isMouseDownRef.current = false;
      mouseDownPosRef.current = null;
      pointerLockBlockedRef.current = true;
      setPointerLockBlocked(true);
    };

    document.addEventListener('pointerlockchange', handlePointerLockChange);
    document.addEventListener('pointerlockerror', handlePointerLockError);
    window.addEventListener('resize', handleResize);
    window.addEventListener('keydown', handleCageKeyDown, true);
    window.addEventListener('mousemove', handleMouseMoveCaged, true);
    window.addEventListener('pointerdown', handlePointerOrMouseDownCaged, true);
    window.addEventListener('mousedown', handlePointerOrMouseDownCaged, true);
    window.addEventListener('pointerup', handlePointerOrMouseUpCaged, true);
    window.addEventListener('mouseup', handlePointerOrMouseUpCaged, true);
    window.addEventListener('click', handleNativeClickSwallowCaged, true);
    window.addEventListener('dblclick', handleNativeClickSwallowCaged, true);
    window.addEventListener('wheel', handleWheelCaged, { capture: true, passive: false });

    return () => {
      document.removeEventListener('pointerlockchange', handlePointerLockChange);
      document.removeEventListener('pointerlockerror', handlePointerLockError);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('keydown', handleCageKeyDown, true);
      window.removeEventListener('mousemove', handleMouseMoveCaged, true);
      window.removeEventListener('pointerdown', handlePointerOrMouseDownCaged, true);
      window.removeEventListener('mousedown', handlePointerOrMouseDownCaged, true);
      window.removeEventListener('pointerup', handlePointerOrMouseUpCaged, true);
      window.removeEventListener('mouseup', handlePointerOrMouseUpCaged, true);
      window.removeEventListener('click', handleNativeClickSwallowCaged, true);
      window.removeEventListener('dblclick', handleNativeClickSwallowCaged, true);
      window.removeEventListener('wheel', handleWheelCaged, true);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isExamStageActive]);

  // Owl Proctor Lockdown Monitoring (Fullscreen, Tab Switch, Shortcuts, Perimeter)
  useEffect(() => {
    if (!isProctoringActive) {
      releaseFullscreenOnly();
      return;
    }

    engageFullscreenLockdown();

    const triggerPerimeterFlash = (detail: string) => {
      setPerimeterFlash(true);
      window.setTimeout(() => setPerimeterFlash(false), 2200);
      const now = Date.now();
      if (now - lastPerimeterAlertMsRef.current > 3000) {
        lastPerimeterAlertMsRef.current = now;
        logIncident('PERIMETER_BREACH', detail);
      }
    };

    const handleVisibility = () => {
      if (document.hidden) {
        logIncident('TAB_SWITCH', 'Browser tab became hidden or switched away from The Pencily exam.');
      }
    };

    const handleBlur = () => {
      logIncident('WINDOW_BLUR', 'Exam browser window lost OS focus (Alt+Tab or external app click).');
    };

    const handleFullscreenChange = () => {
      const nowFull = Boolean(document.fullscreenElement);
      if (!nowFull) {
        if (intentionalFullscreenExitRef.current) {
          intentionalFullscreenExitRef.current = false;
        } else {
          logIncident('FULLSCREEN_EXIT', 'Exited fullscreen lockdown while exam timer was running.');
        }
      }
    };

    const handleProctorKeyDown = (e: KeyboardEvent) => {
      const key = e.key;
      const isCtrlOrMeta = e.ctrlKey || e.metaKey;
      const blockedCombo =
        key === 'F11' ||
        key === 'F12' ||
        key === 'PrintScreen' ||
        (isCtrlOrMeta && ['t', 'w', 'n', 'u', 'p', 'c', 'v', 'x'].includes(key.toLowerCase())) ||
        (isCtrlOrMeta && e.shiftKey && ['i', 'j', 'c'].includes(key.toLowerCase()));

      if (blockedCombo) {
        e.preventDefault();
        e.stopPropagation();
        const comboLabel = `${isCtrlOrMeta ? 'Ctrl/Cmd+' : ''}${e.shiftKey ? 'Shift+' : ''}${key}`;
        if (isCtrlOrMeta && ['c', 'v', 'x'].includes(key.toLowerCase())) {
          logIncident('COPY_ATTEMPT', `Clipboard shortcut ${comboLabel} intercepted and blocked.`);
        } else {
          logIncident('BLOCKED_SHORTCUT', `Restricted browser shortcut ${comboLabel} blocked by Owl Proctor.`);
        }
      }
    };

    const handlePerimeterMouseMove = (e: MouseEvent) => {
      if (!e.isTrusted || document.pointerLockElement) return;
      if (e.clientY <= 18) {
        triggerPerimeterFlash('Cursor entered top 18px browser tab/close-button perimeter.');
      }
    };

    const handleMouseLeave = (e: MouseEvent) => {
      if (!document.pointerLockElement && e.clientY <= 0) {
        triggerPerimeterFlash('Cursor exited the top edge toward browser chrome / Close button.');
      }
    };

    const handleContextMenu = (e: MouseEvent) => {
      e.preventDefault();
      logIncident('CONTEXT_MENU', 'Right-click context menu disabled during Lockdown exam.');
    };

    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = 'Lockdown exam is in progress. Closing this tab will forfeit your session.';
    };

    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('blur', handleBlur);
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    window.addEventListener('keydown', handleProctorKeyDown, true);
    window.addEventListener('mousemove', handlePerimeterMouseMove, true);
    document.addEventListener('mouseleave', handleMouseLeave);
    window.addEventListener('contextmenu', handleContextMenu);
    window.addEventListener('beforeunload', handleBeforeUnload);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('blur', handleBlur);
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      window.removeEventListener('keydown', handleProctorKeyDown, true);
      window.removeEventListener('mousemove', handlePerimeterMouseMove, true);
      document.removeEventListener('mouseleave', handleMouseLeave);
      window.removeEventListener('contextmenu', handleContextMenu);
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isProctoringActive]);

  // Clean up pointer lock / fullscreen when exiting exam or unmounting
  useEffect(() => {
    return () => {
      releaseAllLockdownModes();
    };
  }, []);

  // Split-pane drag listeners
  useEffect(() => {
    const handleMove = (e: MouseEvent) => {
      if (!isDraggingRef.current || !stageRef.current) return;
      if (document.pointerLockElement && e.isTrusted) return;
      const rect = stageRef.current.getBoundingClientRect();
      const pct = ((e.clientX - rect.left) / rect.width) * 100;
      setSplitPercent(Math.max(32, Math.min(68, pct)));
    };
    const handleUp = () => {
      isDraggingRef.current = false;
    };
    window.addEventListener('mousemove', handleMove);
    window.addEventListener('mouseup', handleUp);
    return () => {
      window.removeEventListener('mousemove', handleMove);
      window.removeEventListener('mouseup', handleUp);
    };
  }, []);

  const currentHighlights = useMemo(
    () => (currentQuestion ? highlights.filter((h) => h.questionId === currentQuestion.id) : []),
    [highlights, currentQuestion]
  );

  // Check-in and directions render before an adaptive module has been assembled.
  // Keep their derived question state safe until the first module is started.
  const selectedAnswer = currentQuestion ? answers[currentQuestion.id] || '' : '';
  const isChecked = Boolean(currentQuestion) &&
    (phase === 'review-rationales' || Boolean(checkedIds[currentQuestion.id]));
  const isCurrentCorrect = currentQuestion && selectedAnswer
    ? checkAnswerCorrect(currentQuestion.format, selectedAnswer, currentQuestion.correctAnswer)
    : false;
  const eliminatedForQ = currentQuestion ? eliminated[currentQuestion.id] || {} : {};

  const handleSelectChoice = (label: string) => {
    if (!currentQuestion || phase === 'review-rationales') return;
    if (eliminatedForQ[label]) return;
    setAnswers((prev) => ({ ...prev, [currentQuestion.id]: label }));
  };

  const handleToggleEliminate = (label: string) => {
    if (!currentQuestion) return;
    setEliminated((prev) => {
      const qMap = { ...(prev[currentQuestion.id] || {}) };
      const willEliminate = !qMap[label];
      qMap[label] = willEliminate;
      if (willEliminate && answers[currentQuestion.id] === label) {
        setAnswers((aPrev) => {
          const copy = { ...aPrev };
          delete copy[currentQuestion.id];
          return copy;
        });
      }
      return { ...prev, [currentQuestion.id]: qMap };
    });
  };

  const captureSelectionFromWindow = (fallbackCoords?: { x: number; y: number }): boolean => {
    const selObj = window.getSelection();
    const sel = selObj?.toString().trim() || '';
    if (sel.length < 2 || sel.length > 500) return false;

    let rect: DOMRect | null = null;
    if (selObj && selObj.rangeCount > 0) {
      const range = selObj.getRangeAt(0);
      const bounding = range.getBoundingClientRect();
      if (bounding && (bounding.width > 0 || bounding.height > 0)) {
        rect = bounding;
      } else {
        const rects = range.getClientRects();
        if (rects.length > 0) rect = rects[0];
      }
    }

    const vw = typeof window !== 'undefined' ? window.innerWidth : 1280;
    const vh = typeof window !== 'undefined' ? window.innerHeight : 800;
    const halfPopoverWidth = 220;
    const rawCenterX = rect ? rect.left + rect.width / 2 : (fallbackCoords?.x ?? vw / 2);
    const clampedX = Math.max(
      halfPopoverWidth + 12,
      Math.min(vw - halfPopoverWidth - 12, rawCenterX)
    );
    const topEdge = rect ? rect.top : (fallbackCoords?.y ?? vh / 2) - 12;
    const bottomEdge = rect ? rect.bottom : (fallbackCoords?.y ?? vh / 2) + 12;

    // Anchor right above the selected text when space permits, otherwise right below it
    const placeAbove = topEdge > 140;
    const anchorY = placeAbove
      ? Math.max(82, topEdge - 10)
      : Math.min(vh - 135, bottomEdge + 10);

    setPendingSelection(sel);
    setPendingSelectionAnchor({
      x: clampedX,
      y: anchorY,
      placement: placeAbove ? 'above' : 'below',
    });
    return true;
  };

  const handlePassageMouseUp = () => {
    captureSelectionFromWindow();
  };

  const handleAddHighlight = (color: HighlightAnnotation['color']) => {
    if (!pendingSelection || !currentQuestion) return;
    setHighlights((prev) => [
      ...prev,
      {
        id: `hl-${Date.now()}`,
        questionId: currentQuestion.id,
        text: pendingSelection,
        color,
        note: pendingNote.trim() || undefined,
      },
    ]);
    setPendingSelection('');
    setPendingSelectionAnchor(null);
    setPendingNote('');
    window.getSelection()?.removeAllRanges();
  };

  // Pre-hydrate Adaptive Module 1 questions silently while user reads Check-In / Directions
  useEffect(() => {
    if (!isAdaptiveSAT || !adaptivePlan || !onHydrateQuestions) return;
    if (phase !== 'checkin' && phase !== 'section-intro') return;

    const sessionSeed = getAdaptiveSeed();
    const rwPreview = assembleAdaptiveModule({
      section: 'Reading and Writing',
      count: adaptivePlan.rwModule1Count,
      profile: 'routing',
      bank: fullBankPool,
      usedIds: new Set(),
      seed: sessionSeed + 11,
      attemptCounts: historicalAttemptCounts,
    });
    const mathPreview = assembleAdaptiveModule({
      section: 'Math',
      count: adaptivePlan.mathModule1Count,
      profile: 'routing',
      bank: fullBankPool,
      usedIds: new Set(),
      seed: sessionSeed + 33,
      attemptCounts: historicalAttemptCounts,
    });
    const needIds = [...rwPreview.questions, ...mathPreview.questions]
      .filter((q) => q.needsHydration)
      .map((q) => q.id);
    if (needIds.length > 0) {
      void onHydrateQuestions(needIds);
    }
  }, [isAdaptiveSAT, adaptivePlan, phase, fullBankPool, onHydrateQuestions]);

  // --- ADAPTIVE DIGITAL SAT MODULE ASSEMBLY & PROGRESSION ---
  const startAdaptiveModule = (key: SATModuleKey, assembled: SATQuestion[], minutes: number) => {
    const needIds = assembled.filter((q) => q.needsHydration).map((q) => q.id);
    if (needIds.length > 0 && onHydrateQuestions) {
      void onHydrateQuestions(needIds);
    }
    setModuleQuestions((prev) => ({ ...prev, [key]: assembled }));
    setActiveModuleKey(key);
    setCurrentIndex(0);
    setRemainingSeconds(minutes * 60);
    setTimerPaused(false);
    setNavigatorOpen(false);
    setDirectionsOpen(false);
    moduleStartElapsedRef.current = elapsedTotalSeconds;
    moduleAutoSubmittedRef.current = '';
    setPhase('active');
  };

  const beginSection1Module1 = () => {
    if (!adaptivePlan) return;
    startedAtRef.current = new Date().toISOString();
    adaptiveUsedIdsRef.current = new Set();
    adaptiveBankUsedRef.current = 0;
    adaptiveReserveUsedRef.current = 0;

    const payload = assembleAdaptiveModule({
      section: 'Reading and Writing',
      count: adaptivePlan.rwModule1Count,
      profile: 'routing',
      bank: fullBankPool,
      usedIds: adaptiveUsedIdsRef.current,
      seed: getAdaptiveSeed() + 11,
      attemptCounts: historicalAttemptCounts,
    });
    payload.questions.forEach((q) => adaptiveUsedIdsRef.current.add(q.id));
    adaptiveBankUsedRef.current += payload.bankUsed;
    adaptiveReserveUsedRef.current += payload.reserveUsed;
    // Mandatory Cursor Cage synchronously inside Start Module click
    requestCursorCageNow(true);
    if (proctor.enabled) engageFullscreenLockdown();
    startAdaptiveModule('rw-m1', payload.questions, adaptivePlan.rwModuleMinutes);
  };

  const beginSection2Module1 = () => {
    if (!adaptivePlan) return;
    const payload = assembleAdaptiveModule({
      section: 'Math',
      count: adaptivePlan.mathModule1Count,
      profile: 'routing',
      bank: fullBankPool,
      usedIds: adaptiveUsedIdsRef.current,
      seed: getAdaptiveSeed() + 33,
      attemptCounts: historicalAttemptCounts,
    });
    payload.questions.forEach((q) => adaptiveUsedIdsRef.current.add(q.id));
    adaptiveBankUsedRef.current += payload.bankUsed;
    adaptiveReserveUsedRef.current += payload.reserveUsed;
    requestCursorCageNow(true);
    if (proctor.enabled) engageFullscreenLockdown();
    startAdaptiveModule('math-m1', payload.questions, adaptivePlan.mathModuleMinutes);
  };

  const buildAttemptsForList = (list: SATQuestion[], sessionId: string, completedAt: string) =>
    list.map((q) => {
      const userAns = answers[q.id] || '';
      return {
        id: `att-${sessionId}-${q.id}`,
        sessionId,
        questionId: q.id,
        section: q.section,
        domain: q.domain,
        skill: q.skill,
        difficulty: q.difficulty,
        selectedAnswer: userAns,
        isCorrect: checkAnswerCorrect(q.format, userAns, q.correctAnswer),
        timeSpentSeconds: timePerQuestion[q.id] || 0,
        flaggedForReview: Boolean(flagged[q.id]),
        timestamp: completedAt,
      };
    });

  const handleCompleteAdaptiveExam = (finalMathM2Attempts: QuestionAttempt[]) => {
    if (!adaptivePlan) return;
    const sessionId = `sess-${Date.now()}`;
    const completedAt = new Date().toISOString();

    const rwM1Att = moduleAttemptsRef.current['rw-m1'];
    const rwM2Att = moduleAttemptsRef.current['rw-m2'];
    const mathM1Att = moduleAttemptsRef.current['math-m1'];
    const mathM2Att = finalMathM2Attempts;

    const allReviewQuestions = [
      ...resolvedModuleQuestions['rw-m1'],
      ...resolvedModuleQuestions['rw-m2'],
      ...resolvedModuleQuestions['math-m1'],
      ...resolvedModuleQuestions['math-m2'],
    ];
    const allAttempts = [...rwM1Att, ...rwM2Att, ...mathM1Att, ...mathM2Att];
    const qMap = new Map<string, SATQuestion>(allReviewQuestions.map((q) => [q.id, q]));

    const breakdown = buildAdaptiveScoreBreakdown({
      plan: adaptivePlan,
      rwM1Attempts: rwM1Att,
      rwM2Attempts: rwM2Att,
      rwRoute: rwRouteRef.current,
      rwM1Duration: moduleDurationsRef.current['rw-m1'],
      rwM2Duration: moduleDurationsRef.current['rw-m2'],
      mathM1Attempts: mathM1Att,
      mathM2Attempts: mathM2Att,
      mathRoute: mathRouteRef.current,
      mathM1Duration: moduleDurationsRef.current['math-m1'],
      mathM2Duration: moduleDurationsRef.current['math-m2'],
      questionMap: qMap,
      bankQuestionsUsed: adaptiveBankUsedRef.current,
      calibratedReserveUsed: adaptiveReserveUsedRef.current,
    });

    const reportBefore = calculateRollingScore(existingAttempts, existingSessions);
    const correctCount = allAttempts.filter((a) => a.isCorrect).length;

    const session: GrindingSession = {
      id: sessionId,
      title: `Digital SAT Practice Test (${adaptivePlan.scalePercent}% · ${adaptivePlan.totalQuestions}Q)`,
      mode: 'timed',
      sectionFilter: 'Mixed',
      startedAt: startedAtRef.current,
      completedAt,
      totalQuestions: allReviewQuestions.length,
      correctCount,
      durationSeconds: Math.max(1, elapsedTotalSeconds),
      estimatedTotalAfter: breakdown.totalScore,
      estimatedRWAfter: breakdown.rw.score,
      estimatedMathAfter: breakdown.math.score,
      questionIds: allReviewQuestions.map((q) => q.id),
      proctorAudit: proctor.enabled ? toProctorAuditSummary(proctor) : undefined,
      adaptiveBreakdown: breakdown,
    };

    if (document.pointerLockElement) {
      document.exitPointerLock?.();
    }
    if (document.fullscreenElement) {
      intentionalFullscreenExitRef.current = true;
      document.exitFullscreen?.().catch(() => {});
    }

    onCompleteSession(allAttempts, session);
    setCompletedSummary({
      session,
      attempts: allAttempts,
      reviewQuestions: allReviewQuestions,
      scoreBefore: reportBefore.totalScore,
      hadPreviousData: reportBefore.hasData,
      hasRWData: true,
      hasMathData: true,
    });
    setProctor((p) => dismissPenaltyModal(p));
    setNavigatorOpen(false);
    setPhase('results');
  };

  const handleSubmitCurrentAdaptiveModule = () => {
    if (!adaptivePlan) return;
    const nowIso = new Date().toISOString();
    const tempSessionId = `mst-${Date.now()}`;
    const currentList = resolvedModuleQuestions[activeModuleKey];
    const currentAttempts = buildAttemptsForList(currentList, tempSessionId, nowIso);
    const modDuration = Math.max(1, elapsedTotalSeconds - moduleStartElapsedRef.current);

    moduleAttemptsRef.current[activeModuleKey] = currentAttempts;
    moduleDurationsRef.current[activeModuleKey] = modDuration;

    if (activeModuleKey === 'rw-m1') {
      const qMap = new Map(currentList.map((q) => [q.id, q]));
      const decision = determineAdaptiveRoute('Reading and Writing', currentAttempts, qMap);
      rwRouteRef.current = decision.route;

      const payload = assembleAdaptiveModule({
        section: 'Reading and Writing',
        count: adaptivePlan.rwModule2Count,
        profile: decision.route,
        bank: fullBankPool,
        usedIds: adaptiveUsedIdsRef.current,
        seed: getAdaptiveSeed() + 22,
        attemptCounts: historicalAttemptCounts,
      });
      payload.questions.forEach((q) => adaptiveUsedIdsRef.current.add(q.id));
      adaptiveBankUsedRef.current += payload.bankUsed;
      adaptiveReserveUsedRef.current += payload.reserveUsed;
      setModuleQuestions((prev) => ({ ...prev, 'rw-m2': payload.questions }));
      const needM2Ids = payload.questions.filter((q) => q.needsHydration).map((q) => q.id);
      if (needM2Ids.length > 0 && onHydrateQuestions) {
        void onHydrateQuestions(needM2Ids);
      }
      setNavigatorOpen(false);
      setPhase('module-transition');
      return;
    }

    if (activeModuleKey === 'rw-m2') {
      setNavigatorOpen(false);
      setPhase('break');
      return;
    }

    if (activeModuleKey === 'math-m1') {
      const qMap = new Map(currentList.map((q) => [q.id, q]));
      const decision = determineAdaptiveRoute('Math', currentAttempts, qMap);
      mathRouteRef.current = decision.route;

      const payload = assembleAdaptiveModule({
        section: 'Math',
        count: adaptivePlan.mathModule2Count,
        profile: decision.route,
        bank: fullBankPool,
        usedIds: adaptiveUsedIdsRef.current,
        seed: getAdaptiveSeed() + 44,
        attemptCounts: historicalAttemptCounts,
      });
      payload.questions.forEach((q) => adaptiveUsedIdsRef.current.add(q.id));
      adaptiveBankUsedRef.current += payload.bankUsed;
      adaptiveReserveUsedRef.current += payload.reserveUsed;
      setModuleQuestions((prev) => ({ ...prev, 'math-m2': payload.questions }));
      const needMathM2Ids = payload.questions.filter((q) => q.needsHydration).map((q) => q.id);
      if (needMathM2Ids.length > 0 && onHydrateQuestions) {
        void onHydrateQuestions(needMathM2Ids);
      }
      setNavigatorOpen(false);
      setPhase('module-transition');
      return;
    }

    // math-m2 -> Final Score Report!
    handleCompleteAdaptiveExam(currentAttempts);
  };

  // Auto-submit active module if the adaptive module countdown hits 0:00
  useEffect(() => {
    if (!isAdaptiveSAT || !adaptivePlan) return;
    if (phase !== 'active' && phase !== 'check-work') return;
    if (remainingSeconds > 0) return;
    if (moduleAutoSubmittedRef.current === activeModuleKey) return;
    moduleAutoSubmittedRef.current = activeModuleKey;
    handleSubmitCurrentAdaptiveModule();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAdaptiveSAT, adaptivePlan, phase, remainingSeconds, activeModuleKey]);

  const handleFinishAndScore = () => {
    if (isAdaptiveSAT) {
      handleSubmitCurrentAdaptiveModule();
      return;
    }

    const sessionId = `sess-${Date.now()}`;
    const completedAt = new Date().toISOString();

    const newAttempts: QuestionAttempt[] = questions.map((q) => {
      const userAns = answers[q.id] || '';
      return {
        id: `att-${sessionId}-${q.id}`,
        sessionId,
        questionId: q.id,
        section: q.section,
        domain: q.domain,
        skill: q.skill,
        difficulty: q.difficulty,
        selectedAnswer: userAns,
        isCorrect: checkAnswerCorrect(q.format, userAns, q.correctAnswer),
        timeSpentSeconds: timePerQuestion[q.id] || 0,
        flaggedForReview: Boolean(flagged[q.id]),
        timestamp: completedAt,
      };
    });

    const reportBefore = calculateRollingScore(existingAttempts, existingSessions);
    const combinedAttempts = [...existingAttempts, ...newAttempts];
    const reportAfter = calculateRollingScore(combinedAttempts, existingSessions);

    const correctCount = newAttempts.filter((a) => a.isCorrect).length;

    const session: GrindingSession = {
      id: sessionId,
      title: config.title,
      mode: config.mode,
      sectionFilter: config.section,
      startedAt: startedAtRef.current,
      completedAt,
      totalQuestions: questions.length,
      correctCount,
      durationSeconds: Math.max(1, elapsedTotalSeconds),
      estimatedTotalAfter: reportAfter.totalScore,
      estimatedRWAfter: reportAfter.rwScore,
      estimatedMathAfter: reportAfter.mathScore,
      questionIds: questions.map((q) => q.id),
      proctorAudit: proctor.enabled ? toProctorAuditSummary(proctor) : undefined,
    };

    if (document.pointerLockElement) {
      document.exitPointerLock?.();
    }
    if (document.fullscreenElement) {
      intentionalFullscreenExitRef.current = true;
      document.exitFullscreen?.().catch(() => {});
    }

    onCompleteSession(newAttempts, session);
    setCompletedSummary({
      session,
      attempts: newAttempts,
      reviewQuestions: questions,
      scoreBefore: reportBefore.totalScore,
      hadPreviousData: reportBefore.hasData,
      hasRWData: reportAfter.hasRWData,
      hasMathData: reportAfter.hasMathData,
    });
    setProctor((p) => dismissPenaltyModal(p));
    setNavigatorOpen(false);
    setPhase('results');
  };

  const handleNext = () => {
    setNavigatorOpen(false);
    if (phase === 'check-work') {
      handleFinishAndScore();
      return;
    }
    if (currentIndex < activeQuestions.length - 1) {
      setCurrentIndex((i) => i + 1);
    } else if (phase === 'active') {
      setPhase('check-work');
    } else if (phase === 'review-rationales') {
      setPhase('results');
    }
  };

  const handleBack = () => {
    setNavigatorOpen(false);
    if (phase === 'check-work') {
      setPhase('active');
      setCurrentIndex(Math.max(0, activeQuestions.length - 1));
      return;
    }
    if (currentIndex > 0) {
      setCurrentIndex((i) => i - 1);
    }
  };

  const sectionHeaderText = isAdaptiveSAT
    ? activeModuleKey === 'rw-m1'
      ? 'Section 1, Module 1: Reading and Writing'
      : activeModuleKey === 'rw-m2'
        ? 'Section 1, Module 2: Reading and Writing'
        : activeModuleKey === 'math-m1'
          ? 'Section 2, Module 1: Math'
          : 'Section 2, Module 2: Math'
    : currentQuestion?.section === 'Reading and Writing'
      ? 'Section 1, Module 1: Reading and Writing'
      : 'Section 2, Module 1: Math';

  const checkWorkSubmitLabel = !isAdaptiveSAT
    ? 'Score & Save Drill'
    : activeModuleKey === 'rw-m1'
      ? 'Submit Module 1 & Continue'
      : activeModuleKey === 'rw-m2'
        ? 'Submit Section 1 & Start Break'
        : activeModuleKey === 'math-m1'
          ? 'Submit Module 1 & Continue'
          : 'Submit SAT & View Score Report';

  // --- ADAPTIVE DIGITAL SAT ENTRY, DIRECTIONS, TRANSITION & BREAK SCREENS ---
  if (!currentQuestion && (phase === 'active' || phase === 'review-rationales')) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <div className="text-center space-y-3">
          <p className="text-base font-semibold text-[#1A1D24]">No questions loaded for this session.</p>
          <button
            type="button"
            onClick={onExit}
            className="px-4 py-2 text-sm font-semibold text-white bg-[#2346D9] rounded-lg"
          >
            Return to Practice Hub
          </button>
        </div>
      </div>
    );
  }

  if (isAdaptiveSAT && adaptivePlan && phase === 'checkin') {
    return (
      <SATExamCheckInScreen
        plan={adaptivePlan}
        examTheme={examTheme}
        onChangeExamTheme={onChangeExamTheme}
        lockdownEnabled={proctor.enabled}
        onToggleLockdown={() =>
          setProctor((prev) => createInitialProctorState(!prev.enabled, 3))
        }
        onProceedToSection1={() => {
          setActiveModuleKey('rw-m1');
          setPhase('section-intro');
        }}
        onExit={onExit}
      />
    );
  }

  if (isAdaptiveSAT && adaptivePlan && phase === 'section-intro') {
    const isMathSection = activeModuleKey === 'math-m1';
    return (
      <SATSectionDirectionsScreen
        section={isMathSection ? 'Math' : 'Reading and Writing'}
        sectionNumber={isMathSection ? 2 : 1}
        moduleCount={isMathSection ? adaptivePlan.mathModule1Count : adaptivePlan.rwModule1Count}
        moduleMinutes={isMathSection ? adaptivePlan.mathModuleMinutes : adaptivePlan.rwModuleMinutes}
        examTheme={examTheme}
        onChangeExamTheme={onChangeExamTheme}
        onStartModule={isMathSection ? beginSection2Module1 : beginSection1Module1}
      />
    );
  }

  if (isAdaptiveSAT && adaptivePlan && phase === 'module-transition') {
    const isMathSection = activeModuleKey === 'math-m1';
    return (
      <SATModuleTransitionScreen
        section={isMathSection ? 'Math' : 'Reading and Writing'}
        sectionNumber={isMathSection ? 2 : 1}
        module2Count={isMathSection ? adaptivePlan.mathModule2Count : adaptivePlan.rwModule2Count}
        module2Minutes={isMathSection ? adaptivePlan.mathModuleMinutes : adaptivePlan.rwModuleMinutes}
        examTheme={examTheme}
        onStartModule2={() => {
          requestCursorCageNow(true);
          if (proctor.enabled) engageFullscreenLockdown();
          if (isMathSection) {
            startAdaptiveModule('math-m2', moduleQuestions['math-m2'], adaptivePlan.mathModuleMinutes);
          } else {
            startAdaptiveModule('rw-m2', moduleQuestions['rw-m2'], adaptivePlan.rwModuleMinutes);
          }
        }}
      />
    );
  }

  if (isAdaptiveSAT && adaptivePlan && phase === 'break') {
    return (
      <SATBreakScreen
        breakMinutes={adaptivePlan.breakMinutes}
        mathModuleCount={adaptivePlan.mathModule1Count}
        mathModuleMinutes={adaptivePlan.mathModuleMinutes}
        examTheme={examTheme}
        onResumeToMath={() => {
          setActiveModuleKey('math-m1');
          setPhase('section-intro');
        }}
      />
    );
  }

  // --- RESULTS SUMMARY SCREEN ---
  if (phase === 'results' && completedSummary) {
    const {
      session,
      attempts: sessionAttempts,
      scoreBefore,
      hadPreviousData,
      hasRWData,
      hasMathData,
    } = completedSummary;
    const accuracyPct = Math.round((session.correctCount / Math.max(1, session.totalQuestions)) * 100);
    const delta = session.estimatedTotalAfter - scoreBefore;

    return (
      <div
        className={`min-h-screen flex flex-col ${
          isPencily ? 'bg-[#FAF6EE]' : 'bg-[#F7F8FB]'
        }`}
      >
        <header
          className={`border-b px-6 h-16 flex items-center justify-between ${
            isPencily
              ? 'bg-[#FFFDF9] border-[#E2D5BF]'
              : 'bg-white border-[#DDE2EC]'
          }`}
        >
          <div className="flex items-center gap-2.5">
            {isPencily && (
              <img
                src="/assets/pencily/icon-app-navy.png"
                alt="The Pencily"
                referrerPolicy="no-referrer"
                className="w-8 h-8 rounded-lg object-contain shrink-0"
              />
            )}
            <span className="font-display text-base font-bold text-[#142B44]">
              {isPencily ? 'The Pencily · Session Summary' : 'Bluebook Session Summary'}
            </span>
          </div>
          <button
            type="button"
            onClick={onExit}
            className="text-sm font-medium text-[#525B6B] hover:text-[#1A1D24]"
          >
            Back to Practice Hub
          </button>
        </header>
        <div className={isPencily ? 'pencily-stripe' : 'bluebook-stripe'} aria-hidden="true" />

        <main className="max-w-4xl w-full mx-auto px-6 py-10 space-y-8">
          <div
            className={`${
              isPencily ? 'pencily-card pencily-paper-grid rounded-2xl' : 'bg-white border border-[#DDE2EC] rounded-xl'
            } p-8 space-y-6`}
          >
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#E5DAC7] pb-6">
              <div className="flex items-center gap-4">
                {isPencily && (
                  <img
                    src={
                      accuracyPct >= 75
                        ? '/assets/pencily/owl-waving.png'
                        : '/assets/pencily/owl-reading.png'
                    }
                    alt="The Pencily Owl"
                    referrerPolicy="no-referrer"
                    className="w-16 h-auto shrink-0 hidden sm:block"
                  />
                )}
                <div>
                  <p className="text-sm font-medium text-[#5C5349]">
                    {session.title} · {session.mode === 'grind' ? 'Grinding Drill' : 'Timed Module'}
                  </p>
                  <div className="mt-1 flex items-center gap-2.5">
                    <h1 className="text-3xl font-bold text-[#142B44]">
                      {session.adaptiveBreakdown
                        ? 'Digital SAT Scored & Logged'
                        : 'Drill Scored & Logged'}
                    </h1>
                    {isPencily && accuracyPct >= 80 && (
                      <img
                        src="/assets/pencily/award-ribbon.png"
                        alt="High accuracy badge"
                        referrerPolicy="no-referrer"
                        className="w-8 h-auto shrink-0"
                      />
                    )}
                  </div>
                </div>
              </div>
              <div className="text-left sm:text-right">
                <div className="text-xs font-semibold text-[#5C5349]">Updated Rolling SAT Score</div>
                <div className="mt-1 flex items-baseline sm:justify-end gap-3">
                  <span className="text-4xl font-bold font-mono tabular-nums text-[#142B44]">
                    {session.estimatedTotalAfter}
                  </span>
                  {hadPreviousData ? (
                    <span
                      className={`text-sm font-mono font-semibold tabular-nums ${
                        delta >= 0 ? 'text-[#15803D]' : 'text-[#B91C1C]'
                      }`}
                    >
                      {delta >= 0 ? `+${delta}` : delta} pts
                    </span>
                  ) : (
                    <span className="text-xs font-semibold text-[#5C5349]">Initial estimate</span>
                  )}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-6">
              <div>
                <div className="text-xs font-medium text-[#525B6B]">Session Accuracy</div>
                <div className="mt-1 text-2xl font-bold font-mono tabular-nums text-[#1A1D24]">
                  {session.correctCount}/{session.totalQuestions}
                </div>
                <div className="text-xs text-[#525B6B] tabular-nums">{accuracyPct}% correct</div>
              </div>
              <div>
                <div className="text-xs font-medium text-[#525B6B]">Reading &amp; Writing Est.</div>
                <div className="mt-1 text-2xl font-bold font-mono tabular-nums text-[#1A1D24]">
                  {hasRWData ? session.estimatedRWAfter : '—'}
                </div>
                <div className="text-xs text-[#525B6B]">
                  {hasRWData ? '200–800 scale' : 'No RW attempts yet'}
                </div>
              </div>
              <div>
                <div className="text-xs font-medium text-[#525B6B]">Math Est.</div>
                <div className="mt-1 text-2xl font-bold font-mono tabular-nums text-[#1A1D24]">
                  {hasMathData ? session.estimatedMathAfter : '—'}
                </div>
                <div className="text-xs text-[#525B6B]">
                  {hasMathData ? '200–800 scale' : 'No Math attempts yet'}
                </div>
              </div>
              <div>
                <div className="text-xs font-medium text-[#525B6B]">Total Time</div>
                <div className="mt-1 text-2xl font-bold font-mono tabular-nums text-[#1A1D24]">
                  {formatClock(session.durationSeconds)}
                </div>
                <div className="text-xs text-[#525B6B] tabular-nums">
                  {Math.round(session.durationSeconds / Math.max(1, session.totalQuestions))}s / question
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  setCurrentIndex(0);
                  setPhase('review-rationales');
                }}
                className={`px-5 py-2.5 text-sm font-semibold text-white rounded-xl transition-colors ${
                  isPencily
                    ? 'bg-[#142B44] hover:bg-[#1E3E60]'
                    : 'bg-[#2346D9] hover:bg-[#1B38B5]'
                }`}
              >
                Review Questions &amp; Rationales
              </button>
              <button
                type="button"
                onClick={onOpenAnalytics}
                className="px-4 py-2.5 text-sm font-semibold text-[#142B44] bg-[#FFFDF9] border border-[#DFD0B7] hover:border-[#142B44] rounded-xl transition-colors"
              >
                Open Score Analytics
              </button>
              <button
                type="button"
                onClick={onExit}
                className="px-4 py-2.5 text-sm font-medium text-[#525B6B] hover:text-[#1A1D24] transition-colors"
              >
                Back to Practice Hub
              </button>
            </div>
          </div>

          {/* Official Digital SAT Adaptive (MST) Score Report when completing an Adaptive SAT */}
          {session.adaptiveBreakdown && (
            <SATAdaptiveScoreSummary breakdown={session.adaptiveBreakdown} isPencily={isPencily} />
          )}

          {/* Revamped Owl Proctor Integrity Audit (if Lockdown was active) */}
          {session.proctorAudit?.enabled && (
            <OwlProctorAuditCard audit={session.proctorAudit} events={proctor.events} />
          )}

          {/* Question-by-question breakdown */}
          <div className="bg-white border border-[#DDE2EC] rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-[#DDE2EC] bg-[#F7F8FB]">
              <h2 className="text-sm font-bold text-[#1A1D24]">Question Breakdown</h2>
            </div>
            <div className="divide-y divide-[#E5E9F2]">
              {completedSummary.reviewQuestions.map((q, idx) => {
                const att = sessionAttempts[idx];
                return (
                  <div
                    key={q.id}
                    className="px-6 py-3.5 flex items-center justify-between gap-4 hover:bg-[#F7F8FB]/70"
                  >
                    <div className="min-w-0 flex items-center gap-4">
                      <span className="w-7 h-7 rounded bg-[#1A1D24] text-white font-mono text-xs font-bold flex items-center justify-center shrink-0">
                        {idx + 1}
                      </span>
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-[#1A1D24] truncate">
                          {q.domain} · {q.skill}
                        </div>
                        <div className="text-xs text-[#525B6B] tabular-nums">
                          {q.difficulty} · Your answer: {att.selectedAnswer || 'Omitted'} · Key:{' '}
                          {q.correctAnswer} · {att.timeSpentSeconds}s
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-4 shrink-0">
                      {att.isCorrect ? (
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#15803D]">
                          <CheckCircle2 className="w-4 h-4" />
                          Correct
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#B91C1C]">
                          <XCircle className="w-4 h-4" />
                          Incorrect
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setCurrentIndex(idx);
                          setPhase('review-rationales');
                        }}
                        className="text-xs font-semibold text-[#2346D9] hover:underline"
                      >
                        Rationale
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div
      data-exam-theme={examTheme}
      className={`h-screen flex flex-col overflow-hidden select-text ${
        isPencily ? 'bg-[#FAF6EE] text-[#142B44]' : 'bg-white text-[#1A1D24]'
      }`}
    >
      {/* === AUTHENTIC BLUEBOOK / THE PENCILY TOP BAR (Resize-Safe: Zero Overlap at All Widths) === */}
      <header
        className={`min-h-[60px] py-1.5 px-3 sm:px-5 grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 sm:gap-3 shrink-0 relative z-30 ${
          isPencily ? 'bg-[#FFFDF9]' : 'bg-white'
        }`}
      >
        {/* Left: Section & Module + Directions Dropdown */}
        <div className="min-w-0 flex items-center gap-2 justify-self-start w-full">
          {isPencily && (
            <img
              src="/assets/pencily/icon-app-navy.png"
              alt="The Pencily"
              referrerPolicy="no-referrer"
              className="hidden xl:block w-8 h-8 rounded-lg object-contain shrink-0"
            />
          )}
          <div className="min-w-0 flex flex-col items-start w-full">
            <div
              className={`text-xs sm:text-sm font-bold truncate w-full ${
                isPencily ? 'text-[#142B44]' : 'text-[#1A1D24]'
              }`}
              title={
                phase === 'review-rationales'
                  ? `Review Mode · ${currentQuestion.section}`
                  : sectionHeaderText
              }
            >
              {phase === 'review-rationales'
                ? `Review · ${currentQuestion.section}`
                : sectionHeaderText}
            </div>
            <button
              type="button"
              onClick={() => setDirectionsOpen((o) => !o)}
              aria-expanded={directionsOpen}
              className="inline-flex items-center gap-1 text-[11px] sm:text-xs font-medium text-[#525B6B] hover:text-[#1A1D24] mt-0.5 whitespace-nowrap"
            >
              Directions
              {directionsOpen ? (
                <ChevronUp className="w-3.5 h-3.5" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5" />
              )}
            </button>
          </div>
        </div>

        {/* Center: Authentic Exam Integrated Timer + Hide / Pause (Protected Column) */}
        <div className="flex flex-col items-center justify-center shrink-0 px-1">
          {!timerHidden ? (
            <div
              className={`font-mono text-lg sm:text-xl lg:text-2xl font-semibold tabular-nums leading-none flex items-center gap-1 ${
                isWarningTime
                  ? 'text-[#B91C1C]'
                  : isPencily
                    ? 'text-[#142B44]'
                    : 'text-[#1A1D24]'
              }`}
              aria-label="Exam timer"
            >
              {isWarningTime && <AlertCircle className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#B91C1C] shrink-0" />}
              {activeTimerMinutes > 0
                ? formatClock(remainingSeconds)
                : formatClock(elapsedTotalSeconds)}
            </div>
          ) : (
            <div className="flex items-center gap-1 text-[#525B6B]" aria-label="Timer hidden">
              <Clock className="w-4 h-4" />
            </div>
          )}

          <div className="mt-1 flex items-center gap-1">
            <button
              type="button"
              onClick={() => setTimerHidden((h) => !h)}
              className="px-2 py-0.5 text-[10px] sm:text-[11px] font-semibold text-[#1A1D24] border border-[#94A3B8] hover:border-[#1A1D24] rounded-full transition-colors whitespace-nowrap"
            >
              {timerHidden ? 'Show' : 'Hide'}
            </button>
            {phase !== 'review-rationales' && (
              <button
                type="button"
                onClick={() => setTimerPaused((p) => !p)}
                aria-label={timerPaused ? 'Resume timer' : 'Pause timer'}
                className="p-1 text-[#525B6B] hover:text-[#1A1D24] rounded-full border border-transparent hover:border-[#DDE2EC]"
              >
                {timerPaused ? <Play className="w-3 h-3" /> : <Pause className="w-3 h-3" />}
              </button>
            )}
          </div>
        </div>

        {/* Right: Utilities + Theme Switcher + Lockdown + Mandatory Cursor Cage (Labels appear cleanly at xl+) */}
        <div className="flex items-center justify-self-end justify-end gap-1 sm:gap-2 xl:gap-3.5 min-w-0">
          {/* Live Theme Switch Button between The Pencily and Bluebook */}
          <button
            type="button"
            onClick={() => onChangeExamTheme(isPencily ? 'bluebook' : 'pencily')}
            aria-label={`Switch exam theme (currently ${isPencily ? 'The Pencily' : 'Bluebook'})`}
            title={isPencily ? 'Switch to Bluebook theme' : 'Switch to The Pencily theme'}
            className={`hidden sm:inline-flex items-center gap-1.5 px-2 xl:px-2.5 py-1.5 rounded-lg border text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              isPencily
                ? 'bg-[#FEF6DC] border-[#E5DAC7] text-[#142B44] hover:border-[#142B44]'
                : 'bg-[#F7F8FB] border-[#CBD5E1] text-[#1A1D24] hover:border-[#2346D9]'
            }`}
          >
            <Palette className="w-3.5 h-3.5 shrink-0" />
            <span className="hidden lg:inline">{isPencily ? 'Pencily' : 'Bluebook'}</span>
          </button>

          {/* Mandatory Cursor Cage Toggle (Always Available During Active Exam) */}
          {isExamStageActive && (
            <button
              type="button"
              data-lockdown-toggle="true"
              onClick={(e) => {
                if (isCursorCaged) {
                  releaseCursorCageNow(true);
                } else {
                  if (e.clientX > 0 || e.clientY > 0) {
                    virtualCursorRef.current = clampPointToViewport(
                      { x: e.clientX, y: e.clientY },
                      { width: window.innerWidth, height: window.innerHeight }
                    );
                  }
                  requestCursorCageNow(true);
                }
              }}
              aria-pressed={isCursorCaged}
              aria-label={isCursorCaged ? 'Release Cursor Cage' : 'Engage Cursor Cage'}
              title={
                isCursorCaged
                  ? 'Cursor Caged (Esc or Shift+Alt+U to release)'
                  : 'Engage Cursor Cage'
              }
              className={`flex flex-col items-center gap-0.5 p-1 rounded-md text-[11px] font-medium transition-colors shrink-0 ${
                isCursorCaged
                  ? 'text-[#15803D] bg-[#F0FDF4]'
                  : 'text-[#525B6B] hover:text-[#142B44]'
              }`}
            >
              <MousePointerClick className="w-4 h-4 shrink-0" />
              <span className="hidden xl:inline whitespace-nowrap">
                {isCursorCaged ? 'Cage On' : 'Cage'}
              </span>
            </button>
          )}

          {/* Lockdown Proctor Quick Arm Button */}
          {phase !== 'review-rationales' && (
            <button
              type="button"
              data-lockdown-toggle="true"
              onClick={(e) => {
                if (proctor.enabled) {
                  releaseFullscreenOnly();
                  setProctor((prev) => ({ ...prev, enabled: false, pendingPenaltyModal: null }));
                } else {
                  if (e.clientX > 0 || e.clientY > 0) {
                    virtualCursorRef.current = clampPointToViewport(
                      { x: e.clientX, y: e.clientY },
                      { width: window.innerWidth, height: window.innerHeight }
                    );
                  }
                  manualUncagedRef.current = false;
                  setManualUncaged(false);
                  engageAllLockdownModes();
                  setProctor(createInitialProctorState(true, 3));
                }
              }}
              aria-pressed={proctor.enabled}
              aria-label={proctor.enabled ? 'Disable Lockdown Proctor' : 'Enable Lockdown Proctor'}
              title={proctor.enabled ? 'Disable Owl Proctor Lockdown' : 'Enable Owl Proctor Lockdown'}
              className={`hidden sm:flex flex-col items-center gap-0.5 p-1 rounded-md text-[11px] font-medium transition-colors shrink-0 ${
                proctor.enabled
                  ? 'text-[#B91C1C]'
                  : isPencily
                    ? 'text-[#142B44] hover:text-[#B91C1C]'
                    : 'text-[#1A1D24] hover:text-[#B91C1C]'
              }`}
            >
              <ShieldAlert className="w-4 h-4 shrink-0" />
              <span className="hidden xl:inline whitespace-nowrap">
                {proctor.enabled ? 'Lockdown' : 'Proctor'}
              </span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setNotesDrawerOpen((o) => !o)}
            aria-label="Highlights and Notes"
            title="Highlights & Notes"
            className={`hidden sm:flex flex-col items-center gap-0.5 p-1 rounded-md text-[11px] font-medium transition-colors shrink-0 ${
              notesDrawerOpen
                ? isPencily
                  ? 'text-[#9A6700]'
                  : 'text-[#2346D9]'
                : 'text-[#1A1D24] hover:text-[#2346D9]'
            }`}
          >
            <Highlighter className="w-4 h-4 shrink-0" />
            <span className="hidden xl:inline whitespace-nowrap">Notes</span>
          </button>

          {isMath && (
            <>
              <button
                type="button"
                onClick={() => setCalculatorOpen((o) => !o)}
                aria-label="Calculator"
                title="Calculator (Desmos & Casio fx-580VN X)"
                className={`flex flex-col items-center gap-0.5 p-1 rounded-md text-[11px] font-medium transition-colors shrink-0 ${
                  calculatorOpen
                    ? isPencily
                      ? 'text-[#9A6700] bg-[#FEF6DC]'
                      : 'text-[#2346D9] bg-[#EEF2FF]'
                    : 'text-[#1A1D24] hover:text-[#2346D9]'
                }`}
              >
                <Calculator className="w-4 h-4 shrink-0" />
                <span className="hidden xl:inline whitespace-nowrap">Calculator</span>
              </button>
              <button
                type="button"
                onClick={() => setReferenceOpen(true)}
                aria-label="Math Reference Sheet"
                title="Math Reference Sheet"
                className="hidden sm:flex flex-col items-center gap-0.5 p-1 rounded-md text-[11px] font-medium text-[#1A1D24] hover:text-[#2346D9] transition-colors shrink-0"
              >
                <FileText className="w-4 h-4 shrink-0" />
                <span className="hidden xl:inline whitespace-nowrap">Reference</span>
              </button>
            </>
          )}

          <div className="relative shrink-0">
            <button
              type="button"
              onClick={() => setMoreMenuOpen((o) => !o)}
              aria-expanded={moreMenuOpen}
              aria-label="More exam tools"
              title="More"
              className="flex flex-col items-center gap-0.5 p-1 rounded-md text-[11px] font-medium text-[#1A1D24] hover:text-[#2346D9] transition-colors"
            >
              <MoreVertical className="w-4 h-4 shrink-0" />
              <span className="hidden xl:inline">More</span>
            </button>

            {moreMenuOpen && (
              <div className="absolute right-0 mt-2 w-56 bg-white border border-[#DDE2EC] rounded-lg shadow-xl py-1.5 z-50">
                <button
                  type="button"
                  onClick={() => {
                    onChangeExamTheme(isPencily ? 'bluebook' : 'pencily');
                    setMoreMenuOpen(false);
                  }}
                  className="w-full px-4 py-2 text-left text-sm text-[#1A1D24] hover:bg-[#F7F8FB] flex items-center justify-between"
                >
                  <span>Switch Theme</span>
                  <span className="text-xs font-mono text-[#525B6B]">
                    {isPencily ? 'Pencily' : 'Bluebook'}
                  </span>
                </button>
                {phase !== 'review-rationales' && (
                  <button
                    type="button"
                    onClick={() => {
                      if (proctor.enabled) {
                        releaseFullscreenOnly();
                        setProctor((prev) => ({
                          ...prev,
                          enabled: false,
                          pendingPenaltyModal: null,
                        }));
                      } else {
                        manualUncagedRef.current = false;
                        setManualUncaged(false);
                        engageAllLockdownModes();
                        setProctor(createInitialProctorState(true, 3));
                      }
                      setMoreMenuOpen(false);
                    }}
                    className="sm:hidden w-full px-4 py-2 text-left text-sm text-[#1A1D24] hover:bg-[#F7F8FB] flex items-center justify-between"
                  >
                    <span>Proctor Lockdown</span>
                    <span className="text-xs font-mono text-[#525B6B]">
                      {proctor.enabled ? 'ON' : 'OFF'}
                    </span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setNotesDrawerOpen((o) => !o);
                    setMoreMenuOpen(false);
                  }}
                  className="sm:hidden w-full px-4 py-2 text-left text-sm text-[#1A1D24] hover:bg-[#F7F8FB]"
                >
                  Highlights &amp; Notes
                </button>
                {isMath && (
                  <button
                    type="button"
                    onClick={() => {
                      setReferenceOpen(true);
                      setMoreMenuOpen(false);
                    }}
                    className="sm:hidden w-full px-4 py-2 text-left text-sm text-[#1A1D24] hover:bg-[#F7F8FB]"
                  >
                    Math Reference Sheet
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setReportFixOpen((o) => !o);
                    setMoreMenuOpen(false);
                  }}
                  className="md:hidden w-full px-4 py-2 text-left text-sm text-[#1A1D24] hover:bg-[#F7F8FB]"
                >
                  Pencily AI · Report &amp; Fix
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setLineReaderOn((v) => !v);
                    setMoreMenuOpen(false);
                  }}
                  className="w-full px-4 py-2 text-left text-sm text-[#1A1D24] hover:bg-[#F7F8FB] flex items-center justify-between"
                >
                  <span>Line Reader</span>
                  <span className="text-xs font-mono text-[#525B6B]">
                    {lineReaderOn ? 'On' : 'Off'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMoreMenuOpen(false);
                    setPhase('check-work');
                  }}
                  className="w-full px-4 py-2 text-left text-sm text-[#1A1D24] hover:bg-[#F7F8FB]"
                >
                  Go to Review Page
                </button>
                <div className="my-1 border-t border-[#E5E9F2]" />
                <button
                  type="button"
                  onClick={() => {
                    setMoreMenuOpen(false);
                    onExit();
                  }}
                  className="w-full px-4 py-2 text-left text-sm text-[#B91C1C] hover:bg-[#FEF2F2]"
                >
                  Exit Practice Session
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Directions Collapsible Panel */}
      {directionsOpen && (
        <div
          className={`border-b px-4 sm:px-6 py-4 text-sm shrink-0 ${
            isPencily
              ? 'bg-[#F4EDE0] border-[#E5DAC7] text-[#142B44]'
              : 'bg-[#F7F8FB] border-[#DDE2EC] text-[#1A1D24]'
          }`}
        >
          <div className="max-w-4xl mx-auto flex items-start justify-between gap-4">
            <div className="space-y-1.5 leading-relaxed">
              <div className="font-bold">
                {isMath ? 'Math Section Directions' : 'Reading and Writing Section Directions'}
              </div>
              {isMath ? (
                <p className="text-[#525B6B]">
                  The questions in this section address a number of important math skills. Use of a calculator is permitted for all questions. Unless otherwise indicated, all variables and expressions represent real numbers, figures are drawn to scale, and the domain of a given function is the set of all real numbers for which it yields a real value.
                </p>
              ) : (
                <p className="text-[#525B6B]">
                  The questions in this section address a number of important reading and writing skills. Each question includes one or more passages, which may include a table or graph. Read each passage and question carefully, and then choose the best answer to the question based on the passage(s).
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => setDirectionsOpen(false)}
              className="px-3 py-1 text-xs font-semibold border border-[#CBD5E1] rounded-md bg-white hover:border-[#1A1D24] shrink-0"
            >
              Close
            </button>
          </div>
        </div>
      )}

      {/* Signature Dashed Divider (switches between Pencily Navy/Gold & Bluebook Cobalt) */}
      <div className={`${isPencily ? 'pencily-stripe' : 'bluebook-stripe'} shrink-0`} aria-hidden="true" />

      {/* Non-Blocking Cursor Cage Ready Strip (shows if browser didn't lock immediately on entry) */}
      {isExamStageActive && !isCursorCaged && !manualUncaged && !pointerLockBlocked && !cageBannerDismissed && (
        <div className="bg-[#142B44] text-[#FAF6EE] px-3 sm:px-5 py-1.5 flex flex-wrap items-center justify-between gap-2 text-xs shrink-0 z-20">
          <div className="flex items-center gap-2 min-w-0">
            <MousePointerClick className="w-3.5 h-3.5 text-[#F5BC38] shrink-0" />
            <span className="truncate sm:whitespace-normal">
              <strong>Cursor Cage Ready:</strong> Click anywhere in the exam to lock cursor inside (Esc or Shift+Alt+U to release).
            </span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              data-lockdown-toggle="true"
              onClick={(e) => {
                if (e.clientX > 0 || e.clientY > 0) {
                  virtualCursorRef.current = clampPointToViewport(
                    { x: e.clientX, y: e.clientY },
                    { width: window.innerWidth, height: window.innerHeight }
                  );
                }
                requestCursorCageNow(true);
              }}
              className="px-2.5 py-1 rounded bg-[#F5BC38] hover:bg-[#E4AC2B] text-[#142B44] font-bold text-[11px] whitespace-nowrap"
            >
              Engage Cage
            </button>
            <button
              type="button"
              data-cage-dismiss="true"
              onClick={() => {
                manualUncagedRef.current = true;
                setManualUncaged(true);
                setCageBannerDismissed(true);
              }}
              aria-label="Dismiss cursor cage prompt"
              className="p-1 text-[#CBD5E1] hover:text-white"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Lockdown & Owl Proctoring Monitor + Strike Modal (active when Lockdown is armed) */}
      <LockdownProctorOverlay
        proctor={proctor}
        isCursorCaged={isCursorCaged}
        virtualCursorElRef={virtualCursorElRef}
        initialCursorPos={virtualCursorRef.current}
        perimeterFlash={perimeterFlash}
        onDismissStrike={() => setProctor((p) => dismissPenaltyModal(p))}
        onForceSubmit={handleFinishAndScore}
      />

      {/* === MAIN STAGE === */}
      {phase === 'check-work' ? (
        /* Authentic Bluebook "Check Your Work" Review Grid */
        <main className="flex-1 overflow-y-auto bg-[#F7F8FB] px-6 py-10">
          <div className="max-w-2xl mx-auto space-y-6">
            <div className="text-center space-y-1.5">
              <h1 className="text-2xl font-bold text-[#1A1D24]">Check Your Work</h1>
              <p className="text-sm text-[#525B6B]">
                Review any unanswered or marked questions below before scoring your drill and updating your rolling SAT estimate.
              </p>
            </div>

            <div className="bg-white border border-[#DDE2EC] rounded-xl p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#E5E9F2]">
                <span className="text-sm font-bold text-[#1A1D24]">{config.title}</span>
                <div className="flex items-center gap-4 text-xs text-[#525B6B]">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-3.5 h-3.5 rounded-xs bg-[#2346D9] inline-block" />
                    Answered
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-3.5 h-3.5 rounded-xs border border-dashed border-[#64748B] inline-block" />
                    Unanswered
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Bookmark className="w-3.5 h-3.5 text-[#B91C1C] fill-[#B91C1C]" />
                    For Review
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-5 sm:grid-cols-8 gap-3">
                {activeQuestions.map((q, idx) => {
                  const isAnswered = Boolean(answers[q.id]?.trim());
                  const isFlagged = Boolean(flagged[q.id]);
                  return (
                    <button
                      key={q.id}
                      type="button"
                      onClick={() => {
                        setCurrentIndex(idx);
                        setPhase('active');
                      }}
                      className={`relative h-11 rounded-md font-mono text-sm font-bold flex items-center justify-center transition-colors ${
                        isAnswered
                          ? 'bg-[#2346D9] text-white hover:bg-[#1B38B5]'
                          : 'bg-white text-[#2346D9] border border-dashed border-[#64748B] hover:border-[#2346D9]'
                      }`}
                    >
                      {idx + 1}
                      {isFlagged && (
                        <Bookmark className="w-3.5 h-3.5 text-[#B91C1C] fill-[#B91C1C] absolute -top-1.5 -right-1.5 bg-white rounded-full p-0.5" />
                      )}
                    </button>
                  );
                })}
              </div>

              <div className="pt-4 border-t border-[#E5E9F2] flex flex-wrap items-center justify-between gap-4">
                <div className="text-sm text-[#525B6B] tabular-nums">
                  <span>
                    {activeQuestions.filter((q) => answers[q.id]?.trim()).length} of{' '}
                    {activeQuestions.length} answered
                  </span>
                  {activeQuestions.filter((q) => answers[q.id]?.trim()).length <
                    activeQuestions.length && (
                    <span className="ml-2 text-xs font-medium text-[#B45309]">
                      (Unanswered items count as incorrect)
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={handleFinishAndScore}
                  className="px-5 py-2.5 text-sm font-semibold text-white bg-[#2346D9] hover:bg-[#1B38B5] rounded-lg transition-colors"
                >
                  {checkWorkSubmitLabel}
                </button>
              </div>
            </div>
          </div>
        </main>
      ) : (
        /* Active Question View (Split Pane or Centered Math) */
        <main
          ref={stageRef}
          className={`flex-1 min-h-0 flex relative overflow-hidden ${
            isPencily ? 'bg-[#FAF6EE]' : 'bg-white'
          }`}
        >
          {/* Optional Line Reader Focus Band */}
          {lineReaderOn && (
            <div
              className="pointer-events-none fixed inset-x-0 z-20"
              style={{ top: lineReaderY }}
            >
              <div className="h-12 border-y-2 border-[#2346D9]/70 bg-[#FEF08A]/15 flex items-center justify-end pr-4 pointer-events-auto">
                <div className="flex items-center gap-1 bg-white border border-[#CBD5E1] rounded px-1.5 py-0.5 shadow-sm text-xs">
                  <button
                    type="button"
                    aria-label="Move line reader up"
                    onClick={() => setLineReaderY((y) => Math.max(90, y - 28))}
                    className="px-1.5 py-0.5 hover:bg-[#F1F5F9] rounded"
                  >
                    ▲
                  </button>
                  <button
                    type="button"
                    aria-label="Move line reader down"
                    onClick={() => setLineReaderY((y) => Math.min(window.innerHeight - 130, y + 28))}
                    className="px-1.5 py-0.5 hover:bg-[#F1F5F9] rounded"
                  >
                    ▼
                  </button>
                  <button
                    type="button"
                    aria-label="Close line reader"
                    onClick={() => setLineReaderOn(false)}
                    className="px-1.5 py-0.5 hover:bg-[#F1F5F9] rounded text-[#B91C1C]"
                  >
                    ✕
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Anchored Floating Text Highlight Popover (renders right beside the selected text!) */}
          {pendingSelection && pendingSelectionAnchor && (
            <div
              style={{
                left: `${pendingSelectionAnchor.x}px`,
                top: `${pendingSelectionAnchor.y}px`,
                transform:
                  pendingSelectionAnchor.placement === 'above'
                    ? 'translate(-50%, -100%)'
                    : 'translate(-50%, 0)',
              }}
              className="fixed z-[70] w-[min(92vw,440px)] p-2 bg-[#FFFDF9] border border-[#142B44]/30 shadow-[0_10px_28px_rgba(20,43,68,0.18)] rounded-xl flex items-center gap-1.5 text-xs"
            >
              {/* Caret pointer aimed directly at the highlighted text */}
              <span
                aria-hidden="true"
                className={`absolute left-1/2 -translate-x-1/2 w-2.5 h-2.5 bg-[#FFFDF9] border-[#142B44]/30 rotate-45 pointer-events-none ${
                  pendingSelectionAnchor.placement === 'above'
                    ? '-bottom-[5px] border-r border-b'
                    : '-top-[5px] border-l border-t'
                }`}
              />
              <span
                className="font-semibold text-[#142B44] truncate max-w-[125px] pl-1"
                title={pendingSelection}
              >
                “{pendingSelection}”
              </span>
              <input
                type="text"
                value={pendingNote}
                onChange={(e) => setPendingNote(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddHighlight('yellow');
                  } else if (e.key === 'Escape') {
                    setPendingSelection('');
                    setPendingSelectionAnchor(null);
                    window.getSelection()?.removeAllRanges();
                  }
                }}
                placeholder="Note..."
                className="px-2 py-1 bg-white border border-[#CBD5E1] rounded-md text-xs flex-1 min-w-[85px] focus:outline-none focus:border-[#142B44]"
              />
              <button
                type="button"
                onClick={() => handleAddHighlight('yellow')}
                aria-label="Highlight yellow"
                title="Highlight Yellow"
                className="w-6 h-6 rounded-full bg-[#FEF08A] border-2 border-[#CA8A04] hover:scale-110 transition-transform shrink-0"
              />
              <button
                type="button"
                onClick={() => handleAddHighlight('blue')}
                aria-label="Highlight blue"
                title="Highlight Blue"
                className="w-6 h-6 rounded-full bg-[#BAE6FD] border-2 border-[#0284C7] hover:scale-110 transition-transform shrink-0"
              />
              <button
                type="button"
                onClick={() => handleAddHighlight('pink')}
                aria-label="Highlight pink"
                title="Highlight Pink"
                className="w-6 h-6 rounded-full bg-[#FBCFE8] border-2 border-[#DB2777] hover:scale-110 transition-transform shrink-0"
              />
              <button
                type="button"
                onClick={() => {
                  setPendingSelection('');
                  setPendingSelectionAnchor(null);
                  window.getSelection()?.removeAllRanges();
                }}
                aria-label="Cancel highlight"
                className="p-1 text-[#525B6B] hover:text-[#1A1D24] shrink-0"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* LEFT PANE (Passage or Math SPR Directions) */}
          {showSplitPane && (
            <>
              <section
                aria-label={currentQuestion.format === 'spr' ? 'Student-Produced Response Directions' : 'Question Passage'}
                style={{ width: `${splitPercent}%` }}
                onMouseUp={handlePassageMouseUp}
                className="h-full overflow-y-auto px-6 sm:px-10 py-8 border-r border-[#DDE2EC] hidden md:block"
              >

                {currentQuestion.format === 'spr' ? (
                  <div className="max-w-lg space-y-4 text-sm text-[#1A1D24] leading-relaxed">
                    <h2 className="text-base font-bold">Student-Produced Response Directions</h2>
                    <ul className="list-disc pl-5 space-y-2 text-[#334155]">
                      <li>
                        If you find <strong className="text-[#1A1D24]">more than one correct answer</strong>, enter only one answer.
                      </li>
                      <li>
                        You can enter up to <strong className="text-[#1A1D24]">5 characters</strong> for a positive answer and up to <strong className="text-[#1A1D24]">6 characters</strong> (including the negative sign) for a negative answer.
                      </li>
                      <li>
                        If your answer is a <strong className="text-[#1A1D24]">fraction</strong> that doesn’t fit in the provided space, enter the decimal equivalent.
                      </li>
                      <li>
                        If your answer is a <strong className="text-[#1A1D24]">decimal</strong> that doesn’t fit in the provided space, enter it by truncating or rounding at the fourth digit.
                      </li>
                      <li>
                        If your answer is a <strong className="text-[#1A1D24]">mixed number</strong> (such as 3½), enter it as an improper fraction (<span className="font-mono">7/2</span>) or its decimal equivalent (<span className="font-mono">3.5</span>).
                      </li>
                    </ul>
                    <div className="pt-2">
                      <table className="w-full text-xs border border-[#DDE2EC] text-left">
                        <thead className="bg-[#F7F8FB] border-b border-[#DDE2EC]">
                          <tr>
                            <th className="p-2 font-semibold">Answer</th>
                            <th className="p-2 font-semibold">Acceptable ways to enter</th>
                            <th className="p-2 font-semibold">Unacceptable</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#E5E9F2] font-mono">
                          <tr>
                            <td className="p-2">3.5</td>
                            <td className="p-2">3.5, 3.50, 7/2</td>
                            <td className="p-2 text-[#B91C1C]">3 1/2</td>
                          </tr>
                          <tr>
                            <td className="p-2">2/3</td>
                            <td className="p-2">2/3, .6666, .6667, 0.666</td>
                            <td className="p-2 text-[#B91C1C]">0.66, .66</td>
                          </tr>
                          <tr>
                            <td className="p-2">-1/3</td>
                            <td className="p-2">-1/3, -.3333, -0.333</td>
                            <td className="p-2 text-[#B91C1C]">-.33</td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  </div>
                ) : (
                  <div className="max-w-[64ch] mx-auto space-y-6">
                    {hasStandaloneFigure && (
                      <figure className="border border-[#DDE2EC] rounded-lg bg-white p-4 space-y-2.5">
                        <div className="relative group">
                          {currentQuestion.imageUrl && !isBakedPromptImage ? (
                            <>
                              <img
                                src={currentQuestion.imageUrl}
                                alt={
                                  currentQuestion.imageAlt ||
                                  `Figure for question ${currentIndex + 1}`
                                }
                                referrerPolicy="no-referrer"
                                className="w-full max-h-[360px] object-contain mx-auto rounded cursor-zoom-in"
                                onClick={() => setZoomedImageUrl(currentQuestion.imageUrl || null)}
                              />
                              <button
                                type="button"
                                onClick={() => setZoomedImageUrl(currentQuestion.imageUrl || null)}
                                aria-label="Zoom question figure"
                                className="mt-2 inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-[#525B6B] hover:text-[#1A1D24] bg-[#F7F8FB] border border-[#DDE2EC] rounded-md transition-colors"
                              >
                                <ZoomIn className="w-3.5 h-3.5" />
                                Expand Figure
                              </button>
                            </>
                          ) : (
                            currentQuestion.figureRegion && (
                              <PdfCropImage
                                region={currentQuestion.figureRegion}
                                alt={
                                  currentQuestion.imageAlt ||
                                  `Figure for question ${currentIndex + 1}`
                                }
                                className="w-full max-h-[420px] object-contain mx-auto rounded cursor-zoom-in"
                                onClick={(url) => setZoomedImageUrl(url)}
                              />
                            )
                          )}
                        </div>
                        {currentQuestion.imageCaption && (
                          <figcaption className="text-xs text-[#525B6B] leading-relaxed">
                            {currentQuestion.imageCaption}
                          </figcaption>
                        )}
                      </figure>
                    )}

                    {currentQuestion.passage && (
                      <div
                        data-highlightable="true"
                        className={`${
                          isMath
                            ? 'font-mono text-[15px] bg-[#F7F8FB] border border-[#E5E9F2] rounded-lg p-4'
                            : 'font-serif text-[17px]'
                        } leading-[1.78] text-[#1A1D24] whitespace-pre-line select-text`}
                      >
                        {renderPassageWithHighlights(
                          currentQuestion.passage,
                          currentHighlights
                        )}
                      </div>
                    )}
                  </div>
                )}
              </section>

              {/* Draggable Bluebook Split Handle */}
              <div
                role="separator"
                aria-orientation="vertical"
                aria-label="Resize reading pane"
                onMouseDown={() => {
                  isDraggingRef.current = true;
                }}
                className="hidden md:flex w-3 bg-[#F1F4F9] hover:bg-[#DDE4F0] cursor-col-resize items-center justify-center shrink-0 transition-colors select-none"
              >
                <div className="w-1.5 h-10 rounded-full bg-[#94A3B8]" />
              </div>
            </>
          )}

          {/* RIGHT PANE (Question Control Header, Stem, Choices / SPR Input, Rationale) */}
          <section
            aria-label="Question and Answer Choices"
            style={showSplitPane ? { width: `${100 - splitPercent}%` } : undefined}
            onMouseUp={handlePassageMouseUp}
            className={`h-full overflow-y-auto px-6 sm:px-10 py-8 flex-1 ${
              !showSplitPane ? 'max-w-3xl mx-auto w-full' : ''
            }`}
          >
            {/* Mobile passage & figure fallback when split pane collapses */}
            {showSplitPane &&
              (currentQuestion.passage || hasStandaloneFigure) &&
              currentQuestion.format !== 'spr' && (
                <div className="md:hidden mb-6 pb-6 border-b border-[#DDE2EC] space-y-4">
                  {currentQuestion.imageUrl && !isBakedPromptImage ? (
                    <img
                      src={currentQuestion.imageUrl}
                      alt={currentQuestion.imageAlt || `Figure for question ${currentIndex + 1}`}
                      referrerPolicy="no-referrer"
                      className="w-full max-h-64 object-contain border border-[#DDE2EC] rounded-lg p-2 bg-white"
                    />
                  ) : (
                    currentQuestion.figureRegion && (
                      <div className="border border-[#DDE2EC] rounded-lg p-2 bg-white">
                        <PdfCropImage
                          region={currentQuestion.figureRegion}
                          alt={currentQuestion.imageAlt || `Figure for question ${currentIndex + 1}`}
                          className="w-full max-h-72 object-contain mx-auto rounded cursor-zoom-in"
                          onClick={(url) => setZoomedImageUrl(url)}
                        />
                      </div>
                    )
                  )}
                  {currentQuestion.passage && (
                    <div
                      data-highlightable="true"
                      className="font-serif text-base leading-relaxed whitespace-pre-line text-[#1A1D24] select-text"
                    >
                      {renderPassageWithHighlights(currentQuestion.passage, currentHighlights)}
                    </div>
                  )}
                </div>
              )}

            <div className="max-w-xl mx-auto space-y-5">
              {/* Authentic Question Header Bar */}
              <div
                className={`flex flex-wrap items-center justify-between gap-2.5 pb-3 ${
                  isPencily ? 'pencily-question-rule' : 'bluebook-question-rule'
                }`}
              >
                <div className="flex flex-wrap items-center gap-2 sm:gap-3 min-w-0">
                  <span
                    className={`w-8 h-8 font-mono font-bold text-sm flex items-center justify-center rounded-xs shrink-0 ${
                      isPencily ? 'bg-[#142B44] text-[#F6C03E]' : 'bg-[#1A1D24] text-white'
                    }`}
                    aria-label={`Question ${currentIndex + 1}`}
                  >
                    {currentIndex + 1}
                  </span>

                  <button
                    type="button"
                    onClick={() =>
                      setFlagged((prev) => ({
                        ...prev,
                        [currentQuestion.id]: !prev[currentQuestion.id],
                      }))
                    }
                    aria-pressed={Boolean(flagged[currentQuestion.id])}
                    className={`inline-flex items-center gap-1.5 text-sm font-medium transition-colors ${
                      flagged[currentQuestion.id]
                        ? 'text-[#B91C1C]'
                        : 'text-[#525B6B] hover:text-[#1A1D24]'
                    }`}
                  >
                    <Bookmark
                      className={`w-4 h-4 ${
                        flagged[currentQuestion.id] ? 'fill-[#B91C1C] text-[#B91C1C]' : ''
                      }`}
                    />
                    <span>Mark for Review</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setReportFixOpen(true)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#9A6E14] bg-[#FEF6DC] border border-[#EED28C] hover:border-[#142B44] hover:text-[#142B44] px-2.5 py-1 rounded-md transition-colors"
                  >
                    <Flag className="w-3.5 h-3.5" />
                    <span>Report / Fix</span>
                  </button>
                </div>

                {/* Bluebook ABC Option Eliminator Toggle (MCQ only) */}
                {currentQuestion.format === 'mcq' && phase !== 'review-rationales' && (
                  <button
                    type="button"
                    onClick={() => setEliminatorMode((v) => !v)}
                    aria-pressed={eliminatorMode}
                    aria-label="Toggle answer choice eliminator"
                    className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-bold rounded border transition-colors ${
                      eliminatorMode
                        ? 'bg-[#1A1D24] text-white border-[#1A1D24]'
                        : 'bg-white text-[#1A1D24] border-[#94A3B8] hover:border-[#1A1D24]'
                    }`}
                  >
                    <Strikethrough className="w-3.5 h-3.5" />
                    <span>ABC</span>
                  </button>
                )}
              </div>

              {/* Quiet metadata line (only in Grinding/Review mode so Timed mode stays pure Bluebook) */}
              {(config.mode === 'grind' || phase === 'review-rationales') && (
                <div className="text-xs text-[#525B6B] flex flex-wrap items-center gap-1.5">
                  <span>{currentQuestion.domain}</span>
                  <span aria-hidden="true">·</span>
                  <span>{currentQuestion.skill}</span>
                  <span aria-hidden="true">·</span>
                  <span>{currentQuestion.difficulty}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono">ID {currentQuestion.externalId}</span>
                </div>
              )}

              {/* Math SPR figure & context expression */}
              {currentQuestion.format === 'spr' && hasStandaloneFigure && (
                  <figure className="border border-[#DDE2EC] rounded-lg bg-white p-3 space-y-2">
                    {currentQuestion.imageUrl && !isBakedPromptImage ? (
                      <>
                        <img
                          src={currentQuestion.imageUrl}
                          alt={
                            currentQuestion.imageAlt || `Figure for question ${currentIndex + 1}`
                          }
                          referrerPolicy="no-referrer"
                          className="w-full max-h-[260px] object-contain mx-auto rounded cursor-zoom-in"
                          onClick={() => setZoomedImageUrl(currentQuestion.imageUrl || null)}
                        />
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs text-[#525B6B]">
                            {currentQuestion.imageCaption || ''}
                          </span>
                          <button
                            type="button"
                            onClick={() => setZoomedImageUrl(currentQuestion.imageUrl || null)}
                            aria-label="Zoom question figure"
                            className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium text-[#525B6B] hover:text-[#1A1D24] bg-[#F7F8FB] border border-[#DDE2EC] rounded-md"
                          >
                            <ZoomIn className="w-3.5 h-3.5" />
                            Expand Figure
                          </button>
                        </div>
                      </>
                    ) : (
                      currentQuestion.figureRegion && (
                        <PdfCropImage
                          region={currentQuestion.figureRegion}
                          alt={
                            currentQuestion.imageAlt || `Figure for question ${currentIndex + 1}`
                          }
                          className="w-full max-h-[300px] object-contain mx-auto rounded cursor-zoom-in"
                          onClick={(url) => setZoomedImageUrl(url)}
                        />
                      )
                    )}
                  </figure>
                )}

              {currentQuestion.format === 'spr' &&
                currentQuestion.passage &&
                !currentQuestion.promptRegions?.length &&
                !isBakedPromptImage && (
                  <div
                    data-highlightable="true"
                    className="p-4 bg-[#F7F8FB] border border-[#E5E9F2] rounded-lg font-mono text-[15px] leading-relaxed text-[#1A1D24] whitespace-pre-line select-text"
                  >
                    {renderPassageWithHighlights(currentQuestion.passage, currentHighlights)}
                  </div>
                )}

              {/* Question Prompt Stem (renders crisp PDF vector/baked math crop when inline equations exist) */}
              {currentQuestion.promptRegions && currentQuestion.promptRegions.length > 0 ? (
                <PdfRegionStack
                  regions={currentQuestion.promptRegions}
                  altPrefix={`Question ${currentIndex + 1} prompt`}
                  wrapperClassName="border border-[#E5E9F2] rounded-lg bg-white p-3"
                  className="w-full object-contain rounded"
                  onZoom={(url) => setZoomedImageUrl(url)}
                  fallback={
                    isBakedPromptImage && currentQuestion.imageUrl ? (
                      <div className="border border-[#E5E9F2] rounded-lg bg-white p-3">
                        <img
                          src={currentQuestion.imageUrl}
                          alt={currentQuestion.imageAlt || `Question ${currentIndex + 1} prompt`}
                          referrerPolicy="no-referrer"
                          onClick={() => setZoomedImageUrl(currentQuestion.imageUrl || null)}
                          className="w-full object-contain rounded cursor-zoom-in"
                        />
                      </div>
                    ) : currentQuestion.stem?.trim() ? (
                      <p
                        data-highlightable="true"
                        className="text-[16px] leading-[1.65] text-[#1A1D24] font-normal select-text"
                      >
                        {renderPassageWithHighlights(currentQuestion.stem, currentHighlights)}
                      </p>
                    ) : !hasStandaloneFigure ? (
                      <div className="p-3.5 rounded-lg border border-amber-200 bg-amber-50/70 text-xs text-amber-900">
                        Visual prompt for ID {currentQuestion.externalId} could not be rendered because the source PDF is not cached in this browser and no baked image is attached.
                      </div>
                    ) : null
                  }
                />
              ) : isBakedPromptImage && currentQuestion.imageUrl ? (
                <div className="border border-[#E5E9F2] rounded-lg bg-white p-3">
                  <img
                    src={currentQuestion.imageUrl}
                    alt={currentQuestion.imageAlt || `Question ${currentIndex + 1} prompt`}
                    referrerPolicy="no-referrer"
                    onClick={() => setZoomedImageUrl(currentQuestion.imageUrl || null)}
                    className="w-full object-contain rounded cursor-zoom-in"
                  />
                </div>
              ) : (
                <p
                  data-highlightable="true"
                  className="text-[16px] leading-[1.65] text-[#1A1D24] font-normal select-text"
                >
                  {renderPassageWithHighlights(currentQuestion.stem, currentHighlights)}
                </p>
              )}

              {/* MCQ Answer Choices OR Math SPR Input */}
              {currentQuestion.needsHydration &&
              currentQuestion.format === 'mcq' &&
              currentQuestion.choices.length === 0 ? (
                <div className="py-6 px-4 rounded-xl border border-[#DDE2EC] bg-[#F7F8FB] text-sm text-[#525B6B] text-center">
                  Loading question choices &amp; visuals...
                </div>
              ) : currentQuestion.format === 'mcq' ? (
                <div role="radiogroup" aria-label="Answer choices" className="space-y-3 pt-1">
                  {currentQuestion.choices.map((choice) => {
                    const isSelected = selectedAnswer === choice.label;
                    const isEliminated = Boolean(eliminatedForQ[choice.label]);
                    const isKey =
                      currentQuestion.correctAnswer.toUpperCase() === choice.label;

                    let cardClasses =
                      'border-[#CBD5E1] bg-white hover:border-[#2346D9] text-[#1A1D24]';
                    let badgeClasses =
                      'border-[#1A1D24] text-[#1A1D24] bg-white';

                    if (isChecked) {
                      if (isKey) {
                        cardClasses =
                          'border-[#15803D] bg-[#F0FDF4] text-[#1A1D24]';
                        badgeClasses =
                          'border-[#15803D] bg-[#15803D] text-white';
                      } else if (isSelected && !isKey) {
                        cardClasses =
                          'border-[#B91C1C] bg-[#FEF2F2] text-[#1A1D24]';
                        badgeClasses =
                          'border-[#B91C1C] bg-[#B91C1C] text-white';
                      }
                    } else if (isSelected) {
                      cardClasses = isPencily
                        ? 'border-[#142B44] bg-[#FEF6DC] ring-1 ring-[#142B44] text-[#142B44]'
                        : 'border-[#2346D9] bg-[#F5F8FF] ring-1 ring-[#2346D9] text-[#1A1D24]';
                      badgeClasses = isPencily
                        ? 'border-[#142B44] bg-[#142B44] text-[#F6C03E]'
                        : 'border-[#2346D9] bg-[#2346D9] text-white';
                    }

                    return (
                      <div key={choice.label} className="flex items-center gap-2.5">
                        <button
                          type="button"
                          role="radio"
                          aria-checked={isSelected}
                          disabled={isEliminated && !isChecked}
                          onClick={() => handleSelectChoice(choice.label)}
                          className={`flex-1 text-left px-4 py-3.5 rounded-lg border-[1.5px] flex items-start gap-3.5 transition-all ${cardClasses} ${
                            isEliminated && !isChecked ? 'opacity-40 line-through' : ''
                          }`}
                        >
                          <span
                            className={`w-7 h-7 rounded-full border-[1.5px] text-xs font-bold flex items-center justify-center shrink-0 mt-0.5 ${badgeClasses}`}
                          >
                            {choice.label}
                          </span>
                          <span className="text-[15px] leading-[1.5] pt-0.5 flex-1 min-w-0">
                            {choice.imageUrl ? (
                              <img
                                src={choice.imageUrl}
                                alt={`Choice ${choice.label}`}
                                referrerPolicy="no-referrer"
                                className="max-h-28 max-w-full object-contain rounded"
                              />
                            ) : choice.imageRegion ? (
                              <PdfCropImage
                                region={choice.imageRegion}
                                alt={`Choice ${choice.label}`}
                                className="max-h-28 max-w-full object-contain rounded mix-blend-multiply"
                                fallback={
                                  choice.text?.trim() ? (
                                    choice.text
                                  ) : (
                                    <span className="text-xs italic text-slate-400">
                                      Choice {choice.label} visual unavailable (PDF not cached)
                                    </span>
                                  )
                                }
                              />
                            ) : (
                              choice.text
                            )}
                          </span>
                          {isChecked && isKey && (
                            <Check className="w-4 h-4 text-[#15803D] shrink-0 mt-1" />
                          )}
                        </button>

                        {eliminatorMode && phase !== 'review-rationales' && (
                          <button
                            type="button"
                            onClick={() => handleToggleEliminate(choice.label)}
                            aria-label={
                              isEliminated
                                ? `Undo eliminate choice ${choice.label}`
                                : `Eliminate choice ${choice.label}`
                            }
                            className={`shrink-0 text-xs font-semibold transition-colors ${
                              isEliminated
                                ? 'text-[#2346D9] underline px-1'
                                : 'w-7 h-7 rounded-full border border-[#94A3B8] text-[#525B6B] hover:border-[#1A1D24] hover:text-[#1A1D24] line-through flex items-center justify-center'
                            }`}
                          >
                            {isEliminated ? 'Undo' : choice.label}
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              ) : (
                /* Math Student-Produced Response Box */
                <div className="space-y-4 pt-2">
                  <div>
                    <label
                      htmlFor="spr-answer-input"
                      className="block text-xs font-semibold text-[#525B6B] mb-1.5"
                    >
                      Your Answer (max 5 positive / 6 negative characters)
                    </label>
                    <input
                      id="spr-answer-input"
                      type="text"
                      maxLength={6}
                      readOnly={phase === 'review-rationales'}
                      value={selectedAnswer}
                      onChange={(e) => {
                        const clean = e.target.value.replace(/[^0-9./-]/g, '');
                        setAnswers((prev) => ({ ...prev, [currentQuestion.id]: clean }));
                      }}
                      placeholder="e.g. 4/5 or 0.8"
                      className="w-48 px-3.5 py-2.5 font-mono text-lg font-semibold border-[1.5px] border-[#94A3B8] focus:border-[#2346D9] rounded-lg focus:outline-none"
                    />
                  </div>
                  <div className="flex items-center gap-3 text-sm text-[#525B6B]">
                    <span className="font-medium">Answer Preview:</span>
                    <div className="min-w-[80px] px-3 py-2 bg-[#F7F8FB] border border-[#DDE2EC] rounded-lg flex items-center justify-center">
                      {renderSPRPreview(selectedAnswer)}
                    </div>
                  </div>
                </div>
              )}

              {/* Grinding Mode Instant Check Button */}
              {config.mode === 'grind' &&
                phase === 'active' &&
                !isChecked &&
                selectedAnswer.trim() !== '' && (
                  <div className="pt-2">
                    <button
                      type="button"
                      onClick={() =>
                        setCheckedIds((prev) => ({ ...prev, [currentQuestion.id]: true }))
                      }
                      className="px-4 py-2 text-sm font-semibold text-[#2346D9] bg-[#EEF2FF] hover:bg-[#E0E7FF] rounded-lg transition-colors"
                    >
                      Check Answer &amp; Rationale
                    </button>
                  </div>
                )}

              {/* Official SAT Educator Suite Rationale Reveal */}
              {isChecked && (
                <div
                  aria-label="Official Rationale"
                  className="mt-5 p-5 rounded-xl border border-[#DDE2EC] bg-[#F7F8FB] space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-sm font-bold">
                      {isCurrentCorrect ? (
                        <>
                          <CheckCircle2 className="w-4 h-4 text-[#15803D]" />
                          <span className="text-[#15803D]">Correct</span>
                        </>
                      ) : (
                        <>
                          <XCircle className="w-4 h-4 text-[#B91C1C]" />
                          <span className="text-[#B91C1C]">
                            Incorrect — Correct Answer: {currentQuestion.correctAnswer}
                          </span>
                        </>
                      )}
                    </div>
                    <span className="text-xs font-mono text-[#525B6B] tabular-nums">
                      {timePerQuestion[currentQuestion.id] || 0}s spent
                    </span>
                  </div>

                  {currentQuestion.rationaleRegions &&
                  currentQuestion.rationaleRegions.length > 0 ? (
                    <div className="bg-white border border-[#E5E9F2] rounded-lg p-3">
                      <PdfRegionStack
                        regions={currentQuestion.rationaleRegions}
                        altPrefix={`Official rationale for question ${currentIndex + 1}`}
                        className="w-full object-contain rounded"
                        onZoom={(url) => setZoomedImageUrl(url)}
                      />
                    </div>
                  ) : (
                    <p className="text-sm leading-relaxed text-[#1A1D24] whitespace-pre-line">
                      {currentQuestion.rationale}
                    </p>
                  )}
                </div>
              )}
            </div>
          </section>

          {/* Highlights & Notes Slide-over Panel */}
          {notesDrawerOpen && (
            <aside
              aria-label="Highlights and Notes"
              className="w-72 border-l border-[#DDE2EC] bg-[#F7F8FB] p-4 overflow-y-auto shrink-0 flex flex-col gap-3"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-[#1A1D24]">Highlights &amp; Notes</h2>
                <button
                  type="button"
                  onClick={() => setNotesDrawerOpen(false)}
                  aria-label="Close highlights drawer"
                  className="p-1 text-[#525B6B] hover:text-[#1A1D24]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <p className="text-xs text-[#525B6B]">
                Select any text in the passage on the left to highlight and attach a note.
              </p>
              {currentHighlights.length === 0 ? (
                <div className="text-xs text-[#64748B] italic pt-2">
                  No highlights on this question yet.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {currentHighlights.map((hl) => (
                    <div
                      key={hl.id}
                      className="p-3 bg-white border border-[#DDE2EC] rounded-lg space-y-1.5 text-xs"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="font-serif text-[#1A1D24]">“{hl.text}”</p>
                        <button
                          type="button"
                          aria-label="Remove highlight"
                          onClick={() =>
                            setHighlights((prev) => prev.filter((item) => item.id !== hl.id))
                          }
                          className="text-[#64748B] hover:text-[#B91C1C]"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      {hl.note && <p className="text-[#525B6B]">{hl.note}</p>}
                    </div>
                  ))}
                </div>
              )}
            </aside>
          )}
        </main>
      )}

      {/* Signature Bottom Dashed Divider */}
      <div className={`${isPencily ? 'pencily-stripe' : 'bluebook-stripe'} shrink-0`} aria-hidden="true" />

      {/* === AUTHENTIC BOTTOM BAR (PENCILY / BLUEBOOK — Resize-Safe) === */}
      <footer
        className={`min-h-[58px] py-2 px-3 sm:px-6 grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 sm:gap-4 shrink-0 relative z-30 ${
          isPencily ? 'bg-[#FFFDF9]' : 'bg-white'
        }`}
      >
        {/* Left: Candidate Name & Brand Mark */}
        <div className="min-w-0 flex items-center gap-2 justify-self-start w-full">
          {isPencily && (
            <img
              src="/assets/aistudio/image_310c8dda.png"
              alt="The Pencily emblem"
              referrerPolicy="no-referrer"
              className="w-6 h-6 rounded-full object-cover border border-[#E5DAC7] shrink-0"
            />
          )}
          <span
            className={`hidden sm:inline text-xs sm:text-sm font-bold truncate ${
              isPencily ? 'text-[#142B44]' : 'text-[#1A1D24]'
            }`}
          >
            {isPencily ? `The Pencily · ${studentName}` : studentName}
          </span>
          <span className="hidden lg:inline text-xs text-[#525B6B] truncate">
            · {config.mode === 'grind' ? 'Grinding Drill' : 'Timed Module'}
          </span>
        </div>

        {/* Center: Iconic Question Navigator Button + Popover */}
        <div className="relative justify-self-center shrink-0">
          <button
            type="button"
            onClick={() => setNavigatorOpen((o) => !o)}
            aria-expanded={navigatorOpen}
            className={`inline-flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-1.5 sm:py-2 text-xs sm:text-sm font-semibold rounded-md transition-colors whitespace-nowrap tabular-nums ${
              isPencily
                ? 'bg-[#142B44] hover:bg-[#1E3E60] text-[#FFFDF9]'
                : 'bg-[#1A1D24] hover:bg-[#2E3340] text-white'
            }`}
          >
            <span>
              {phase === 'check-work'
                ? 'Review Page'
                : `Q ${currentIndex + 1} of ${activeQuestions.length}`}
            </span>
            {navigatorOpen ? (
              <ChevronDown className="w-4 h-4 shrink-0" />
            ) : (
              <ChevronUp className="w-4 h-4 shrink-0" />
            )}
          </button>

          {navigatorOpen && (
            <div
              role="dialog"
              aria-label="Question Navigator"
              className="absolute bottom-14 left-1/2 -translate-x-1/2 w-[360px] max-w-[92vw] bg-white border border-[#C7CFD9] rounded-xl shadow-2xl p-5 z-50 space-y-4"
            >
              <div className="flex items-center justify-between border-b border-[#E5E9F2] pb-3">
                <span className="text-sm font-bold text-[#1A1D24] truncate">
                  {sectionHeaderText}
                </span>
                <button
                  type="button"
                  onClick={() => setNavigatorOpen(false)}
                  aria-label="Close navigator"
                  className="text-[#525B6B] hover:text-[#1A1D24]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="flex items-center justify-between text-[11px] text-[#525B6B] pb-2 border-b border-[#E5E9F2]">
                <span className="inline-flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-[#1A1D24]" /> Current
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="w-3 h-3 border border-dashed border-[#64748B] rounded-xs inline-block" />{' '}
                  Unanswered
                </span>
                <span className="inline-flex items-center gap-1">
                  <Bookmark className="w-3 h-3 text-[#B91C1C] fill-[#B91C1C]" /> For Review
                </span>
              </div>

              <div className="grid grid-cols-6 gap-2.5 max-h-56 overflow-y-auto pr-1">
                {activeQuestions.map((q, idx) => {
                  const isCurrent = phase !== 'check-work' && idx === currentIndex;
                  const isAnswered = Boolean(answers[q.id]?.trim());
                  const isFlagged = Boolean(flagged[q.id]);
                  return (
                    <button
                      key={q.id}
                      type="button"
                      onClick={() => {
                        setCurrentIndex(idx);
                        if (phase === 'check-work') setPhase('active');
                        setNavigatorOpen(false);
                      }}
                      className={`relative h-9 rounded font-mono text-xs font-bold flex items-center justify-center transition-colors ${
                        isAnswered
                          ? isPencily
                            ? 'bg-[#142B44] text-[#F6C03E]'
                            : 'bg-[#2346D9] text-white'
                          : isPencily
                            ? 'bg-white text-[#142B44] border border-dashed border-[#8C735B]'
                            : 'bg-white text-[#2346D9] border border-dashed border-[#64748B]'
                      } ${isCurrent ? 'ring-2 ring-offset-2 ring-[#1A1D24]' : ''}`}
                    >
                      {idx + 1}
                      {isFlagged && (
                        <Bookmark className="w-3 h-3 text-[#B91C1C] fill-[#B91C1C] absolute -top-1.5 -right-1.5 bg-white rounded-full" />
                      )}
                    </button>
                  );
                })}
              </div>

              {phase !== 'review-rationales' && (
                <div className="pt-2 text-center">
                  <button
                    type="button"
                    onClick={() => {
                      setNavigatorOpen(false);
                      setPhase('check-work');
                    }}
                    className={`px-4 py-1.5 text-xs font-semibold rounded-full transition-colors border ${
                      isPencily
                        ? 'text-[#142B44] border-[#142B44] hover:bg-[#FEF6DC]'
                        : 'text-[#2346D9] border-[#2346D9] hover:bg-[#EEF2FF]'
                    }`}
                  >
                    Go to Review Page
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right: Authentic Back & Next Buttons */}
        <div className="flex items-center justify-self-end gap-1.5 sm:gap-2.5 shrink-0">
          {(currentIndex > 0 || phase === 'check-work') && (
            <button
              type="button"
              onClick={handleBack}
              className={`px-3 sm:px-5 py-1.5 sm:py-2 text-xs sm:text-sm font-semibold bg-white border rounded-full transition-colors whitespace-nowrap ${
                isPencily
                  ? 'text-[#142B44] border-[#142B44] hover:bg-[#FEF6DC]'
                  : 'text-[#2346D9] border-[#2346D9] hover:bg-[#EEF2FF]'
              }`}
            >
              Back
            </button>
          )}

          <button
            type="button"
            onClick={handleNext}
            className={`px-4 sm:px-6 py-1.5 sm:py-2 text-xs sm:text-sm font-semibold rounded-full transition-colors whitespace-nowrap ${
              isPencily
                ? 'text-[#FFFDF9] bg-[#142B44] hover:bg-[#1E3E60]'
                : 'text-white bg-[#2346D9] hover:bg-[#1B38B5]'
            }`}
          >
            {phase === 'check-work'
              ? isAdaptiveSAT
                ? activeModuleKey === 'math-m2'
                  ? 'Submit SAT'
                  : 'Submit Module'
                : 'Score Drill'
              : phase === 'review-rationales' && currentIndex === activeQuestions.length - 1
                ? 'Summary'
                : currentIndex === activeQuestions.length - 1
                  ? 'Review'
                  : 'Next'}
          </button>
        </div>
      </footer>

      {/* Math Tools */}
      <MathCalculatorDrawer open={calculatorOpen} onClose={() => setCalculatorOpen(false)} />
      <MathReferenceModal open={referenceOpen} onClose={() => setReferenceOpen(false)} />

      {/* Live On-The-Spot Question Fix Toast */}
      {liveFixToast && (
        <div
          role="status"
          className="fixed bottom-20 left-6 z-[65] max-w-md flex items-center gap-2.5 px-4 py-2.5 rounded-xl bg-[#142B44] text-white border border-[#F6C03E]/60 shadow-xl text-xs font-medium"
        >
          <CheckCircle2 className="w-4 h-4 text-[#4ADE80] shrink-0" />
          <span>{liveFixToast}</span>
        </div>
      )}

      {/* Question report and repair drawer; free-form tutoring stays outside the live test. */}
      <SATAssistantDrawer
        isOpen={reportFixOpen}
        onClose={() => setReportFixOpen(false)}
        activeQuestion={currentQuestion}
        userSelectedAnswer={currentQuestion ? answers[currentQuestion.id] : undefined}
        hideAnswerKey={Boolean(
          currentQuestion && phase === 'active' && !checkedIds[currentQuestion.id]
        )}
        repairOnly
        isAdmin={isAdmin}
        onApplyQuestionFix={(updatedQuestion, fixMeta) => {
          if (isAdaptiveSAT) {
            setModuleQuestions((prev) => ({
              'rw-m1': prev['rw-m1'].map((q) => (q.id === updatedQuestion.id ? updatedQuestion : q)),
              'rw-m2': prev['rw-m2'].map((q) => (q.id === updatedQuestion.id ? updatedQuestion : q)),
              'math-m1': prev['math-m1'].map((q) => (q.id === updatedQuestion.id ? updatedQuestion : q)),
              'math-m2': prev['math-m2'].map((q) => (q.id === updatedQuestion.id ? updatedQuestion : q)),
            }));
          }
          onFixQuestion?.(updatedQuestion, fixMeta);
          setLiveFixToast(
            `Question ${updatedQuestion.externalId} updated live: ${fixMeta.resolutionSummary}`
          );
        }}
      />

      {/* Full-Resolution Figure Lightbox */}
      {zoomedImageUrl && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Expanded question figure"
          onClick={() => setZoomedImageUrl(null)}
          className="fixed inset-0 z-50 bg-black/65 flex items-center justify-center p-6"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-xl border border-[#DDE2EC] shadow-2xl max-w-4xl w-full max-h-[88vh] flex flex-col overflow-hidden"
          >
            <div className="px-5 py-3 border-b border-[#DDE2EC] flex items-center justify-between">
              <span className="text-sm font-bold text-[#1A1D24]">
                Question {currentIndex + 1} Figure
              </span>
              <button
                type="button"
                aria-label="Close expanded figure"
                onClick={() => setZoomedImageUrl(null)}
                className="p-1 text-[#525B6B] hover:text-[#1A1D24]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 overflow-auto flex items-center justify-center bg-white">
              <img
                src={zoomedImageUrl}
                alt={currentQuestion.imageAlt || `Expanded figure for question ${currentIndex + 1}`}
                referrerPolicy="no-referrer"
                className="max-w-full max-h-[72vh] object-contain"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
