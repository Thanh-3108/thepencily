import test from "node:test";
import assert from "node:assert/strict";
import {
  commitHistory,
  createInitialHistory,
  distancePointToSegment,
  eraseStrokesAtPoint,
  getNextPaperPattern,
  getStrokeRenderProps,
  pointsToSvgPath,
  redoHistory,
  snapLineEndpoint,
  undoHistory,
  type SketchStroke,
} from "./sketchpadEngine";

const sampleStroke = (id: string, x1 = 10, y1 = 10, x2 = 110, y2 = 10): SketchStroke => ({
  id,
  tool: "pen",
  color: "#0F2747",
  width: 3.25,
  opacity: 1,
  points: [
    { x: x1, y: y1 },
    { x: x2, y: y2 },
  ],
});

test("pointsToSvgPath produces crisp straight line for line tool and smooth bezier for freehand", () => {
  const linePath = pointsToSvgPath(
    [
      { x: 10, y: 20 },
      { x: 50, y: 30 },
      { x: 90, y: 80 },
    ],
    true
  );
  assert.equal(linePath, "M 10.0 20.0 L 90.0 80.0");

  const smoothPath = pointsToSvgPath(
    [
      { x: 10, y: 20 },
      { x: 50, y: 30 },
      { x: 90, y: 80 },
    ],
    false
  );
  assert.ok(smoothPath.includes("Q 50.0 30.0"));
  assert.ok(smoothPath.endsWith("L 90.0 80.0"));
});

test("eraser hit-testing removes strokes intersected along segment midpoints", () => {
  const topLine: SketchStroke = {
    ...sampleStroke("s1", 20, 40, 220, 40),
    tool: "line",
  };
  const bottomStroke = sampleStroke("s2", 20, 180, 220, 180);

  assert.equal(distancePointToSegment({ x: 120, y: 45 }, { x: 20, y: 40 }, { x: 220, y: 40 }), 5);

  const result = eraseStrokesAtPoint([topLine, bottomStroke], { x: 120, y: 46 }, 14);
  assert.equal(result.removedCount, 1);
  assert.deepEqual(
    result.nextStrokes.map((s) => s.id),
    ["s2"]
  );
});

test("undo/redo history tracks commits, undo, redo, and clears future on new branch", () => {
  let history = createInitialHistory();
  const s1 = sampleStroke("s1");
  const s2 = sampleStroke("s2", 10, 50, 90, 50);

  history = commitHistory(history, [s1]);
  history = commitHistory(history, [s1, s2]);
  assert.equal(history.present.length, 2);

  history = undoHistory(history);
  assert.equal(history.present.length, 1);
  assert.equal(history.future.length, 1);

  history = redoHistory(history);
  assert.equal(history.present.length, 2);

  history = undoHistory(history);
  const s3 = sampleStroke("s3", 30, 80, 100, 80);
  history = commitHistory(history, [s1, s3]);
  assert.equal(history.future.length, 0);
  assert.equal(history.present[1].id, "s3");
});

test("paper pattern cycle, highlighter sizing, and 45-degree line snapping work cleanly", () => {
  assert.equal(getNextPaperPattern("grid"), "lined");
  assert.equal(getNextPaperPattern("lined"), "axes");
  assert.equal(getNextPaperPattern("axes"), "blank");
  assert.equal(getNextPaperPattern("blank"), "grid");

  const hi = getStrokeRenderProps("highlighter", "medium");
  assert.ok(hi.width > 10 && hi.opacity < 0.5);

  const snapped = snapLineEndpoint({ x: 0, y: 0 }, { x: 100, y: 8 }, true);
  assert.ok(Math.abs(snapped.y) < 0.01);
  assert.ok(snapped.x > 99);
});
