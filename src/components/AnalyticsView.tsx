import React, { useMemo, useState } from 'react';
import { ArrowRight, CloudCheck, LogIn, RotateCcw, Target } from 'lucide-react';
import type { SatUser } from '../types/sat';
import { GrindingSession, PracticeConfig } from '../types/sat';
import {
  buildScoreTimeline,
  RollingScoreReport,
  TARGET_PACE_SECONDS,
} from '../utils/scoring';
import { ChristmasSprigAccent, OwlSantaHat } from './SatChristmasDecor';

interface AnalyticsViewProps {
  scoreReport: RollingScoreReport;
  sessions: GrindingSession[];
  targetScore: number;
  user?: SatUser | null;
  accountSyncNote?: string;
  onSignIn?: () => void;
  onUpdateTargetScore: (score: number) => void;
  onStartPractice: (config: PracticeConfig) => void;
  onResetAnalytics: () => void;
}

export const AnalyticsView: React.FC<AnalyticsViewProps> = ({
  scoreReport,
  sessions,
  targetScore,
  user = null,
  accountSyncNote = '',
  onSignIn,
  onUpdateTargetScore,
  onStartPractice,
  onResetAnalytics,
}) => {
  const [chartMode, setChartMode] = useState<'total' | 'sections'>('total');
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const timeline = useMemo(() => buildScoreTimeline(sessions), [sessions]);

  const rwDomains = scoreReport.domainStats.filter((d) => d.section === 'Reading and Writing');
  const mathDomains = scoreReport.domainStats.filter((d) => d.section === 'Math');

  // SVG Chart geometry
  const chartW = 760;
  const chartH = 260;
  const padL = 52;
  const padR = 24;
  const padT = 22;
  const padB = 34;
  const plotW = chartW - padL - padR;
  const plotH = chartH - padT - padB;

  const minY = chartMode === 'total' ? 400 : 200;
  const maxY = chartMode === 'total' ? 1600 : 800;
  const yTicks = chartMode === 'total' ? [400, 700, 1000, 1300, 1600] : [200, 350, 500, 650, 800];

  const getX = (idx: number) => {
    if (timeline.length <= 1) return padL + plotW / 2;
    return padL + (idx / (timeline.length - 1)) * plotW;
  };

  const getY = (val: number) => {
    const clamped = Math.max(minY, Math.min(maxY, val));
    return padT + plotH - ((clamped - minY) / (maxY - minY)) * plotH;
  };

  const makePath = (getter: (pt: (typeof timeline)[number]) => number) => {
    if (timeline.length === 0) return '';
    return timeline
      .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${getX(i).toFixed(1)} ${getY(getter(pt)).toFixed(1)}`)
      .join(' ');
  };

  const hoveredPoint = hoveredIdx !== null ? timeline[hoveredIdx] : timeline[timeline.length - 1];

  return (
    <main className="max-w-[1280px] mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-8 sm:space-y-10">
      {/* Header & Target Score Control */}
      <div className="space-y-3 border-b border-[#E2D5BF] pb-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <span className="relative inline-flex shrink-0">
              <img
                src="/assets/pencily/badge-torn-circle.png"
                alt="The Pencily Analytics Emblem"
                referrerPolicy="no-referrer"
                className="w-11 h-11 sm:w-12 sm:h-12 object-contain shrink-0"
              />
              <OwlSantaHat className="w-6 h-5 absolute -top-2 -right-1.5 rotate-12" />
            </span>
            <div className="min-w-0 flex items-center gap-3">
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight sat-christmas-text">
                Score Trajectory &amp; Mastery
              </h1>
              <ChristmasSprigAccent className="w-12 h-6 hidden sm:block shrink-0" />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <div className="flex items-center gap-2">
              <label htmlFor="target-score-select" className="text-xs font-semibold text-[#5C5349] whitespace-nowrap">
                Target Score
              </label>
              <select
                id="target-score-select"
                value={targetScore}
                onChange={(e) => onUpdateTargetScore(Number(e.target.value))}
                className="px-2.5 py-1.5 text-sm font-mono font-semibold bg-[#FFFDF9] border border-[#D8CBB6] rounded-lg focus:outline-none focus:border-[#142B44]"
              >
                {[1200, 1300, 1350, 1400, 1450, 1500, 1550, 1600].map((v) => (
                  <option key={v} value={v}>
                    {v}
                  </option>
                ))}
              </select>
            </div>

            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#5C5349] hover:text-[#B91C1C] bg-[#FFFDF9] border border-[#E2D5BF] rounded-lg transition-colors whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset History
              </button>
            ) : (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    onResetAnalytics();
                    setConfirmReset(false);
                  }}
                  className="px-3 py-1.5 text-xs font-semibold text-white bg-[#B91C1C] rounded-lg whitespace-nowrap"
                >
                  Confirm Reset
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="px-2.5 py-1.5 text-xs font-medium text-[#5C5349] bg-[#FFFDF9] border border-[#E2D5BF] rounded-lg whitespace-nowrap"
                >
                  Cancel
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Account Sync Banner */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          {user ? (
            <span className="inline-flex items-center gap-1.5 text-[#15803D] font-medium">
              <CloudCheck className="w-3.5 h-3.5 shrink-0" />
              {accountSyncNote || `Scores synced to ${user.displayName || user.email}.`}
            </span>
          ) : (
            <>
              <span className="text-[#5C5349]">
                Guest mode: progress is saved in this browser only. Sign in to sync your SAT scores to your account.
              </span>
              {onSignIn && (
                <button
                  type="button"
                  onClick={onSignIn}
                  className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-bold text-[#142B44] bg-[#FEF6DC] border border-[#E6C775] hover:border-[#142B44] rounded-md transition-colors whitespace-nowrap"
                >
                  <LogIn className="w-3 h-3" />
                  Sign In with Google
                </button>
              )}
            </>
          )}
        </div>
      </div>

      {/* Top 4-Column KPI Strip */}
      <section aria-label="Key Performance Metrics" className="grid grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="pencily-card rounded-2xl p-5 flex items-start justify-between gap-2">
          <div>
            <div className="text-xs font-semibold text-[#5C5349]">Estimated Total SAT</div>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-3xl font-bold font-mono tabular-nums text-[#142B44]">
                {scoreReport.hasData ? scoreReport.totalScore : '—'}
              </span>
              {scoreReport.hasData && (
                <span className="text-xs font-mono text-[#5C5349] tabular-nums">
                  ±{scoreReport.confidenceBand}
                </span>
              )}
            </div>
            <div className="mt-1 text-xs text-[#5C5349] tabular-nums">
              {!scoreReport.hasData
                ? `Complete 1 drill to track toward ${targetScore}`
                : targetScore > scoreReport.totalScore
                  ? `${targetScore - scoreReport.totalScore} pts below ${targetScore} goal`
                  : `Goal ${targetScore} achieved`}
            </div>
          </div>
          {scoreReport.hasData && scoreReport.totalScore >= targetScore && (
            <img
              src="/assets/pencily/award-ribbon.png"
              alt="Target achieved"
              referrerPolicy="no-referrer"
              className="w-8 h-auto shrink-0"
            />
          )}
        </div>

        <div className="pencily-card rounded-2xl p-5">
          <div className="text-xs font-semibold text-[#5C5349]">Reading &amp; Writing</div>
          <div className="mt-2 text-3xl font-bold font-mono tabular-nums text-[#142B44]">
            {scoreReport.hasRWData ? scoreReport.rwScore : '—'}
          </div>
          <div className="mt-1 text-xs text-[#5C5349] tabular-nums">
            {scoreReport.hasRWData
              ? `${scoreReport.rwAttempts} Qs · Avg ${scoreReport.rwAvgPaceSeconds || '—'}s (Target ${TARGET_PACE_SECONDS['Reading and Writing']}s)`
              : `No RW attempts yet (Target ${TARGET_PACE_SECONDS['Reading and Writing']}s)`}
          </div>
        </div>

        <div className="pencily-card rounded-2xl p-5">
          <div className="text-xs font-semibold text-[#5C5349]">Math</div>
          <div className="mt-2 text-3xl font-bold font-mono tabular-nums text-[#142B44]">
            {scoreReport.hasMathData ? scoreReport.mathScore : '—'}
          </div>
          <div className="mt-1 text-xs text-[#5C5349] tabular-nums">
            {scoreReport.hasMathData
              ? `${scoreReport.mathAttempts} Qs · Avg ${scoreReport.mathAvgPaceSeconds || '—'}s (Target ${TARGET_PACE_SECONDS.Math}s)`
              : `No Math attempts yet (Target ${TARGET_PACE_SECONDS.Math}s)`}
          </div>
        </div>

        <div className="pencily-card rounded-2xl p-5">
          <div className="text-xs font-semibold text-[#5C5349]">Rolling Accuracy</div>
          <div className="mt-2 text-3xl font-bold font-mono tabular-nums text-[#142B44]">
            {scoreReport.hasData ? `${scoreReport.overallAccuracy}%` : '—'}
          </div>
          <div className="mt-1 text-xs text-[#5C5349] tabular-nums">
            {scoreReport.totalAttempts} total questions across {sessions.length} drills
          </div>
        </div>
      </section>

      {/* Score Trajectory Chart + Weakest Skill Focus Card */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        <div className="lg:col-span-8 pencily-card pencily-paper-grid rounded-2xl p-6 flex flex-col justify-between gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-[#142B44]">Score Progression Over Time</h2>
              <p className="text-xs text-[#5C5349]">
                Each point reflects your updated rolling estimate right after a practice drill.
              </p>
            </div>
            <div className="inline-flex p-1 bg-[#F4EDE0] border border-[#E5DAC7] rounded-lg">
              <button
                type="button"
                onClick={() => setChartMode('total')}
                className={`px-3 py-1 text-xs font-semibold rounded transition-colors ${
                  chartMode === 'total'
                    ? 'bg-[#FFFDF9] text-[#142B44] shadow-xs'
                    : 'text-[#5C5349] hover:text-[#142B44]'
                }`}
              >
                Total (400–1600)
              </button>
              <button
                type="button"
                onClick={() => setChartMode('sections')}
                className={`px-3 py-1 text-xs font-semibold rounded transition-colors ${
                  chartMode === 'sections'
                    ? 'bg-[#FFFDF9] text-[#142B44] shadow-xs'
                    : 'text-[#5C5349] hover:text-[#142B44]'
                }`}
              >
                RW vs Math (200–800)
              </button>
            </div>
          </div>

          {timeline.length === 0 ? (
            <div className="h-[240px] flex flex-col items-center justify-center gap-3 text-sm text-[#5C5349] bg-[#FAF6EE]/80 border border-dashed border-[#D8CBB6] rounded-xl px-4 text-center">
              <img
                src="/assets/pencily/owl-reading.png"
                alt="Study owl"
                referrerPolicy="no-referrer"
                className="w-14 h-auto"
              />
              <span>Complete your first drill to start plotting your rolling SAT score curve.</span>
            </div>
          ) : (
            <div className="space-y-3">
              <svg
                viewBox={`0 0 ${chartW} ${chartH}`}
                className="w-full h-auto overflow-visible"
                role="img"
                aria-label="Rolling SAT Score over grinding sessions chart"
              >
                {/* Horizontal gridlines */}
                {yTicks.map((tick) => {
                  const y = getY(tick);
                  return (
                    <g key={tick}>
                      <line
                        x1={padL}
                        y1={y}
                        x2={chartW - padR}
                        y2={y}
                        stroke="#E8ECF4"
                        strokeWidth="1"
                      />
                      <text
                        x={padL - 10}
                        y={y + 4}
                        textAnchor="end"
                        fontSize="11"
                        fill="#64748B"
                        className="font-mono"
                      >
                        {tick}
                      </text>
                    </g>
                  );
                })}

                {/* Target Score Reference Line (Total Mode) */}
                {chartMode === 'total' && (
                  <g>
                    <line
                      x1={padL}
                      y1={getY(targetScore)}
                      x2={chartW - padR}
                      y2={getY(targetScore)}
                      stroke="#15803D"
                      strokeWidth="1.25"
                      strokeDasharray="5,4"
                    />
                    <text
                      x={chartW - padR}
                      y={getY(targetScore) - 6}
                      textAnchor="end"
                      fontSize="10"
                      fill="#15803D"
                      className="font-mono font-semibold"
                    >
                      Target {targetScore}
                    </text>
                  </g>
                )}

                {/* Curves */}
                {chartMode === 'total' ? (
                  <>
                    <path
                      d={makePath((pt) => pt.totalScore)}
                      fill="none"
                      stroke="#142B44"
                      strokeWidth="2.5"
                      strokeLinejoin="round"
                    />
                    {timeline.map((pt, i) => (
                      <g
                        key={pt.id}
                        onMouseEnter={() => setHoveredIdx(i)}
                        onMouseLeave={() => setHoveredIdx(null)}
                        className="cursor-pointer"
                      >
                        <circle
                          cx={getX(i)}
                          cy={getY(pt.totalScore)}
                          r={hoveredIdx === i ? 6 : 4.5}
                          fill="#FFFFFF"
                          stroke="#142B44"
                          strokeWidth="2.5"
                        />
                        <text
                          x={getX(i)}
                          y={chartH - 10}
                          textAnchor="middle"
                          fontSize="11"
                          fill="#64748B"
                          className="font-mono"
                        >
                          {pt.label}
                        </text>
                      </g>
                    ))}
                  </>
                ) : (
                  <>
                    <path
                      d={makePath((pt) => pt.rwScore)}
                      fill="none"
                      stroke="#142B44"
                      strokeWidth="2.25"
                    />
                    <path
                      d={makePath((pt) => pt.mathScore)}
                      fill="none"
                      stroke="#0F766E"
                      strokeWidth="2.25"
                    />
                    {timeline.map((pt, i) => (
                      <g
                        key={pt.id}
                        onMouseEnter={() => setHoveredIdx(i)}
                        onMouseLeave={() => setHoveredIdx(null)}
                        className="cursor-pointer"
                      >
                        <circle
                          cx={getX(i)}
                          cy={getY(pt.rwScore)}
                          r="4"
                          fill="#FFFFFF"
                          stroke="#142B44"
                          strokeWidth="2"
                        />
                        <circle
                          cx={getX(i)}
                          cy={getY(pt.mathScore)}
                          r="4"
                          fill="#FFFFFF"
                          stroke="#0F766E"
                          strokeWidth="2"
                        />
                        <text
                          x={getX(i)}
                          y={chartH - 10}
                          textAnchor="middle"
                          fontSize="11"
                          fill="#64748B"
                          className="font-mono"
                        >
                          {pt.label}
                        </text>
                      </g>
                    ))}
                  </>
                )}
              </svg>

              {/* Active Checkpoint Readout */}
              {hoveredPoint && (
                <div className="pt-2 border-t border-[#E5E9F2] flex flex-wrap items-center justify-between gap-3 text-xs text-[#5C5349]">
                  <div className="font-mono tabular-nums">
                    <strong className="text-[#142B44]">{hoveredPoint.label}</strong> · Total{' '}
                    <strong className="text-[#142B44]">{hoveredPoint.totalScore}</strong> · RW{' '}
                    <strong className="text-[#142B44]">{hoveredPoint.rwScore}</strong> · Math{' '}
                    <strong className="text-[#0F766E]">{hoveredPoint.mathScore}</strong>
                  </div>
                  <div className="font-mono tabular-nums">
                    Drill accuracy {hoveredPoint.accuracy}% ({hoveredPoint.questionsInSession} Qs)
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right: Weakest Skill Spotlight & Difficulty Breakdown (4 cols) */}
        <div className="lg:col-span-4 flex flex-col justify-between gap-6">
          <div className="pencily-kraft-card rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Target className="w-4 h-4 text-[#D97836]" />
                <h2 className="text-base font-bold text-[#142B44]">Highest-Leverage Focus</h2>
              </div>
              <img
                src="/assets/pencily/owl-eureka.png"
                alt="Study owl idea"
                referrerPolicy="no-referrer"
                className="w-11 h-auto shrink-0"
              />
            </div>
            {scoreReport.weakestDomain ? (
              <>
                <div>
                  <div className="text-lg font-bold text-[#142B44]">
                    {scoreReport.weakestDomain.domain}
                  </div>
                  <div className="text-xs text-[#5C5349] mt-0.5 tabular-nums">
                    {scoreReport.weakestDomain.section} · {scoreReport.weakestDomain.accuracy}% accuracy across{' '}
                    {scoreReport.weakestDomain.attempts} Qs · Avg {scoreReport.weakestDomain.avgSeconds}s
                  </div>
                </div>
                <p className="text-xs leading-relaxed text-[#5C5349]">
                  Improving your accuracy in this domain gives the fastest immediate lift to your rolling section score.
                </p>
                <button
                  type="button"
                  onClick={() =>
                    onStartPractice({
                      title: `Targeted Drill: ${scoreReport.weakestDomain!.domain}`,
                      mode: 'grind',
                      section: scoreReport.weakestDomain!.section,
                      domain: scoreReport.weakestDomain!.domain,
                      difficulty: 'All',
                      questionCount: 5,
                      timerMinutes: 8,
                    })
                  }
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#D97836] hover:bg-[#C26323] rounded-xl transition-colors shadow-[0_2px_0_0_rgba(20,43,68,0.2)]"
                >
                  Drill Weakest Domain
                  <ArrowRight className="w-4 h-4" />
                </button>
              </>
            ) : (
              <p className="text-sm text-[#5C5349]">
                Complete a drill to identify your highest-leverage SAT domain.
              </p>
            )}
          </div>

          <div className="pencily-card rounded-2xl p-6 space-y-3">
            <h2 className="text-base font-bold text-[#142B44]">Difficulty Calibration</h2>
            <div className="divide-y divide-[#EDE4D3]">
              {scoreReport.difficultyStats.map((d) => (
                <div key={d.difficulty} className="py-2.5 flex items-center justify-between text-sm">
                  <div>
                    <span className="font-semibold text-[#142B44]">{d.difficulty}</span>
                    <span className="ml-2 text-xs text-[#5C5349] tabular-nums">
                      {d.attempts} Qs
                    </span>
                  </div>
                  <div className="font-mono text-xs tabular-nums text-[#142B44]">
                    {d.attempts > 0 ? `${d.accuracy}% · ${d.avgSeconds}s` : '—'}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Official 8-Domain Mastery Matrix */}
      <section aria-label="Domain Mastery Breakdown" className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {[
          { title: 'Reading and Writing Domains', list: rwDomains },
          { title: 'Math Domains', list: mathDomains },
        ].map((group) => (
          <div key={group.title} className="pencily-card rounded-2xl p-6 space-y-5">
            <h2 className="text-base font-bold text-[#142B44]">{group.title}</h2>
            <div className="space-y-4">
              {group.list.map((d) => {
                const statusColor =
                  d.status === 'Strong'
                    ? 'text-[#15803D]'
                    : d.status === 'Developing'
                      ? 'text-[#B45309]'
                      : d.status === 'Needs Focus'
                        ? 'text-[#B91C1C]'
                        : 'text-[#64748B]';
                const barColor =
                  d.status === 'Strong'
                    ? 'bg-[#15803D]'
                    : d.status === 'Developing'
                      ? 'bg-[#D97706]'
                      : d.status === 'Needs Focus'
                        ? 'bg-[#B91C1C]'
                        : 'bg-[#CBD5E1]';
                return (
                  <div key={d.domain} className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-sm">
                      <span className="font-medium text-[#142B44]">{d.domain}</span>
                      <div className="flex items-center gap-3 shrink-0">
                        <span className={`text-xs font-semibold ${statusColor}`}>
                          {d.status}
                        </span>
                        <span className="font-mono text-xs tabular-nums text-[#5C5349]">
                          {d.attempts > 0 ? `${d.accuracy}% (${d.correct}/${d.attempts})` : '0 Qs'}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            onStartPractice({
                              title: `${d.domain} Drill`,
                              mode: 'grind',
                              section: d.section,
                              domain: d.domain,
                              difficulty: 'All',
                              questionCount: 5,
                              timerMinutes: 8,
                            })
                          }
                          className="text-xs font-semibold text-[#142B44] hover:underline"
                        >
                          Drill
                        </button>
                      </div>
                    </div>
                    <div className="h-2 w-full bg-[#EEF2F7] rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${barColor}`}
                        style={{ width: `${d.attempts > 0 ? Math.max(6, d.accuracy) : 0}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </section>
    </main>
  );
};
