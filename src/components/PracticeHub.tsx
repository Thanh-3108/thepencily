"use client";

import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Clock,
  ShieldCheck,
  Target,
} from 'lucide-react';
import { usePencily } from '@/context/PencilyContext';
import type { SatUser } from '../types/sat';
import {
  ALL_DOMAINS,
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
import { ChristmasSprigAccent, OwlSantaHat } from './SatChristmasDecor';

interface PracticeHubProps {
  questions: SATQuestion[];
  sessions: unknown[];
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

const FULL_TEST_OPTIONS = [
  { scale: 20, label: 'Rapid', badge: '18Q', desc: 'Quick check-up' },
  { scale: 50, label: 'Half', badge: '50Q', desc: 'Recommended baseline' },
  { scale: 75, label: 'Extended', badge: '74Q', desc: 'Extra stamina' },
  { scale: 100, label: 'Official', badge: '98Q', desc: 'Full-length SAT' },
] as const;

export const PracticeHub: React.FC<PracticeHubProps> = ({
  questions,
  scoreReport,
  targetScore,
  onStartPractice,
}) => {
  const { preferences, updatePreferences } = usePencily();
  const [practiceTab, setPracticeTab] = useState<'drill' | 'full'>('drill');

  // Custom Drill states
  const [section, setSection] = useState<SATSection | 'Mixed'>('Mixed');
  const [mode, setMode] = useState<'grind' | 'timed'>('grind');
  const [domain, setDomain] = useState<SATDomain | 'All'>('All');
  const [difficulty, setDifficulty] = useState<SATDifficulty | 'All'>('All');
  const [questionCount, setQuestionCount] = useState<number>(10);
  const [timerMinutes, setTimerMinutes] = useState<number>(15);
  const lockdownEnabled = preferences.practiceLockdownEnabled;

  // Full Practice Test states (default 50% when user has no score yet)
  const [satScalePercent, setSatScalePercent] = useState<number>(
    scoreReport.hasData ? 100 : 50
  );
  const satLockdownEnabled = preferences.satLockdownEnabled;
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
  const estimatedDrillMinutes =
    mode === 'timed' ? timerMinutes : Math.max(4, Math.round(effectiveCount * 1.4));

  const handleLaunchCustom = () => {
    if (matchingQuestionsCount === 0) return;
    const labelPart =
      domain !== 'All'
        ? domain
        : section === 'Mixed'
          ? 'Mixed SAT Drill'
          : `${section} Drill`;
    onStartPractice({
      title: `${labelPart} (${effectiveCount}Q)`,
      mode,
      section,
      domain,
      difficulty,
      questionCount: effectiveCount,
      timerMinutes: mode === 'timed' ? timerMinutes : 0,
      lockdownEnabled,
    });
  };

  return (
    <main className="min-h-[calc(100dvh-64px)]">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
        {/* Clean Page Header + Segmented Tab Switcher */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight sat-christmas-text">
              Practice Studio
            </h1>
            <span className="font-sans inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white border border-stone-200 text-xs font-medium text-slate-600 tabular-nums">
              <Target className="w-3.5 h-3.5 text-[#991B1B] shrink-0" />
              <span>Target: {targetScore}</span>
            </span>
            {scoreReport.hasData && (
              <span className="font-sans inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#ECFDF5] border border-[#BBF7D0] text-xs font-semibold text-[#14532D] tabular-nums">
                <span>Est. Score: {scoreReport.totalScore}</span>
              </span>
            )}
          </div>

          {/* Segmented Tab Switcher */}
          <div
            role="tablist"
            aria-label="Practice mode tabs"
            className="font-sans inline-flex p-1 rounded-xl bg-stone-200/70 border border-stone-200 self-start sm:self-auto"
          >
            <button
              type="button"
              role="tab"
              aria-selected={practiceTab === 'drill'}
              onClick={() => setPracticeTab('drill')}
              className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-all cursor-pointer ${
                practiceTab === 'drill'
                  ? 'bg-white text-[#0F172A] shadow-xs'
                  : 'text-slate-600 hover:text-[#0F172A]'
              }`}
            >
              Custom Drill
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={practiceTab === 'full'}
              onClick={() => setPracticeTab('full')}
              className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-all cursor-pointer ${
                practiceTab === 'full'
                  ? 'bg-white text-[#0F172A] shadow-xs'
                  : 'text-slate-600 hover:text-[#0F172A]'
              }`}
            >
              Full Practice Test
            </button>
          </div>
        </div>

        {/* TAB 1: CUSTOM DRILL (65% Config / 35% Sticky Preview) */}
        {practiceTab === 'drill' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* Left Column (65%): Drill Configuration */}
            <section className="relative overflow-hidden lg:col-span-8 rounded-2xl border border-[#D6DFD4] bg-white/95 backdrop-blur-[2px] p-6 space-y-5 shadow-[0_10px_28px_-14px_rgba(20,83,45,0.14)]">
              <div className="h-1 bg-gradient-to-r from-[#14532D] via-[#B91C1C] to-[#D97706] -mx-6 -mt-6 mb-4" aria-hidden="true" />
              <div className="border-b border-stone-100 pb-3 flex items-center justify-between gap-3">
                <h2 className="text-xl font-bold sat-christmas-text">
                  Configure Practice Drill
                </h2>
                <ChristmasSprigAccent className="w-12 h-6 shrink-0" />
              </div>

              <div className="font-sans space-y-5 text-sm">
                {/* Section */}
                <div className="space-y-2">
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Section
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {(['Mixed', 'Reading and Writing', 'Math'] as const).map((sec) => {
                      const active = section === sec;
                      return (
                        <button
                          key={sec}
                          type="button"
                          onClick={() => {
                            setSection(sec);
                            setDomain('All');
                          }}
                          className={`py-2 px-3 rounded-xl border text-xs sm:text-sm font-medium transition-colors cursor-pointer ${
                            active
                              ? 'bg-[#FEF2F2] border-[#FCA5A5] text-[#7F1D1D] font-semibold'
                              : 'bg-white border-stone-200 text-slate-600 hover:border-stone-300 hover:text-[#14532D]'
                          }`}
                        >
                          {sec === 'Reading and Writing' ? 'Reading & Writing' : sec}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Practice Mode */}
                <div className="space-y-2">
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Practice Mode
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => setMode('grind')}
                      className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                        mode === 'grind'
                          ? 'bg-[#ECFDF5]/80 border-[#86EFAC] text-[#14532D]'
                          : 'bg-white border-stone-200 text-slate-600 hover:border-stone-300'
                      }`}
                    >
                      <div className="text-sm font-semibold">Grinding Drill</div>
                      <div className="text-xs text-slate-500 mt-0.5">
                        Untimed with instant answer checks
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => setMode('timed')}
                      className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                        mode === 'timed'
                          ? 'bg-[#ECFDF5]/80 border-[#86EFAC] text-[#14532D]'
                          : 'bg-white border-stone-200 text-slate-600 hover:border-stone-300'
                      }`}
                    >
                      <div className="text-sm font-semibold">Timed Exam Module</div>
                      <div className="text-xs text-slate-500 mt-0.5">
                        Countdown timer with end-of-set review
                      </div>
                    </button>
                  </div>
                </div>

                {/* Domain & Difficulty */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label
                      htmlFor="drill-domain"
                      className="block text-xs font-semibold uppercase tracking-wider text-slate-500"
                    >
                      Domain
                    </label>
                    <select
                      id="drill-domain"
                      value={domain}
                      onChange={(e) => setDomain(e.target.value as SATDomain | 'All')}
                      className="w-full px-3 py-2 rounded-xl border border-stone-200 bg-white text-sm text-[#0F172A] focus:outline-none focus:border-[#14532D]"
                    >
                      <option value="All">All Domains</option>
                      {availableDomains.map((d) => (
                        <option key={d} value={d}>
                          {d}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="drill-difficulty"
                      className="block text-xs font-semibold uppercase tracking-wider text-slate-500"
                    >
                      Difficulty
                    </label>
                    <select
                      id="drill-difficulty"
                      value={difficulty}
                      onChange={(e) => setDifficulty(e.target.value as SATDifficulty | 'All')}
                      className="w-full px-3 py-2 rounded-xl border border-stone-200 bg-white text-sm text-[#0F172A] focus:outline-none focus:border-[#14532D]"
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
                  <div className="space-y-2">
                    <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Question Count
                    </label>
                    <div className="grid grid-cols-4 gap-2 tabular-nums">
                      {[5, 10, 15, 20].map((cnt) => {
                        const active = questionCount === cnt;
                        return (
                          <button
                            key={cnt}
                            type="button"
                            onClick={() => setQuestionCount(cnt)}
                            className={`py-2 rounded-xl border text-sm font-medium transition-colors cursor-pointer ${
                              active
                                ? 'bg-[#FEF2F2] border-[#FCA5A5] text-[#7F1D1D] font-semibold'
                                : 'bg-white border-stone-200 text-slate-600 hover:border-stone-300'
                            }`}
                          >
                            {cnt}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {mode === 'timed' && (
                    <div className="space-y-2">
                      <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
                        Timer (Minutes)
                      </label>
                      <div className="grid grid-cols-4 gap-2 tabular-nums">
                        {[10, 15, 25, 35].map((mins) => {
                          const active = timerMinutes === mins;
                          return (
                            <button
                              key={mins}
                              type="button"
                              onClick={() => setTimerMinutes(mins)}
                              className={`py-2 rounded-xl border text-sm font-medium transition-colors cursor-pointer ${
                                active
                                  ? 'bg-[#FEF2F2] border-[#FCA5A5] text-[#7F1D1D] font-semibold'
                                  : 'bg-white border-stone-200 text-slate-600 hover:border-stone-300'
                              }`}
                            >
                              {mins}m
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>

                {/* Proctor Lockdown Toggle Switch */}
                <div className="pt-2 border-t border-stone-100 flex items-center justify-between gap-4">
                  <div>
                    <div className="text-sm font-semibold text-[#0F172A] flex items-center gap-1.5">
                      <ShieldCheck className="w-4 h-4 text-slate-500" />
                      <span>Proctor Lockdown</span>
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Fullscreen focus mode to prevent tab switching
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={lockdownEnabled}
                    aria-label="Toggle Proctor Lockdown"
                    onClick={() =>
                      updatePreferences({
                        practiceLockdownEnabled: !lockdownEnabled,
                      })
                    }
                    className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
                      lockdownEnabled ? 'bg-[#14532D]' : 'bg-stone-300'
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                        lockdownEnabled ? 'translate-x-6' : 'translate-x-1'
                      }`}
                    />
                  </button>
                </div>
              </div>
            </section>

            {/* Right Column (35%): Sticky Session Preview */}
            <aside className="relative overflow-hidden lg:col-span-4 rounded-2xl border border-[#D6DFD4] bg-white/95 backdrop-blur-[2px] p-6 space-y-5 lg:sticky lg:top-20 font-sans shadow-[0_10px_28px_-14px_rgba(153,27,27,0.14)]">
              <div className="h-1 bg-gradient-to-r from-[#991B1B] via-[#D97706] to-[#14532D] -mx-6 -mt-6 mb-4" aria-hidden="true" />
              <div className="border-b border-stone-100 pb-3 flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-base font-bold text-[#0F172A]">Session Preview</h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Review your custom drill setup
                  </p>
                </div>
                <div className="relative shrink-0 flex items-center gap-1">
                  <ChristmasSprigAccent className="w-11 h-6" />
                  <div className="relative">
                    <img
                      src="/assets/pencily/owl-eureka.png"
                      alt=""
                      aria-hidden="true"
                      referrerPolicy="no-referrer"
                      className="w-8 h-8 object-contain"
                    />
                    <OwlSantaHat className="w-5 h-4 absolute -top-2 -right-1 rotate-12" />
                  </div>
                </div>
              </div>

              <dl className="space-y-3 text-sm tabular-nums">
                <div className="flex items-center justify-between">
                  <dt className="text-slate-500">Mode</dt>
                  <dd className="font-semibold text-[#0F172A]">
                    {mode === 'grind' ? 'Grinding Drill' : 'Timed Module'}
                  </dd>
                </div>
                <div className="flex items-center justify-between">
                  <dt className="text-slate-500">Section</dt>
                  <dd className="font-semibold text-[#0F172A]">
                    {section === 'Reading and Writing' ? 'Reading & Writing' : section}
                  </dd>
                </div>
                <div className="flex items-center justify-between">
                  <dt className="text-slate-500">Questions</dt>
                  <dd className="font-semibold text-[#0F172A]">
                    {effectiveCount} of {matchingQuestionsCount.toLocaleString()}
                  </dd>
                </div>
                <div className="flex items-center justify-between">
                  <dt className="text-slate-500">Estimated Time</dt>
                  <dd className="font-semibold text-[#0F172A] flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-slate-400" />
                    <span>~{estimatedDrillMinutes} min</span>
                  </dd>
                </div>
              </dl>

              {matchingQuestionsCount === 0 && (
                <p className="text-xs text-rose-600 bg-rose-50 border border-rose-200 rounded-xl p-3">
                  No questions match this filter. Try widening your domain or difficulty.
                </p>
              )}

              <button
                type="button"
                disabled={matchingQuestionsCount === 0}
                onClick={handleLaunchCustom}
                className="w-full py-3 px-4 rounded-xl bg-[#14532D] hover:bg-[#166534] disabled:bg-stone-300 text-white text-sm font-semibold transition-colors flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>Start Practice Session</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </aside>
          </div>
        )}

        {/* TAB 2: FULL PRACTICE TEST */}
        {practiceTab === 'full' && (
          <section className="relative overflow-hidden rounded-2xl border border-[#D6DFD4] bg-white/95 backdrop-blur-[2px] p-6 space-y-6 shadow-[0_10px_28px_-14px_rgba(20,83,45,0.14)]">
            <div className="h-1 bg-gradient-to-r from-[#14532D] via-[#991B1B] to-[#D97706] -mx-6 -mt-6 mb-4" aria-hidden="true" />
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-stone-100 pb-4">
              <div className="flex items-start gap-2.5">
                <div>
                  <h2 className="text-xl sm:text-2xl font-bold sat-christmas-text">
                    Digital SAT Practice Test
                  </h2>
                  <p className="font-sans text-sm text-slate-500 mt-1">
                    Full Bluebook-style exam experience with adaptive module difficulty.
                  </p>
                </div>
                <ChristmasSprigAccent className="w-12 h-6 mt-1 hidden sm:block shrink-0" />
              </div>
              <div className="font-sans text-xs font-medium text-slate-600 bg-stone-100 px-3 py-1.5 rounded-lg tabular-nums self-start sm:self-auto">
                {satPlan.totalQuestions} questions · {satPlan.totalTestingMinutes} min
              </div>
            </div>

            {!scoreReport.hasData && (
              <div className="font-sans rounded-xl bg-[#FEF2F2]/75 border border-[#FCA5A5] px-4 py-3 text-xs sm:text-sm text-[#7F1D1D] flex flex-wrap items-center justify-between gap-2">
                <span>
                  New to Digital SAT here? We recommend starting with the <strong>Half (50Q)</strong> test to get your baseline score.
                </span>
                {satScalePercent !== 50 && (
                  <button
                    type="button"
                    onClick={() => setSatScalePercent(50)}
                    className="px-3 py-1 rounded-lg bg-[#991B1B] hover:bg-[#7F1D1D] text-white text-xs font-semibold cursor-pointer"
                  >
                    Select Half (50Q)
                  </button>
                )}
              </div>
            )}

            {/* 4-Option Horizontal Selector */}
            <div className="font-sans space-y-2.5">
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
                Choose Test Length
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 tabular-nums">
                {FULL_TEST_OPTIONS.map((opt) => {
                  const active = satScalePercent === opt.scale;
                  return (
                    <button
                      key={opt.scale}
                      type="button"
                      onClick={() => setSatScalePercent(opt.scale)}
                      className={`p-3.5 rounded-xl border text-left transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#ECFDF5]/80 border-[#86EFAC] text-[#14532D]'
                          : 'bg-white border-stone-200 text-slate-700 hover:border-stone-300'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-bold">{opt.label}</span>
                        <span
                          className={`text-xs font-semibold px-2 py-0.5 rounded-md ${
                            active
                              ? 'bg-[#DCFCE7] text-[#14532D]'
                              : 'bg-stone-100 text-slate-600'
                          }`}
                        >
                          {opt.badge}
                        </span>
                      </div>
                      <div className="text-xs text-slate-500 mt-1">{opt.desc}</div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Clean Horizontal 5-Step Timeline Strip */}
            <div className="font-sans space-y-2.5">
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
                Exam Schedule
              </label>
              <div className="rounded-xl border border-stone-200 bg-[#FAF9F6] grid grid-cols-2 sm:grid-cols-5 divide-y sm:divide-y-0 sm:divide-x divide-stone-200 text-xs tabular-nums">
                <div className="p-3.5 space-y-1">
                  <div className="text-slate-500 font-medium">1. RW Module 1</div>
                  <div className="text-sm font-bold text-[#0F172A]">
                    {satPlan.rwModule1Count} Q · {satPlan.rwModuleMinutes}m
                  </div>
                </div>
                <div className="p-3.5 space-y-1">
                  <div className="text-slate-500 font-medium">2. RW Module 2</div>
                  <div className="text-sm font-bold text-[#0F172A]">
                    {satPlan.rwModule2Count} Q · {satPlan.rwModuleMinutes}m
                  </div>
                </div>
                <div className="p-3.5 space-y-1 col-span-2 sm:col-span-1 bg-white/60">
                  <div className="text-slate-500 font-medium">Break</div>
                  <div className="text-sm font-bold text-slate-700">
                    {satPlan.breakMinutes}m Break
                  </div>
                </div>
                <div className="p-3.5 space-y-1">
                  <div className="text-slate-500 font-medium">3. Math Module 1</div>
                  <div className="text-sm font-bold text-[#0F172A]">
                    {satPlan.mathModule1Count} Q · {satPlan.mathModuleMinutes}m
                  </div>
                </div>
                <div className="p-3.5 space-y-1">
                  <div className="text-slate-500 font-medium">4. Math Module 2</div>
                  <div className="text-sm font-bold text-[#0F172A]">
                    {satPlan.mathModule2Count} Q · {satPlan.mathModuleMinutes}m
                  </div>
                </div>
              </div>
            </div>

            {/* Footer Controls */}
            <div className="font-sans pt-4 border-t border-stone-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  role="switch"
                  aria-checked={satLockdownEnabled}
                  aria-label="Toggle Proctor Lockdown"
                  onClick={() =>
                    updatePreferences({
                      satLockdownEnabled: !satLockdownEnabled,
                    })
                  }
                  className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
                    satLockdownEnabled ? 'bg-[#14532D]' : 'bg-stone-300'
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                      satLockdownEnabled ? 'translate-x-6' : 'translate-x-1'
                    }`}
                  />
                </button>
                <span className="text-sm font-medium text-slate-700">
                  Proctor Lockdown ({satLockdownEnabled ? 'On' : 'Off'})
                </span>
              </div>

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
                className="px-6 py-3 rounded-xl bg-[#14532D] hover:bg-[#166534] text-white text-sm font-semibold transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>Enter SAT Check-In</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </section>
        )}
      </div>
    </main>
  );
};
