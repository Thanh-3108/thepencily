import { ProctorAuditSummary, ProctorEvent, ProctorEventType } from '../types/sat';

export type UnlockChallengeMode = 'none' | 'cooldown' | 'phrase' | 'max-lock';

export const STRIKE_UNLOCK_PHRASE = 'I WILL FOCUS';

export interface ProctorState {
  enabled: boolean;
  strikes: number;
  maxStrikes: number;
  integrityScore: number;
  tabSwitches: number;
  focusLosses: number;
  perimeterAlerts: number;
  blockedShortcuts: number;
  fullscreenExits: number;
  cursorCageUsed: boolean;
  timePenaltySeconds: number;
  lastStrikeTimestampMs: number;
  pendingPenaltyModal: {
    strikeNumber: number;
    reason: string;
    detail: string;
    timePenaltySeconds: number;
    challengeMode: UnlockChallengeMode;
    cooldownSeconds: number;
  } | null;
  events: ProctorEvent[];
}

const STRIKE_EVENT_TYPES = new Set<ProctorEventType>([
  'TAB_SWITCH',
  'WINDOW_BLUR',
  'FULLSCREEN_EXIT',
]);

const EVENT_LABELS: Record<ProctorEventType, string> = {
  TAB_SWITCH: 'Tab Switch Detected',
  WINDOW_BLUR: 'Window Focus Lost',
  FULLSCREEN_EXIT: 'Fullscreen Escape Attempt',
  PERIMETER_BREACH: 'Top-Bar / Close-Button Perimeter Breach',
  BLOCKED_SHORTCUT: 'Restricted Keystroke Blocked',
  COPY_ATTEMPT: 'Copy / Paste Intercepted',
  CONTEXT_MENU: 'Right-Click Menu Blocked',
  CURSOR_CAGE_UNLOCKED: 'Cursor Cage Released',
  IDLE_WARNING: 'Extended Inactivity Detected',
};

const INTEGRITY_COST: Record<ProctorEventType, number> = {
  TAB_SWITCH: 20,
  WINDOW_BLUR: 15,
  FULLSCREEN_EXIT: 18,
  PERIMETER_BREACH: 4,
  BLOCKED_SHORTCUT: 6,
  COPY_ATTEMPT: 8,
  CONTEXT_MENU: 3,
  CURSOR_CAGE_UNLOCKED: 5,
  IDLE_WARNING: 2,
};

export function createInitialProctorState(enabled: boolean, maxStrikes = 3): ProctorState {
  return {
    enabled,
    strikes: 0,
    maxStrikes,
    integrityScore: 100,
    tabSwitches: 0,
    focusLosses: 0,
    perimeterAlerts: 0,
    blockedShortcuts: 0,
    fullscreenExits: 0,
    cursorCageUsed: false,
    timePenaltySeconds: 0,
    lastStrikeTimestampMs: 0,
    pendingPenaltyModal: null,
    events: [],
  };
}

/**
 * Pure state transition for recording any proctoring incident.
 * Deduplicates rapid simultaneous focus+visibility events within 1500ms so
 * one tab switch doesn't unfairly issue two strikes at once.
 */
export function recordProctorIncident(
  state: ProctorState,
  type: ProctorEventType,
  detail: string,
  nowMs: number = Date.now()
): ProctorState {
  if (!state.enabled) return state;

  const isStrikeEligible = STRIKE_EVENT_TYPES.has(type);
  const withinStrikeCooldown =
    isStrikeEligible && state.lastStrikeTimestampMs > 0 && nowMs - state.lastStrikeTimestampMs < 1500;

  const issuedStrike = isStrikeEligible && !withinStrikeCooldown;
  const nextStrikes = issuedStrike ? Math.min(state.maxStrikes, state.strikes + 1) : state.strikes;

  // Escalating timer penalty: Strike 1 = 30s, Strike 2 = 60s, Strike 3+ = 90s
  const timePenaltySeconds = issuedStrike ? nextStrikes * 30 : 0;
  const integrityDelta = withinStrikeCooldown ? 0 : INTEGRITY_COST[type];
  const nextIntegrity = Math.max(0, state.integrityScore - integrityDelta);

  const event: ProctorEvent = {
    id: `proc-${nowMs}-${state.events.length + 1}`,
    type,
    label: EVENT_LABELS[type],
    detail,
    timestamp: new Date(nowMs).toISOString(),
    issuedStrike,
    timePenaltySeconds,
    integrityDelta,
  };

  let pendingPenaltyModal = state.pendingPenaltyModal;
  if (issuedStrike) {
    let challengeMode: UnlockChallengeMode = 'cooldown';
    let cooldownSeconds = 5;
    if (nextStrikes >= state.maxStrikes) {
      challengeMode = 'max-lock';
      cooldownSeconds = 0;
    } else if (nextStrikes >= 2) {
      challengeMode = 'phrase';
      cooldownSeconds = 0;
    }

    pendingPenaltyModal = {
      strikeNumber: nextStrikes,
      reason: EVENT_LABELS[type],
      detail,
      timePenaltySeconds,
      challengeMode,
      cooldownSeconds,
    };
  }

  return {
    ...state,
    strikes: nextStrikes,
    integrityScore: nextIntegrity,
    tabSwitches: state.tabSwitches + (type === 'TAB_SWITCH' ? 1 : 0),
    focusLosses: state.focusLosses + (type === 'WINDOW_BLUR' ? 1 : 0),
    perimeterAlerts: state.perimeterAlerts + (type === 'PERIMETER_BREACH' ? 1 : 0),
    blockedShortcuts: state.blockedShortcuts + (type === 'BLOCKED_SHORTCUT' ? 1 : 0),
    fullscreenExits: state.fullscreenExits + (type === 'FULLSCREEN_EXIT' ? 1 : 0),
    timePenaltySeconds: state.timePenaltySeconds + timePenaltySeconds,
    lastStrikeTimestampMs: issuedStrike ? nowMs : state.lastStrikeTimestampMs,
    pendingPenaltyModal,
    events: [event, ...state.events].slice(0, 60),
  };
}

export function validateUnlockPhrase(input: string): boolean {
  return input.trim().toUpperCase() === STRIKE_UNLOCK_PHRASE;
}

export function dismissPenaltyModal(state: ProctorState): ProctorState {
  return {
    ...state,
    pendingPenaltyModal: null,
  };
}

export function toProctorAuditSummary(state: ProctorState): ProctorAuditSummary {
  return {
    enabled: state.enabled,
    strikes: state.strikes,
    maxStrikes: state.maxStrikes,
    integrityScore: state.integrityScore,
    tabSwitches: state.tabSwitches,
    focusLosses: state.focusLosses,
    perimeterAlerts: state.perimeterAlerts,
    blockedShortcuts: state.blockedShortcuts,
    fullscreenExits: state.fullscreenExits,
    cursorCageUsed: state.cursorCageUsed,
    timePenaltySeconds: state.timePenaltySeconds,
    events: state.events,
  };
}
