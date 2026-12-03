import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Calculator,
  CheckCircle2,
  Clock,
  Coffee,
  Layers,
  Palette,
  ShieldAlert,
  ShieldCheck,
  TrendingUp,
} from 'lucide-react';
import {
  AdaptiveScoreBreakdown,
  AdaptiveTestPlan,
  ExamTheme,
  SATSection,
} from '../types/sat';

function formatClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

function formatHoursMins(totalMinutes: number): string {
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  if (h === 0) return `${m} min`;
  return m === 0 ? `${h} hr` : `${h} hr ${m} min`;
}

// ============================================================================
// 1. OFFICIAL DIGITAL SAT EXAM CHECK-IN SCREEN
// ============================================================================

interface SATExamCheckInScreenProps {
  plan: AdaptiveTestPlan;
  studentName: string;
  examTheme: ExamTheme;
  onChangeExamTheme: (theme: ExamTheme) => void;
  lockdownEnabled: boolean;
  onToggleLockdown: () => void;
  bankRWCount: number;
  bankMathCount: number;
  onProceedToSection1: () => void;
  onExit: () => void;
}

export const SATExamCheckInScreen: React.FC<SATExamCheckInScreenProps> = ({
  plan,
  studentName,
  examTheme,
  onChangeExamTheme,
  lockdownEnabled,
  onToggleLockdown,
  bankRWCount,
  bankMathCount,
  onProceedToSection1,
  onExit,
}) => {
  const isPencily = examTheme === 'pencily';
  const [checks, setChecks] = useState({
    adaptiveRules: false,
    toolsReady: false,
    honestyPledge: false,
  });

  const allChecked = checks.adaptiveRules && checks.toolsReady && checks.honestyPledge;
  const rwNeeded = plan.rwModule1Count + plan.rwModule2Count;
  const mathNeeded = plan.mathModule1Count + plan.mathModule2Count;
  const bankRWCovered = Math.min(bankRWCount, rwNeeded);
  const bankMathCovered = Math.min(bankMathCount, mathNeeded);
  const totalReserveNeeded = Math.max(0, rwNeeded - bankRWCovered) + Math.max(0, mathNeeded - bankMathCovered);

  return (
    <div
      className={`min-h-screen flex flex-col ${
        isPencily ? 'pencily-studio-bg text-[#142B44]' : 'bg-[#F5F7FA] text-[#1A1D24]'
      }`}
    >
      {/* Top Bar */}
      <header
        className={`h-16 px-4 sm:px-6 border-b flex items-center justify-between gap-4 ${
          isPencily ? 'bg-[#FFFDF9] border-[#E5DAC7]' : 'bg-white border-[#DDE2EC]'
        }`}
      >
        <div className="flex items-center gap-3">
          {isPencily ? (
            <img
              src="/assets/pencily/icon-app-navy.png"
              alt="The Pencily"
              referrerPolicy="no-referrer"
              className="w-9 h-9 rounded-lg object-contain"
            />
          ) : (
            <div className="w-9 h-9 rounded-lg bg-[#2346D9] text-white flex items-center justify-center font-bold text-sm">
              SAT
            </div>
          )}
          <div>
            <div className="text-sm font-bold leading-tight">
              {isPencily ? 'The Pencily · Digital SAT Check-In' : 'Bluebook · Digital SAT Check-In'}
            </div>
            <div className="text-xs text-[#5C5349] font-mono tabular-nums">
              {plan.precisionLabel} · {plan.scalePercent}% Scale
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => onChangeExamTheme(isPencily ? 'bluebook' : 'pencily')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors whitespace-nowrap ${
              isPencily
                ? 'bg-[#FEF6DC] border-[#E5DAC7] text-[#142B44] hover:border-[#142B44]'
                : 'bg-[#F7F8FB] border-[#CBD5E1] text-[#1A1D24] hover:border-[#2346D9]'
            }`}
          >
            <Palette className="w-3.5 h-3.5" />
            <span>{isPencily ? 'Theme: Pencily' : 'Theme: Bluebook'}</span>
          </button>
          <button
            type="button"
            onClick={onExit}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#D8CBB6] bg-white text-xs font-semibold text-[#5C5349] hover:text-[#142B44] transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Exit
          </button>
        </div>
      </header>

      <div className={`h-[3px] ${isPencily ? 'pencily-stripe' : 'bluebook-stripe'}`} />

      <main className="flex-1 max-w-[960px] w-full mx-auto px-5 sm:px-6 py-8 space-y-6">
        {/* Admission Ticket Hero */}
        <section
          className={`rounded-2xl overflow-hidden ${
            isPencily
              ? 'pencily-card pencily-paper-grid'
              : 'bg-white border border-[#DDE2EC] shadow-xs'
          }`}
        >
          <div className="p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-2 max-w-xl">
              <div className="text-xs font-bold uppercase tracking-[0.12em] text-[#D97836]">
                Step 1 of 2 · Pre-Exam Admission &amp; Calibration
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                Digital SAT Practice Test Check-In
              </h1>
              <p className="text-sm text-[#5C5349] leading-relaxed">
                Examinee <span className="font-semibold text-[#142B44]">{studentName}</span> ·{' '}
                2-Stage Multistage Adaptive Testing (MST) with official 400–1600 IRT score equating.
              </p>
            </div>

            {isPencily && (
              <div className="hidden sm:flex items-center gap-3 shrink-0">
                <img
                  src="/assets/pencily/owl-waving.png"
                  alt="The Pencily Study Owl"
                  referrerPolicy="no-referrer"
                  className="w-20 h-auto drop-shadow-sm select-none"
                />
              </div>
            )}
          </div>

          {/* 4-Stage Official Structure Strip */}
          <div className="border-t border-[#E5DAC7] bg-[#FFFDF9]/95 px-6 py-4">
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs">
              <div className="p-3 rounded-xl border border-[#E5DAC7] bg-white">
                <div className="font-bold text-[#142B44]">1. RW Module 1</div>
                <div className="font-mono text-[#5C5349] tabular-nums mt-0.5">
                  {plan.rwModule1Count} Q · {plan.rwModuleMinutes} min
                </div>
                <div className="text-[11px] text-[#7A6F62] mt-1">Routing Stage</div>
              </div>
              <div className="p-3 rounded-xl border border-[#E5DAC7] bg-white">
                <div className="font-bold text-[#142B44]">2. RW Module 2</div>
                <div className="font-mono text-[#5C5349] tabular-nums mt-0.5">
                  {plan.rwModule2Count} Q · {plan.rwModuleMinutes} min
                </div>
                <div className="text-[11px] text-[#D97836] font-medium mt-1">Adaptive Stage</div>
              </div>
              <div className="p-3 rounded-xl border border-dashed border-[#D8CBB6] bg-[#FAF6EE]">
                <div className="font-bold text-[#5C5349] flex items-center gap-1">
                  <Coffee className="w-3.5 h-3.5" />
                  Break
                </div>
                <div className="font-mono text-[#5C5349] tabular-nums mt-0.5">
                  {plan.breakMinutes} min
                </div>
                <div className="text-[11px] text-[#7A6F62] mt-1">Skippable</div>
              </div>
              <div className="p-3 rounded-xl border border-[#E5DAC7] bg-white">
                <div className="font-bold text-[#142B44]">3. Math Module 1</div>
                <div className="font-mono text-[#5C5349] tabular-nums mt-0.5">
                  {plan.mathModule1Count} Q · {plan.mathModuleMinutes} min
                </div>
                <div className="text-[11px] text-[#7A6F62] mt-1">Routing Stage</div>
              </div>
              <div className="p-3 rounded-xl border border-[#E5DAC7] bg-white">
                <div className="font-bold text-[#142B44]">4. Math Module 2</div>
                <div className="font-mono text-[#5C5349] tabular-nums mt-0.5">
                  {plan.mathModule2Count} Q · {plan.mathModuleMinutes} min
                </div>
                <div className="text-[11px] text-[#D97836] font-medium mt-1">Adaptive Stage</div>
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-[#EDE4D3] flex flex-wrap items-center justify-between gap-3 text-xs text-[#5C5349] font-mono tabular-nums">
              <span>
                Total: <strong className="text-[#142B44]">{plan.totalQuestions} Questions</strong> ·{' '}
                <strong className="text-[#142B44]">{formatHoursMins(plan.totalTestingMinutes)}</strong> testing
              </span>
              <span>
                Score Calibration Band: <strong className="text-[#142B44]">±{plan.precisionBand} pts</strong> (400–1600)
              </span>
              <span>
                Pool: <strong className="text-[#142B44]">{bankRWCovered + bankMathCovered}</strong> from your bank
                {totalReserveNeeded > 0 ? ` + ${totalReserveNeeded} calibrated reserve` : ' (100% your bank)'}
              </span>
            </div>
          </div>
        </section>

        {/* Two-Column Readiness Checklist & Environment Setup */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
          {/* Left: Official Pre-Exam Checklist */}
          <section
            className={`md:col-span-7 rounded-2xl p-6 space-y-4 ${
              isPencily ? 'pencily-card' : 'bg-white border border-[#DDE2EC]'
            }`}
          >
            <h2 className="text-base font-bold flex items-center gap-2">
              <Layers className="w-4 h-4 text-[#D97836]" />
              Test-Day Rules &amp; Readiness Checklist
            </h2>

            <div className="space-y-3 text-sm">
              <label className="flex items-start gap-3 p-3 rounded-xl border border-[#E5DAC7] bg-[#FAF6EE]/60 cursor-pointer hover:border-[#142B44] transition-colors">
                <input
                  type="checkbox"
                  checked={checks.adaptiveRules}
                  onChange={(e) => setChecks((c) => ({ ...c, adaptiveRules: e.target.checked }))}
                  className="mt-1 w-4 h-4 accent-[#142B44]"
                />
                <span>
                  <strong className="block text-[#142B44]">Multistage Adaptive Format</strong>
                  <span className="text-xs text-[#5C5349]">
                    Each section has two separately timed modules. Once Module 1 is submitted, Module 2 difficulty adapts automatically and Module 1 locks.
                  </span>
                </span>
              </label>

              <label className="flex items-start gap-3 p-3 rounded-xl border border-[#E5DAC7] bg-[#FAF6EE]/60 cursor-pointer hover:border-[#142B44] transition-colors">
                <input
                  type="checkbox"
                  checked={checks.toolsReady}
                  onChange={(e) => setChecks((c) => ({ ...c, toolsReady: e.target.checked }))}
                  className="mt-1 w-4 h-4 accent-[#142B44]"
                />
                <span>
                  <strong className="block text-[#142B44]">Built-In Digital SAT Tools Ready</strong>
                  <span className="text-xs text-[#5C5349]">
                    Highlighter &amp; notes, option eliminator, line reader, graphing calculator, and math reference sheet are enabled throughout the test.
                  </span>
                </span>
              </label>

              <label className="flex items-start gap-3 p-3 rounded-xl border border-[#E5DAC7] bg-[#FAF6EE]/60 cursor-pointer hover:border-[#142B44] transition-colors">
                <input
                  type="checkbox"
                  checked={checks.honestyPledge}
                  onChange={(e) => setChecks((c) => ({ ...c, honestyPledge: e.target.checked }))}
                  className="mt-1 w-4 h-4 accent-[#142B44]"
                />
                <span>
                  <strong className="block text-[#142B44]">Testing Integrity Agreement</strong>
                  <span className="text-xs text-[#5C5349]">
                    I will complete this practice test independently under real timing conditions so my 400–1600 score estimate reflects true test-day readiness.
                  </span>
                </span>
              </label>
            </div>
          </section>

          {/* Right: Proctor & Theme Settings */}
          <section
            className={`md:col-span-5 rounded-2xl p-6 flex flex-col justify-between gap-5 ${
              isPencily ? 'pencily-kraft-card' : 'bg-white border border-[#DDE2EC]'
            }`}
          >
            <div className="space-y-4">
              <h2 className="text-base font-bold">Testing Room Setup</h2>

              {/* Lockdown Proctor Toggle */}
              <div
                className={`rounded-xl border p-4 space-y-3 ${
                  lockdownEnabled
                    ? 'border-[#B91C1C]/45 bg-[#FEF2F2]/90'
                    : 'border-[#E2D5BF] bg-[#FFFDF9]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    {lockdownEnabled && isPencily ? (
                      <img
                        src="/assets/pencily/owl-peeking.png"
                        alt="Owl Proctor"
                        referrerPolicy="no-referrer"
                        className="w-9 h-auto shrink-0"
                      />
                    ) : lockdownEnabled ? (
                      <ShieldCheck className="w-5 h-5 text-[#B91C1C]" />
                    ) : (
                      <ShieldAlert className="w-5 h-5 text-[#5C5349]" />
                    )}
                    <div>
                      <div className="text-sm font-bold text-[#142B44]">Owl Proctor Lockdown</div>
                      <div className="text-[11px] text-[#5C5349]">
                        Fullscreen + Cursor Cage + Tab Audit
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={lockdownEnabled}
                    onClick={onToggleLockdown}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors ${
                      lockdownEnabled
                        ? 'bg-[#B91C1C] text-white border-[#B91C1C]'
                        : 'bg-white text-[#142B44] border-[#C9B79C]'
                    }`}
                  >
                    {lockdownEnabled ? 'Armed: ON' : 'Off'}
                  </button>
                </div>
              </div>

              {/* Theme Switch Card */}
              <div className="rounded-xl border border-[#E2D5BF] bg-[#FFFDF9] p-4 space-y-2.5">
                <div className="text-xs font-bold uppercase tracking-[0.08em] text-[#5C5349]">
                  Exam Interface Theme
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => onChangeExamTheme('pencily')}
                    className={`px-3 py-2 rounded-lg text-xs font-bold border transition-colors ${
                      isPencily
                        ? 'bg-[#142B44] text-white border-[#142B44]'
                        : 'bg-white text-[#5C5349] border-[#DDE2EC] hover:border-[#142B44]'
                    }`}
                  >
                    The Pencily
                  </button>
                  <button
                    type="button"
                    onClick={() => onChangeExamTheme('bluebook')}
                    className={`px-3 py-2 rounded-lg text-xs font-bold border transition-colors ${
                      !isPencily
                        ? 'bg-[#2346D9] text-white border-[#2346D9]'
                        : 'bg-white text-[#5C5349] border-[#E2D5BF] hover:border-[#2346D9]'
                    }`}
                  >
                    Classic Bluebook
                  </button>
                </div>
                <p className="text-[11px] text-[#5C5349]">
                  You can still switch themes live at any point during the exam.
                </p>
              </div>
            </div>

            <div className="space-y-2.5 pt-2 border-t border-[#E2D5BF]">
              <button
                type="button"
                onClick={() => {
                  if (!allChecked) {
                    setChecks({ adaptiveRules: true, toolsReady: true, honestyPledge: true });
                  }
                  onProceedToSection1();
                }}
                className={`w-full py-3 px-4 rounded-xl text-sm font-bold text-white inline-flex items-center justify-center gap-2 transition-all shadow-sm ${
                  isPencily
                    ? 'bg-[#142B44] hover:bg-[#1E3E60]'
                    : 'bg-[#2346D9] hover:bg-[#1B38B3]'
                }`}
              >
                <span>{allChecked ? 'Continue to Section 1 Directions' : 'Accept Rules & Enter Section 1'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              {!allChecked && (
                <p className="text-[11px] text-center text-[#5C5349]">
                  Check all 3 boxes above, or click to confirm and proceed directly.
                </p>
              )}
            </div>
          </section>
        </div>
      </main>
    </div>
  );
};

// ============================================================================
// 2. SECTION DIRECTIONS INTERSTITIAL (RW OR MATH)
// ============================================================================

interface SATSectionDirectionsScreenProps {
  section: SATSection;
  sectionNumber: 1 | 2;
  moduleCount: number;
  moduleMinutes: number;
  examTheme: ExamTheme;
  onChangeExamTheme: (theme: ExamTheme) => void;
  onStartModule: () => void;
}

export const SATSectionDirectionsScreen: React.FC<SATSectionDirectionsScreenProps> = ({
  section,
  sectionNumber,
  moduleCount,
  moduleMinutes,
  examTheme,
  onChangeExamTheme,
  onStartModule,
}) => {
  const isPencily = examTheme === 'pencily';
  const isMath = section === 'Math';

  return (
    <div
      className={`min-h-screen flex flex-col ${
        isPencily ? 'pencily-studio-bg text-[#142B44]' : 'bg-[#F5F7FA] text-[#1A1D24]'
      }`}
    >
      <header
        className={`h-16 px-6 border-b flex items-center justify-between ${
          isPencily ? 'bg-[#FFFDF9] border-[#E5DAC7]' : 'bg-white border-[#DDE2EC]'
        }`}
      >
        <div className="text-sm font-bold">
          Section {sectionNumber}, Module 1: {section}
        </div>
        <button
          type="button"
          onClick={() => onChangeExamTheme(isPencily ? 'bluebook' : 'pencily')}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold ${
            isPencily
              ? 'bg-[#FEF6DC] border-[#E5DAC7] text-[#142B44]'
              : 'bg-[#F7F8FB] border-[#CBD5E1] text-[#1A1D24]'
          }`}
        >
          <Palette className="w-3.5 h-3.5" />
          <span>{isPencily ? 'Theme: Pencily' : 'Theme: Bluebook'}</span>
        </button>
      </header>
      <div className={`h-[3px] ${isPencily ? 'pencily-stripe' : 'bluebook-stripe'}`} />

      <main className="flex-1 flex items-center justify-center px-5 py-10">
        <div
          className={`max-w-2xl w-full rounded-2xl p-7 sm:p-9 space-y-6 ${
            isPencily ? 'pencily-card' : 'bg-white border border-[#DDE2EC] shadow-sm'
          }`}
        >
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-1.5">
              <div className="text-xs font-bold uppercase tracking-[0.12em] text-[#D97836]">
                Section {sectionNumber} · Routing Module 1 Directions
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight flex items-center gap-2.5">
                {isMath ? <Calculator className="w-7 h-7 text-[#142B44]" /> : <BookOpen className="w-7 h-7 text-[#142B44]" />}
                <span>{section}</span>
              </h1>
            </div>
            <div className="text-right font-mono tabular-nums shrink-0 px-3.5 py-2 rounded-xl bg-[#FEF6DC] border border-[#E6C775]">
              <div className="text-lg font-extrabold text-[#142B44]">{moduleCount} Q</div>
              <div className="text-xs font-semibold text-[#5C5349]">{moduleMinutes} min</div>
            </div>
          </div>

          <div className="space-y-3 text-sm text-[#3F3A34] leading-relaxed border-t border-b border-[#E5DAC7] py-5">
            {isMath ? (
              <>
                <p>
                  The questions in this section address a number of important math skills across Algebra, Advanced Math, Problem-Solving and Data Analysis, and Geometry &amp; Trigonometry.
                </p>
                <p>
                  <strong>Use of a calculator is permitted for all questions.</strong> A built-in Graphing Calculator and official SAT Math Reference Sheet are available in the top toolbar.
                </p>
                <p>
                  For multiple-choice questions, select the single best answer. For student-produced response (grid-in) questions, enter your numeric or fractional answer directly—only one correct answer needs to be entered.
                </p>
              </>
            ) : (
              <>
                <p>
                  The questions in this section address a number of important reading and writing skills across Craft &amp; Structure, Information &amp; Ideas, Standard English Conventions, and Expression of Ideas.
                </p>
                <p>
                  Each question includes one or more short passages, which may include a table or graph. Read each passage and question carefully, and then choose the best answer based on the passage(s).
                </p>
                <p>
                  All questions in this section are multiple-choice with four answer choices. Use the Highlighter, Option Eliminator, and Mark for Review tools freely before submitting Module 1.
                </p>
              </>
            )}
          </div>

          <div className="flex items-center justify-between gap-4">
            <span className="text-xs text-[#5C5349] flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5" />
              Timer starts immediately when Module 1 opens.
            </span>
            <button
              type="button"
              onClick={onStartModule}
              className={`inline-flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-bold text-white transition-all shadow-sm ${
                isPencily
                  ? 'bg-[#142B44] hover:bg-[#1E3E60]'
                  : 'bg-[#2346D9] hover:bg-[#1B38B3]'
              }`}
            >
              <span>Start Section {sectionNumber}, Module 1</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </main>
    </div>
  );
};

// ============================================================================
// 3. MODULE 1 -> MODULE 2 ADAPTIVE TRANSITION INTERSTITIAL
// ============================================================================

interface SATModuleTransitionScreenProps {
  section: SATSection;
  sectionNumber: 1 | 2;
  module2Count: number;
  module2Minutes: number;
  examTheme: ExamTheme;
  onStartModule2: () => void;
}

export const SATModuleTransitionScreen: React.FC<SATModuleTransitionScreenProps> = ({
  section,
  sectionNumber,
  module2Count,
  module2Minutes,
  examTheme,
  onStartModule2,
}) => {
  const isPencily = examTheme === 'pencily';

  return (
    <div
      className={`min-h-screen flex flex-col items-center justify-center px-5 py-10 ${
        isPencily ? 'pencily-studio-bg text-[#142B44]' : 'bg-[#F5F7FA] text-[#1A1D24]'
      }`}
    >
      <div
        className={`max-w-lg w-full rounded-2xl p-8 text-center space-y-5 ${
          isPencily ? 'pencily-card' : 'bg-white border border-[#DDE2EC] shadow-sm'
        }`}
      >
        {isPencily ? (
          <img
            src="/assets/pencily/owl-eureka.png"
            alt="Module 2 Ready"
            referrerPolicy="no-referrer"
            className="w-20 h-auto mx-auto select-none"
          />
        ) : (
          <CheckCircle2 className="w-12 h-12 text-[#2346D9] mx-auto" />
        )}

        <div className="space-y-1.5">
          <div className="text-xs font-bold uppercase tracking-[0.12em] text-[#D97836]">
            Section {sectionNumber} · Module 1 Complete
          </div>
          <h1 className="text-2xl font-extrabold">
            {section}, Module 2 Is Ready
          </h1>
          <p className="text-sm text-[#5C5349] leading-relaxed">
            Your Module 1 responses have been locked and evaluated by the Digital SAT adaptive router. Module 2 has been calibrated specifically for your session.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3 font-mono tabular-nums text-sm">
          <div className="p-3 rounded-xl bg-[#FAF6EE] border border-[#E5DAC7]">
            <div className="text-xs text-[#5C5349] font-sans">Module 2 Length</div>
            <div className="text-lg font-bold text-[#142B44] mt-0.5">{module2Count} Questions</div>
          </div>
          <div className="p-3 rounded-xl bg-[#FAF6EE] border border-[#E5DAC7]">
            <div className="text-xs text-[#5C5349] font-sans">Time Limit</div>
            <div className="text-lg font-bold text-[#142B44] mt-0.5">{module2Minutes} Minutes</div>
          </div>
        </div>

        <button
          type="button"
          onClick={onStartModule2}
          className={`w-full py-3 px-5 rounded-xl text-sm font-bold text-white inline-flex items-center justify-center gap-2 transition-all ${
            isPencily
              ? 'bg-[#142B44] hover:bg-[#1E3E60]'
              : 'bg-[#2346D9] hover:bg-[#1B38B3]'
          }`}
        >
          <span>Start Section {sectionNumber}, Module 2</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};

// ============================================================================
// 4. SCHEDULED INTERMISSION BREAK SCREEN (BETWEEN RW & MATH)
// ============================================================================

interface SATBreakScreenProps {
  breakMinutes: number;
  mathModuleCount: number;
  mathModuleMinutes: number;
  examTheme: ExamTheme;
  onResumeToMath: () => void;
}

export const SATBreakScreen: React.FC<SATBreakScreenProps> = ({
  breakMinutes,
  mathModuleCount,
  mathModuleMinutes,
  examTheme,
  onResumeToMath,
}) => {
  const isPencily = examTheme === 'pencily';
  const [remainingSeconds, setRemainingSeconds] = useState(breakMinutes * 60);

  useEffect(() => {
    const id = window.setInterval(() => {
      setRemainingSeconds((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  return (
    <div
      className={`min-h-screen flex flex-col items-center justify-center px-5 py-10 ${
        isPencily ? 'bg-[#142B44] text-[#FAF6EE]' : 'bg-[#0F172A] text-white'
      }`}
    >
      <div className="max-w-xl w-full rounded-2xl border border-white/15 bg-white/5 backdrop-blur-xs p-8 sm:p-10 text-center space-y-6">
        <div className="flex flex-col items-center gap-3">
          {isPencily ? (
            <img
              src="/assets/pencily/owl-reading.png"
              alt="Scheduled SAT Break"
              referrerPolicy="no-referrer"
              className="w-20 h-auto select-none"
            />
          ) : (
            <Coffee className="w-10 h-10 text-[#F5BC38]" />
          )}
          <div className="text-xs font-bold uppercase tracking-[0.14em] text-[#F5BC38]">
            Scheduled Intermission · Section 1 Complete
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight">Take a Break</h1>
        </div>

        <div className="py-5 px-6 rounded-2xl bg-black/25 border border-white/10">
          <div className="text-xs uppercase tracking-[0.12em] text-[#CBD5E1]">
            Remaining Break Time
          </div>
          <div className="mt-2 text-5xl sm:text-6xl font-mono font-bold tabular-nums text-[#F5BC38]">
            {formatClock(remainingSeconds)}
          </div>
        </div>

        <div className="text-sm text-[#D6E0EC] leading-relaxed space-y-1.5">
          <p>
            Reading &amp; Writing (Modules 1 &amp; 2) are safely submitted. Stretch, hydrate, and reset before Math.
          </p>
          <p className="text-xs text-[#9FB0C4] font-mono tabular-nums">
            Up Next: Section 2, Math · 2 Adaptive Modules ({mathModuleCount} Q × 2 · {mathModuleMinutes} min each)
          </p>
        </div>

        <button
          type="button"
          onClick={onResumeToMath}
          className="w-full py-3.5 px-6 rounded-xl text-sm font-bold bg-[#F5BC38] hover:bg-[#E4AC2B] text-[#142B44] inline-flex items-center justify-center gap-2 transition-colors"
        >
          <span>{remainingSeconds === 0 ? 'Continue to Section 2: Math' : 'Resume Testing Now (Skip Break)'}</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};

// ============================================================================
// 5. OFFICIAL DIGITAL SAT ADAPTIVE SCORE REPORT CARD (SHOWN ON RESULTS SCREEN)
// ============================================================================

interface SATAdaptiveScoreSummaryProps {
  breakdown: AdaptiveScoreBreakdown;
  isPencily: boolean;
}

export const SATAdaptiveScoreSummary: React.FC<SATAdaptiveScoreSummaryProps> = ({
  breakdown,
  isPencily,
}) => {
  return (
    <section
      aria-label="Official Digital SAT Adaptive Score Report"
      className={`rounded-2xl overflow-hidden ${
        isPencily ? 'pencily-card' : 'bg-white border border-[#DDE2EC] shadow-xs'
      }`}
    >
      {/* Top Banner */}
      <div
        className={`px-6 py-4 flex flex-wrap items-center justify-between gap-3 border-b ${
          isPencily
            ? 'bg-[#142B44] text-[#FAF6EE] border-[#142B44]'
            : 'bg-[#1E293B] text-white border-[#1E293B]'
        }`}
      >
        <div className="flex items-center gap-2.5">
          <TrendingUp className="w-4 h-4 text-[#F5BC38]" />
          <span className="text-xs font-bold uppercase tracking-[0.12em]">
            Digital SAT Multistage Adaptive (MST) Score Report
          </span>
        </div>
        <span className="text-xs font-mono tabular-nums text-[#EBDAC1]">
          {breakdown.scalePercent}% Scale · Precision ±{breakdown.precisionBand} pts
        </span>
      </div>

      {/* Main 3-Column Equated Scores */}
      <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-[#E5DAC7]">
        {/* Composite 400-1600 */}
        <div className="p-6 bg-[#FEF6DC]/55 flex flex-col justify-between">
          <div className="text-xs font-bold uppercase tracking-[0.08em] text-[#5C5349]">
            Total SAT Score
          </div>
          <div className="mt-2 flex items-baseline gap-2.5">
            <span className="text-5xl font-extrabold font-mono tabular-nums text-[#142B44]">
              {breakdown.totalScore}
            </span>
            <span className="text-sm font-mono text-[#5C5349] tabular-nums">/ 1600</span>
          </div>
          <div className="mt-2 text-xs text-[#5C5349] font-mono tabular-nums">
            Equated Range: {Math.max(400, breakdown.totalScore - breakdown.precisionBand)}–
            {Math.min(1600, breakdown.totalScore + breakdown.precisionBand)}
          </div>
        </div>

        {/* Reading & Writing 200-800 + Route Reveal */}
        <div className="p-6 space-y-2.5 bg-white">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold uppercase tracking-[0.08em] text-[#5C5349]">
              Reading &amp; Writing
            </span>
            <span
              className={`text-[11px] font-bold font-mono px-2 py-0.5 rounded border ${
                breakdown.rw.route === 'upper'
                  ? 'bg-[#F0FDF4] text-[#15803D] border-[#BBF7D0]'
                  : 'bg-[#FFF7ED] text-[#C2410C] border-[#FED7AA]'
              }`}
            >
              M2: {breakdown.rw.route === 'upper' ? 'Upper (Harder)' : 'Lower (Easier)'}
            </span>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-4xl font-extrabold font-mono tabular-nums text-[#142B44]">
              {breakdown.rw.score}
            </span>
            <span className="text-xs font-mono text-[#5C5349]">/ 800 · θ {breakdown.rw.theta >= 0 ? `+${breakdown.rw.theta}` : breakdown.rw.theta}</span>
          </div>
          <div className="text-xs text-[#5C5349] font-mono tabular-nums">
            M1: {breakdown.rw.module1Correct}/{breakdown.rw.module1Total} · M2:{' '}
            {breakdown.rw.module2Correct}/{breakdown.rw.module2Total}
          </div>
        </div>

        {/* Math 200-800 + Route Reveal */}
        <div className="p-6 space-y-2.5 bg-white">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold uppercase tracking-[0.08em] text-[#5C5349]">
              Math
            </span>
            <span
              className={`text-[11px] font-bold font-mono px-2 py-0.5 rounded border ${
                breakdown.math.route === 'upper'
                  ? 'bg-[#F0FDF4] text-[#15803D] border-[#BBF7D0]'
                  : 'bg-[#FFF7ED] text-[#C2410C] border-[#FED7AA]'
              }`}
            >
              M2: {breakdown.math.route === 'upper' ? 'Upper (Harder)' : 'Lower (Easier)'}
            </span>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-4xl font-extrabold font-mono tabular-nums text-[#142B44]">
              {breakdown.math.score}
            </span>
            <span className="text-xs font-mono text-[#5C5349]">/ 800 · θ {breakdown.math.theta >= 0 ? `+${breakdown.math.theta}` : breakdown.math.theta}</span>
          </div>
          <div className="text-xs text-[#5C5349] font-mono tabular-nums">
            M1: {breakdown.math.module1Correct}/{breakdown.math.module1Total} · M2:{' '}
            {breakdown.math.module2Correct}/{breakdown.math.module2Total}
          </div>
        </div>
      </div>

      {/* Adaptive Routing Telemetry Strip */}
      <div className="border-t border-[#E5DAC7] bg-[#FAF6EE]/80 px-6 py-3.5 grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-[#5C5349]">
        <div>
          <strong className="text-[#142B44]">RW Routing:</strong> {breakdown.rw.routingThresholdLabel}
        </div>
        <div>
          <strong className="text-[#142B44]">Math Routing:</strong> {breakdown.math.routingThresholdLabel}
        </div>
      </div>
    </section>
  );
};
