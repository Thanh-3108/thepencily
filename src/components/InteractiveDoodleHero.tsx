"use client";

import React, { useEffect, useRef, useState } from "react";
import { RotateCcw } from "lucide-react";
import { usePencily } from "@/context/PencilyContext";

interface Point {
  x: number;
  y: number;
}

interface Stroke {
  color: string;
  points: Point[];
}

const INK_OPTIONS = [
  { id: "navy", color: "#0F2747", labelVi: "Mực xanh đậm", labelEn: "Navy ink" },
  { id: "cobalt", color: "#2563EB", labelVi: "Mực xanh dương", labelEn: "Cobalt ink" },
  { id: "gold", color: "#D97706", labelVi: "Mực vàng ấm", labelEn: "Amber ink" },
  { id: "emerald", color: "#15803D", labelVi: "Mực xanh lá", labelEn: "Forest ink" },
] as const;

function pointsToSvgPath(points: Point[]): string {
  if (points.length === 0) return "";
  if (points.length === 1) return `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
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

export function InteractiveDoodleHero() {
  const { language } = usePencily();
  const isVi = language === "vi";

  const boardRef = useRef<HTMLDivElement>(null);
  const pencilRef = useRef<HTMLDivElement>(null);
  const activePathRef = useRef<SVGPathElement>(null);
  const idlePathRef = useRef<SVGPathElement>(null);

  const [inkColor, setInkColor] = useState<string>(INK_OPTIONS[0].color);
  const [strokes, setStrokes] = useState<Stroke[]>([]);
  const [hasUserDrawn, setHasUserDrawn] = useState(false);

  const isDrawingRef = useRef(false);
  const currentPointsRef = useRef<Point[]>([]);
  const activeColorRef = useRef<string>(INK_OPTIONS[0].color);
  const pointerPosRef = useRef<Point>({ x: 240, y: 170 });
  const pencilPosRef = useRef<Point>({ x: 240, y: 170 });
  const isHoveringRef = useRef(false);

  useEffect(() => {
    activeColorRef.current = inkColor;
  }, [inkColor]);

  // Smooth rAF loop mutating ONLY DOM refs (zero React setState per frame)
  useEffect(() => {
    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let rafId = 0;
    let t = 0;
    const idleTrail: Point[] = [];

    const tick = () => {
      const board = boardRef.current;
      const pencil = pencilRef.current;
      if (board && pencil) {
        const w = board.clientWidth || 460;
        const h = board.clientHeight || 340;

        let targetX = pointerPosRef.current.x;
        let targetY = pointerPosRef.current.y;

        if (!isHoveringRef.current && !isDrawingRef.current) {
          if (!prefersReducedMotion) {
            t += 0.016;
          }
          targetX = w * 0.5 + Math.sin(t) * (w * 0.28);
          targetY = h * 0.48 + Math.sin(t * 2) * (h * 0.16);
        }

        const prevX = pencilPosRef.current.x;
        const prevY = pencilPosRef.current.y;
        const nextX = prevX + (targetX - prevX) * 0.22;
        const nextY = prevY + (targetY - prevY) * 0.22;
        pencilPosRef.current = { x: nextX, y: nextY };

        const dx = targetX - prevX;
        const tilt = Math.max(-14, Math.min(14, dx * 0.45));
        pencil.style.transform = `translate3d(${nextX.toFixed(1)}px, ${nextY.toFixed(1)}px, 0) rotate(${tilt.toFixed(1)}deg)`;

        if (!isHoveringRef.current && !isDrawingRef.current && !prefersReducedMotion && idlePathRef.current) {
          idleTrail.push({ x: nextX, y: nextY });
          if (idleTrail.length > 68) idleTrail.shift();
          idlePathRef.current.setAttribute("d", pointsToSvgPath(idleTrail));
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

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const pt = getLocalPoint(e);
    isDrawingRef.current = true;
    isHoveringRef.current = true;
    pointerPosRef.current = pt;
    currentPointsRef.current = [pt];
    setHasUserDrawn(true);
    if (idlePathRef.current) idlePathRef.current.setAttribute("d", "");
    if (activePathRef.current) {
      activePathRef.current.setAttribute("stroke", activeColorRef.current);
      activePathRef.current.setAttribute("d", pointsToSvgPath([pt]));
    }
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const pt = getLocalPoint(e);
    isHoveringRef.current = true;
    pointerPosRef.current = pt;
    if (!isDrawingRef.current) return;

    const pts = currentPointsRef.current;
    const last = pts[pts.length - 1];
    if (!last || Math.hypot(pt.x - last.x, pt.y - last.y) > 2.5) {
      pts.push(pt);
      if (activePathRef.current) {
        activePathRef.current.setAttribute("d", pointsToSvgPath(pts));
      }
    }
  };

  const finishStroke = () => {
    if (!isDrawingRef.current) return;
    isDrawingRef.current = false;
    const pts = currentPointsRef.current;
    if (pts.length > 1) {
      const finished: Stroke = { color: activeColorRef.current, points: [...pts] };
      setStrokes((prev) => [...prev.slice(-24), finished]);
    }
    currentPointsRef.current = [];
    if (activePathRef.current) activePathRef.current.setAttribute("d", "");
  };

  const handleReset = () => {
    setStrokes([]);
    setHasUserDrawn(false);
    currentPointsRef.current = [];
    if (activePathRef.current) activePathRef.current.setAttribute("d", "");
  };

  return (
    <div className="w-full rounded-2xl bg-white border border-[#E6E1D6] shadow-pencily-soft overflow-hidden">
      {/* Subtle sketchbook header bar */}
      <div className="px-4 py-3 border-b border-[#EFECE4] flex items-center justify-between gap-3 bg-[#FCFBF8]">
        <span className="text-xs font-medium text-[#475569]">
          {isVi ? "Bảng nháp The Pencily · Kéo chuột để vẽ thử" : "Pencily Scratchpad · Drag to sketch"}
        </span>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5" role="radiogroup" aria-label="Ink color">
            {INK_OPTIONS.map((opt) => {
              const active = inkColor === opt.color;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setInkColor(opt.color)}
                  aria-label={isVi ? opt.labelVi : opt.labelEn}
                  aria-checked={active}
                  role="radio"
                  className={`w-5 h-5 rounded-md border transition-transform cursor-pointer flex items-center justify-center ${
                    active
                      ? "border-[#0F2747] scale-110"
                      : "border-[#D8D1C4] hover:scale-105"
                  }`}
                  style={{ backgroundColor: opt.color }}
                />
              );
            })}
          </div>

          {hasUserDrawn && (
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-xs font-medium text-[#475569] hover:text-[#0F2747] hover:bg-[#F3EFE6] transition-colors cursor-pointer"
              aria-label={isVi ? "Xóa bảng nháp" : "Clear sketchpad"}
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{isVi ? "Xóa" : "Clear"}</span>
            </button>
          )}
        </div>
      </div>

      {/* Interactive drafting canvas */}
      <div
        ref={boardRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={finishStroke}
        onPointerCancel={finishStroke}
        onPointerLeave={() => {
          isHoveringRef.current = false;
          finishStroke();
        }}
        className="relative h-[300px] sm:h-[340px] w-full bg-stationery-grid select-none touch-none cursor-crosshair overflow-hidden"
      >
        {/* Subtle notebook study annotations (quiet background context, never noisy) */}
        <div className="pointer-events-none absolute top-4 left-4 text-[11px] font-mono text-[#94A3B8] select-none">
          f(x) = ∫ peer_study dx
        </div>
        <div className="pointer-events-none absolute bottom-4 right-4 text-[11px] font-mono text-[#94A3B8] select-none">
          {isVi ? "Toán · SAT · IELTS · Tin học" : "Math · SAT · IELTS · CS"}
        </div>

        {/* SVG Drawing Layer */}
        <svg className="absolute inset-0 w-full h-full pointer-events-none">
          {/* Gentle idle ribbon before user interacts */}
          {!hasUserDrawn && (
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
          {strokes.map((stroke, idx) => (
            <path
              key={idx}
              d={pointsToSvgPath(stroke.points)}
              fill="none"
              stroke={stroke.color}
              strokeWidth="2.75"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          ))}

          {/* Active stroke currently being drawn */}
          <path
            ref={activePathRef}
            fill="none"
            stroke={inkColor}
            strokeWidth="2.75"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>

        {/* Minimalist Vector Pencil Cursor (DOM-ref animated at 60fps, zero re-renders) */}
        <div
          ref={pencilRef}
          className="pointer-events-none absolute top-0 left-0 will-change-transform"
          style={{ transform: "translate3d(240px, 170px, 0)" }}
        >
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
              fill="#FFC83D"
              stroke="#0F2747"
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
            <path d="M22 7L29 14" stroke="#0F2747" strokeWidth="1.8" />
            <path d="M9.5 19.5L16.5 26.5" stroke="#0F2747" strokeWidth="1.8" />
            <path d="M6 30L10.8 28.4L7.6 25.2L6 30Z" fill="#0F2747" />
          </svg>
        </div>
      </div>
    </div>
  );
}
