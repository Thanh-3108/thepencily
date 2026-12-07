export interface Point {
  x: number;
  y: number;
}

export type SketchTool = "pen" | "highlighter" | "line" | "eraser";
export type DrawableTool = Exclude<SketchTool, "eraser">;
export type PaperPattern = "grid" | "lined" | "axes" | "blank";
export type StrokeSizeId = "thin" | "medium" | "bold";

export interface SketchStroke {
  id: string;
  tool: DrawableTool;
  color: string;
  width: number;
  opacity: number;
  points: Point[];
}

export interface StrokeSizeOption {
  id: StrokeSizeId;
  width: number;
  highlighterWidth: number;
  barHeightPx: number;
  labelVi: string;
  labelEn: string;
}

export const STROKE_SIZE_OPTIONS: readonly StrokeSizeOption[] = [
  {
    id: "thin",
    width: 2,
    highlighterWidth: 10,
    barHeightPx: 1.5,
    labelVi: "Nét mảnh",
    labelEn: "Thin stroke",
  },
  {
    id: "medium",
    width: 3.25,
    highlighterWidth: 16,
    barHeightPx: 3,
    labelVi: "Nét vừa",
    labelEn: "Medium stroke",
  },
  {
    id: "bold",
    width: 5.5,
    highlighterWidth: 24,
    barHeightPx: 4.5,
    labelVi: "Nét đậm",
    labelEn: "Bold stroke",
  },
] as const;

export const PAPER_PATTERNS: readonly PaperPattern[] = [
  "grid",
  "lined",
  "axes",
  "blank",
] as const;

export function getNextPaperPattern(current: PaperPattern): PaperPattern {
  const index = PAPER_PATTERNS.indexOf(current);
  if (index === -1) return PAPER_PATTERNS[0];
  return PAPER_PATTERNS[(index + 1) % PAPER_PATTERNS.length];
}

export function getStrokeRenderProps(
  tool: DrawableTool,
  sizeId: StrokeSizeId
): { width: number; opacity: number } {
  const preset =
    STROKE_SIZE_OPTIONS.find((item) => item.id === sizeId) ?? STROKE_SIZE_OPTIONS[1];
  if (tool === "highlighter") {
    return { width: preset.highlighterWidth, opacity: 0.34 };
  }
  return { width: preset.width, opacity: 1 };
}

export function snapLineEndpoint(start: Point, end: Point, snapToAngle: boolean): Point {
  if (!snapToAngle) return end;
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 1) return end;
  const step = Math.PI / 4; // 45-degree increments
  const snappedAngle = Math.round(Math.atan2(dy, dx) / step) * step;
  return {
    x: start.x + Math.cos(snappedAngle) * dist,
    y: start.y + Math.sin(snappedAngle) * dist,
  };
}

export function pointsToSvgPath(points: Point[], straightLine = false): string {
  if (points.length === 0) return "";
  if (points.length === 1) {
    return `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
  }
  if (straightLine) {
    const first = points[0];
    const last = points[points.length - 1];
    return `M ${first.x.toFixed(1)} ${first.y.toFixed(1)} L ${last.x.toFixed(1)} ${last.y.toFixed(1)}`;
  }
  let d = `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
  for (let i = 1; i < points.length - 1; i++) {
    const midX = ((points[i].x + points[i + 1].x) / 2).toFixed(1);
    const midY = ((points[i].y + points[i + 1].y) / 2).toFixed(1);
    d += ` Q ${points[i].x.toFixed(1)} ${points[i].y.toFixed(1)}, ${midX} ${midY}`;
  }
  const last = points[points.length - 1];
  d += ` L ${last.x.toFixed(1)} ${last.y.toFixed(1)}`;
  return d;
}

export function distancePointToSegment(p: Point, a: Point, b: Point): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return Math.hypot(p.x - a.x, p.y - a.y);
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / lenSq));
  const projX = a.x + t * dx;
  const projY = a.y + t * dy;
  return Math.hypot(p.x - projX, p.y - projY);
}

export function isStrokeHitByEraser(
  stroke: SketchStroke,
  cursor: Point,
  eraserRadius = 14
): boolean {
  const threshold = eraserRadius + stroke.width * 0.5;
  const pts = stroke.points;
  if (pts.length === 0) return false;
  if (pts.length === 1) {
    return Math.hypot(cursor.x - pts[0].x, cursor.y - pts[0].y) <= threshold;
  }
  if (stroke.tool === "line") {
    return distancePointToSegment(cursor, pts[0], pts[pts.length - 1]) <= threshold;
  }
  for (let i = 0; i < pts.length - 1; i++) {
    if (distancePointToSegment(cursor, pts[i], pts[i + 1]) <= threshold) {
      return true;
    }
  }
  return false;
}

export function eraseStrokesAtPoint(
  strokes: SketchStroke[],
  cursor: Point,
  eraserRadius = 14
): { nextStrokes: SketchStroke[]; removedCount: number } {
  const nextStrokes = strokes.filter(
    (stroke) => !isStrokeHitByEraser(stroke, cursor, eraserRadius)
  );
  return {
    nextStrokes,
    removedCount: strokes.length - nextStrokes.length,
  };
}

export interface SketchHistory {
  past: SketchStroke[][];
  present: SketchStroke[];
  future: SketchStroke[][];
}

export function createInitialHistory(): SketchHistory {
  return { past: [], present: [], future: [] };
}

export function commitHistory(
  history: SketchHistory,
  nextPresent: SketchStroke[],
  maxSteps = 40
): SketchHistory {
  const nextPast = [...history.past, history.present].slice(-maxSteps);
  return {
    past: nextPast,
    present: nextPresent,
    future: [],
  };
}

export function undoHistory(history: SketchHistory): SketchHistory {
  if (history.past.length === 0) return history;
  const previous = history.past[history.past.length - 1];
  return {
    past: history.past.slice(0, -1),
    present: previous,
    future: [history.present, ...history.future],
  };
}

export function redoHistory(history: SketchHistory): SketchHistory {
  if (history.future.length === 0) return history;
  const [next, ...rest] = history.future;
  return {
    past: [...history.past, history.present],
    present: next,
    future: rest,
  };
}
