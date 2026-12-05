export type SATSection = 'Reading and Writing' | 'Math';

export type SATDifficulty = 'Easy' | 'Medium' | 'Hard';

export type QuestionFormat = 'mcq' | 'spr';

export type RWDomain =
  | 'Information and Ideas'
  | 'Craft and Structure'
  | 'Expression of Ideas'
  | 'Standard English Conventions';

export type MathDomain =
  | 'Algebra'
  | 'Advanced Math'
  | 'Problem-Solving and Data Analysis'
  | 'Geometry and Trigonometry';

export type SATDomain = RWDomain | MathDomain;

export const RW_DOMAINS: RWDomain[] = [
  'Information and Ideas',
  'Craft and Structure',
  'Expression of Ideas',
  'Standard English Conventions',
];

export const MATH_DOMAINS: MathDomain[] = [
  'Algebra',
  'Advanced Math',
  'Problem-Solving and Data Analysis',
  'Geometry and Trigonometry',
];

export const ALL_DOMAINS: SATDomain[] = [...RW_DOMAINS, ...MATH_DOMAINS];

/**
 * Lossless normalized crop region pointing into a locally persisted PDF in IndexedDB.
 * Rendered on demand at retina DPI so 2,000+ page PDFs load instantly with zero storage bloat.
 */
export interface PdfRegionRef {
  pdfId: string;
  pageNumber: number; // 1-based page index
  x: number; // Normalized [0..1] left offset
  y: number; // Normalized [0..1] top offset
  w: number; // Normalized [0..1] width
  h: number; // Normalized [0..1] height
}

export interface SATChoice {
  label: 'A' | 'B' | 'C' | 'D';
  text: string;
  imageUrl?: string;
  imageRegion?: PdfRegionRef;
}

export interface SATQuestion {
  id: string;
  externalId: string; // e.g., College Board 8-char hex ID like "d748c3fd"
  assessment: string; // e.g., "SAT"
  section: SATSection;
  domain: SATDomain;
  skill: string;
  difficulty: SATDifficulty;
  format: QuestionFormat;
  passage?: string; // Stimulus / Reading passage or math context
  imageUrl?: string; // Diagram, graph, chart, or figure (data URL, SVG data URI, or URL)
  imageAlt?: string;
  imageCaption?: string;
  /** On-demand PDF crop for a standalone vector/raster figure, bar chart, graph, or data table */
  figureRegion?: PdfRegionRef;
  /** On-demand PDF crop(s) when the question prompt contains inline vector-rendered math equations */
  promptRegions?: PdfRegionRef[];
  /** On-demand PDF crop(s) when the rationale contains inline vector-rendered math equations */
  rationaleRegions?: PdfRegionRef[];
  /** Optional PDF crop of the Correct Answer line when the key could not be read as plain text */
  answerRegion?: PdfRegionRef;
  stem: string; // The actual question prompt
  choices: SATChoice[]; // Empty array for SPR (Student-Produced Response)
  correctAnswer: string; // "A"-"D" for MCQ, or numeric/fraction string (comma-separated allowed) for SPR
  rationale: string; // Official SAT Educator Suite rationale
  source: 'built-in' | 'imported';
  importedAt?: string;
  /** True when loaded as a lightweight bank index record before full choices/images are hydrated on demand */
  needsHydration?: boolean;
  /** True when the full cloud record contains baked prompt, figure, or choice images */
  hasVisualAsset?: boolean;
}

export interface HighlightAnnotation {
  id: string;
  questionId: string;
  text: string;
  color: 'yellow' | 'blue' | 'pink';
  note?: string;
}

export interface QuestionAttempt {
  id: string;
  sessionId: string;
  questionId: string;
  section: SATSection;
  domain: SATDomain;
  skill: string;
  difficulty: SATDifficulty;
  selectedAnswer: string;
  isCorrect: boolean;
  timeSpentSeconds: number;
  flaggedForReview: boolean;
  timestamp: string; // ISO string
}

export type ExamTheme = 'pencily' | 'bluebook';

export type ProctorEventType =
  | 'TAB_SWITCH'
  | 'WINDOW_BLUR'
  | 'FULLSCREEN_EXIT'
  | 'PERIMETER_BREACH'
  | 'BLOCKED_SHORTCUT'
  | 'COPY_ATTEMPT'
  | 'CONTEXT_MENU'
  | 'CURSOR_CAGE_UNLOCKED'
  | 'IDLE_WARNING';

export interface ProctorEvent {
  id: string;
  type: ProctorEventType;
  label: string;
  detail: string;
  timestamp: string; // ISO string
  issuedStrike: boolean;
  timePenaltySeconds: number;
  integrityDelta: number;
}

export interface ProctorAuditSummary {
  enabled: boolean;
  strikes: number;
  maxStrikes: number;
  integrityScore: number; // 0-100
  tabSwitches: number;
  focusLosses: number;
  perimeterAlerts: number;
  blockedShortcuts: number;
  fullscreenExits: number;
  cursorCageUsed: boolean;
  timePenaltySeconds: number;
  events: ProctorEvent[];
}

export type AdaptiveRoute = 'upper' | 'lower';

export type SATModuleKey = 'rw-m1' | 'rw-m2' | 'math-m1' | 'math-m2';

export interface AdaptiveTestPlan {
  scalePercent: number; // 20 - 100 (100 = exact official 98Q Digital SAT)
  rwModule1Count: number; // 27 at 100%
  rwModule2Count: number; // 27 at 100%
  mathModule1Count: number; // 22 at 100%
  mathModule2Count: number; // 22 at 100%
  rwModuleMinutes: number; // 32 at 100%
  mathModuleMinutes: number; // 35 at 100%
  breakMinutes: number; // 10 at 100%
  totalQuestions: number; // 98 at 100%
  totalTestingMinutes: number; // 134 at 100%
  precisionBand: number; // +/- points on 400-1600 scale (20 at 100%)
  precisionLabel: string;
}

export interface AdaptiveModuleResult {
  key: SATModuleKey;
  section: SATSection;
  moduleNumber: 1 | 2;
  route?: AdaptiveRoute;
  totalQuestions: number;
  correctCount: number;
  weightedAccuracy: number; // 0-1
  durationSeconds: number;
}

export interface AdaptiveSectionScore {
  section: SATSection;
  score: number; // 200-800 in 10-point increments
  theta: number; // IRT ability estimate [-3, +3]
  route: AdaptiveRoute;
  module1Correct: number;
  module1Total: number;
  module2Correct: number;
  module2Total: number;
  routingThresholdLabel: string;
}

export interface AdaptiveScoreBreakdown {
  scalePercent: number;
  precisionBand: number;
  totalScore: number; // 400-1600
  rw: AdaptiveSectionScore;
  math: AdaptiveSectionScore;
  modules: AdaptiveModuleResult[];
  bankQuestionsUsed: number;
  calibratedReserveUsed: number;
}

export interface GrindingSession {
  id: string;
  title: string;
  mode: 'grind' | 'timed';
  sectionFilter: SATSection | 'Mixed';
  startedAt: string;
  completedAt: string;
  totalQuestions: number;
  correctCount: number;
  durationSeconds: number;
  estimatedTotalAfter: number;
  estimatedRWAfter: number;
  estimatedMathAfter: number;
  questionIds: string[];
  proctorAudit?: ProctorAuditSummary;
  adaptiveBreakdown?: AdaptiveScoreBreakdown;
}

export interface PracticeConfig {
  title: string;
  mode: 'grind' | 'timed';
  section: SATSection | 'Mixed';
  domain?: SATDomain | 'All';
  difficulty?: SATDifficulty | 'All';
  questionCount: number;
  timerMinutes: number; // 0 for untimed stopwatch
  lockdownEnabled?: boolean;
  questionIds?: string[]; // Optional explicit list (e.g., Practice newly imported)
  explicitQuestions?: SATQuestion[]; // Immediate questions payload avoiding async state races
  /** When true, runs the full 4-module Digital SAT MST entry flow & adaptive routing */
  isAdaptiveSAT?: boolean;
  /** Single glider scale percentage (20-100; 100 = exact 98Q official Digital SAT) */
  adaptiveScalePercent?: number;
}

export interface SatUser {
  uid: string;
  email: string | null;
  displayName: string | null;
}

export interface ParseResult {
  questions: SATQuestion[];
  formatDetected:
    | 'sat-suite-text'
    | 'local-pdf'
    | 'visual-cards'
    | 'json'
    | 'csv'
    | 'unknown';
  warnings: string[];
  error?: string;
  mappedVisualCount?: number;
}
