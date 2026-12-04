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

  // Official Digital SAT Practice Test — Default to 50% (50Q) diagnostic when user has no score yet
  const [satScalePercent, setSatScalePercent] = useState<number>(scoreReport.hasData ? 100 : 50);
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
    <main className="max-w-[1320px] mx-auto px-4 sm:px-6 py-3 sm:py-4 space-y-2.5">
      <section aria-label='Current Rolling SAT Score' className='pencily-card rounded-2xl border border-[#DCD6C8] bg-white px-4 sm:px-5 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs'><div className='flex flex-wrap items-center gap-x-5 gap-y-1.5'><div className='flex items-center gap-2'><span className='text-[#526071] font-medium'>Score:</span><span className='font-mono font-extrabold text-base text-[#0B1F3A] tabular-nums'>{scoreReport.hasData ? scoreReport.totalScore : '—'}</span></div><div className='flex items-center gap-1.5'><span className='text-[#526071]'>RW:</span><span className='font-mono font-bold text-[#0B1F3A] tabular-nums'>{scoreReport.hasData ? scoreReport.rwScore : '—'}</span></div><div className='flex items-center gap-1.5'><span className='text-[#526071]'>Math:</span><span className='font-mono font-bold text-[#0B1F3A] tabular-nums'>{scoreReport.hasData ? scoreReport.mathScore : '—'}</span></div><div className='flex items-center gap-1.5'><span className='text-[#526071]'>Target:</span><span className='font-mono font-bold text-[#3A76D8] tabular-nums'>{targetScore}</span></div><div className='flex items-center gap-1.5'><span className='text-[#526071]'>Bank:</span><span className='font-mono font-bold text-[#0B1F3A] tabular-nums'>{questions.length} Qs</span></div></div><div className='flex items-center gap-2 text-[11px] text-[#15803D] font-medium'>{user && (<><CloudCheck className='w-3.5 h-3.5 shrink-0' /><span>{user.displayName || user.email?.split('@')[0] || 'Student'}{isAdmin ? ' (Admin)' : ''} · Synced</span></>)}</div></section>

      {/* Split-Screen Main Workspace: Digital SAT Practice Test (Left) + Configure Practice Drill (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        <section
          aria-label="Official Digital SAT Adaptive Practice Test"
          className="lg:col-span-7 pencily-card rounded-2xl overflow-hidden border border-[#DCD6C8] border-t-4 border-t-[#3A76D8] bg-[#FAF8F2] flex flex-col justify-between"
        >
          {/* Minimal Warm Cream Header */}
          <div className="bg-[#F4F0E6] border-b-[1.5px] border-[#E2DDD0] px-4 sm:px-5 py-3 flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex items-center gap-3 min-w-0">
              <div className="hidden sm:flex w-10 h-10 rounded-xl bg-white border border-[#DCD6C8] items-center justify-center p-1 shadow-xs shrink-0">
                <img
                  src="/assets/pencily/owl-eureka.png"
                  alt="Digital SAT Practice Test"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-contain select-none"
                />
              </div>
              <h2 className="text-lg sm:text-xl font-extrabold tracking-tight text-[#0B1F3A] truncate">
                Digital SAT Practice Test
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                role="switch"
                aria-checked={satLockdownEnabled}
                onClick={() => setSatLockdownEnabled((v) => !v)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors whitespace-nowrap cursor-pointer ${
                  satLockdownEnabled
                    ? 'bg-[rgba(217,119,54,0.12)] border-[#D97736] text-[#B45309] hover:bg-[rgba(217,119,54,0.2)]'
                    : 'bg-white border-[#DCD6C8] text-[#526071] hover:border-[#0B1F3A]/40'
                }`}
              >
                <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
                <span>Lockdown: {satLockdownEnabled ? 'ON' : 'OFF'}</span>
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
                className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl text-xs sm:text-sm font-bold bg-[#F7C644] hover:bg-[#F2B924] text-[#0B1F3A] border-[1.5px] border-[#0B1F3A] transition-all hover:-translate-y-0.5 shadow-pencily-soft whitespace-nowrap cursor-pointer"
              >
                <span>Enter SAT Check-In</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Body: First-Time 50% Diagnostic Nudge + Scale Glider + 5-Stage Blueprint */}
          <div className="p-4 sm:px-5 sm:py-4 bg-[#FAF8F2] space-y-3.5 flex-1 flex flex-col justify-between">
            {!scoreReport.hasData && (
              <div className="rounded-xl bg-[#FEF6DC] border border-[#E6C775] px-3.5 py-2 flex flex-wrap items-center justify-between gap-2 text-xs text-[#0B1F3A]">
                <span className="font-semibold">
                  Chưa có điểm SAT? Làm ngay bài test ngắn <strong>50% (50 câu)</strong> để ước lượng điểm đầu tiên!
                </span>
                {satScalePercent !== 50 && (
                  <button
                    type="button"
                    onClick={() => setSatScalePercent(50)}
                    className="px-2.5 py-1 rounded-lg bg-[#0B1F3A] text-white font-bold text-[11px] cursor-pointer"
                  >
                    Chọn 50%
                  </button>
                )}
              </div>
            )}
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

            <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 text-[11px] font-mono text-[#7A6F62] tabular-nums">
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
                className={`text-right hover:text-[#142B44] transition-colors ${
                  satScalePercent === 50 ? 'font-bold text-[#D97836]' : ''
                }`}
              >
                50% Half (50Q)
              </button>
              <button
                type="button"
                onClick={() => setSatScalePercent(75)}
                className={`text-left hover:text-[#142B44] transition-colors ${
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

          {/* Compact 2-column exam blueprint */}
          <div className="mt-3 lg:mt-0 rounded-xl border border-[#DCD6C8] bg-white overflow-hidden grid grid-cols-2 divide-x divide-y divide-[#DCD6C8] text-xs">
            <div className="px-3 py-2.5 flex flex-col justify-between gap-1">
              <span className="text-[11px] font-semibold text-[#526071]">1 · RW Module 1</span>
              <div className="font-mono font-bold text-sm text-[#0B1F3A] tabular-nums">
                {satPlan.rwModule1Count} Q · {satPlan.rwModuleMinutes} min
              </div>
              <span className="text-[11px] text-[#7A6F62]">Routing stage</span>
            </div>

            <div className="px-3 py-2.5 flex flex-col justify-between gap-1">
              <span className="text-[11px] font-semibold text-[#526071]">2 · RW Module 2</span>
              <div className="font-mono font-bold text-sm text-[#0B1F3A] tabular-nums">
                {satPlan.rwModule2Count} Q · {satPlan.rwModuleMinutes} min
              </div>
              <span className="text-[11px] font-semibold text-[#3A76D8]">Adaptive stage</span>
            </div>

            <div className="px-3 py-2.5 bg-[#FAF8F2]/60 flex flex-col justify-between gap-1">
              <span className="text-[11px] font-semibold text-[#526071]">Break</span>
              <div className="font-mono font-bold text-sm text-[#526071] tabular-nums">
                {satPlan.breakMinutes} min
              </div>
              <span className="text-[11px] text-[#7A6F62]">Skippable</span>
            </div>

            <div className="px-3 py-2.5 flex flex-col justify-between gap-1">
              <span className="text-[11px] font-semibold text-[#526071]">3 · Math Module 1</span>
              <div className="font-mono font-bold text-sm text-[#0B1F3A] tabular-nums">
                {satPlan.mathModule1Count} Q · {satPlan.mathModuleMinutes} min
              </div>
              <span className="text-[11px] text-[#7A6F62]">Routing stage</span>
            </div>

            <div className="px-3 py-2.5 flex flex-col justify-between gap-1 col-span-2">
              <span className="text-[11px] font-semibold text-[#526071]">4 · Math Module 2</span>
              <div className="font-mono font-bold text-sm text-[#0B1F3A] tabular-nums">
                {satPlan.mathModule2Count} Q · {satPlan.mathModuleMinutes} min
              </div>
              <span className="text-[11px] font-semibold text-[#3A76D8]">Adaptive stage</span>
            </div>
          </div>
          </div>
        </section>

        {/* Right: Custom Practice Session Builder (5 cols) */}
        <div className="lg:col-span-5 pencily-card rounded-2xl p-4 sm:p-5 flex flex-col justify-between">
          <div className="space-y-2.5">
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

              </div>
    </main>
  );
};
