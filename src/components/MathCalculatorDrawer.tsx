import React, { useEffect, useRef, useState } from 'react';
import {
  Calculator,
  GripHorizontal,
  LineChart,
  Maximize2,
  Minimize2,
  Minus,
  Plus,
  RefreshCw,
  RotateCcw,
  X,
} from 'lucide-react';
import { evaluateMathExpression } from '../utils/mathEval';
import { CasioFx580Simulator } from './CasioFx580Simulator';

interface MathCalculatorDrawerProps {
  open: boolean;
  onClose: () => void;
}

type CalcTab = 'desmos' | 'casio';

interface DesmosCalculatorInstance {
  destroy: () => void;
  resize: () => void;
  getState: () => unknown;
  setState: (state: unknown) => void;
}

declare global {
  interface Window {
    Desmos?: {
      GraphingCalculator: (
        el: HTMLElement,
        options?: Record<string, unknown>
      ) => DesmosCalculatorInstance;
    };
  }
}

const DESMOS_SCRIPT_ID = 'desmos-graphing-api-script';
const DESMOS_API_URL =
  'https://www.desmos.com/api/v1.9/calculator.js?apiKey=dcb31709b452b1cf9dc26972add0fda6';

let desmosLoadPromise: Promise<void> | null = null;

function loadDesmosApi(): Promise<void> {
  if (typeof window === 'undefined') return Promise.reject(new Error('No window'));
  if (window.Desmos?.GraphingCalculator) return Promise.resolve();
  if (desmosLoadPromise) return desmosLoadPromise;

  desmosLoadPromise = new Promise<void>((resolve, reject) => {
    const existing = document.getElementById(DESMOS_SCRIPT_ID) as HTMLScriptElement | null;
    if (existing) {
      if (window.Desmos?.GraphingCalculator) {
        resolve();
        return;
      }
      existing.addEventListener('load', () => resolve(), { once: true });
      existing.addEventListener('error', () => reject(new Error('Desmos failed to load')), {
        once: true,
      });
      return;
    }

    const script = document.createElement('script');
    script.id = DESMOS_SCRIPT_ID;
    script.src = DESMOS_API_URL;
    script.async = true;
    script.onload = () => {
      if (window.Desmos?.GraphingCalculator) resolve();
      else reject(new Error('Desmos global missing'));
    };
    script.onerror = () => {
      desmosLoadPromise = null;
      reject(new Error('Desmos script network error'));
    };
    document.head.appendChild(script);
  });

  return desmosLoadPromise;
}

const CURVE_COLORS = ['#2346D9', '#B91C1C', '#15803D'];

const OfflineFallbackGrapher: React.FC<{ onRetryDesmos: () => void }> = ({ onRetryDesmos }) => {
  const [expressions, setExpressions] = useState<string[]>(['x^2 - 4', '2x + 1', '']);
  const [sciInput, setSciInput] = useState<string>('sqrt(15^2 - 9^2)');
  const [zoom, setZoom] = useState<number>(10);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const sciResult = evaluateMathExpression(sciInput, 0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, w, h);

    const scaleX = w / (zoom * 2);
    const scaleY = h / (zoom * 2);
    const originX = w / 2;
    const originY = h / 2;
    const step = zoom <= 6 ? 1 : zoom <= 15 ? 2 : 5;

    ctx.strokeStyle = '#E8ECF4';
    ctx.lineWidth = 1;
    for (let x = -zoom; x <= zoom; x += step) {
      const px = originX + x * scaleX;
      ctx.beginPath();
      ctx.moveTo(px, 0);
      ctx.lineTo(px, h);
      ctx.stroke();
    }
    for (let y = -zoom; y <= zoom; y += step) {
      const py = originY - y * scaleY;
      ctx.beginPath();
      ctx.moveTo(0, py);
      ctx.lineTo(w, py);
      ctx.stroke();
    }

    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, originY);
    ctx.lineTo(w, originY);
    ctx.moveTo(originX, 0);
    ctx.lineTo(originX, h);
    ctx.stroke();

    ctx.fillStyle = '#64748B';
    ctx.font = '10px "IBM Plex Mono", monospace';
    for (let v = -zoom; v <= zoom; v += step) {
      if (v === 0) continue;
      ctx.fillText(String(v), originX + v * scaleX + 2, originY + 12);
      ctx.fillText(String(v), originX + 4, originY - v * scaleY - 2);
    }

    expressions.forEach((expr, idx) => {
      const trimmed = expr.trim();
      if (!trimmed) return;
      ctx.strokeStyle = CURVE_COLORS[idx % CURVE_COLORS.length];
      ctx.lineWidth = 2;
      ctx.beginPath();
      let started = false;
      for (let px = 0; px <= w; px += 1.5) {
        const xVal = (px - originX) / scaleX;
        const yVal = evaluateMathExpression(trimmed, xVal);
        if (yVal === null || !Number.isFinite(yVal) || Math.abs(yVal) > zoom * 4) {
          started = false;
          continue;
        }
        const py = originY - yVal * scaleY;
        if (!started) {
          ctx.moveTo(px, py);
          started = true;
        } else {
          ctx.lineTo(px, py);
        }
      }
      ctx.stroke();
    });
  }, [expressions, zoom]);

  return (
    <div className="bg-white flex flex-col">
      <div className="px-3 py-2 bg-[#FEF6DC] border-b border-[#E8C975] flex items-center justify-between gap-2 text-xs text-[#142B44]">
        <span>Offline Graphing Mode (Desmos CDN unreachable)</span>
        <button
          type="button"
          onClick={onRetryDesmos}
          className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold bg-white border border-[#D8CBB6] rounded hover:border-[#142B44]"
        >
          <RefreshCw className="w-3 h-3" />
          Retry Desmos
        </button>
      </div>
      <div className="p-3 bg-[#F7F8FB] border-b border-[#DDE2EC]">
        <div className="flex items-center gap-2">
          <input
            type="text"
            aria-label="Quick scientific expression"
            value={sciInput}
            onChange={(e) => setSciInput(e.target.value)}
            className="flex-1 px-2.5 py-1.5 text-sm font-mono bg-white border border-[#CBD5E1] rounded-md"
          />
          <div className="px-2.5 py-1.5 text-sm font-mono font-semibold text-[#1A1D24] bg-white border border-[#DDE2EC] rounded-md min-w-[78px] text-right tabular-nums">
            {sciResult !== null ? Number(sciResult.toFixed(4)) : '—'}
          </div>
        </div>
      </div>
      <div className="p-3 space-y-2 border-b border-[#DDE2EC]">
        {expressions.map((expr, idx) => (
          <div key={idx} className="flex items-center gap-2">
            <span
              className="w-3 h-3 rounded-full shrink-0"
              style={{ backgroundColor: CURVE_COLORS[idx % CURVE_COLORS.length] }}
              aria-hidden="true"
            />
            <span className="text-xs font-mono text-[#525B6B] shrink-0">y =</span>
            <input
              type="text"
              aria-label={`Graph equation ${idx + 1}`}
              value={expr}
              onChange={(e) => {
                const next = [...expressions];
                next[idx] = e.target.value;
                setExpressions(next);
              }}
              placeholder={idx === 2 ? 'Enter function of x...' : ''}
              className="flex-1 px-2 py-1 text-sm font-mono border border-[#DDE2EC] rounded"
            />
          </div>
        ))}
      </div>
      <div className="relative bg-white p-2">
        <canvas
          ref={canvasRef}
          width={480}
          height={280}
          className="w-full h-[280px] border border-[#E5E9F2] rounded"
        />
        <div className="absolute right-4 bottom-4 flex items-center gap-1 bg-white/95 border border-[#DDE2EC] rounded-md p-0.5 shadow-sm">
          <button
            type="button"
            aria-label="Zoom in graph"
            onClick={() => setZoom((z) => Math.max(2, z - 2))}
            className="p-1 text-[#1A1D24] hover:bg-[#F1F5F9] rounded"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            aria-label="Zoom out graph"
            onClick={() => setZoom((z) => Math.min(40, z + 4))}
            className="p-1 text-[#1A1D24] hover:bg-[#F1F5F9] rounded"
          >
            <Minus className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            aria-label="Reset graph zoom"
            onClick={() => setZoom(10)}
            className="p-1 text-[#1A1D24] hover:bg-[#F1F5F9] rounded"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};

export const MathCalculatorDrawer: React.FC<MathCalculatorDrawerProps> = ({ open, onClose }) => {
  const [activeTab, setActiveTab] = useState<CalcTab>('desmos');
  const [expanded, setExpanded] = useState(false);
  const [desmosStatus, setDesmosStatus] = useState<'loading' | 'ready' | 'fallback'>('loading');
  const [desmosRetryCount, setDesmosRetryCount] = useState(0);

  // Floating position offset (draggable via header handle)
  const [offset, setOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const dragStateRef = useRef<{
    dragging: boolean;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
  }>({ dragging: false, startX: 0, startY: 0, origX: 0, origY: 0 });

  const desmosMountRef = useRef<HTMLDivElement | null>(null);
  const desmosInstanceRef = useRef<DesmosCalculatorInstance | null>(null);
  const savedDesmosStateRef = useRef<unknown>(null);

  // Mount / preserve official Desmos Graphing Calculator when Desmos tab is open
  useEffect(() => {
    if (!open || activeTab !== 'desmos') return;

    let cancelled = false;
    setDesmosStatus('loading');

    const timeoutId = window.setTimeout(() => {
      if (!cancelled && !window.Desmos?.GraphingCalculator) {
        setDesmosStatus('fallback');
      }
    }, 6500);

    void loadDesmosApi()
      .then(() => {
        window.clearTimeout(timeoutId);
        if (cancelled || !desmosMountRef.current || !window.Desmos?.GraphingCalculator) return;

        if (desmosInstanceRef.current) {
          desmosInstanceRef.current.destroy();
          desmosInstanceRef.current = null;
        }

        const calc = window.Desmos.GraphingCalculator(desmosMountRef.current, {
          expressions: true,
          keypad: true,
          settingsMenu: true,
          zoomButtons: true,
          expressionsTopbar: true,
          border: false,
          degreeMode: false,
        });

        if (savedDesmosStateRef.current) {
          try {
            calc.setState(savedDesmosStateRef.current);
          } catch {
            // Ignore malformed saved state
          }
        }

        desmosInstanceRef.current = calc;
        setDesmosStatus('ready');
      })
      .catch(() => {
        window.clearTimeout(timeoutId);
        if (!cancelled) setDesmosStatus('fallback');
      });

    return () => {
      cancelled = true;
      window.clearTimeout(timeoutId);
      if (desmosInstanceRef.current) {
        try {
          savedDesmosStateRef.current = desmosInstanceRef.current.getState();
        } catch {
          // Ignore
        }
        desmosInstanceRef.current.destroy();
        desmosInstanceRef.current = null;
      }
    };
  }, [open, activeTab, desmosRetryCount]);

  // Resize Desmos smoothly when toggling compact/expanded
  useEffect(() => {
    if (desmosInstanceRef.current && activeTab === 'desmos') {
      const id = window.setTimeout(() => {
        desmosInstanceRef.current?.resize();
      }, 60);
      return () => window.clearTimeout(id);
    }
  }, [expanded, activeTab]);

  // Drag-to-move pointer handlers + viewport resize clamping
  useEffect(() => {
    const clampOffset = (x: number, y: number) => ({
      x: Math.max(-Math.max(0, window.innerWidth - 260), Math.min(12, x)),
      y: Math.max(-44, Math.min(Math.max(0, window.innerHeight - 140), y)),
    });

    const onMove = (e: PointerEvent) => {
      if (!dragStateRef.current.dragging) return;
      const dx = e.clientX - dragStateRef.current.startX;
      const dy = e.clientY - dragStateRef.current.startY;
      setOffset(clampOffset(dragStateRef.current.origX + dx, dragStateRef.current.origY + dy));
    };
    const onUp = () => {
      dragStateRef.current.dragging = false;
    };
    const onResize = () => {
      setOffset((prev) => clampOffset(prev.x, prev.y));
      desmosInstanceRef.current?.resize();
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('resize', onResize);
    };
  }, []);

  if (!open) return null;

  const drawerWidthClass =
    activeTab === 'casio'
      ? 'w-[364px]'
      : expanded
        ? 'w-[760px]'
        : 'w-[540px]';

  const desmosHeightClass = expanded ? 'h-[min(580px,70vh)]' : 'h-[min(470px,62vh)]';

  return (
    <aside
      aria-label="SAT Math Calculator Suite"
      style={{ transform: `translate3d(${offset.x}px, ${offset.y}px, 0)` }}
      className={`fixed right-2 sm:right-5 top-[68px] z-50 ${drawerWidthClass} max-w-[calc(100vw-1rem)] max-h-[calc(100vh-8.5rem)] bg-white border border-[#142B44]/25 rounded-2xl shadow-2xl overflow-y-auto overflow-x-hidden flex flex-col transition-[width] duration-150`}
    >
      {/* Draggable Header with Desmos / Casio Mode Switcher */}
      <div
        onPointerDown={(e) => {
          if ((e.target as HTMLElement).closest('button')) return;
          dragStateRef.current = {
            dragging: true,
            startX: e.clientX,
            startY: e.clientY,
            origX: offset.x,
            origY: offset.y,
          };
        }}
        className="sticky top-0 z-20 shrink-0 flex items-center justify-between gap-2 px-2.5 py-2 bg-[#142B44] text-white cursor-grab active:cursor-grabbing select-none"
      >
        <div className="flex items-center gap-1.5 min-w-0">
          <GripHorizontal className="w-4 h-4 text-[#94A3B8] shrink-0" aria-hidden="true" />
          <div
            role="tablist"
            aria-label="Calculator type"
            className="inline-flex items-center p-0.5 bg-white/10 rounded-lg"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'desmos'}
              onClick={() => setActiveTab('desmos')}
              className={`inline-flex items-center gap-1 px-2 py-1 text-[11.5px] font-bold rounded-md transition-colors whitespace-nowrap ${
                activeTab === 'desmos'
                  ? 'bg-[#F5BC38] text-[#142B44]'
                  : 'text-[#EBDAC1] hover:text-white'
              }`}
            >
              <LineChart className="w-3.5 h-3.5" />
              Desmos
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'casio'}
              onClick={() => setActiveTab('casio')}
              className={`inline-flex items-center gap-1 px-2 py-1 text-[11.5px] font-bold rounded-md transition-colors whitespace-nowrap ${
                activeTab === 'casio'
                  ? 'bg-[#F5BC38] text-[#142B44]'
                  : 'text-[#EBDAC1] hover:text-white'
              }`}
            >
              <Calculator className="w-3.5 h-3.5" />
              Casio fx-580VN X
            </button>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {activeTab === 'desmos' && (
            <button
              type="button"
              onClick={() => setExpanded((e) => !e)}
              aria-label={expanded ? 'Compact calculator' : 'Expand calculator'}
              title={expanded ? 'Compact view' : 'Expand Desmos'}
              className="p-1.5 rounded-md hover:bg-white/15 text-[#EBDAC1] hover:text-white transition-colors"
            >
              {expanded ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Calculator"
            className="p-1.5 rounded-md hover:bg-white/15 text-[#EBDAC1] hover:text-white transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Calculator Body */}
      {activeTab === 'desmos' ? (
        desmosStatus === 'fallback' ? (
          <OfflineFallbackGrapher
            onRetryDesmos={() => {
              desmosLoadPromise = null;
              setDesmosRetryCount((c) => c + 1);
            }}
          />
        ) : (
          <div className={`relative w-full ${desmosHeightClass} bg-white`}>
            {desmosStatus === 'loading' && (
              <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-2 bg-[#FAF6EE] text-[#142B44]">
                <div className="w-6 h-6 border-2 border-[#142B44] border-t-[#F5BC38] rounded-full animate-spin" />
                <span className="text-xs font-semibold">Loading Official Desmos Graphing Calculator…</span>
              </div>
            )}
            <div ref={desmosMountRef} className="w-full h-full" />
          </div>
        )
      ) : (
        <CasioFx580Simulator />
      )}
    </aside>
  );
};
