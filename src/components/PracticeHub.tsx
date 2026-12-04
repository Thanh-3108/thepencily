import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Clock,
  CloudCheck,
  Layers,
  LogIn,
  ShieldAlert,
  Target,
  TrendingUp,
} from 'lucide-react';
import type { SatUser } from '../types/sat';
import {
  ALL_DOMAINS,
  GrindingSession,
  MATH_DOMAINS,
  PracticeConfig,
  RW_DOMAINS,
  SATDifficulty,
  SATDomain,
  SATQuestion,
  SATSection,
} from '../types/sat';
import { buildAdaptiveTestPlan } from '../utils/satAdaptiveEngine';
import { RollingScoreReport } from '../utils/scoring';

interface PracticeHubProps {
  questions: SATQuestion[];
  sessions: GrindingSession[];
  scoreReport: RollingScoreReport;
  targetScore: number;
  user?: SatUser | null;
  isAdmin?: boolean;
  accountSyncNote?: string;
  onSignIn?: () => void;
  onStartPractice: (config: PracticeConfig) => void;
  onOpenBank: () => void;
  onOpenAnalytics: () => void;
}

export const PracticeHub: React.FC<PracticeHubProps> = ({
  questions,
  sessions,
  scoreReport,
  targetScore,
  user = null,
  isAdmin = false,
  accountSyncNote = '',
  onSignIn,
  onStartPractice,
  onOpenAnalytics,
}) => {
  const [section, setSection] = useState<SATSection | 'Mixed'>('Mixed');
  const [mode, setMode] = useState<'grind' | 'timed'>('grind');
  const [domain, setDomain] = useState<SATDomain | 'All'>('All');
  const [difficulty, setDifficulty] = useState<SATDifficulty | 'All'>('All');
  const [questionCount, setQuestionCount] = useState<number>(6);
  const [timerMinutes, setTimerMinutes] = useState<number>(12);
  const [lockdownEnabled, setLockdownEnabled] = useState<boolean>(false);

  // Official Digital SAT Practice Test — Single Scale Glider (20% -> 100% Official 98Q SAT)
  const [satScalePercent, setSatScalePercent] = useState<number>(100);
  const [satLockdownEnabled, setSatLockdownEnabled] = useState<boolean>(true);
  const satPlan = useMemo(() => buildAdaptiveTestPlan(satScalePercent), [satScalePercent]);

  const availableDomains = useMemo(() => {
    if (section === 'Reading and Writing') return RW_DOMAINS;
    if (section === 'Math') return MATH_DOMAINS;
    return ALL_DOMAINS;
  }, [section]);

  const matchingQuestionsCount = useMemo(() => {
    return questions.filter((q) => {
      if (section !== 'Mixed' && q.section !== section) return false;
      if (domain !== 'All' && q.domain !== domain) return false;
      if (difficulty !== 'All' && q.difficulty !== difficulty) return false;
      return true;
    }).length;
  }, [questions, section, domain, difficulty]);

  const effectiveCount = Math.min(questionCount, matchingQuestionsCount);
  const gapToTarget = targetScore - scoreReport.totalScore;
  const targetReached = scoreReport.hasData && gapToTarget <= 0;
  const importedCount = questions.filter((q) => q.source === 'imported').length;

  const handleLaunchCustom = () => {
    if (matchingQuestionsCount === 0) return;
    const labelPart =
      domain !== 'All'
        ? domain
        : section === 'Mixed'
          ? 'Mixed SAT Grind'
          : `${section} Drill`;
    onStartPractice({
      title: `${labelPart} (${effectiveCount}Q)`,
      mode,
      section,
      domain,
      difficulty,
      questionCount: effectiveCount,
      timerMinutes,
      lockdownEnabled,
    });
  };

  const recentSessions = [...sessions]
    .sort((a, b) => new Date(b.completedAt).getTime() - new Date(a.completedAt).getTime())
    .slice(0, 5);

  return (
    <main className="max-w-[1280px] mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-8 sm:space-y-9">
      {/* Section 1: Editorial Stationery Rolling Score Hero Studio */}
      <section
        aria-label="Current Rolling SAT Score"
        className="pencily-card pencily-paper-grid rounded-2xl overflow-hidden relative"
      >
        <div className="px-5 sm:px-8 pt-6 sm:pt-7 pb-5 sm:pb-6 flex flex-col md:flex-row md:items-center justify-between gap-5 sm:gap-6">
          <div className="space-y-2.5 max-w-xl min-w-0">
            <img
              src="/assets/pencily/logo-primary.png"
              alt="The Pencily — Learn, Share, Grow"
              referrerPolicy="no-referrer"
              className="h-9 sm:h-11 max-w-full w-auto object-contain"
            />
            <p className="text-sm font-medium text-[#5C5349]">
              Do more exercises to increase your score
            </p>
            <div className="flex items-baseline gap-3 sm:gap-4 flex-wrap">
              <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight text-[#142B44] font-mono tabular-nums">
                {scoreReport.hasData ? scoreReport.totalScore : '—'}
              </h1>
              {scoreReport.hasData ? (
                <>
                  <span className="text-sm font-mono text-[#5C5349] tabular-nums">
                    ±{scoreReport.confidenceBand} pts
                  </span>
                  {scoreReport.recentDelta !== 0 && (
                    <span
                      className={`text-sm font-semibold font-mono tabular-nums ${
                        scoreReport.recentDelta > 0 ? 'text-[#15803D]' : 'text-[#B91C1C]'
                      }`}
                    >
                      {scoreReport.recentDelta > 0
                        ? `+${scoreReport.recentDelta}`
                        : scoreReport.recentDelta}{' '}
                      since last drill
                    </span>
                  )}
                  {targetReached && (
                    <img
                      src="/assets/pencily/award-ribbon.png"
                      alt="Target Score Achieved"
                      referrerPolicy="no-referrer"
                      className="w-8 h-auto self-center shrink-0"
                    />
                  )}
                </>
              ) : (
                <span className="text-sm text-[#5C5349]">
                  Complete your first drill to estimate your SAT score
                </span>
              )}
            </div>
          </div>

          {/* Right: Contained Pencily Mascot Vignette (zero negative margins — never overlaps on resize) */}
          <div className="flex items-center justify-end gap-3 sm:gap-4 shrink-0 self-end md:self-center">
            <img
              src="/assets/pencily/paper-plane-trail.png"
              alt=""
              aria-hidden="true"
              referrerPolicy="no-referrer"
              className="hidden lg:block w-24 xl:w-28 h-auto opacity-85 select-none pointer-events-none shrink-0"
            />
            <div className="relative pt-3 pr-4 flex items-end shrink-0">
              <img
                src={
                  scoreReport.hasData
                    ? '/assets/pencily/owl-waving.png'
                    : '/assets/pencily/owl-reading.png'
                }
                alt="The Pencily Study Owl"
                referrerPolicy="no-referrer"
                className="w-20 sm:w-24 lg:w-28 h-auto drop-shadow-[0_4px_6px_rgba(20,43,68,0.12)] select-none"
              />
              <img
                src="/assets/pencily/big-star-gold.png"
                alt=""
                aria-hidden="true"
                referrerPolicy="no-referrer"
                className="w-6 sm:w-7 h-auto absolute top-0 right-0 select-none pointer-events-none"
              />
            </div>
          </div>
        </div>

        {/* Hairline 4-Column KPI Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[#E5DAC7] border-t border-[#E5DAC7] bg-[#FFFDF9]/95">
          <div className="px-6 py-4">
            <div className="text-xs font-medium text-[#5C5349]">Reading &amp; Writing</div>
            <div className="mt-1 text-2xl font-bold font-mono tabular-nums text-[#142B44]">
              {scoreReport.hasRWData ? scoreReport.rwScore : '—'}
            </div>
            <div className="text-xs text-[#5C5349] tabular-nums">
              {scoreReport.hasRWData
                ? `${scoreReport.rwAttempts} Qs · ${scoreReport.rwAvgPaceSeconds || '—'}s avg`
                : 'No RW drills yet'}
            </div>
          </div>

          <div className="px-6 py-4">
            <div className="text-xs font-medium text-[#5C5349]">Math</div>
            <div className="mt-1 text-2xl font-bold font-mono tabular-nums text-[#142B44]">
              {scoreReport.hasMathData ? scoreReport.mathScore : '—'}
            </div>
            <div className="text-xs text-[#5C5349] tabular-nums">
              {scoreReport.hasMathData
                ? `${scoreReport.mathAttempts} Qs · ${scoreReport.mathAvgPaceSeconds || '—'}s avg`
                : 'No Math drills yet'}
            </div>
          </div>

          <div className="px-6 py-4">
            <div className="text-xs font-medium text-[#5C5349]">Target Score</div>
            <div className="mt-1 text-2xl font-bold font-mono tabular-nums text-[#142B44]">
              {targetScore}
            </div>
            <div className="text-xs text-[#5C5349] tabular-nums">
              {!scoreReport.hasData
                ? 'Goal set'
                : gapToTarget > 0
                  ? `${gapToTarget} pts to go`
                  : 'Target reached'}
            </div>
          </div>

          <div className="px-6 py-4">
            <div className="text-xs font-medium text-[#5C5349]">Question Bank</div>
            <div className="mt-1 text-2xl font-bold font-mono tabular-nums text-[#142B44]">
              {questions.length}
            </div>
            <div className="text-xs text-[#5C5349] tabular-nums">
              {importedCount > 0
                ? `${importedCount} imported`
                : `${questions.filter((q) => Boolean(q.imageUrl || q.figureRegion || q.promptRegions?.length)).length} with figures`}
            </div>
          </div>
        </div>
        {/* Student Cloud Score Sync Strip */}
        <div className="px-5 sm:px-8 py-2.5 border-t border-[#E5DAC7] bg-[#FAF6EE]/90 flex flex-wrap items-center justify-between gap-2 text-xs">
          {user ? (
            <div className="flex items-center gap-2 text-[#15803D] font-medium min-w-0">
              <CloudCheck className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">
                Signed in as{' '}
                <strong className="text-[#142B44]">
                  {user.displayName || user.email}
                </strong>
                {isAdmin ? ' (Admin)' : ''} ·{' '}
                {accountSyncNote || 'Your rolling SAT score & drill history sync automatically.'}
              </span>
            </div>
          ) : (
            <>
              <span className="text-[#5C5349]">
                Practicing as a guest — sign in with Google to save your SAT score trajectory across devices.
              </span>
              {onSignIn && (
                <button
                  type="button"
                  onClick={onSignIn}
                  className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-bold text-[#142B44] bg-[#FEF6DC] border border-[#E6C775] hover:border-[#142B44] rounded-md transition-colors whitespace-nowrap shrink-0"
                >
                  <LogIn className="w-3 h-3" />
                  Sign In to Save Scores
                </button>
              )}
            </>
          )}
        </div>
      </section>

      {/* Section 1.5: Flagship Official Digital SAT Practice Test (Single Scale Glider) */}
      <section
        aria-label="Official Digital SAT Adaptive Practice Test"
        className="pencily-card rounded-2xl overflow-hidden border border-[#DCD6C8] border-t-4 border-t-[#3A76D8] bg-[#FAF8F2]"
      >
        {/* Warm Cream Header with Horizontal Controls */}
        <div className="bg-[#F4F0E6] border-b-[1.5px] border-[#E2DDD0] px-5 sm:px-8 py-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <div className="hidden sm:flex w-14 h-14 rounded-2xl bg-white border border-[#DCD6C8] items-center justify-center p-1.5 shadow-xs shrink-0">
              <img
                src="/assets/pencily/owl-eureka.png"
                alt="Digital SAT Adaptive Test"
                referrerPolicy="no-referrer"
                className="w-full h-full object-contain select-none"
              />
            </div>
            <div className="min-w-0 space-y-1">
              <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.09em] text-[#3A76D8] flex-wrap">
                <Layers className="w-3.5 h-3.5 shrink-0" />
                <span>Multistage Adaptive (MST) · 400–1600 Equating</span>
              </div>
              <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[#0B1F3A]">
                  Digital SAT Practice Test
                </h2>
                <span className="text-xs font-mono text-[#526071] tabular-nums">
                  {satPlan.totalQuestions} Q · {satPlan.totalTestingMinutes} min · Precision ±{satPlan.precisionBand} pts
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              role="switch"
              aria-checked={satLockdownEnabled}
              onClick={() => setSatLockdownEnabled((v) => !v)}
              className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold border transition-colors whitespace-nowrap cursor-pointer ${
                satLockdownEnabled
                  ? 'bg-[rgba(217,119,54,0.12)] border-[#D97736] text-[#B45309] hover:bg-[rgba(217,119,54,0.2)]'
                  : 'bg-white border-[#DCD6C8] text-[#526071] hover:border-[#0B1F3A]/40'
              }`}
            >
              <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
              <span>Proctor Lockdown: {satLockdownEnabled ? 'ON' : 'OFF'}</span>
            </button>

            <button
              type="button"
              onClick={() =>
                onStartPractice({
                  title: `Digital SAT Practice Test (${satPlan.scalePercent}% · ${satPlan.totalQuestions}Q)`,
                  mode: 'timed',
                  section: 'Mixed',
                  domain: 'All',
                  difficulty: 'All',
                  questionCount: satPlan.totalQuestions,
                  timerMinutes: satPlan.rwModuleMinutes,
                  lockdownEnabled: satLockdownEnabled,
                  isAdaptiveSAT: true,
                  adaptiveScalePercent: satPlan.scalePercent,
                })
              }
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold bg-[#F7C644] hover:bg-[#F2B924] text-[#0B1F3A] border-[1.5px] border-[#0B1F3A] transition-all hover:-translate-y-0.5 shadow-pencily-soft whitespace-nowrap cursor-pointer"
            >
              <span>Enter SAT Check-In</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Stationery Body: Custom Range Slider + Connected 5-Stage Blueprint */}
        <div className="p-6 sm:px-8 sm:py-6 space-y-5 bg-[#FAF8F2]">
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label
                htmlFor="sat-length-glider"
                className="text-xs font-bold uppercase tracking-[0.08em] text-[#526071]"
              >
                Practice Test Length Scale
              </label>
              <div className="flex items-center gap-2.5 text-sm font-mono tabular-nums">
                <span className="font-extrabold text-[#0B1F3A]">
                  {satPlan.scalePercent}% · {satPlan.precisionLabel}
                </span>
                <span className="text-xs px-2.5 py-0.5 rounded-md bg-[#FEF6DC] border border-[#E6C775] font-semibold text-[#0B1F3A]">
                  ±{satPlan.precisionBand} pts band
                </span>
              </div>
            </div>

            {/* Custom-Styled Tactile Range Slider */}
            <div className="relative h-7 flex items-center select-none">
              <div className="w-full h-2 rounded-full bg-[#E5E0D3] overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#3A76D8] transition-all duration-100"
                  style={{ width: `${((satScalePercent - 20) / 80) * 100}%` }}
                />
              </div>
              <div
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-5 h-5 rounded-full bg-[#0B1F3A] border-[3px] border-[#F7C644] shadow-sm transition-all duration-100"
                style={{ left: `${((satScalePercent - 20) / 80) * 100}%` }}
              />
              <input
                id="sat-length-glider"
                type="range"
                min={20}
                max={100}
                step={5}
                value={satScalePercent}
                onChange={(e) => setSatScalePercent(Number(e.target.value))}
                aria-label="Digital SAT Practice Test Length Scale"
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
              />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-x-2 gap-y-1.5 text-[11px] font-mono text-[#7A6F62] tabular-nums">
              <button
                type="button"
                onClick={() => setSatScalePercent(20)}
                className={`text-left hover:text-[#142B44] transition-colors ${
                  satScalePercent === 20 ? 'font-bold text-[#D97836]' : ''
                }`}
              >
                20% Rapid (18Q)
              </button>
              <button
                type="button"
                onClick={() => setSatScalePercent(50)}
                className={`text-right sm:text-center hover:text-[#142B44] transition-colors ${
                  satScalePercent === 50 ? 'font-bold text-[#D97836]' : ''
                }`}
              >
                50% Half (50Q)
              </button>
              <button
                type="button"
                onClick={() => setSatScalePercent(75)}
                className={`text-left sm:text-center hover:text-[#142B44] transition-colors ${
                  satScalePercent === 75 ? 'font-bold text-[#D97836]' : ''
                }`}
              >
                75% Extended (74Q)
              </button>
              <button
                type="button"
                onClick={() => setSatScalePercent(100)}
                className={`text-right hover:text-[#142B44] transition-colors ${
                  satScalePercent === 100 ? 'font-bold text-[#142B44]' : ''
                }`}
              >
                100% Official (98Q)
              </button>
            </div>
          </div>

          {/* Unified Horizontal 5-Stage Exam Timeline */}
          <div className="rounded-xl border border-[#DCD6C8] bg-white overflow-hidden grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-[1.15fr_1.15fr_0.8fr_1.15fr_1.15fr] divide-y sm:divide-y-0 sm:divide-x divide-[#DCD6C8] text-xs">
            <div className="px-4 py-3 flex flex-col justify-between gap-1">
              <span className="text-[11px] font-semibold text-[#526071]">1 · RW Module 1</span>
              <div className="font-mono font-bold text-sm text-[#0B1F3A] tabular-nums">
                {satPlan.rwModule1Count} Q · {satPlan.rwModuleMinutes} min
              </div>
              <span className="text-[11px] text-[#7A6F62]">Routing stage</span>
            </div>

            <div className="px-4 py-3 flex flex-col justify-between gap-1">
              <span className="text-[11px] font-semibold text-[#526071]">2 · RW Module 2</span>
              <div className="font-mono font-bold text-sm text-[#0B1F3A] tabular-nums">
                {satPlan.rwModule2Count} Q · {satPlan.rwModuleMinutes} min
              </div>
              <span className="text-[11px] font-semibold text-[#3A76D8]">Adaptive stage</span>
            </div>

            <div className="px-4 py-3 bg-[#FAF8F2]/60 flex flex-col justify-between gap-1 col-span-2 sm:col-span-1">
              <span className="text-[11px] font-semibold text-[#526071]">Break</span>
              <div className="font-mono font-bold text-sm text-[#526071] tabular-nums">
                {satPlan.breakMinutes} min
              </div>
              <span className="text-[11px] text-[#7A6F62]">Skippable</span>
            </div>

            <div className="px-4 py-3 flex flex-col justify-between gap-1">
              <span className="text-[11px] font-semibold text-[#526071]">3 · Math Module 1</span>
              <div className="font-mono font-bold text-sm text-[#0B1F3A] tabular-nums">
                {satPlan.mathModule1Count} Q · {satPlan.mathModuleMinutes} min
              </div>
              <span className="text-[11px] text-[#7A6F62]">Routing stage</span>
            </div>

            <div className="px-4 py-3 flex flex-col justify-between gap-1">
              <span className="text-[11px] font-semibold text-[#526071]">4 · Math Module 2</span>
              <div className="font-mono font-bold text-sm text-[#0B1F3A] tabular-nums">
                {satPlan.mathModule2Count} Q · {satPlan.mathModuleMinutes} min
              </div>
              <span className="text-[11px] font-semibold text-[#3A76D8]">Adaptive stage</span>
            </div>
          </div>
        </div>
      </section>

      {/* Section 2: Balanced 2-Column Practice Builder & Curated Stationery Presets */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        {/* Left: Custom Practice Session Builder (7 cols) */}
        <div className="lg:col-span-7 pencily-card rounded-2xl p-6 sm:p-7 flex flex-col justify-between">
          <div className="space-y-5">
            <div className="flex items-center justify-between gap-4">
              <h2 className="text-2xl font-bold text-[#142B44] text-balance">
                Configure Practice Drill
              </h2>
              <img
                src="/assets/pencily/pencil-scribble.png"
                alt=""
                aria-hidden="true"
                referrerPolicy="no-referrer"
                className="w-12 h-auto shrink-0 select-none pointer-events-none"
              />
            </div>

            {/* Section Selector */}
            <div>
              <span className="block text-xs font-semibold text-[#5C5349] mb-2">Section</span>
              <div className="inline-flex flex-wrap gap-1 p-1 bg-[#F3EAD8] border border-[#E2D5BF] rounded-xl">
                {(['Mixed', 'Reading and Writing', 'Math'] as const).map((sec) => (
                  <button
                    key={sec}
                    type="button"
                    onClick={() => {
                      setSection(sec);
                      setDomain('All');
                    }}
                    className={`px-3.5 py-1.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                      section === sec
                        ? 'bg-[#FFFDF9] text-[#142B44] shadow-xs border border-[#E2D5BF] font-semibold'
                        : 'text-[#5C5349] hover:text-[#142B44]'
                    }`}
                  >
                    {sec}
                  </button>
                ))}
              </div>
            </div>

            {/* Practice Mode Selector */}
            <div>
              <span className="block text-xs font-semibold text-[#5C5349] mb-2">Practice Mode</span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setMode('grind')}
                  className={`p-3.5 text-left rounded-xl border transition-all ${
                    mode === 'grind'
                      ? 'border-[#142B44] bg-[#FEF6DC] shadow-[0_2px_0_0_#E6C775]'
                      : 'border-[#E2D5BF] bg-white hover:border-[#C9B79C]'
                  }`}
                >
                  <div className="text-sm font-bold text-[#142B44]">Grinding Drill</div>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode('timed');
                    setLockdownEnabled(true);
                  }}
                  className={`p-3.5 text-left rounded-xl border transition-all ${
                    mode === 'timed'
                      ? 'border-[#142B44] bg-[#FEF6DC] shadow-[0_2px_0_0_#E6C775]'
                      : 'border-[#E2D5BF] bg-white hover:border-[#C9B79C]'
                  }`}
                >
                  <div className="text-sm font-bold text-[#142B44]">Timed Exam Module</div>
                </button>
              </div>
            </div>

            {/* Lockdown Toggle with Peeking Owl Proctor */}
            <div
              className={`rounded-xl border p-3.5 transition-colors flex items-center justify-between gap-4 ${
                lockdownEnabled
                  ? 'border-[#B91C1C]/50 bg-[#FEF2F2]/80'
                  : 'border-[#E2D5BF] bg-[#FAF6EE]'
              }`}
            >
              <div className="flex items-center gap-3">
                {lockdownEnabled ? (
                  <img
                    src="/assets/pencily/owl-peeking.png"
                    alt="Owl Proctor armed"
                    referrerPolicy="no-referrer"
                    className="w-9 h-auto shrink-0"
                  />
                ) : (
                  <ShieldAlert className="w-5 h-5 shrink-0 text-[#5C5349]" />
                )}
                <label
                  htmlFor="lockdown-toggle"
                  className="text-sm font-bold text-[#142B44] cursor-pointer"
                >
                  Lockdown
                </label>
              </div>
              <button
                id="lockdown-toggle"
                type="button"
                role="switch"
                aria-checked={lockdownEnabled}
                onClick={() => setLockdownEnabled((v) => !v)}
                className={`px-3.5 py-1.5 text-xs font-bold rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                  lockdownEnabled
                    ? 'bg-[#B91C1C] text-white border-[#B91C1C]'
                    : 'bg-white text-[#142B44] border-[#C9B79C] hover:border-[#142B44]'
                }`}
              >
                {lockdownEnabled ? 'Armed: ON' : 'Off'}
              </button>
            </div>

            {/* Domain & Difficulty Selects */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="hub-domain-select" className="block text-xs font-semibold text-[#5C5349] mb-1.5">
                  Domain
                </label>
                <select
                  id="hub-domain-select"
                  value={domain}
                  onChange={(e) => setDomain(e.target.value as SATDomain | 'All')}
                  className="w-full px-3 py-2 text-sm bg-white border border-[#D8CBB6] rounded-lg focus:outline-none focus:border-[#142B44]"
                >
                  <option value="All">All Domains</option>
                  {availableDomains.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="hub-difficulty-select" className="block text-xs font-semibold text-[#5C5349] mb-1.5">
                  Difficulty
                </label>
                <select
                  id="hub-difficulty-select"
                  value={difficulty}
                  onChange={(e) => setDifficulty(e.target.value as SATDifficulty | 'All')}
                  className="w-full px-3 py-2 text-sm bg-white border border-[#D8CBB6] rounded-lg focus:outline-none focus:border-[#142B44]"
                >
                  <option value="All">All Difficulties</option>
                  <option value="Easy">Easy</option>
                  <option value="Medium">Medium</option>
                  <option value="Hard">Hard</option>
                </select>
              </div>
            </div>

            {/* Question Count & Timer */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <span className="block text-xs font-semibold text-[#5C5349] mb-1.5">Questions</span>
                <div className="flex items-center gap-1.5">
                  {[5, 6, 10, 17].map((cnt) => (
                    <button
                      key={cnt}
                      type="button"
                      onClick={() => setQuestionCount(cnt)}
                      className={`flex-1 py-2 text-sm font-mono font-medium rounded-lg border transition-colors ${
                        questionCount === cnt
                          ? 'border-[#142B44] bg-[#FEF6DC] text-[#142B44] font-semibold'
                          : 'border-[#E2D5BF] bg-white text-[#5C5349] hover:text-[#142B44]'
                      }`}
                    >
                      {cnt === 17 ? 'All' : cnt}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <span className="block text-xs font-semibold text-[#5C5349] mb-1.5">Integrated Timer</span>
                <div className="flex items-center gap-1.5">
                  {[
                    { label: '8m', mins: 8 },
                    { label: '12m', mins: 12 },
                    { label: '32m', mins: 32 },
                    { label: '35m', mins: 35 },
                  ].map((t) => (
                    <button
                      key={t.mins}
                      type="button"
                      onClick={() => setTimerMinutes(t.mins)}
                      className={`flex-1 py-2 text-sm font-mono font-medium rounded-lg border transition-colors ${
                        timerMinutes === t.mins
                          ? 'border-[#142B44] bg-[#FEF6DC] text-[#142B44] font-semibold'
                          : 'border-[#E2D5BF] bg-white text-[#5C5349] hover:text-[#142B44]'
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="mt-6 pt-5 border-t border-[#E5DAC7] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="text-sm text-[#5C5349] tabular-nums">
              {matchingQuestionsCount > 0 ? (
                <>
                  <span className="font-semibold text-[#142B44]">{effectiveCount}</span> of{' '}
                  {matchingQuestionsCount} matching questions ready
                </>
              ) : (
                <span className="text-[#B91C1C] font-medium">
                  No questions match this filter. Adjust filters or import from Question Bank.
                </span>
              )}
            </div>

            <button
              type="button"
              disabled={matchingQuestionsCount === 0}
              onClick={handleLaunchCustom}
              className={`inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-[#FFFDF9] rounded-xl transition-all whitespace-nowrap shrink-0 shadow-[0_2px_0_0_rgba(20,43,68,0.28)] disabled:bg-[#A69B8C] ${
                lockdownEnabled
                  ? 'bg-[#D97836] hover:bg-[#C26323]'
                  : 'bg-[#142B44] hover:bg-[#1E3E60]'
              }`}
            >
              {lockdownEnabled ? 'Launch Lockdown Session' : 'Launch Practice Session'}
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Right: Tactile Stationery Quick Presets (5 cols) */}
        <div className="lg:col-span-5 flex flex-col">
          <div className="pencily-kraft-card rounded-2xl p-6 flex-1 flex flex-col justify-between gap-5 relative overflow-hidden">
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-3">
                <h2 className="text-lg font-bold text-[#142B44]">Quick Grinding Presets</h2>
                <img
                  src="/assets/pencily/tape-kraft.png"
                  alt=""
                  aria-hidden="true"
                  referrerPolicy="no-referrer"
                  className="w-14 h-auto opacity-85 select-none pointer-events-none"
                />
              </div>

              <div className="space-y-3">
                {scoreReport.weakestDomain && (
                  <button
                    type="button"
                    onClick={() =>
                      onStartPractice({
                        title: `Focus: ${scoreReport.weakestDomain!.domain}`,
                        mode: 'grind',
                        section: scoreReport.weakestDomain!.section,
                        domain: scoreReport.weakestDomain!.domain,
                        difficulty: 'All',
                        questionCount: 5,
                        timerMinutes: 8,
                        lockdownEnabled: false,
                      })
                    }
                    className="w-full p-4 bg-[#FFFDF9] border border-[#E2D5BF] hover:border-[#D97836] rounded-xl flex items-center gap-3.5 text-left group transition-all hover:-translate-y-0.5 shadow-[0_2px_0_0_#DFD0B7]"
                  >
                    <img
                      src="/assets/pencily/sticky-yellow.png"
                      alt=""
                      aria-hidden="true"
                      referrerPolicy="no-referrer"
                      className="w-10 h-10 object-contain shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-bold text-[#142B44] group-hover:text-[#D97836] transition-colors truncate">
                        Drill Weakest: {scoreReport.weakestDomain.domain}
                      </div>
                      <div className="text-xs text-[#5C5349] mt-0.5 tabular-nums">
                        Accuracy {scoreReport.weakestDomain.accuracy}% · 8 min · Instant check
                      </div>
                    </div>
                    <Target className="w-4 h-4 text-[#D97836] shrink-0" />
                  </button>
                )}

                <button
                  type="button"
                  onClick={() =>
                    onStartPractice({
                      title: 'Reading & Writing Proctored Module',
                      mode: 'timed',
                      section: 'Reading and Writing',
                      domain: 'All',
                      difficulty: 'All',
                      questionCount: Math.min(8, questions.filter((q) => q.section === 'Reading and Writing').length),
                      timerMinutes: 32,
                      lockdownEnabled: true,
                    })
                  }
                  className="w-full p-4 bg-[#FFFDF9] border border-[#E2D5BF] hover:border-[#142B44] rounded-xl flex items-center gap-3.5 text-left group transition-all hover:-translate-y-0.5 shadow-[0_2px_0_0_#DFD0B7]"
                >
                  <img
                    src="/assets/pencily/sticky-lined.png"
                    alt=""
                    aria-hidden="true"
                    referrerPolicy="no-referrer"
                    className="w-10 h-10 object-contain shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-bold text-[#142B44] group-hover:text-[#D97836] transition-colors">
                      Reading &amp; Writing Lockdown Module
                    </div>
                    <div className="text-xs text-[#5C5349] mt-0.5">
                      Split-pane passage, highlighter, eliminator &amp; Proctor · 32 min
                    </div>
                  </div>
                  <Clock className="w-4 h-4 text-[#5C5349] group-hover:text-[#142B44] shrink-0" />
                </button>

                <button
                  type="button"
                  onClick={() =>
                    onStartPractice({
                      title: 'Math Calculator & SPR Sprint',
                      mode: 'grind',
                      section: 'Math',
                      domain: 'All',
                      difficulty: 'All',
                      questionCount: Math.min(8, questions.filter((q) => q.section === 'Math').length),
                      timerMinutes: 35,
                      lockdownEnabled: false,
                    })
                  }
                  className="w-full p-4 bg-[#FFFDF9] border border-[#E2D5BF] hover:border-[#142B44] rounded-xl flex items-center gap-3.5 text-left group transition-all hover:-translate-y-0.5 shadow-[0_2px_0_0_#DFD0B7]"
                >
                  <img
                    src="/assets/pencily/sticky-grid.png"
                    alt=""
                    aria-hidden="true"
                    referrerPolicy="no-referrer"
                    className="w-10 h-10 object-contain shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-bold text-[#142B44] group-hover:text-[#D97836] transition-colors">
                      Math Graphing &amp; Grid-In Sprint
                    </div>
                    <div className="text-xs text-[#5C5349] mt-0.5">
                      Graphing Calculator, Reference Sheet &amp; SPR · 35 min
                    </div>
                  </div>
                  <TrendingUp className="w-4 h-4 text-[#5C5349] group-hover:text-[#142B44] shrink-0" />
                </button>
              </div>
            </div>

            {/* Bottom Stationery Wave Accent */}
            <div className="pt-2 flex items-end justify-between gap-3">
              <img
                src="/assets/pencily/wave-navy-plane.png"
                alt=""
                aria-hidden="true"
                referrerPolicy="no-referrer"
                className="w-36 sm:w-44 max-w-[75%] h-auto select-none pointer-events-none"
              />
              <img
                src="/assets/pencily/star-gold.png"
                alt=""
                aria-hidden="true"
                referrerPolicy="no-referrer"
                className="w-6 h-auto opacity-90 shrink-0 select-none pointer-events-none"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Section 3: Recent Grinding History Ledger */}
      <section aria-label="Recent Grinding Sessions" className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold text-[#142B44]">Recent Grinding Sessions</h2>
          <button
            type="button"
            onClick={onOpenAnalytics}
            className="text-sm font-semibold text-[#142B44] hover:text-[#D97836] transition-colors"
          >
            Score trajectory &amp; breakdown
          </button>
        </div>

        {recentSessions.length === 0 ? (
          <div className="pencily-card rounded-2xl p-8 flex flex-col sm:flex-row items-center justify-center gap-5 text-center sm:text-left">
            <img
              src="/assets/pencily/owl-reading.png"
              alt="Owl reading SAT book"
              referrerPolicy="no-referrer"
              className="w-16 h-auto shrink-0"
            />
            <div className="space-y-1.5 max-w-md">
              <div className="text-sm font-bold text-[#142B44]">No drills recorded yet</div>
              <p className="text-sm text-[#5C5349]">
                Complete a quick 5-question practice drill to establish your rolling SAT estimate and unlock domain mastery insights.
              </p>
            </div>
            <img
              src="/assets/pencily/doodles-top.png"
              alt=""
              aria-hidden="true"
              referrerPolicy="no-referrer"
              className="hidden md:block w-36 h-auto opacity-85 shrink-0 select-none pointer-events-none"
            />
          </div>
        ) : (
          <div className="pencily-card rounded-2xl overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E2D5BF] bg-[#F4ECDC] text-xs font-semibold text-[#5C5349]">
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Session</th>
                  <th className="py-3 px-4">Section · Mode</th>
                  <th className="py-3 px-4">Proctor</th>
                  <th className="py-3 px-4 text-right">Accuracy</th>
                  <th className="py-3 px-4 text-right">Rolling Score After</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EDE4D3] text-sm">
                {recentSessions.map((s) => {
                  const pct =
                    s.totalQuestions > 0 ? Math.round((s.correctCount / s.totalQuestions) * 100) : 0;
                  const dateLabel = new Date(s.completedAt).toLocaleDateString('en-US', {
                    month: 'short',
                    day: 'numeric',
                  });
                  return (
                    <tr key={s.id} className="hover:bg-[#FAF6EE] transition-colors">
                      <td className="py-3 px-4 font-mono text-xs text-[#5C5349] whitespace-nowrap tabular-nums">
                        {dateLabel}
                      </td>
                      <td className="py-3 px-4 font-medium text-[#142B44]">{s.title}</td>
                      <td className="py-3 px-4 text-[#5C5349] whitespace-nowrap">
                        {s.sectionFilter} · {s.mode === 'grind' ? 'Grinding Drill' : 'Timed Module'}
                      </td>
                      <td className="py-3 px-4 text-xs font-mono whitespace-nowrap tabular-nums">
                        {s.proctorAudit?.enabled ? (
                          <span
                            className={
                              s.proctorAudit.strikes > 0
                                ? 'text-[#B91C1C] font-semibold'
                                : 'text-[#15803D] font-semibold'
                            }
                          >
                            {s.proctorAudit.integrityScore}% · {s.proctorAudit.strikes}/
                            {s.proctorAudit.maxStrikes} strikes
                          </span>
                        ) : (
                          <span className="text-[#8A7F72]">Standard</span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-[#142B44]">
                        {s.correctCount}/{s.totalQuestions} ({pct}%)
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-semibold tabular-nums text-[#142B44]">
                        {s.estimatedTotalAfter}{' '}
                        <span className="text-xs font-normal text-[#5C5349]">
                          ({s.estimatedRWAfter} RW / {s.estimatedMathAfter} M)
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  );
};
