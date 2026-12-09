"use client";

import React, { useCallback, useEffect, useId, useRef, useState } from "react";
import {
  AlignJustify,
  Check,
  Download,
  Eraser,
  Grid2X2,
  Highlighter,
  Pencil,
  Plus,
  Redo2,
  RotateCcw,
  Slash,
  Square,
  StickyNote,
  Undo2,
  X,
} from "lucide-react";
import { usePencily } from "@/context/PencilyContext";
import { supabase } from "@/lib/supabase";
import {
  commitHistory,
  createInitialHistory,
  eraseStrokesAtPoint,
  getNextPaperPattern,
  getStrokeRenderProps,
  pointsToSvgPath,
  redoHistory,
  snapLineEndpoint,
  STROKE_SIZE_OPTIONS,
  undoHistory,
  type DrawableTool,
  type PaperPattern,
  type Point,
  type SketchHistory,
  type SketchStroke,
  type SketchTool,
  type StrokeSizeId,
} from "@/utils/sketchpadEngine";

const INK_OPTIONS = [
  { id: "navy", color: "#0F2747", labelVi: "Mực xanh đậm", labelEn: "Navy ink" },
  { id: "cobalt", color: "#2563EB", labelVi: "Mực xanh dương", labelEn: "Cobalt ink" },
  { id: "gold", color: "#D97706", labelVi: "Mực vàng ấm", labelEn: "Amber ink" },
  { id: "emerald", color: "#15803D", labelVi: "Mực xanh lá", labelEn: "Forest ink" },
  { id: "crimson", color: "#DC2626", labelVi: "Mực đỏ chấm bài", labelEn: "Crimson ink" },
] as const;

const PAPER_META: Record<PaperPattern, { labelVi: string; labelEn: string }> = {
  grid: { labelVi: "Giấy kẻ ô vuông", labelEn: "Drafting grid" },
  lined: { labelVi: "Giấy kẻ ngang", labelEn: "Ruled paper" },
  axes: { labelVi: "Hệ trục tọa độ XY", labelEn: "XY coordinate plane" },
  blank: { labelVi: "Giấy trắng trơn", labelEn: "Blank ivory" },
};

function renderPaperIcon(pattern: PaperPattern) {
  switch (pattern) {
    case "grid":
      return <Grid2X2 className="w-3.5 h-3.5" />;
    case "lined":
      return <AlignJustify className="w-3.5 h-3.5" />;
    case "axes":
      return (
        <svg
          width="14"
          height="14"
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M8 2.5V13.5" />
          <path d="M2.5 8H13.5" />
          <path d="M6.2 4.3L8 2.5L9.8 4.3" />
          <path d="M11.7 6.2L13.5 8L11.7 9.8" />
        </svg>
      );
    case "blank":
      return <Square className="w-3.5 h-3.5" />;
  }
}

const NOTE_STORAGE_KEY = "pencily_hero_sticky_notes_v1";

type StickyColor = "yellow" | "blue" | "mint" | "rose";

interface HeroStickyNote {
  id: string;
  text: string;
  color: StickyColor;
  x: number; // percentage 4..78
  y: number; // percentage 4..72
  rotate: number;
}

const STICKY_COLOR_STYLES: Record<
  StickyColor,
  { bg: string; border: string; text: string; dot: string; labelVi: string; labelEn: string }
> = {
  yellow: {
    bg: "bg-[#FEF08A]",
    border: "border-[#FACC15]/70",
    text: "text-[#0F2747]",
    dot: "#FDE047",
    labelVi: "Vàng",
    labelEn: "Yellow",
  },
  blue: {
    bg: "bg-[#BFDBFE]",
    border: "border-[#60A5FA]/70",
    text: "text-[#0F2747]",
    dot: "#93C5FD",
    labelVi: "Xanh dương",
    labelEn: "Blue",
  },
  mint: {
    bg: "bg-[#BBF7D0]",
    border: "border-[#4ADE80]/70",
    text: "text-[#0F2747]",
    dot: "#86EFAC",
    labelVi: "Xanh lá",
    labelEn: "Mint",
  },
  rose: {
    bg: "bg-[#FECDD3]",
    border: "border-[#FB7185]/70",
    text: "text-[#0F2747]",
    dot: "#FDA4AF",
    labelVi: "Hồng",
    labelEn: "Rose",
  },
};

const DEFAULT_HERO_NOTES: HeroStickyNote[] = [
  {
    id: "default-sat-goal",
    text: "Today's Goal:\nMaster SAT Triangle Rules ✏️",
    color: "yellow",
    x: 68,
    y: 8,
    rotate: 2,
  },
  {
    id: "default-ielts-tip",
    text: "IELTS Essay tip:\nUse varied transitions",
    color: "blue",
    x: 10,
    y: 58,
    rotate: -3,
  },
];

const QUICK_NOTE_PRESETS = [
  { text: "Today's Goal:\nSAT Algebra & Desmos", color: "yellow" as StickyColor },
  { text: "IELTS Speaking:\nSpeak naturally, link ideas", color: "blue" as StickyColor },
  { text: "SAT Geometry:\nCheck units & angles!", color: "mint" as StickyColor },
  { text: "Break reminder:\nHydrate & stretch 💧", color: "rose" as StickyColor },
];

export function InteractiveDoodleHero() {
  const { language, user, backendAuthenticated } = usePencily();
  const isVi = language === "vi";
  const patternPrefix = useId().replace(/:/g, "");
  const noteStorageKey = `${NOTE_STORAGE_KEY}_${backendAuthenticated && user.id ? user.id : "guest"}`;

  const boardRef = useRef<HTMLDivElement>(null);
  const pencilRef = useRef<HTMLDivElement>(null);
  const activePathRef = useRef<SVGPathElement>(null);
  const idlePathRef = useRef<SVGPathElement>(null);

  const [tool, setTool] = useState<SketchTool>("pen");
  const [strokeSize, setStrokeSize] = useState<StrokeSizeId>("medium");
  const [inkColor, setInkColor] = useState<string>(INK_OPTIONS[0].color);
  const [paperPattern, setPaperPattern] = useState<PaperPattern>("grid");
  const [history, setHistory] = useState<SketchHistory>(createInitialHistory);
  const [hasUserDrawn, setHasUserDrawn] = useState(false);
  const [justExported, setJustExported] = useState(false);
  const [notes, setNotes] = useState<HeroStickyNote[]>(DEFAULT_HERO_NOTES);
  const [notesMenuOpen, setNotesMenuOpen] = useState(false);
  const [draftNoteText, setDraftNoteText] = useState("");
  const [draftNoteColor, setDraftNoteColor] = useState<StickyColor>("yellow");
  const draggingNoteRef = useRef<{
    id: string;
    startClientX: number;
    startClientY: number;
    origX: number;
    origY: number;
  } | null>(null);

  const getAuthHeaders = useCallback(async (): Promise<Record<string, string>> => {
    const headers: Record<string, string> = { "Content-Type": "application/json" };
    if (!backendAuthenticated || !supabase) return headers;
    try {
      const { data } = await supabase.auth.getSession();
      if (data.session?.access_token) {
        headers.Authorization = `Bearer ${data.session.access_token}`;
      }
    } catch {
      // Fall back to guest headers
    }
    return headers;
  }, [backendAuthenticated]);

  // Load sticky notes from per-user localStorage first, then sync with Supabase when signed in
  useEffect(() => {
    let active = true;
    try {
      const saved = localStorage.getItem(noteStorageKey);
      if (saved) {
        const parsed = JSON.parse(saved) as HeroStickyNote[];
        if (Array.isArray(parsed)) {
          setNotes(parsed);
        }
      } else {
        setNotes(DEFAULT_HERO_NOTES);
      }
    } catch {
      setNotes(DEFAULT_HERO_NOTES);
    }

    if (!backendAuthenticated) {
      return () => {
        active = false;
      };
    }

    void (async () => {
      const headers = await getAuthHeaders();
      if (!headers.Authorization) return;
      try {
        const res = await fetch("/api/sketchpad-notes", { headers, cache: "no-store" });
        if (!res.ok) return;
        const data = (await res.json()) as {
          notes?: HeroStickyNote[];
          tableMissing?: boolean;
          authenticated?: boolean;
        };
        if (!active || data.tableMissing || !data.authenticated || !Array.isArray(data.notes)) {
          return;
        }
        if (data.notes.length > 0) {
          setNotes(data.notes);
          try {
            localStorage.setItem(noteStorageKey, JSON.stringify(data.notes));
          } catch {
            // Ignore
          }
        }
      } catch {
        // Ignore network errors
      }
    })();

    return () => {
      active = false;
    };
  }, [noteStorageKey, backendAuthenticated, getAuthHeaders]);

  const persistNotesLocally = (nextNotes: HeroStickyNote[]) => {
    try {
      localStorage.setItem(noteStorageKey, JSON.stringify(nextNotes));
    } catch {
      // Ignore
    }
  };

  const handleAddStickyNote = async (rawText: string, color: StickyColor) => {
    const clean = rawText.trim().slice(0, 160);
    if (!clean) return;
    const x = Math.round(14 + ((notes.length * 19) % 58));
    const y = Math.round(12 + ((notes.length * 17) % 52));
    const rotate = notes.length % 2 === 0 ? 2 : -2;
    const tempId = `local-${Date.now()}`;
    const newNote: HeroStickyNote = { id: tempId, text: clean, color, x, y, rotate };
    const next = [...notes, newNote];
    setNotes(next);
    persistNotesLocally(next);
    setDraftNoteText("");

    if (!backendAuthenticated) return;
    try {
      const headers = await getAuthHeaders();
      if (!headers.Authorization) return;
      const res = await fetch("/api/sketchpad-notes", {
        method: "POST",
        headers,
        body: JSON.stringify({ text: clean, color, x, y, rotate }),
      });
      if (res.ok) {
        const data = (await res.json()) as { note?: HeroStickyNote | null };
        if (data.note?.id) {
          setNotes((prev) => {
            const updated = prev.map((n) => (n.id === tempId ? data.note! : n));
            persistNotesLocally(updated);
            return updated;
          });
        }
      }
    } catch {
      // Keep local note
    }
  };

  const handleRemoveStickyNote = async (id: string) => {
    setNotes((prev) => {
      const updated = prev.filter((n) => n.id !== id);
      persistNotesLocally(updated);
      return updated;
    });
    if (backendAuthenticated && !id.startsWith("default-") && !id.startsWith("local-")) {
      try {
        const headers = await getAuthHeaders();
        if (!headers.Authorization) return;
        await fetch(`/api/sketchpad-notes?id=${encodeURIComponent(id)}`, {
          method: "DELETE",
          headers,
        });
      } catch {
        // Ignore
      }
    }
  };

  const strokes = history.present;
  const canUndo = history.past.length > 0;
  const canRedo = history.future.length > 0;
  const canClear = strokes.length > 0 || hasUserDrawn;

  const isDrawingRef = useRef(false);
  const isErasingRef = useRef(false);
  const erasedDuringGestureRef = useRef(false);
  const eraseSnapshotRef = useRef<SketchStroke[]>([]);
  const strokesRef = useRef<SketchStroke[]>([]);
  const currentPointsRef = useRef<Point[]>([]);
  const activeToolRef = useRef<SketchTool>("pen");
  const activeSizeRef = useRef<StrokeSizeId>("medium");
  const activeColorRef = useRef<string>(INK_OPTIONS[0].color);
  const pointerPosRef = useRef<Point>({ x: 240, y: 170 });
  const pencilPosRef = useRef<Point>({ x: 240, y: 170 });
  const isHoveringRef = useRef(false);
  const strokeCounterRef = useRef(0);
  const exportTimerRef = useRef<number | null>(null);

  useEffect(() => {
    activeToolRef.current = tool;
  }, [tool]);

  useEffect(() => {
    activeSizeRef.current = strokeSize;
  }, [strokeSize]);

  useEffect(() => {
    activeColorRef.current = inkColor;
  }, [inkColor]);

  useEffect(() => {
    strokesRef.current = strokes;
  }, [strokes]);

  useEffect(() => {
    return () => {
      if (exportTimerRef.current !== null) {
        window.clearTimeout(exportTimerRef.current);
      }
    };
  }, []);

  // Smooth delta-time rAF loop mutating ONLY DOM refs (identical pace on 60Hz laptops & 144Hz+ monitors)
  useEffect(() => {
    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let rafId = 0;
    let lastNow: number | null = null;
    let t = 0;
    const idleTrail: Point[] = [];

    const tick = (now: number) => {
      const dt =
        lastNow === null ? 1 / 60 : Math.min(0.05, Math.max(0, (now - lastNow) / 1000));
      lastNow = now;

      const board = boardRef.current;
      const pencil = pencilRef.current;
      if (board && pencil) {
        const w = board.clientWidth || 460;
        const h = board.clientHeight || 340;

        let targetX = pointerPosRef.current.x;
        let targetY = pointerPosRef.current.y;

        const isInteracting =
          isHoveringRef.current || isDrawingRef.current || isErasingRef.current;
        if (!isInteracting) {
          if (!prefersReducedMotion) {
            t += dt * 0.9;
          }
          targetX = w * 0.5 + Math.sin(t) * (w * 0.28);
          targetY = h * 0.48 + Math.sin(t * 2) * (h * 0.16);
        }

        const prevX = pencilPosRef.current.x;
        const prevY = pencilPosRef.current.y;
        const smoothRate = isInteracting ? 18 : 9;
        const alpha = 1 - Math.exp(-smoothRate * dt);
        const nextX = prevX + (targetX - prevX) * alpha;
        const nextY = prevY + (targetY - prevY) * alpha;
        pencilPosRef.current = { x: nextX, y: nextY };

        const vx = dt > 0.0001 ? (nextX - prevX) / dt : 0;
        const tilt = Math.max(-14, Math.min(14, vx * 0.04));
        pencil.style.transform = `translate3d(${nextX.toFixed(1)}px, ${nextY.toFixed(1)}px, 0) rotate(${tilt.toFixed(1)}deg)`;

        if (!isInteracting && !prefersReducedMotion && idlePathRef.current) {
          const lastPt = idleTrail[idleTrail.length - 1];
          if (!lastPt || Math.hypot(nextX - lastPt.x, nextY - lastPt.y) >= 3.5) {
            idleTrail.push({ x: nextX, y: nextY });
            if (idleTrail.length > 64) idleTrail.shift();
            idlePathRef.current.setAttribute("d", pointsToSvgPath(idleTrail));
          }
        }
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const getLocalPoint = (e: React.PointerEvent<HTMLDivElement>): Point => {
    const rect = boardRef.current?.getBoundingClientRect();
    if (!rect) return { x: 0, y: 0 };
    return {
      x: Math.max(8, Math.min(rect.width - 8, e.clientX - rect.left)),
      y: Math.max(8, Math.min(rect.height - 8, e.clientY - rect.top)),
    };
  };

  const applyEraserAt = useCallback((pt: Point) => {
    const { nextStrokes, removedCount } = eraseStrokesAtPoint(strokesRef.current, pt, 15);
    if (removedCount > 0) {
      erasedDuringGestureRef.current = true;
      strokesRef.current = nextStrokes;
      setHistory((prev) => ({ ...prev, present: nextStrokes }));
    }
  }, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.pointerType === "mouse") return;
    const pt = getLocalPoint(e);
    isHoveringRef.current = true;
    pointerPosRef.current = pt;

    if (activeToolRef.current === "eraser") {
      isErasingRef.current = true;
      erasedDuringGestureRef.current = false;
      eraseSnapshotRef.current = strokesRef.current;
      applyEraserAt(pt);
      e.currentTarget.setPointerCapture(e.pointerId);
      return;
    }

    const drawableTool = activeToolRef.current as DrawableTool;
    const { width, opacity } = getStrokeRenderProps(drawableTool, activeSizeRef.current);

    isDrawingRef.current = true;
    currentPointsRef.current = [pt];
    setHasUserDrawn(true);
    if (idlePathRef.current) idlePathRef.current.setAttribute("d", "");
    if (activePathRef.current) {
      activePathRef.current.setAttribute("stroke", activeColorRef.current);
      activePathRef.current.setAttribute("stroke-width", String(width));
      activePathRef.current.setAttribute("stroke-opacity", String(opacity));
      activePathRef.current.setAttribute("d", pointsToSvgPath([pt], drawableTool === "line"));
    }
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const pt = getLocalPoint(e);
    isHoveringRef.current = true;
    pointerPosRef.current = pt;

    if (isErasingRef.current) {
      applyEraserAt(pt);
      return;
    }
    if (!isDrawingRef.current) return;

    const pts = currentPointsRef.current;
    if (activeToolRef.current === "line") {
      const start = pts[0];
      const snapped = snapLineEndpoint(start, pt, e.shiftKey);
      currentPointsRef.current = [start, snapped];
      if (activePathRef.current) {
        activePathRef.current.setAttribute("d", pointsToSvgPath(currentPointsRef.current, true));
      }
      return;
    }

    const last = pts[pts.length - 1];
    if (!last || Math.hypot(pt.x - last.x, pt.y - last.y) > 2.5) {
      pts.push(pt);
      if (activePathRef.current) {
        activePathRef.current.setAttribute("d", pointsToSvgPath(pts, false));
      }
    }
  };

  const finishGesture = () => {
    if (isErasingRef.current) {
      isErasingRef.current = false;
      if (erasedDuringGestureRef.current) {
        const snapshotBeforeErase = eraseSnapshotRef.current;
        const currentAfterErase = strokesRef.current;
        setHistory((prev) => ({
          past: [...prev.past, snapshotBeforeErase].slice(-40),
          present: currentAfterErase,
          future: [],
        }));
      }
      erasedDuringGestureRef.current = false;
      return;
    }

    if (!isDrawingRef.current) return;
    isDrawingRef.current = false;
    const pts = currentPointsRef.current;
    if (pts.length > 1) {
      const drawableTool = activeToolRef.current as DrawableTool;
      const { width, opacity } = getStrokeRenderProps(drawableTool, activeSizeRef.current);
      strokeCounterRef.current += 1;
      const finished: SketchStroke = {
        id: `stroke-${strokeCounterRef.current}`,
        tool: drawableTool,
        color: activeColorRef.current,
        width,
        opacity,
        points: [...pts],
      };
      setHistory((prev) => commitHistory(prev, [...prev.present.slice(-59), finished]));
    }
    currentPointsRef.current = [];
    if (activePathRef.current) activePathRef.current.setAttribute("d", "");
  };

  const handleUndo = useCallback(() => {
    setHistory((prev) => undoHistory(prev));
  }, []);

  const handleRedo = useCallback(() => {
    setHistory((prev) => redoHistory(prev));
  }, []);

  const handleClear = () => {
    if (strokes.length > 0) {
      setHistory((prev) => commitHistory(prev, []));
    }
    setHasUserDrawn(false);
    currentPointsRef.current = [];
    if (activePathRef.current) activePathRef.current.setAttribute("d", "");
  };

  const handleSelectColor = (color: string) => {
    setInkColor(color);
    if (tool === "eraser") {
      setTool("pen");
    }
  };

  const handleCyclePaper = () => {
    setPaperPattern((prev) => getNextPaperPattern(prev));
  };

  const handleExportPng = () => {
    const board = boardRef.current;
    if (!board) return;
    const width = Math.round(board.clientWidth || 520);
    const height = Math.round(board.clientHeight || 340);
    const scale = 2;

    const canvas = document.createElement("canvas");
    canvas.width = width * scale;
    canvas.height = height * scale;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.scale(scale, scale);
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(0, 0, width, height);

    // Draw selected paper pattern onto exported PNG
    if (paperPattern === "grid") {
      ctx.strokeStyle = "#ECE7DC";
      ctx.lineWidth = 1;
      for (let x = 24; x < width; x += 24) {
        ctx.beginPath();
        ctx.moveTo(x + 0.5, 0);
        ctx.lineTo(x + 0.5, height);
        ctx.stroke();
      }
      for (let y = 24; y < height; y += 24) {
        ctx.beginPath();
        ctx.moveTo(0, y + 0.5);
        ctx.lineTo(width, y + 0.5);
        ctx.stroke();
      }
    } else if (paperPattern === "lined") {
      ctx.strokeStyle = "#ECE7DC";
      ctx.lineWidth = 1;
      for (let y = 28; y < height; y += 28) {
        ctx.beginPath();
        ctx.moveTo(0, y + 0.5);
        ctx.lineTo(width, y + 0.5);
        ctx.stroke();
      }
      ctx.strokeStyle = "#F3DFD7";
      ctx.beginPath();
      ctx.moveTo(44.5, 0);
      ctx.lineTo(44.5, height);
      ctx.stroke();
    } else if (paperPattern === "axes") {
      const cx = Math.round(width / 2);
      const cy = Math.round(height / 2);
      ctx.strokeStyle = "#F1ECE2";
      ctx.lineWidth = 1;
      for (let x = cx % 24; x < width; x += 24) {
        ctx.beginPath();
        ctx.moveTo(x + 0.5, 0);
        ctx.lineTo(x + 0.5, height);
        ctx.stroke();
      }
      for (let y = cy % 24; y < height; y += 24) {
        ctx.beginPath();
        ctx.moveTo(0, y + 0.5);
        ctx.lineTo(width, y + 0.5);
        ctx.stroke();
      }
      ctx.strokeStyle = "#94A3B8";
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.moveTo(16, cy);
      ctx.lineTo(width - 16, cy);
      ctx.moveTo(cx, 16);
      ctx.lineTo(cx, height - 16);
      ctx.stroke();
    }

    // Draw vector strokes
    for (const stroke of strokes) {
      if (stroke.points.length < 2) continue;
      ctx.save();
      ctx.strokeStyle = stroke.color;
      ctx.lineWidth = stroke.width;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.globalAlpha = stroke.opacity;
      if (stroke.tool === "highlighter") {
        ctx.globalCompositeOperation = "multiply";
      }
      ctx.beginPath();
      if (stroke.tool === "line") {
        const first = stroke.points[0];
        const last = stroke.points[stroke.points.length - 1];
        ctx.moveTo(first.x, first.y);
        ctx.lineTo(last.x, last.y);
      } else {
        ctx.moveTo(stroke.points[0].x, stroke.points[0].y);
        for (let i = 1; i < stroke.points.length - 1; i++) {
          const midX = (stroke.points[i].x + stroke.points[i + 1].x) / 2;
          const midY = (stroke.points[i].y + stroke.points[i + 1].y) / 2;
          ctx.quadraticCurveTo(stroke.points[i].x, stroke.points[i].y, midX, midY);
        }
        const last = stroke.points[stroke.points.length - 1];
        ctx.lineTo(last.x, last.y);
      }
      ctx.stroke();
      ctx.restore();
    }

    const link = document.createElement("a");
    link.download = "pencily-sketch.png";
    link.href = canvas.toDataURL("image/png");
    link.click();

    setJustExported(true);
    if (exportTimerRef.current !== null) window.clearTimeout(exportTimerRef.current);
    exportTimerRef.current = window.setTimeout(() => setJustExported(false), 1600);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "z") {
      e.preventDefault();
      if (e.shiftKey) {
        handleRedo();
      } else {
        handleUndo();
      }
    } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "y") {
      e.preventDefault();
      handleRedo();
    }
  };

  const toolButtons: Array<{
    id: SketchTool;
    icon: React.ReactNode;
    labelVi: string;
    labelEn: string;
  }> = [
    { id: "pen", icon: <Pencil className="w-3.5 h-3.5" />, labelVi: "Bút viết", labelEn: "Pen" },
    {
      id: "highlighter",
      icon: <Highlighter className="w-3.5 h-3.5" />,
      labelVi: "Bút nhớ dòng",
      labelEn: "Highlighter",
    },
    {
      id: "line",
      icon: <Slash className="w-3.5 h-3.5" />,
      labelVi: "Kẻ đường thẳng (giữ Shift để khóa góc)",
      labelEn: "Straight line (hold Shift to snap)",
    },
    {
      id: "eraser",
      icon: <Eraser className="w-3.5 h-3.5" />,
      labelVi: "Tẩy nét vẽ",
      labelEn: "Stroke eraser",
    },
  ];

  const currentPaperLabel = isVi
    ? PAPER_META[paperPattern].labelVi
    : PAPER_META[paperPattern].labelEn;
  const nextPaperLabel = isVi
    ? PAPER_META[getNextPaperPattern(paperPattern)].labelVi
    : PAPER_META[getNextPaperPattern(paperPattern)].labelEn;

  const gridPatternId = `${patternPrefix}-grid`;
  const linedPatternId = `${patternPrefix}-lined`;
  const axesGridPatternId = `${patternPrefix}-axes-grid`;

  return (
    <div
      tabIndex={0}
      onKeyDown={handleKeyDown}
      className="w-full rounded-2xl bg-white dark:bg-[#111C2E] border border-[#E6E1D6] dark:border-white/12 shadow-pencily-soft overflow-hidden focus:outline-none focus-visible:ring-2 focus-visible:ring-[#4F7ECB]/50"
    >
      {/* Tactile Archival Drafting Toolbar */}
      <div className="px-3 py-2.5 border-b border-[#EFECE4] dark:border-white/10 flex flex-wrap items-center justify-between gap-2 bg-[#FCFBF8] dark:bg-[#162236]">
        {/* Left: Tools + Stroke Weight + Paper Style */}
        <div className="flex items-center gap-1.5">
          {/* Drawing Tool Group */}
          <div
            className="flex items-center gap-0.5 p-0.5 rounded-lg bg-[#F3EFE6]/90 dark:bg-[#0B1320] border border-[#E6E1D6] dark:border-white/10"
            role="radiogroup"
            aria-label={isVi ? "Công cụ vẽ" : "Drawing tools"}
          >
            {toolButtons.map((item) => {
              const active = tool === item.id;
              const label = isVi ? item.labelVi : item.labelEn;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  aria-label={label}
                  title={label}
                  onClick={() => setTool(item.id)}
                  className={`w-7 h-7 rounded-md flex items-center justify-center transition-colors cursor-pointer ${
                    active
                      ? "bg-[#0F2747] dark:bg-[#F7C644] text-white dark:text-[#0B1320] shadow-xs"
                      : "text-[#475569] dark:text-[#94A3B8] hover:text-[#0F2747] dark:hover:text-[#F4F1EA] hover:bg-white/80 dark:hover:bg-white/10"
                  }`}
                >
                  {item.icon}
                </button>
              );
            })}
          </div>

          <span className="h-4 w-px bg-[#E6E1D6] dark:bg-white/10 shrink-0" aria-hidden="true" />

          {/* Stroke Weight Selector (Horizontal Ink Bars — Zero Dots) */}
          <div
            className="flex items-center gap-0.5"
            role="radiogroup"
            aria-label={isVi ? "Độ dày nét" : "Stroke weight"}
          >
            {STROKE_SIZE_OPTIONS.map((opt) => {
              const active = strokeSize === opt.id;
              const label = isVi ? opt.labelVi : opt.labelEn;
              return (
                <button
                  key={opt.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  aria-label={label}
                  title={label}
                  onClick={() => setStrokeSize(opt.id)}
                  className={`w-6 h-7 rounded-md flex items-center justify-center transition-colors cursor-pointer ${
                    active
                      ? "bg-[#EFECE4] dark:bg-white/15 text-[#0F2747] dark:text-[#F4F1EA] border border-[#D8D1C4] dark:border-white/15"
                      : "text-[#64748B] dark:text-[#94A3B8] hover:text-[#0F2747] dark:hover:text-[#F4F1EA] hover:bg-[#F3EFE6]/70 dark:hover:bg-white/10 border border-transparent"
                  }`}
                >
                  <span
                    className="block w-3.5 rounded-[1px] bg-current"
                    style={{ height: `${opt.barHeightPx}px` }}
                    aria-hidden="true"
                  />
                </button>
              );
            })}
          </div>

          <span className="h-4 w-px bg-[#E6E1D6] dark:bg-white/10 shrink-0" aria-hidden="true" />

          {/* Paper Pattern Cycle Button */}
          <button
            type="button"
            onClick={handleCyclePaper}
            aria-label={
              isVi
                ? `Nền giấy: ${currentPaperLabel} (nhấn để chuyển sang ${nextPaperLabel})`
                : `Paper style: ${currentPaperLabel} (switch to ${nextPaperLabel})`
            }
            title={
              isVi
                ? `${currentPaperLabel} → ${nextPaperLabel}`
                : `${currentPaperLabel} → ${nextPaperLabel}`
            }
            className={`w-7 h-7 rounded-md flex items-center justify-center border transition-colors cursor-pointer ${
              paperPattern !== "blank"
                ? "bg-white dark:bg-[#0B1320] border-[#D8D1C4] dark:border-white/15 text-[#0F2747] dark:text-[#F4F1EA] hover:bg-[#F3EFE6] dark:hover:bg-white/10"
                : "bg-transparent border-transparent text-[#475569] dark:text-[#94A3B8] hover:text-[#0F2747] dark:hover:text-[#F4F1EA] hover:bg-[#F3EFE6] dark:hover:bg-white/10"
            }`}
          >
            {renderPaperIcon(paperPattern)}
          </button>

          {/* Compact Sticky Notes Flow Scroll Menu */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setNotesMenuOpen((prev) => !prev)}
              aria-expanded={notesMenuOpen}
              aria-label={isVi ? "Thêm giấy nhớ lên bảng" : "Add sticky note"}
              title={isVi ? "Ghi chú dán (Sticky Notes)" : "Sticky Notes"}
              className={`h-7 px-2 rounded-md inline-flex items-center gap-1 border text-[11px] font-semibold transition-colors cursor-pointer ${
                notesMenuOpen
                  ? "bg-[#FEF08A] border-[#FACC15] text-[#0F2747]"
                  : "bg-white dark:bg-[#0B1320] border-[#D8D1C4] dark:border-white/15 text-[#0F2747] dark:text-[#F4F1EA] hover:bg-[#FEF9C3]"
              }`}
            >
              <StickyNote className="w-3.5 h-3.5 text-[#CA8A04]" />
              <span className="hidden sm:inline">{isVi ? "Note" : "Note"}</span>
            </button>

            {notesMenuOpen && (
              <>
                <div
                  className="fixed inset-0 z-20"
                  aria-hidden="true"
                  onClick={() => setNotesMenuOpen(false)}
                />
                <div className="absolute left-0 mt-2 w-64 rounded-xl border border-[#E6E1D6] dark:border-white/15 bg-white dark:bg-[#111C2E] shadow-xl z-30 p-3 space-y-2.5 max-h-64 overflow-y-auto">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#5C5349] dark:text-[#94A3B8]">
                      {isVi ? "Dán ghi chú mới" : "Add Sticky Note"}
                    </span>
                    <button
                      type="button"
                      onClick={() => setNotesMenuOpen(false)}
                      className="p-0.5 text-slate-400 hover:text-slate-700"
                      aria-label="Close notes menu"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <textarea
                    rows={2}
                    value={draftNoteText}
                    onChange={(e) => setDraftNoteText(e.target.value)}
                    placeholder={isVi ? "Viết mục tiêu hoặc mẹo học..." : "Write a study goal or tip..."}
                    className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-stone-200 dark:border-white/15 bg-stone-50 dark:bg-[#0B1320] text-[#0F2747] dark:text-[#F4F1EA] focus:outline-none focus:border-[#4F7ECB] resize-none"
                  />

                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      {(Object.keys(STICKY_COLOR_STYLES) as StickyColor[]).map((cKey) => (
                        <button
                          key={cKey}
                          type="button"
                          onClick={() => setDraftNoteColor(cKey)}
                          aria-label={isVi ? STICKY_COLOR_STYLES[cKey].labelVi : STICKY_COLOR_STYLES[cKey].labelEn}
                          className={`w-5 h-5 rounded-md border transition-transform ${
                            draftNoteColor === cKey
                              ? "border-[#0F2747] scale-110 ring-1 ring-[#0F2747]/30"
                              : "border-stone-300"
                          }`}
                          style={{ backgroundColor: STICKY_COLOR_STYLES[cKey].dot }}
                        />
                      ))}
                    </div>

                    <button
                      type="button"
                      disabled={!draftNoteText.trim()}
                      onClick={() => {
                        void handleAddStickyNote(draftNoteText, draftNoteColor);
                        setNotesMenuOpen(false);
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#0F2747] hover:bg-[#1B3A63] disabled:opacity-40 text-white text-[11px] font-semibold cursor-pointer"
                    >
                      <Plus className="w-3 h-3" />
                      {isVi ? "Dán lên" : "Pin"}
                    </button>
                  </div>

                  <div className="pt-2 border-t border-stone-100 dark:border-white/10 space-y-1">
                    <p className="text-[10px] text-[#5C5349] dark:text-[#94A3B8]">
                      {backendAuthenticated
                        ? isVi
                          ? "Đã bật đồng bộ theo tài khoản của bạn."
                          : "Synced to your account."
                        : isVi
                          ? "Lưu trên trình duyệt (đăng nhập để đồng bộ)."
                          : "Saved locally (sign in to sync)."}
                    </p>
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 pt-1">
                      {isVi ? "Mẫu nhanh (cuộn xem thêm)" : "Quick templates"}
                    </p>
                    {QUICK_NOTE_PRESETS.map((preset, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => {
                          void handleAddStickyNote(preset.text, preset.color);
                          setNotesMenuOpen(false);
                        }}
                        className="w-full text-left px-2 py-1.5 rounded-lg text-[11px] text-[#0F2747] dark:text-[#CBD5E1] hover:bg-stone-100 dark:hover:bg-white/10 transition-colors flex items-center gap-2"
                      >
                        <span
                          className="w-2.5 h-2.5 rounded-xs shrink-0 border border-black/10"
                          style={{ backgroundColor: STICKY_COLOR_STYLES[preset.color].dot }}
                        />
                        <span className="truncate">{preset.text.replace(/\n/g, " · ")}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </>
            )}
          </div>
        </div>

        {/* Right: Ink Swatches + Undo/Redo/Export/Clear */}
        <div className="flex items-center gap-1.5">
          <div
            className="flex items-center gap-1.5"
            role="radiogroup"
            aria-label={isVi ? "Màu mực" : "Ink color"}
          >
            {INK_OPTIONS.map((opt) => {
              const active = inkColor === opt.color && tool !== "eraser";
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => handleSelectColor(opt.color)}
                  aria-label={isVi ? opt.labelVi : opt.labelEn}
                  aria-checked={active}
                  role="radio"
                  title={isVi ? opt.labelVi : opt.labelEn}
                  className={`w-[18px] h-[18px] rounded-[5px] border transition-transform cursor-pointer flex items-center justify-center ${
                    active
                      ? "border-[#0F2747] dark:border-[#F7C644] scale-110 ring-2 ring-[#0F2747]/20 dark:ring-[#F7C644]/35"
                      : "border-[#D8D1C4] dark:border-white/25 hover:scale-105"
                  }`}
                  style={{ backgroundColor: opt.color }}
                />
              );
            })}
          </div>

          <span className="h-4 w-px bg-[#E6E1D6] dark:bg-white/10 shrink-0" aria-hidden="true" />

          <div className="flex items-center gap-0.5">
            <button
              type="button"
              onClick={handleUndo}
              disabled={!canUndo}
              aria-label={isVi ? "Hoàn tác" : "Undo"}
              title={isVi ? "Hoàn tác (Ctrl+Z)" : "Undo (Ctrl+Z)"}
              className="w-7 h-7 rounded-md flex items-center justify-center text-[#475569] dark:text-[#94A3B8] hover:text-[#0F2747] dark:hover:text-[#F4F1EA] hover:bg-[#F3EFE6] dark:hover:bg-white/10 disabled:opacity-35 disabled:hover:bg-transparent disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              <Undo2 className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={handleRedo}
              disabled={!canRedo}
              aria-label={isVi ? "Làm lại" : "Redo"}
              title={isVi ? "Làm lại (Ctrl+Shift+Z)" : "Redo (Ctrl+Shift+Z)"}
              className="w-7 h-7 rounded-md flex items-center justify-center text-[#475569] dark:text-[#94A3B8] hover:text-[#0F2747] dark:hover:text-[#F4F1EA] hover:bg-[#F3EFE6] dark:hover:bg-white/10 disabled:opacity-35 disabled:hover:bg-transparent disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              <Redo2 className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={handleExportPng}
              disabled={strokes.length === 0}
              aria-label={isVi ? "Tải ảnh PNG" : "Download PNG"}
              title={isVi ? "Tải bản vẽ PNG" : "Download sketch PNG"}
              className="w-7 h-7 rounded-md flex items-center justify-center text-[#475569] dark:text-[#94A3B8] hover:text-[#0F2747] dark:hover:text-[#F4F1EA] hover:bg-[#F3EFE6] dark:hover:bg-white/10 disabled:opacity-35 disabled:hover:bg-transparent disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              {justExported ? (
                <Check className="w-3.5 h-3.5 text-[#15803D] dark:text-emerald-400" />
              ) : (
                <Download className="w-3.5 h-3.5" />
              )}
            </button>

            <button
              type="button"
              onClick={handleClear}
              disabled={!canClear}
              aria-label={isVi ? "Xóa bảng nháp" : "Clear sketchpad"}
              title={isVi ? "Xóa bảng nháp" : "Clear sketchpad"}
              className="w-7 h-7 rounded-md flex items-center justify-center text-[#475569] dark:text-[#94A3B8] hover:text-[#DC2626] dark:hover:text-rose-400 hover:bg-[#FEF2F2] dark:hover:bg-rose-950/50 disabled:opacity-35 disabled:hover:bg-transparent disabled:hover:text-[#475569] disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Interactive Drafting Canvas */}
      <div
        ref={boardRef}
        data-testid="hero-sketchpad"
        data-tool={tool}
        data-paper={paperPattern}
        data-stroke-count={strokes.length}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={finishGesture}
        onPointerCancel={finishGesture}
        onPointerLeave={() => {
          isHoveringRef.current = false;
          finishGesture();
        }}
        className={`relative h-[300px] sm:h-[344px] w-full bg-white dark:bg-[#F6F2E8] select-none touch-none overflow-hidden ${
          tool === "eraser" ? "cursor-cell" : "cursor-crosshair"
        }`}
      >
        {/* Crisp Vector Paper Pattern Layer */}
        {paperPattern !== "blank" && (
          <svg
            className="absolute inset-0 w-full h-full pointer-events-none"
            aria-hidden="true"
          >
            <defs>
              <pattern
                id={gridPatternId}
                width="24"
                height="24"
                patternUnits="userSpaceOnUse"
              >
                <path
                  d="M 24 0 L 0 0 0 24"
                  fill="none"
                  stroke="#EFECE4"
                  strokeWidth="1"
                />
              </pattern>

              <pattern
                id={linedPatternId}
                width="28"
                height="28"
                patternUnits="userSpaceOnUse"
              >
                <path
                  d="M 0 28 L 28 28"
                  fill="none"
                  stroke="#EFECE4"
                  strokeWidth="1"
                />
              </pattern>

              <pattern
                id={axesGridPatternId}
                width="24"
                height="24"
                patternUnits="userSpaceOnUse"
              >
                <path
                  d="M 24 0 L 0 0 0 24"
                  fill="none"
                  stroke="#F4F1EA"
                  strokeWidth="1"
                />
              </pattern>
            </defs>

            {paperPattern === "grid" && (
              <rect width="100%" height="100%" fill={`url(#${gridPatternId})`} />
            )}

            {paperPattern === "lined" && (
              <>
                <rect width="100%" height="100%" fill={`url(#${linedPatternId})`} />
                <line
                  x1="44"
                  y1="0"
                  x2="44"
                  y2="100%"
                  stroke="#F3DFD7"
                  strokeWidth="1.25"
                />
              </>
            )}

            {paperPattern === "axes" && (
              <>
                <rect width="100%" height="100%" fill={`url(#${axesGridPatternId})`} />
                {/* Horizontal X-axis */}
                <line
                  x1="18"
                  y1="50%"
                  x2="96%"
                  y2="50%"
                  stroke="#94A3B8"
                  strokeWidth="1.25"
                />
                {/* Vertical Y-axis */}
                <line
                  x1="50%"
                  y1="16"
                  x2="50%"
                  y2="95%"
                  stroke="#94A3B8"
                  strokeWidth="1.25"
                />
                <text
                  x="95%"
                  y="47%"
                  textAnchor="end"
                  fill="#64748B"
                  fontSize="11"
                  fontFamily="var(--font-lora), Georgia, serif"
                  fontStyle="italic"
                >
                  x
                </text>
                <text
                  x="52%"
                  y="24"
                  fill="#64748B"
                  fontSize="11"
                  fontFamily="var(--font-lora), Georgia, serif"
                  fontStyle="italic"
                >
                  y
                </text>
                <text
                  x="51.5%"
                  y="54.5%"
                  fill="#94A3B8"
                  fontSize="10"
                  fontFamily="var(--font-mono), monospace"
                >
                  O
                </text>
              </>
            )}
          </svg>
        )}

        {/* SVG Drawing Layer */}
        <svg className="absolute inset-0 w-full h-full pointer-events-none">
          {/* Gentle idle ribbon before user interacts */}
          {!hasUserDrawn && strokes.length === 0 && (
            <path
              ref={idlePathRef}
              fill="none"
              stroke="#EAB308"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity="0.55"
            />
          )}

          {/* Completed user strokes */}
          {strokes.map((stroke) => (
            <path
              key={stroke.id}
              d={pointsToSvgPath(stroke.points, stroke.tool === "line")}
              fill="none"
              stroke={stroke.color}
              strokeWidth={stroke.width}
              strokeOpacity={stroke.opacity}
              strokeLinecap="round"
              strokeLinejoin="round"
              style={
                stroke.tool === "highlighter"
                  ? { mixBlendMode: "multiply" }
                  : undefined
              }
            />
          ))}

          {/* Active stroke currently being drawn */}
          <path
            ref={activePathRef}
            fill="none"
            stroke={inkColor}
            strokeWidth={getStrokeRenderProps(
              tool === "eraser" ? "pen" : tool,
              strokeSize
            ).width}
            strokeOpacity={
              getStrokeRenderProps(tool === "eraser" ? "pen" : tool, strokeSize).opacity
            }
            strokeLinecap="round"
            strokeLinejoin="round"
            style={tool === "highlighter" ? { mixBlendMode: "multiply" } : undefined}
          />
        </svg>

        {/* Draggable Sticky Notes Layer */}
        {notes.map((note) => {
          const style = STICKY_COLOR_STYLES[note.color] || STICKY_COLOR_STYLES.yellow;
          return (
            <div
              key={note.id}
              onPointerDown={(e) => {
                e.stopPropagation();
                draggingNoteRef.current = {
                  id: note.id,
                  startClientX: e.clientX,
                  startClientY: e.clientY,
                  origX: note.x,
                  origY: note.y,
                };
                const onMove = (ev: PointerEvent) => {
                  const drag = draggingNoteRef.current;
                  const board = boardRef.current;
                  if (!drag || !board) return;
                  const rect = board.getBoundingClientRect();
                  const dxPct = ((ev.clientX - drag.startClientX) / rect.width) * 100;
                  const dyPct = ((ev.clientY - drag.startClientY) / rect.height) * 100;
                  const nextX = Math.max(2, Math.min(76, drag.origX + dxPct));
                  const nextY = Math.max(2, Math.min(72, drag.origY + dyPct));
                  setNotes((prev) =>
                    prev.map((n) => (n.id === drag.id ? { ...n, x: nextX, y: nextY } : n))
                  );
                };
                const onUp = () => {
                  const drag = draggingNoteRef.current;
                  draggingNoteRef.current = null;
                  window.removeEventListener("pointermove", onMove);
                  window.removeEventListener("pointerup", onUp);
                  if (drag) {
                    setNotes((prev) => {
                      persistNotesLocally(prev);
                      const moved = prev.find((n) => n.id === drag.id);
                      if (moved && backendAuthenticated && !moved.id.startsWith("default-") && !moved.id.startsWith("local-")) {
                        void getAuthHeaders().then((headers) => {
                          if (!headers.Authorization) return;
                          return fetch("/api/sketchpad-notes", {
                            method: "PATCH",
                            headers,
                            body: JSON.stringify({ id: moved.id, x: moved.x, y: moved.y }),
                          });
                        }).catch(() => {});
                      }
                      return prev;
                    });
                  }
                };
                window.addEventListener("pointermove", onMove);
                window.addEventListener("pointerup", onUp);
              }}
              style={{
                left: `${note.x}%`,
                top: `${note.y}%`,
                transform: `rotate(${note.rotate}deg)`,
              }}
              className={`group/note absolute z-10 max-w-[145px] sm:max-w-[165px] px-2.5 py-2 rounded-md border shadow-md cursor-grab active:cursor-grabbing select-none ${style.bg} ${style.border} ${style.text}`}
            >
              <button
                type="button"
                aria-label={isVi ? "Gỡ ghi chú" : "Remove note"}
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => {
                  e.stopPropagation();
                  void handleRemoveStickyNote(note.id);
                }}
                className="opacity-0 group-hover/note:opacity-100 transition-opacity absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-[#0F2747] text-white flex items-center justify-center shadow-xs cursor-pointer"
              >
                <X className="w-2.5 h-2.5" />
              </button>
              <p className="text-[11px] leading-snug font-medium whitespace-pre-line break-words">
                {note.text}
              </p>
            </div>
          );
        })}

        {/* Minimalist Vector Pencil / Block Eraser Cursor (DOM-ref animated at 60fps, zero re-renders) */}
        <div
          ref={pencilRef}
          className="pointer-events-none absolute top-0 left-0 will-change-transform"
          style={{ transform: "translate3d(240px, 170px, 0)" }}
        >
          {tool === "eraser" ? (
            <svg
              width="30"
              height="30"
              viewBox="0 0 32 32"
              fill="none"
              className="-translate-x-[12px] -translate-y-[16px] drop-shadow-xs"
              aria-hidden="true"
            >
              <path
                d="M17.5 6.5L26 15L15 26H8.5L5.5 23L17.5 6.5Z"
                fill="#FCE7F3"
                stroke="#0F2747"
                strokeWidth="1.8"
                strokeLinejoin="round"
              />
              <path
                d="M12.5 13.5L21 22"
                stroke="#0F2747"
                strokeWidth="1.6"
              />
              <path
                d="M17.5 6.5L26 15L21 20L12.5 11.5L17.5 6.5Z"
                fill="#FFFFFF"
                stroke="#0F2747"
                strokeWidth="1.8"
                strokeLinejoin="round"
              />
            </svg>
          ) : (
            <svg
              width="34"
              height="34"
              viewBox="0 0 36 36"
              fill="none"
              className="-translate-x-[3px] -translate-y-[31px] drop-shadow-xs"
              aria-hidden="true"
            >
              <path
                d="M6 30L9.5 19.5L24.5 4.5C25.8 3.2 27.9 3.2 29.2 4.5L31.5 6.8C32.8 8.1 32.8 10.2 31.5 11.5L16.5 26.5L6 30Z"
                fill={tool === "highlighter" ? "#FDE047" : "#FFC83D"}
                stroke="#0F2747"
                strokeWidth="1.8"
                strokeLinejoin="round"
              />
              <path d="M22 7L29 14" stroke="#0F2747" strokeWidth="1.8" />
              <path d="M9.5 19.5L16.5 26.5" stroke="#0F2747" strokeWidth="1.8" />
              <path d="M6 30L10.8 28.4L7.6 25.2L6 30Z" fill={inkColor} />
            </svg>
          )}
        </div>
      </div>
    </div>
  );
}
