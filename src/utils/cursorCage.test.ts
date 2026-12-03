import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyPointerDelta,
  clampPointToViewport,
  findWordBounds,
  isClickWithinTolerance,
} from './cursorCage';

test('applyPointerDelta moves smoothly and clamps right up to viewport edges', () => {
  const bounds = { width: 1280, height: 720 };
  const moved = applyPointerDelta({ x: 100, y: 100 }, 24, -15, bounds);
  assert.deepEqual(moved, { x: 124, y: 85 });

  // Reaches top-left (0, 0) and bottom-right (1279, 719) cleanly
  const topLeft = applyPointerDelta({ x: 5, y: 5 }, -30, -30, bounds);
  assert.deepEqual(topLeft, { x: 0, y: 0 });

  const bottomRight = applyPointerDelta({ x: 1270, y: 710 }, 50, 50, bounds);
  assert.deepEqual(bottomRight, { x: 1279, y: 719 });
});

test('applyPointerDelta rejects bogus pointer-lock hardware spikes and NaN values', () => {
  const bounds = { width: 1440, height: 900 };
  const start = { x: 500, y: 400 };

  // Massive Chromium/macOS pointer-lock jump (> 260px) is ignored
  assert.deepEqual(applyPointerDelta(start, 680, -10, bounds), start);

  // Tighter spike guard during initial 140ms settling window (> 120px)
  assert.deepEqual(applyPointerDelta(start, 180, 0, bounds, { settling: true }), start);
  assert.deepEqual(applyPointerDelta(start, 45, -20, bounds, { settling: true }), {
    x: 545,
    y: 380,
  });

  // Non-finite values stay clamped at current position
  assert.deepEqual(applyPointerDelta(start, Number.NaN, 10, bounds), start);
});

test('clampPointToViewport recovers offscreen coordinates after resize', () => {
  assert.deepEqual(
    clampPointToViewport({ x: 1900, y: 1100 }, { width: 1024, height: 768 }),
    { x: 1023, y: 767 }
  );
  assert.deepEqual(
    clampPointToViewport({ x: -40, y: -12 }, { width: 1024, height: 768 }),
    { x: 0, y: 0 }
  );
});

test('isClickWithinTolerance distinguishes clicks from drag gestures', () => {
  assert.equal(isClickWithinTolerance({ x: 100, y: 100 }, { x: 106, y: 104 }), true);
  assert.equal(isClickWithinTolerance({ x: 100, y: 100 }, { x: 160, y: 102 }), false);
  assert.equal(isClickWithinTolerance(null, { x: 200, y: 200 }), true);
});

test('findWordBounds selects full words including contractions and hyphenated terms', () => {
  const sentence = "The author's well-known hypothesis failed.";
  const b1 = findWordBounds(sentence, 16); // inside "well-known"
  assert.ok(b1);
  assert.equal(sentence.slice(b1.start, b1.end), 'well-known');

  const b2 = findWordBounds(sentence, 6); // inside "author's"
  assert.ok(b2);
  assert.equal(sentence.slice(b2.start, b2.end), "author's");

  assert.equal(findWordBounds('   ', 1), null);
});
