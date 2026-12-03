import React, { useState } from 'react';
import {
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  Clock,
  EyeOff,
  Keyboard,
  MousePointerClick,
  ShieldAlert,
  ShieldCheck,
  ShieldX,
} from 'lucide-react';
import type { ProctorAuditSummary, ProctorEvent } from '../types/sat';

interface OwlProctorAuditCardProps {
  audit: ProctorAuditSummary;
  events?: ProctorEvent[];
}

export const OwlProctorAuditCard: React.FC<OwlProctorAuditCardProps> = ({
  audit,
  events = [],
}) => {
  const [showLog, setShowLog] = useState(false);

  const score = Math.max(0, Math.min(100, audit.integrityScore));
  const isClean = audit.strikes === 0 && score >= 85;
  const isWarning = !isClean && audit.strikes < audit.maxStrikes;
  const isFlagged = audit.strikes >= audit.maxStrikes || score < 50;

  const statusTitle = isClean
    ? 'Clean Proctored Run'
    : isFlagged
      ? 'Flagged Session · Limit Reached'
      : 'Minor Focus Warnings';

  const statusTextColor = isClean
    ? 'text-[#15803D]'
    : isFlagged
      ? 'text-[#B91C1C]'
      : 'text-[#B45309]';

  const gaugeStroke = isClean ? '#15803D' : isFlagged ? '#B91C1C' : '#D97836';

  const radius = 32;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (score / 100) * circumference;

  const metrics = [
    {
      label: 'Tab Switches',
      value: String(audit.tabSwitches),
      flagged: audit.tabSwitches > 0,
      icon: EyeOff,
    },
    {
      label: 'Focus Losses',
      value: String(audit.focusLosses),
      flagged: audit.focusLosses > 0,
      icon: AlertTriangle,
    },
    {
      label: 'Perimeter Alerts',
      value: String(audit.perimeterAlerts),
      flagged: audit.perimeterAlerts > 0,
      icon: ShieldAlert,
    },
    {
      label: 'Blocked Keys',
      value: String(audit.blockedShortcuts),
      flagged: audit.blockedShortcuts > 0,
      icon: Keyboard,
    },
    {
      label: 'Timer Penalty',
      value: audit.timePenaltySeconds > 0 ? `-${audit.timePenaltySeconds}s` : '0s',
      flagged: audit.timePenaltySeconds > 0,
      icon: Clock,
    },
  ];

  const strikeSlots = Array.from({ length: Math.max(1, audit.maxStrikes) }, (_, i) => i < audit.strikes);

  return (
    <section
      aria-label="Owl Proctor Integrity Audit"
      className="relative pt-7"
    >
      {/* Peeking Owl Proctor Mascot perched cleanly on the top-left edge */}
      <img
        src="/assets/pencily/owl-peeking.png"
        alt="The Pencily Owl Proctor peeking over audit report"
        referrerPolicy="no-referrer"
        className="pointer-events-none select-none absolute top-0 left-7 w-20 h-auto z-10 drop-shadow-[0_2px_3px_rgba(20,43,68,0.16)]"
      />

      <div className="pencily-card rounded-2xl overflow-hidden">
        {/* Top Header + Circular Integrity Gauge + Visual Strike Slots */}
        <div className="px-6 pt-6 pb-5 bg-gradient-to-r from-[#FFFDF9] via-[#FFFDF9] to-[#F7EFE0]/70 border-b border-[#E5DAC7] flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            {/* Circular SVG Integrity Gauge */}
            <div className="relative w-20 h-20 shrink-0 flex items-center justify-center">
              <svg
                width="80"
                height="80"
                viewBox="0 0 80 80"
                className="-rotate-90"
                aria-hidden="true"
              >
                <circle
                  cx="40"
                  cy="40"
                  r={radius}
                  fill="none"
                  stroke="#EFE6D5"
                  strokeWidth="7"
                />
                <circle
                  cx="40"
                  cy="40"
                  r={radius}
                  fill="none"
                  stroke={gaugeStroke}
                  strokeWidth="7"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={dashOffset}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className={`text-lg font-bold font-mono tabular-nums leading-none ${statusTextColor}`}>
                  {score}%
                </span>
                <span className="text-[10px] font-medium text-[#5C5349] mt-0.5">
                  Integrity
                </span>
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex items-center gap-2">
                {isClean ? (
                  <ShieldCheck className="w-4 h-4 text-[#15803D] shrink-0" />
                ) : isFlagged ? (
                  <ShieldX className="w-4 h-4 text-[#B91C1C] shrink-0" />
                ) : (
                  <ShieldAlert className="w-4 h-4 text-[#B45309] shrink-0" />
                )}
                <h2 className="text-lg font-bold tracking-tight text-[#142B44]">
                  Owl Proctor Integrity Audit
                </h2>
              </div>

              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs">
                <span className={`font-semibold ${statusTextColor}`}>{statusTitle}</span>
                <span className="text-[#C7BDB1]" aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1 text-[#5C5349]">
                  <MousePointerClick className="w-3.5 h-3.5 text-[#142B44]" />
                  {audit.cursorCageUsed ? 'Cursor Cage Engaged' : 'Standard Cursor'}
                </span>
              </div>
            </div>
          </div>

          {/* Right: Visual Strike Meter + Clean Run Award Ribbon */}
          <div className="flex items-center gap-4 shrink-0">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-3 text-xs">
                <span className="font-semibold text-[#5C5349]">Strikes Recorded</span>
                <span className={`font-mono font-bold tabular-nums ${statusTextColor}`}>
                  {audit.strikes}/{audit.maxStrikes}
                </span>
              </div>
              <div className="flex items-center gap-1.5" role="img" aria-label={`${audit.strikes} of ${audit.maxStrikes} strikes used`}>
                {strikeSlots.map((triggered, idx) => (
                  <div
                    key={idx}
                    className={`h-2.5 w-11 rounded-xs border transition-colors ${
                      triggered
                        ? 'bg-[#B91C1C] border-[#991B1B]'
                        : 'bg-[#F0FDF4] border-[#BBF7D0]'
                    }`}
                  />
                ))}
              </div>
            </div>

            {isClean && (
              <img
                src="/assets/pencily/award-ribbon.png"
                alt="Clean Proctored Run Award"
                referrerPolicy="no-referrer"
                className="w-10 h-auto shrink-0 drop-shadow-xs"
              />
            )}
          </div>
        </div>

        {/* 5-Column Clean Hairline Telemetry Breakdown */}
        <div className="grid grid-cols-2 sm:grid-cols-5 divide-y sm:divide-y-0 sm:divide-x divide-[#EDE4D3] bg-[#FFFDF9]">
          {metrics.map((m) => {
            const Icon = m.icon;
            return (
              <div key={m.label} className="px-4 py-4 flex flex-col justify-between gap-1.5">
                <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#5C5349]">
                  <Icon
                    className={`w-3.5 h-3.5 shrink-0 ${
                      m.flagged ? 'text-[#B91C1C]' : 'text-[#8C7D6B]'
                    }`}
                  />
                  <span className="truncate">{m.label}</span>
                </div>
                <div
                  className={`text-xl font-bold font-mono tabular-nums ${
                    m.flagged ? 'text-[#B91C1C]' : 'text-[#142B44]'
                  }`}
                >
                  {m.value}
                </div>
              </div>
            );
          })}
        </div>

        {/* Optional Expandable Incident Timeline */}
        {events.length > 0 && (
          <div className="border-t border-[#E5DAC7] bg-[#FAF6EE]/70">
            <button
              type="button"
              onClick={() => setShowLog((v) => !v)}
              aria-expanded={showLog}
              className="w-full px-6 py-2.5 flex items-center justify-between text-xs font-semibold text-[#142B44] hover:bg-[#F3EAD8]/70 transition-colors"
            >
              <span>
                Proctor Incident Timeline ({events.length}{' '}
                {events.length === 1 ? 'event' : 'events'})
              </span>
              {showLog ? (
                <ChevronUp className="w-4 h-4 text-[#5C5349]" />
              ) : (
                <ChevronDown className="w-4 h-4 text-[#5C5349]" />
              )}
            </button>

            {showLog && (
              <div className="px-6 pb-4 max-h-56 overflow-y-auto divide-y divide-[#E5DAC7]/80">
                {events.map((ev) => {
                  const timeStr = new Date(ev.timestamp).toLocaleTimeString('en-US', {
                    hour: '2-digit',
                    minute: '2-digit',
                    second: '2-digit',
                  });
                  return (
                    <div
                      key={ev.id}
                      className="py-2.5 flex flex-wrap items-baseline justify-between gap-2 text-xs"
                    >
                      <div className="space-y-0.5 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-[11px] text-[#7A6F62] tabular-nums">
                            {timeStr}
                          </span>
                          <span
                            className={`font-semibold ${
                              ev.issuedStrike ? 'text-[#B91C1C]' : 'text-[#142B44]'
                            }`}
                          >
                            {ev.label}
                          </span>
                        </div>
                        <p className="text-[#5C5349]">{ev.detail}</p>
                      </div>
                      <span className="font-mono text-[11px] font-semibold tabular-nums text-[#B91C1C] shrink-0">
                        {ev.issuedStrike ? `Strike · -${ev.timePenaltySeconds}s` : 'Warning'}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
};
