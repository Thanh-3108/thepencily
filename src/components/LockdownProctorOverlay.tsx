import React, { useEffect, useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import {
  ProctorState,
  STRIKE_UNLOCK_PHRASE,
  validateUnlockPhrase,
} from '../utils/proctorEngine';

interface LockdownProctorOverlayProps {
  proctor: ProctorState;
  isFullscreen?: boolean;
  isCursorCaged: boolean;
  virtualCursorElRef?: React.RefObject<HTMLDivElement | null>;
  initialCursorPos?: { x: number; y: number };
  perimeterFlash: boolean;
  idleSeconds?: number;
  auditOpen?: boolean;
  onToggleAudit?: () => void;
  onToggleFullscreen?: () => void;
  onToggleCursorCage?: () => void;
  onDismissStrike: () => void;
  onForceSubmit: () => void;
}

export const LockdownProctorOverlay: React.FC<LockdownProctorOverlayProps> = ({
  proctor,
  isCursorCaged,
  virtualCursorElRef,
  initialCursorPos,
  perimeterFlash,
  onDismissStrike,
  onForceSubmit,
}) => {
  const modal = proctor.pendingPenaltyModal;
  const [cooldownLeft, setCooldownLeft] = useState<number>(0);
  const [pledgeInput, setPledgeInput] = useState<string>('');

  useEffect(() => {
    if (!modal) {
      setCooldownLeft(0);
      setPledgeInput('');
      return;
    }
    setPledgeInput('');
    if (modal.challengeMode === 'cooldown' && modal.cooldownSeconds > 0) {
      setCooldownLeft(modal.cooldownSeconds);
      const timer = window.setInterval(() => {
        setCooldownLeft((c) => {
          if (c <= 1) {
            window.clearInterval(timer);
            return 0;
          }
          return c - 1;
        });
      }, 1000);
      return () => window.clearInterval(timer);
    } else {
      setCooldownLeft(0);
    }
  }, [modal]);

  if (!proctor.enabled && !isCursorCaged) return null;

  const canUnlockModal =
    !modal
      ? false
      : modal.challengeMode === 'cooldown'
        ? cooldownLeft === 0
        : validateUnlockPhrase(pledgeInput);

  const startX = initialCursorPos?.x ?? 0;
  const startY = initialCursorPos?.y ?? 0;

  return (
    <>
      {/* Top-Edge Perimeter Alert Beam (fires when mouse approaches browser X / tabs) */}
      {perimeterFlash && (
        <div
          role="alert"
          className="fixed top-0 inset-x-0 z-50 bg-[#B91C1C] text-white px-4 py-2 text-xs font-bold flex items-center justify-center gap-2.5 shadow-lg pointer-events-none"
        >
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>
            PERIMETER ALERT: Step away from the top browser bar / Close button! Leaving the test window triggers a punishment strike.
          </span>
        </div>
      )}

      {/* Crimson Viewport Sentinel Border on Perimeter Breach */}
      {perimeterFlash && (
        <div
          aria-hidden="true"
          className="fixed inset-0 z-40 pointer-events-none border-4 border-[#DC2626]"
        />
      )}

      {/* Virtual Pencily Pointer (zero-rerender ref-driven, pixel-exact hotspot at 0,0, top-most z-index) */}
      {isCursorCaged && (
        <div
          ref={virtualCursorElRef}
          aria-hidden="true"
          data-mode="default"
          data-clicking="false"
          className="group fixed top-0 left-0 z-[9999] pointer-events-none select-none will-change-transform"
          style={{
            transform: `translate3d(${startX}px, ${startY}px, 0)`,
          }}
        >
          {/* Click / Hover Halo centered right on the exact (0, 0) hotspot */}
          <span className="absolute -left-3 -top-3 w-6 h-6 rounded-full border-2 border-[#142B44]/60 bg-[#F6C03E]/25 opacity-0 scale-75 transition-[opacity,transform] duration-75 group-data-[mode=pointer]:opacity-100 group-data-[mode=pointer]:scale-100 group-data-[clicking=true]:opacity-100 group-data-[clicking=true]:scale-110 group-data-[clicking=true]:bg-[#F6C03E]/45" />

          {/* Default & Pointer Arrow: tip sits at exact (0, 0) via -translate-x-[1px] -translate-y-[1px] */}
          <svg
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            className="block -translate-x-[1px] -translate-y-[1px] drop-shadow-[0_1px_2px_rgba(20,43,68,0.45)] transition-transform duration-75 group-data-[clicking=true]:scale-90 group-data-[mode=text]:hidden group-data-[mode=col-resize]:hidden"
          >
            <path
              d="M1 1L18.5 11L10.8 12.8L7.6 20.5L1 1Z"
              className="fill-[#F6C03E] group-data-[mode=pointer]:fill-[#FDE047]"
              stroke="#142B44"
              strokeWidth="2"
              strokeLinejoin="round"
            />
          </svg>

          {/* Text I-Beam Caret centered at (0, 0) */}
          <svg
            width="16"
            height="22"
            viewBox="0 0 16 22"
            fill="none"
            className="hidden -translate-x-2 -translate-y-[11px] drop-shadow-[0_1px_1px_rgba(255,255,255,0.9)] group-data-[mode=text]:block"
          >
            <path
              d="M4 2H12M4 20H12M8 2V20"
              stroke="#142B44"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
          </svg>

          {/* Horizontal Split-Pane Resize Arrows centered at (0, 0) */}
          <svg
            width="26"
            height="18"
            viewBox="0 0 26 18"
            fill="none"
            className="hidden -translate-x-[13px] -translate-y-[9px] drop-shadow-[0_1px_2px_rgba(20,43,68,0.4)] group-data-[mode=col-resize]:block"
          >
            <path
              d="M8 4L2 9L8 14M18 4L24 9L18 14M2 9H24"
              stroke="#142B44"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>
      )}

      {/* Escalating Punishment Strike Modal */}
      {modal && (
        <div
          role="alertdialog"
          aria-modal="true"
          aria-label={`Lockdown Punishment Strike ${modal.strikeNumber}`}
          className="fixed inset-0 z-[60] bg-[#142B44]/85 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="relative pt-10 max-w-md w-full">
            <img
              src="/assets/pencily/owl-peeking.png"
              alt="The Pencily Owl Proctor Warning"
              referrerPolicy="no-referrer"
              className="pointer-events-none select-none absolute top-0 left-1/2 -translate-x-1/2 w-24 h-auto z-10 drop-shadow-md"
            />
            <div className="bg-[#FFFDF9] border-2 border-[#B91C1C] rounded-2xl w-full p-6 pt-8 shadow-2xl space-y-5 text-center">
              <div className="space-y-1">
                <div className="text-xs font-mono font-bold text-[#B91C1C]">
                  Lockdown Strike {modal.strikeNumber} of {proctor.maxStrikes}
                </div>
                <p className="text-sm font-semibold text-[#142B44]">{modal.reason}</p>
              </div>

            {modal.challengeMode === 'cooldown' ? (
              <div className="space-y-3">
                <button
                  type="button"
                  disabled={!canUnlockModal}
                  onClick={onDismissStrike}
                  className="w-full py-2.5 text-sm font-bold text-white bg-[#142B44] hover:bg-[#1E3E60] disabled:bg-[#94A3B8] rounded-lg transition-colors font-mono tabular-nums"
                >
                  {cooldownLeft > 0
                    ? `Resume Exam in ${cooldownLeft}s...`
                    : 'Acknowledge Strike & Resume Exam'}
                </button>
              </div>
            ) : (
              <div className="space-y-3 text-left">
                <label
                  htmlFor="proctor-pledge-input"
                  className="block text-xs font-semibold text-[#142B44]"
                >
                  {modal.challengeMode === 'max-lock'
                    ? `Maximum strikes reached (${proctor.maxStrikes}/${proctor.maxStrikes}). Type "${STRIKE_UNLOCK_PHRASE}" to continue flagged, or submit your exam now:`
                    : `Strike ${modal.strikeNumber} Lockout: Type "${STRIKE_UNLOCK_PHRASE}" exactly to unlock your exam:`}
                </label>
                <input
                  id="proctor-pledge-input"
                  type="text"
                  autoFocus
                  value={pledgeInput}
                  onChange={(e) => setPledgeInput(e.target.value)}
                  placeholder={STRIKE_UNLOCK_PHRASE}
                  className="w-full px-3.5 py-2.5 text-sm font-mono font-bold uppercase bg-white border-2 border-[#D8CBB6] focus:border-[#142B44] rounded-lg focus:outline-none text-center"
                />
                <div className="flex flex-col sm:flex-row gap-2">
                  <button
                    type="button"
                    disabled={!canUnlockModal}
                    onClick={onDismissStrike}
                    className="flex-1 py-2.5 text-sm font-bold text-white bg-[#142B44] hover:bg-[#1E3E60] disabled:bg-[#A69B8C] rounded-lg transition-colors"
                  >
                    Unlock &amp; Resume Exam
                  </button>
                  {modal.challengeMode === 'max-lock' && (
                    <button
                      type="button"
                      onClick={onForceSubmit}
                      className="px-4 py-2.5 text-sm font-bold text-white bg-[#B91C1C] hover:bg-[#991B1B] rounded-lg transition-colors"
                    >
                      Submit Flagged Exam
                    </button>
                  )}
                </div>
              </div>
            )}
            </div>
          </div>
        </div>
      )}
    </>
  );
};
