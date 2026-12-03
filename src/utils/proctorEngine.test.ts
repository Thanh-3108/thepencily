import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createInitialProctorState,
  dismissPenaltyModal,
  recordProctorIncident,
  STRIKE_UNLOCK_PHRASE,
  toProctorAuditSummary,
  validateUnlockPhrase,
} from './proctorEngine';

test('proctorEngine escalates strikes, time penalties, and unlock challenges accurately', () => {
  let state = createInitialProctorState(true, 3);
  assert.equal(state.integrityScore, 100);
  assert.equal(state.strikes, 0);

  // Strike 1: Tab switch -> 30s penalty, cooldown challenge
  state = recordProctorIncident(state, 'TAB_SWITCH', 'Switched browser tab', 10_000);
  assert.equal(state.strikes, 1);
  assert.equal(state.tabSwitches, 1);
  assert.equal(state.timePenaltySeconds, 30);
  assert.equal(state.integrityScore, 80);
  assert.equal(state.pendingPenaltyModal?.challengeMode, 'cooldown');
  assert.equal(state.pendingPenaltyModal?.cooldownSeconds, 5);

  // Deduplicates simultaneous window blur within 1500ms of tab switch
  state = recordProctorIncident(state, 'WINDOW_BLUR', 'Simultaneous blur', 10_400);
  assert.equal(state.strikes, 1);
  assert.equal(state.timePenaltySeconds, 30);
  assert.equal(state.integrityScore, 80);

  state = dismissPenaltyModal(state);
  assert.equal(state.pendingPenaltyModal, null);

  // Strike 2: Fullscreen exit after cooldown -> 60s penalty, phrase unlock challenge
  state = recordProctorIncident(state, 'FULLSCREEN_EXIT', 'Pressed Escape', 15_000);
  assert.equal(state.strikes, 2);
  assert.equal(state.fullscreenExits, 1);
  assert.equal(state.timePenaltySeconds, 90);
  assert.equal(state.pendingPenaltyModal?.challengeMode, 'phrase');

  // Strike 3: Max strikes -> 90s penalty, max-lock challenge
  state = recordProctorIncident(state, 'TAB_SWITCH', 'Left exam again', 20_000);
  assert.equal(state.strikes, 3);
  assert.equal(state.timePenaltySeconds, 180);
  assert.equal(state.pendingPenaltyModal?.challengeMode, 'max-lock');
});

test('non-strike perimeter and shortcut alerts lower integrity without triggering strike modal', () => {
  let state = createInitialProctorState(true, 3);
  state = recordProctorIncident(state, 'PERIMETER_BREACH', 'Cursor hit top browser edge', 1000);
  state = recordProctorIncident(state, 'BLOCKED_SHORTCUT', 'F11 blocked', 2000);

  assert.equal(state.strikes, 0);
  assert.equal(state.perimeterAlerts, 1);
  assert.equal(state.blockedShortcuts, 1);
  assert.equal(state.integrityScore, 90);
  assert.equal(state.pendingPenaltyModal, null);

  const summary = toProctorAuditSummary(state);
  assert.equal(summary.events.length, 2);
  assert.equal(summary.integrityScore, 90);
});

test('validateUnlockPhrase accepts case-insensitive trimmed pledge', () => {
  assert.equal(validateUnlockPhrase(STRIKE_UNLOCK_PHRASE), true);
  assert.equal(validateUnlockPhrase('  i will focus  '), true);
  assert.equal(validateUnlockPhrase('let me out'), false);
});

test('disabled proctoring ignores all events cleanly', () => {
  const initial = createInitialProctorState(false, 3);
  const after = recordProctorIncident(initial, 'TAB_SWITCH', 'Ignored', 1000);
  assert.deepEqual(after, initial);
});
