import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CasioAngleMode,
  InequalityOp,
  computeLinearRegression,
  computeStats1Var,
  convertBaseN,
  evaluateCasioExpression,
  evaluateComplexExpression,
  formatCasioDecimal,
  generateFunctionTable,
  numericalDerivative,
  numericalIntegral,
  primeFactorize,
  solveCubic,
  solveEquationNumeric,
  solveLinear2x2,
  solveLinear3x3,
  solveQuadratic,
  solveQuadraticInequality,
  solveQuartic,
  solveRatio,
  toDmsLabel,
  toExactCasioLabel,
  toMixedFractionLabel,
} from '../utils/casioEngine';

type CalcScreenMode =
  | 'comp'
  | 'menu'
  | 'setup'
  | 'optn'
  | 'solve'
  | 'calc'
  | 'deriv'
  | 'integral'
  | 'complex'
  | 'basen'
  | 'stats'
  | 'table'
  | 'eq-menu'
  | 'eq-simul2'
  | 'eq-simul3'
  | 'eq-quad'
  | 'eq-cubic'
  | 'eq-quartic'
  | 'ineq'
  | 'ratio';

type BaseNRadix = 'DEC' | 'HEX' | 'BIN' | 'OCT';

interface HistoryItem {
  expr: string;
  exactLabel: string | null;
  mixedLabel: string | null;
  decimalLabel: string;
  value: number;
}

interface SciKeyDef {
  id: string;
  label: React.ReactNode;
  ariaLabel: string;
  shiftLabel?: React.ReactNode;
  alphaLabel?: React.ReactNode;
  alphaColor?: 'red' | 'cyan';
  onPress: () => void;
  onShift?: () => void;
  onAlpha?: () => void;
}

interface MainKeyDef {
  id: string;
  label: React.ReactNode;
  ariaLabel: string;
  shiftLabel?: React.ReactNode;
  alphaLabel?: React.ReactNode;
  variant: 'white' | 'blue';
  onPress: () => void;
  onShift?: () => void;
  onAlpha?: () => void;
}

/**
 * Renders Natural-V.P.A.M. stacked fractions for exact Casio outputs like
 * "5/8", "-3/2", "2 1/3", "(3 + √5)/2", "√3/2" while falling back cleanly for other strings.
 */
function renderNaturalOutput(text: string): React.ReactNode {
  const trimmed = text.trim();
  if (!trimmed) return null;

  // Mixed fraction: e.g. "2 1/3" or "-2 1/3"
  const mixed = /^(-?\d+)\s+(\d+)\/(\d+)$/.exec(trimmed);
  if (mixed) {
    return (
      <span className="inline-flex items-center gap-1 leading-none">
        <span>{mixed[1]}</span>
        <span className="inline-flex flex-col items-center text-[11px] leading-[1.05]">
          <span className="border-b border-[#151C15] px-0.5 pb-[1px]">{mixed[2]}</span>
          <span className="px-0.5 pt-[1px]">{mixed[3]}</span>
        </span>
      </span>
    );
  }

  // Parenthesized numerator fraction: e.g. "(3 + √5)/2" or "(1 − √3i)/2"
  const parenFrac = /^\(([^()]+)\)\/(\d+)$/.exec(trimmed);
  if (parenFrac) {
    return (
      <span className="inline-flex flex-col items-center text-[12px] leading-[1.05]">
        <span className="border-b border-[#151C15] px-1 pb-[1px]">{parenFrac[1]}</span>
        <span className="px-1 pt-[1px]">{parenFrac[2]}</span>
      </span>
    );
  }

  // Simple fraction or radical/pi fraction: e.g. "-5/8", "√3/2", "2π/3"
  const simpleFrac = /^(-?[\d√πi]+)\/(\d+)$/.exec(trimmed);
  if (simpleFrac) {
    const isNeg = simpleFrac[1].startsWith('-');
    const num = isNeg ? simpleFrac[1].slice(1) : simpleFrac[1];
    return (
      <span className="inline-flex items-center gap-0.5 leading-none">
        {isNeg && <span>−</span>}
        <span className="inline-flex flex-col items-center text-[12px] leading-[1.05]">
          <span className="border-b border-[#151C15] px-1 pb-[1px]">{num}</span>
          <span className="px-1 pt-[1px]">{simpleFrac[2]}</span>
        </span>
      </span>
    );
  }

  return <span>{trimmed}</span>;
}

function parseNumberList(raw: string): number[] {
  return raw
    .split(/[\s,;]+/)
    .map((s) => s.trim())
    .filter(Boolean)
    .map((s) => Number(s))
    .filter((n) => Number.isFinite(n));
}

function parsePairsList(raw: string): Array<[number, number]> {
  const lines = raw
    .split(/[\n;]+/)
    .map((l) => l.trim())
    .filter(Boolean);
  const pairs: Array<[number, number]> = [];
  for (const line of lines) {
    const parts = line
      .split(/[\s,]+/)
      .map((p) => p.trim())
      .filter(Boolean);
    if (parts.length >= 2) {
      const x = Number(parts[0]);
      const y = Number(parts[1]);
      if (Number.isFinite(x) && Number.isFinite(y)) {
        pairs.push([x, y]);
      }
    }
  }
  return pairs;
}

export const CasioFx580Simulator: React.FC = () => {
  const containerRef = useRef<HTMLDivElement | null>(null);

  const [screen, setScreen] = useState<CalcScreenMode>('comp');
  const [angleMode, setAngleMode] = useState<CasioAngleMode>('DEG');
  const [shiftActive, setShiftActive] = useState(false);
  const [alphaActive, setAlphaActive] = useState(false);
  const [stoActive, setStoActive] = useState(false);
  const [kbCaptureEnabled, setKbCaptureEnabled] = useState(true);
  const [showKbHelp, setShowKbHelp] = useState(false);
  const [pressedKeyId, setPressedKeyId] = useState<string | null>(null);

  // COMP mode state
  const [expr, setExpr] = useState('');
  const [undoExpr, setUndoExpr] = useState('');
  const [cursorPos, setCursorPos] = useState(0);
  const [resultValue, setResultValue] = useState<number | null>(null);
  const [resultExact, setResultExact] = useState<string | null>(null);
  const [resultMixed, setResultMixed] = useState<string | null>(null);
  const [resultDecimal, setResultDecimal] = useState<string>('0');
  const [specialDisplay, setSpecialDisplay] = useState<{
    tag: 'FACT' | 'DMS' | 'MIXED' | 'SOLVE';
    text: string;
  } | null>(null);
  const [showExact, setShowExact] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusBanner, setStatusBanner] = useState<string | null>(null);
  const [ans, setAns] = useState(0);
  const [preAns, setPreAns] = useState(0);
  const [vars, setVars] = useState<Record<string, number>>({
    A: 0,
    B: 0,
    C: 0,
    D: 0,
    E: 0,
    F: 0,
    X: 0,
    Y: 0,
    M: 0,
  });
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [historyIdx, setHistoryIdx] = useState<number>(-1);
  const [justEvaluated, setJustEvaluated] = useState(false);

  // SHIFT+CALC (SOLVE) state
  const [solveEq, setSolveEq] = useState('2x + 3 = 11');
  const [solveGuess, setSolveGuess] = useState('0');
  const [solveOutput, setSolveOutput] = useState<string | null>(null);

  // CALC state
  const [calcExpr, setCalcExpr] = useState('3x^2 - 2x + 5');
  const [calcX, setCalcX] = useState('2');
  const [calcOutput, setCalcOutput] = useState<string | null>(null);

  // Calculus (d/dx & ∫) state
  const [derivExpr, setDerivExpr] = useState('x^3 - 2x');
  const [derivAt, setDerivAt] = useState('2');
  const [derivOutput, setDerivOutput] = useState<string | null>(null);

  const [intExpr, setIntExpr] = useState('x^2');
  const [intLower, setIntLower] = useState('0');
  const [intUpper, setIntUpper] = useState('3');
  const [intOutput, setIntOutput] = useState<string | null>(null);

  // Mode 2: Complex state
  const [complexExpr, setComplexExpr] = useState('(2+3i)(1-i)');
  const [complexPolar, setComplexPolar] = useState(false);

  // Mode 3: Base-N state
  const [baseRadix, setBaseRadix] = useState<BaseNRadix>('DEC');
  const [baseInput, setBaseInput] = useState('255');

  // Mode 6: Statistics state
  const [statsSubMode, setStatsSubMode] = useState<'1var' | 'linreg'>('1var');
  const [statsRaw, setStatsRaw] = useState('12, 15, 18, 20, 25');
  const [regRaw, setRegRaw] = useState('1,3; 2,5; 3,7; 4,9');

  // Mode 8: Table state
  const [tableF, setTableF] = useState('x^2 - 4');
  const [tableG, setTableG] = useState('2x + 1');
  const [tableStart, setTableStart] = useState('-2');
  const [tableEnd, setTableEnd] = useState('4');
  const [tableStep, setTableStep] = useState('1');

  // Mode 9: Equation solver states (2×2, 3×3, Quad, Cubic, Quartic)
  const [sim2, setSim2] = useState({ a1: '2', b1: '3', c1: '13', a2: '1', b2: '-1', c2: '-1' });
  const [sim3, setSim3] = useState([
    ['1', '1', '1', '6'],
    ['2', '-1', '1', '3'],
    ['1', '2', '-1', '2'],
  ]);
  const [quad, setQuad] = useState({ a: '1', b: '-3', c: '1' });
  const [cubic, setCubic] = useState({ a: '1', b: '-6', c: '11', d: '-6' });
  const [quartic, setQuartic] = useState({ a: '1', b: '0', c: '-5', d: '0', e: '4' });

  // Mode A: Inequality state
  const [ineq, setIneq] = useState<{ a: string; b: string; c: string; op: InequalityOp }>({
    a: '1',
    b: '-5',
    c: '6',
    op: '<',
  });

  // Mode C: Ratio state
  const [ratioMode, setRatioMode] = useState<'X_IN_C' | 'X_IN_D'>('X_IN_C');
  const [ratioVals, setRatioVals] = useState({ a: '3', b: '4', known: '20' });

  const flashKeyPress = useCallback((keyId: string) => {
    setPressedKeyId(keyId);
    window.setTimeout(() => {
      setPressedKeyId((curr) => (curr === keyId ? null : curr));
    }, 115);
  }, []);

  const clearModifiers = useCallback(() => {
    setShiftActive(false);
    setAlphaActive(false);
  }, []);

  const flashBanner = useCallback((msg: string) => {
    setStatusBanner(msg);
  }, []);

  useEffect(() => {
    if (!statusBanner) return;
    const id = window.setTimeout(() => setStatusBanner(null), 1700);
    return () => window.clearTimeout(id);
  }, [statusBanner]);

  // Live non-intrusive preview while typing valid COMP expressions
  const livePreview = useMemo(() => {
    if (screen !== 'comp' || justEvaluated || !expr.trim() || expr.includes('=')) return null;
    const opens = (expr.match(/\(/g) || []).length;
    const closes = (expr.match(/\)/g) || []).length;
    const balanced = opens > closes ? expr + ')'.repeat(opens - closes) : expr;
    const res = evaluateCasioExpression(balanced, { angleMode, ans, preAns, vars });
    if (!res) return null;
    return res.exactLabel ?? res.decimalLabel;
  }, [screen, justEvaluated, expr, angleMode, ans, preAns, vars]);

  const insertToken = useCallback(
    (token: string, binaryOperator = false) => {
      if (screen === 'basen') {
        setBaseInput((prev) => (prev === '0' ? token.toUpperCase() : prev + token.toUpperCase()));
        return;
      }
      if (screen === 'complex') {
        setComplexExpr((prev) => prev + token);
        return;
      }
      if (screen !== 'comp') setScreen('comp');
      setErrorMsg(null);
      setSpecialDisplay(null);
      setStoActive(false);

      if (justEvaluated) {
        setUndoExpr(expr);
        if (binaryOperator) {
          const next = `Ans${token}`;
          setExpr(next);
          setCursorPos(next.length);
        } else {
          setExpr(token);
          setCursorPos(token.length);
        }
        setJustEvaluated(false);
        return;
      }

      setUndoExpr(expr);
      const pos = Math.max(0, Math.min(cursorPos, expr.length));
      const next = expr.slice(0, pos) + token + expr.slice(pos);
      setExpr(next);
      setCursorPos(pos + token.length);
    },
    [screen, justEvaluated, expr, cursorPos]
  );

  const handleStoreToVar = useCallback(
    (varName: string) => {
      const valToStore =
        justEvaluated && resultValue !== null
          ? resultValue
          : expr.trim()
            ? evaluateCasioExpression(expr, { angleMode, ans, preAns, vars })?.value ?? null
            : ans;
      if (valToStore === null || !Number.isFinite(valToStore)) {
        setErrorMsg('Syntax ERROR');
        setStoActive(false);
        return;
      }
      setVars((prev) => ({ ...prev, [varName]: valToStore }));
      setResultValue(valToStore);
      setResultExact(toExactCasioLabel(valToStore));
      setResultMixed(toMixedFractionLabel(valToStore));
      setResultDecimal(formatCasioDecimal(valToStore));
      setSpecialDisplay(null);
      setStoActive(false);
      flashBanner(`→ ${varName} = ${formatCasioDecimal(valToStore)}`);
      setJustEvaluated(true);
    },
    [justEvaluated, resultValue, expr, angleMode, ans, preAns, vars, flashBanner]
  );

  const handleAlphaVarPress = useCallback(
    (varName: string) => {
      if (screen === 'basen' && baseRadix === 'HEX' && 'ABCDEF'.includes(varName)) {
        setBaseInput((prev) => (prev === '0' ? varName : prev + varName));
        return;
      }
      if (stoActive) {
        handleStoreToVar(varName);
      } else {
        insertToken(varName);
      }
    },
    [screen, baseRadix, stoActive, handleStoreToVar, insertToken]
  );

  const handleEvaluate = useCallback(
    (forceDecimal = false) => {
      if (screen === 'solve') {
        const res = solveEquationNumeric(solveEq, Number(solveGuess) || 0, angleMode, vars);
        if (!res.solved || res.x === undefined) {
          setSolveOutput("Can't Solve");
        } else {
          setVars((prev) => ({ ...prev, X: res.x! }));
          setPreAns(ans);
          setAns(res.x);
          setSolveOutput(`x = ${res.xLabel}   (L−R = 0)`);
        }
        return;
      }
      if (screen === 'calc') {
        const xv = Number(calcX);
        const res = evaluateCasioExpression(calcExpr, {
          angleMode,
          ans,
          preAns,
          vars: { ...vars, X: Number.isFinite(xv) ? xv : 0 },
        });
        if (!res) {
          setCalcOutput('Math ERROR');
        } else {
          setPreAns(ans);
          setAns(res.value);
          setCalcOutput(
            res.exactLabel && !forceDecimal
              ? `${res.exactLabel}  (${res.decimalLabel})`
              : res.decimalLabel
          );
        }
        return;
      }
      if (screen === 'deriv') {
        const res = numericalDerivative(derivExpr, Number(derivAt), angleMode, vars);
        if (!res) setDerivOutput('Math ERROR');
        else {
          setPreAns(ans);
          setAns(res.value);
          setDerivOutput(
            res.exactLabel && !forceDecimal
              ? `${res.exactLabel} (${res.decimalLabel})`
              : res.decimalLabel
          );
        }
        return;
      }
      if (screen === 'integral') {
        const res = numericalIntegral(intExpr, Number(intLower), Number(intUpper), angleMode, vars);
        if (!res) setIntOutput('Math ERROR');
        else {
          setPreAns(ans);
          setAns(res.value);
          setIntOutput(
            res.exactLabel && !forceDecimal
              ? `${res.exactLabel} (${res.decimalLabel})`
              : res.decimalLabel
          );
        }
        return;
      }

      if (screen !== 'comp') return;
      const trimmed = expr.trim();
      if (!trimmed) return;

      // Smart Casio enhancement: if user typed an equation with "=" (e.g. "2x+3=11"), auto-SOLVE for x!
      if (trimmed.includes('=') && /[xX]/.test(trimmed)) {
        const solved = solveEquationNumeric(trimmed, vars.X || 0, angleMode, vars);
        if (!solved.solved || solved.x === undefined) {
          setErrorMsg("Can't Solve");
          return;
        }
        setErrorMsg(null);
        setVars((prev) => ({ ...prev, X: solved.x! }));
        setPreAns(ans);
        setAns(solved.x);
        setResultValue(solved.x);
        const exactL = toExactCasioLabel(solved.x);
        const decL = formatCasioDecimal(solved.x);
        setResultExact(exactL);
        setResultMixed(toMixedFractionLabel(solved.x));
        setResultDecimal(decL);
        setShowExact(!forceDecimal);
        setSpecialDisplay({
          tag: 'SOLVE',
          text: `x = ${!forceDecimal && exactL ? exactL : decL}`,
        });
        setHistory((prev) => [
          {
            expr: trimmed,
            exactLabel: exactL,
            mixedLabel: toMixedFractionLabel(solved.x!),
            decimalLabel: decL,
            value: solved.x!,
          },
          ...prev.slice(0, 29),
        ]);
        setHistoryIdx(-1);
        setJustEvaluated(true);
        return;
      }

      // Auto-close any unclosed parentheses just like Casio ClassWiz
      const opens = (trimmed.match(/\(/g) || []).length;
      const closes = (trimmed.match(/\)/g) || []).length;
      const balanced = opens > closes ? trimmed + ')'.repeat(opens - closes) : trimmed;

      const evaluated = evaluateCasioExpression(balanced, { angleMode, ans, preAns, vars });
      if (!evaluated) {
        setErrorMsg('Math / Syntax ERROR');
        return;
      }
      setErrorMsg(null);
      setSpecialDisplay(null);
      setResultValue(evaluated.value);
      setResultExact(evaluated.exactLabel);
      setResultMixed(evaluated.mixedLabel);
      setResultDecimal(evaluated.decimalLabel);
      setShowExact(!forceDecimal);
      setPreAns(ans);
      setAns(evaluated.value);
      setHistory((prev) => [
        {
          expr: balanced,
          exactLabel: evaluated.exactLabel,
          mixedLabel: evaluated.mixedLabel,
          decimalLabel: evaluated.decimalLabel,
          value: evaluated.value,
        },
        ...prev.slice(0, 29),
      ]);
      setHistoryIdx(-1);
      setJustEvaluated(true);
    },
    [
      screen,
      solveEq,
      solveGuess,
      angleMode,
      vars,
      ans,
      calcX,
      calcExpr,
      preAns,
      derivExpr,
      derivAt,
      intExpr,
      intLower,
      intUpper,
      expr,
    ]
  );

  const handleDel = useCallback(() => {
    if (screen === 'basen') {
      setBaseInput((prev) => (prev.length <= 1 ? '0' : prev.slice(0, -1)));
      return;
    }
    if (screen === 'complex') {
      setComplexExpr((prev) => prev.slice(0, -1));
      return;
    }
    if (screen !== 'comp') return;
    setErrorMsg(null);
    setSpecialDisplay(null);
    if (!expr) return;
    setUndoExpr(expr);
    const pos = Math.max(0, Math.min(cursorPos, expr.length));
    if (pos === 0) return;

    const multiTokens = [
      'integral(',
      'logbase(',
      'nthroot(',
      'PreAns',
      'RanInt(',
      'sqrt(',
      'cbrt(',
      'sin⁻¹(',
      'cos⁻¹(',
      'tan⁻¹(',
      'sin(',
      'cos(',
      'tan(',
      'log(',
      'ln(',
      'abs(',
      'GCD(',
      'LCM(',
      'Intg(',
      'Int(',
      'sum(',
      'prod(',
      'ddx(',
      'Ans',
    ];
    const before = expr.slice(0, pos);
    for (const tok of multiTokens) {
      if (before.endsWith(tok)) {
        const next = expr.slice(0, pos - tok.length) + expr.slice(pos);
        setExpr(next);
        setCursorPos(pos - tok.length);
        setJustEvaluated(false);
        return;
      }
    }
    const next = expr.slice(0, pos - 1) + expr.slice(pos);
    setExpr(next);
    setCursorPos(pos - 1);
    setJustEvaluated(false);
  }, [screen, expr, cursorPos]);

  const handleAC = useCallback(() => {
    if (screen === 'basen') {
      setBaseInput('0');
      clearModifiers();
      return;
    }
    if (screen === 'complex') {
      setComplexExpr('');
      clearModifiers();
      return;
    }
    setScreen('comp');
    setUndoExpr(expr);
    setExpr('');
    setCursorPos(0);
    setResultValue(null);
    setResultExact(null);
    setResultMixed(null);
    setResultDecimal('0');
    setSpecialDisplay(null);
    setErrorMsg(null);
    setStoActive(false);
    setJustEvaluated(false);
    clearModifiers();
  }, [screen, expr, clearModifiers]);

  const getCurrentNumericValue = useCallback((): number | null => {
    if (resultValue !== null) return resultValue;
    if (expr.trim()) {
      return evaluateCasioExpression(expr, { angleMode, ans, preAns, vars })?.value ?? null;
    }
    return null;
  }, [resultValue, expr, angleMode, ans, preAns, vars]);

  const handleDmsToggle = useCallback(() => {
    if (screen !== 'comp') setScreen('comp');
    if (specialDisplay?.tag === 'DMS') {
      setSpecialDisplay(null);
      return;
    }
    const val = getCurrentNumericValue();
    if (val === null) {
      flashBanner('Enter value first');
      return;
    }
    const dms = toDmsLabel(val);
    if (!dms) {
      flashBanner('Out of DMS range');
      return;
    }
    setResultValue(val);
    setResultDecimal(formatCasioDecimal(val));
    setSpecialDisplay({ tag: 'DMS', text: dms });
  }, [screen, specialDisplay, getCurrentNumericValue, flashBanner]);

  const handlePrimeFactorize = useCallback(() => {
    if (screen !== 'comp') setScreen('comp');
    if (specialDisplay?.tag === 'FACT') {
      setSpecialDisplay(null);
      return;
    }
    const targetVal = getCurrentNumericValue();
    if (targetVal === null) {
      flashBanner('Enter integer first');
      return;
    }
    const factored = primeFactorize(targetVal);
    if (!factored) {
      flashBanner('Integer ≤ 10¹⁰ only');
      return;
    }
    setResultValue(targetVal);
    setResultDecimal(formatCasioDecimal(targetVal));
    setSpecialDisplay({ tag: 'FACT', text: factored });
  }, [screen, specialDisplay, getCurrentNumericValue, flashBanner]);

  const handleToggleSD = useCallback(() => {
    if (screen === 'complex') {
      setComplexPolar((p) => !p);
      return;
    }
    if (specialDisplay?.tag === 'SOLVE' && resultValue !== null) {
      const nextShowExact = !showExact;
      setShowExact(nextShowExact);
      const label = nextShowExact && resultExact ? resultExact : resultDecimal;
      setSpecialDisplay({ tag: 'SOLVE', text: `x = ${label}` });
      return;
    }
    setSpecialDisplay(null);
    setShowExact((s) => !s);
  }, [screen, specialDisplay, resultValue, showExact, resultExact, resultDecimal]);

  const handleToggleMixedFraction = useCallback(() => {
    if (screen !== 'comp') setScreen('comp');
    if (specialDisplay?.tag === 'MIXED') {
      setSpecialDisplay(null);
      setShowExact(true);
      return;
    }
    const val = getCurrentNumericValue();
    if (val === null) return;
    const mixed = toMixedFractionLabel(val);
    if (!mixed) {
      flashBanner('No mixed fraction');
      return;
    }
    setResultMixed(mixed);
    setSpecialDisplay({ tag: 'MIXED', text: mixed });
  }, [screen, specialDisplay, getCurrentNumericValue, flashBanner]);

  const handleMemoryAdd = useCallback(
    (sign: 1 | -1) => {
      const val =
        justEvaluated && resultValue !== null
          ? resultValue
          : expr.trim()
            ? evaluateCasioExpression(expr, { angleMode, ans, preAns, vars })?.value ?? null
            : null;
      if (val === null || !Number.isFinite(val)) return;
      setVars((prev) => {
        const nextM = (prev.M ?? 0) + sign * val;
        flashBanner(`M = ${formatCasioDecimal(nextM)}`);
        return { ...prev, M: nextM };
      });
      setJustEvaluated(true);
    },
    [justEvaluated, resultValue, expr, angleMode, ans, preAns, vars, flashBanner]
  );

  const handleHistoryNav = useCallback(
    (dir: 'up' | 'down') => {
      if (screen !== 'comp' || history.length === 0) return;
      const nextIdx =
        dir === 'up'
          ? Math.min(history.length - 1, historyIdx + 1)
          : Math.max(-1, historyIdx - 1);
      setHistoryIdx(nextIdx);
      if (nextIdx === -1) {
        setExpr('');
        setCursorPos(0);
        setResultValue(null);
        setResultExact(null);
        setResultMixed(null);
        setResultDecimal('0');
        setSpecialDisplay(null);
        setJustEvaluated(false);
      } else {
        const item = history[nextIdx];
        setExpr(item.expr);
        setCursorPos(item.expr.length);
        setResultValue(item.value);
        setResultExact(item.exactLabel);
        setResultMixed(item.mixedLabel);
        setResultDecimal(item.decimalLabel);
        setSpecialDisplay(null);
        setJustEvaluated(true);
      }
    },
    [screen, history, historyIdx]
  );

  const handleCursorNav = useCallback(
    (dir: 'left' | 'right') => {
      if (screen !== 'comp') return;
      setJustEvaluated(false);
      setCursorPos((p) => {
        const clamped = Math.max(0, Math.min(p, expr.length));
        return dir === 'left' ? Math.max(0, clamped - 1) : Math.min(expr.length, clamped + 1);
      });
    },
    [screen, expr.length]
  );

  const dispatchKey = useCallback(
    (keyId: string, onPress: () => void, onShift?: () => void, onAlpha?: () => void) => {
      flashKeyPress(keyId);
      if (shiftActive) {
        setShiftActive(false);
        (onShift ?? onPress)();
        return;
      }
      if (alphaActive) {
        setAlphaActive(false);
        (onAlpha ?? onPress)();
        return;
      }
      onPress();
    },
    [shiftActive, alphaActive, flashKeyPress]
  );

  // Authentic Casio fx-580VN X menu number/letter shortcuts
  const handleMenuShortcut = useCallback(
    (code: string): boolean => {
      const upper = code.toUpperCase();
      if (screen === 'menu') {
        if (upper === '1') setScreen('comp');
        else if (upper === '2') setScreen('complex');
        else if (upper === '3') setScreen('basen');
        else if (upper === '6') setScreen('stats');
        else if (upper === '8') setScreen('table');
        else if (upper === '9') setScreen('eq-menu');
        else if (upper === 'A') setScreen('ineq');
        else if (upper === 'C') setScreen('ratio');
        else return false;
        return true;
      }
      if (screen === 'setup') {
        if (upper === '1') {
          setAngleMode('DEG');
          setScreen('comp');
          flashBanner('Angle: Degree (D)');
          return true;
        }
        if (upper === '2') {
          setAngleMode('RAD');
          setScreen('comp');
          flashBanner('Angle: Radian (R)');
          return true;
        }
        if (upper === '3') {
          setShowExact((s) => !s);
          setScreen('comp');
          return true;
        }
        return false;
      }
      if (screen === 'optn') {
        if (upper === '1') {
          setSolveOutput(null);
          setScreen('solve');
        } else if (upper === '2') {
          setCalcOutput(null);
          setScreen('calc');
        } else if (upper === '3') {
          setDerivOutput(null);
          setScreen('deriv');
        } else if (upper === '4') {
          setIntOutput(null);
          setScreen('integral');
        } else if (upper === '5') {
          setScreen('comp');
          insertToken('sum(x,1,10)');
        } else if (upper === '6') {
          setScreen('comp');
          insertToken('prod(x,1,5)');
        } else return false;
        return true;
      }
      if (screen === 'eq-menu') {
        if (upper === '1') setScreen('eq-simul2');
        else if (upper === '2') setScreen('eq-simul3');
        else if (upper === '3') setScreen('eq-quad');
        else if (upper === '4') setScreen('eq-cubic');
        else if (upper === '5') setScreen('eq-quartic');
        else return false;
        return true;
      }
      return false;
    },
    [screen, flashBanner, insertToken]
  );

  const handleDigitPress = useCallback(
    (digit: string) => {
      if (handleMenuShortcut(digit)) return;
      insertToken(digit);
    },
    [handleMenuShortcut, insertToken]
  );

  // === FULL PC KEYBOARD & NUMPAD INPUT ENGINE ===
  useEffect(() => {
    if (!kbCaptureEnabled) return;

    const onKeyDown = (e: KeyboardEvent) => {
      // Never steal keys when user is typing in ANY input/textarea/contenteditable (including exam SPR or Casio sub-mode fields!)
      const active = document.activeElement as HTMLElement | null;
      const isTextField =
        active &&
        (active.tagName === 'INPUT' ||
          active.tagName === 'TEXTAREA' ||
          active.tagName === 'SELECT' ||
          active.isContentEditable);

      if (isTextField) {
        // Inside Casio's own LCD sub-mode inputs, pressing Enter runs evaluate!
        if (
          e.key === 'Enter' &&
          containerRef.current &&
          containerRef.current.contains(active) &&
          (screen === 'solve' || screen === 'calc' || screen === 'deriv' || screen === 'integral')
        ) {
          e.preventDefault();
          handleEvaluate(e.shiftKey);
        }
        return;
      }

      // Let browser / OS / Lockdown combos pass through untouched (except plain Shift+symbols)
      if (e.ctrlKey || e.metaKey || e.altKey) return;

      const key = e.key;
      const lower = key.toLowerCase();

      // Menu / Setup / Optn / Eq-menu quick shortcuts
      if (screen === 'menu' || screen === 'setup' || screen === 'optn' || screen === 'eq-menu') {
        if (key === 'Escape') {
          e.preventDefault();
          setScreen('comp');
          flashKeyPress('ac');
          return;
        }
        if (handleMenuShortcut(key)) {
          e.preventDefault();
          flashKeyPress(lower);
          return;
        }
        return;
      }

      // Digits 0-9 (main keyboard + Numpad)
      if (/^[0-9]$/.test(key)) {
        e.preventDefault();
        flashKeyPress(key);
        handleDigitPress(key);
        return;
      }

      // Hex letters in Base-N HEX mode
      if (screen === 'basen' && baseRadix === 'HEX' && /^[a-fA-F]$/.test(key)) {
        e.preventDefault();
        insertToken(key.toUpperCase());
        return;
      }

      // Operators & punctuation
      if (key === '.') {
        e.preventDefault();
        flashKeyPress('dot');
        insertToken('.');
        return;
      }
      if (key === '+') {
        e.preventDefault();
        flashKeyPress('add');
        insertToken('+', true);
        return;
      }
      if (key === '-') {
        e.preventDefault();
        flashKeyPress('sub');
        insertToken('−', true);
        return;
      }
      if (key === '*') {
        e.preventDefault();
        flashKeyPress('mul');
        insertToken('×', true);
        return;
      }
      if (key === '/') {
        e.preventDefault();
        flashKeyPress('div');
        insertToken('/', true);
        return;
      }
      if (key === '^') {
        e.preventDefault();
        flashKeyPress('pow');
        insertToken('^', true);
        return;
      }
      if (key === '(') {
        e.preventDefault();
        flashKeyPress('lparen');
        insertToken('(');
        return;
      }
      if (key === ')') {
        e.preventDefault();
        flashKeyPress('rparen');
        insertToken(')');
        return;
      }
      if (key === ',') {
        e.preventDefault();
        flashKeyPress('rparen');
        insertToken(',');
        return;
      }
      if (key === '!') {
        e.preventDefault();
        flashKeyPress('inv');
        insertToken('!', true);
        return;
      }
      if (key === '%') {
        e.preventDefault();
        flashKeyPress('ans');
        insertToken('%', true);
        return;
      }
      if (key === '=') {
        e.preventDefault();
        // If expression has variable x and no '=' yet, let '=' insert equation sign OR evaluate on Enter!
        if (screen === 'comp' && /[xX]/.test(expr) && !expr.includes('=') && !justEvaluated) {
          flashKeyPress('calc');
          insertToken('=');
        } else {
          flashKeyPress('eq');
          handleEvaluate(e.shiftKey);
        }
        return;
      }
      if (key === 'Enter') {
        e.preventDefault();
        flashKeyPress('eq');
        handleEvaluate(e.shiftKey);
        return;
      }
      if (key === 'Backspace') {
        e.preventDefault();
        flashKeyPress('del');
        handleDel();
        return;
      }
      if (key === 'Delete') {
        e.preventDefault();
        flashKeyPress('ac');
        handleAC();
        return;
      }
      if (key === 'Escape') {
        // Don't hijack Esc if Pointer Lock is active (browser uses Esc to exit lock); only clear if not locked
        if (!document.pointerLockElement) {
          e.preventDefault();
          flashKeyPress('ac');
          handleAC();
        }
        return;
      }
      if (key === 'ArrowLeft') {
        e.preventDefault();
        handleCursorNav('left');
        return;
      }
      if (key === 'ArrowRight') {
        e.preventDefault();
        handleCursorNav('right');
        return;
      }
      if (key === 'ArrowUp') {
        e.preventDefault();
        handleHistoryNav('up');
        return;
      }
      if (key === 'ArrowDown') {
        e.preventDefault();
        handleHistoryNav('down');
        return;
      }

      // Smart single-letter scientific shortcuts (works effortlessly on PC keyboard!)
      if (lower === 'x') {
        e.preventDefault();
        flashKeyPress('var-x');
        insertToken('x');
        return;
      }
      if (lower === 'i' && screen === 'complex') {
        e.preventDefault();
        flashKeyPress('eng');
        insertToken('i');
        return;
      }
      if (lower === 'p') {
        e.preventDefault();
        flashKeyPress('exp10');
        insertToken('π');
        return;
      }
      if (lower === 'e') {
        e.preventDefault();
        flashKeyPress('exp10');
        insertToken('e');
        return;
      }
      if (lower === 'r') {
        e.preventDefault();
        flashKeyPress('sqrt');
        insertToken('√(');
        return;
      }
      if (lower === 's') {
        e.preventDefault();
        flashKeyPress('sin');
        insertToken('sin(');
        return;
      }
      if (lower === 'c') {
        e.preventDefault();
        flashKeyPress('cos');
        insertToken('cos(');
        return;
      }
      if (lower === 't') {
        e.preventDefault();
        flashKeyPress('tan');
        insertToken('tan(');
        return;
      }
      if (lower === 'l') {
        e.preventDefault();
        flashKeyPress('neg');
        insertToken('log(');
        return;
      }
      if (lower === 'n') {
        e.preventDefault();
        flashKeyPress('ln');
        insertToken('ln(');
        return;
      }
      if (lower === 'a') {
        e.preventDefault();
        flashKeyPress('ans');
        insertToken('Ans');
        return;
      }
      if (lower === 'd') {
        e.preventDefault();
        flashKeyPress('sd');
        handleToggleSD();
        return;
      }
      if (lower === 'f') {
        e.preventDefault();
        flashKeyPress('dms');
        handlePrimeFactorize();
        return;
      }
      if (lower === 'm') {
        e.preventDefault();
        setScreen((curr) => (curr === 'menu' ? 'comp' : 'menu'));
        return;
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    kbCaptureEnabled,
    screen,
    baseRadix,
    expr,
    justEvaluated,
    flashKeyPress,
    handleDigitPress,
    handleMenuShortcut,
    insertToken,
    handleEvaluate,
    handleDel,
    handleAC,
    handleCursorNav,
    handleHistoryNav,
    handleToggleSD,
    handlePrimeFactorize,
  ]);

  // Top flanking keys left & right of D-pad
  const leftFlankKeys: SciKeyDef[] = [
    {
      id: 'optn',
      label: 'OPTN',
      ariaLabel: 'Options Menu',
      onPress: () => setScreen((s) => (s === 'optn' ? 'comp' : 'optn')),
    },
    {
      id: 'calc',
      label: 'CALC',
      ariaLabel: 'CALC or SOLVE',
      shiftLabel: 'SOLVE',
      alphaLabel: '=',
      onPress: () => {
        if (expr.trim() && /[xX]/.test(expr)) setCalcExpr(expr);
        setCalcOutput(null);
        setScreen('calc');
      },
      onShift: () => {
        if (expr.trim() && /[xX]/.test(expr)) setSolveEq(expr);
        setSolveOutput(null);
        setScreen('solve');
      },
      onAlpha: () => insertToken('='),
    },
  ];

  const rightFlankKeys: SciKeyDef[] = [
    {
      id: 'integral',
      label: (
        <span className="inline-flex items-center gap-[1px] font-serif text-[12px] leading-none">
          ∫<span className="inline-block w-[5px] h-[6px] border border-current ml-[1px]" />
        </span>
      ),
      ariaLabel: 'Definite Integral or Derivative',
      shiftLabel: 'd/dx',
      alphaLabel: ':',
      onPress: () => {
        setIntOutput(null);
        setScreen('integral');
      },
      onShift: () => {
        setDerivOutput(null);
        setScreen('deriv');
      },
    },
    {
      id: 'var-x',
      label: <span className="italic font-serif text-[13px] leading-none">x</span>,
      ariaLabel: 'Variable x or Summation or Product',
      shiftLabel: 'Σ',
      alphaLabel: 'Π',
      onPress: () => handleAlphaVarPress('x'),
      onShift: () => insertToken('sum(x,1,10)'),
      onAlpha: () => insertToken('prod(x,1,5)'),
    },
  ];

  // Authentic 3×6 scientific key rows
  const sciRows: SciKeyDef[][] = [
    [
      {
        id: 'frac',
        label: (
          <span className="flex flex-col items-center leading-[0.6] text-[7px]">
            <span className="inline-block w-[6px] h-[4.5px] bg-white/95 rounded-[0.5px]" />
            <span className="inline-block w-[9px] h-[1px] bg-white my-[1px]" />
            <span className="inline-block w-[6px] h-[4.5px] border border-white/90 rounded-[0.5px]" />
          </span>
        ),
        ariaLabel: 'Fraction',
        shiftLabel: 'a b/c',
        alphaLabel: '÷R',
        onPress: () => insertToken('/', true),
        onShift: handleToggleMixedFraction,
      },
      {
        id: 'sqrt',
        label: (
          <span className="inline-flex items-center text-[11px] leading-none">
            √<span className="inline-block w-[5.5px] h-[5.5px] bg-white/90 ml-[1px]" />
          </span>
        ),
        ariaLabel: 'Square root or Cube root',
        shiftLabel: '∛☐',
        alphaLabel: '(■)',
        onPress: () => insertToken('√('),
        onShift: () => insertToken('∛('),
      },
      {
        id: 'sq',
        label: (
          <span className="italic font-serif text-[11.5px] leading-none">
            x<sup className="not-italic text-[7.5px]">2</sup>
          </span>
        ),
        ariaLabel: 'Square or Cube or DEC',
        shiftLabel: 'x³',
        alphaLabel: 'DEC',
        alphaColor: 'cyan',
        onPress: () => {
          if (screen === 'basen') setBaseRadix('DEC');
          else insertToken('²', true);
        },
        onShift: () => insertToken('³', true),
        onAlpha: () => {
          setScreen('basen');
          setBaseRadix('DEC');
        },
      },
      {
        id: 'pow',
        label: (
          <span className="italic font-serif text-[11.5px] leading-none">
            x<sup className="not-italic text-[6.5px]">■</sup>
          </span>
        ),
        ariaLabel: 'Power or nth Root or HEX',
        shiftLabel: 'ⁿ√☐',
        alphaLabel: 'HEX',
        alphaColor: 'cyan',
        onPress: () => {
          if (screen === 'basen') setBaseRadix('HEX');
          else insertToken('^', true);
        },
        onShift: () => insertToken('nthroot('),
        onAlpha: () => {
          setScreen('basen');
          setBaseRadix('HEX');
        },
      },
      {
        id: 'logbase',
        label: (
          <span className="text-[10px] leading-none tracking-tight">
            log<sub className="text-[6px]">■</sub>☐
          </span>
        ),
        ariaLabel: 'Log base or 10 to the x or BIN',
        shiftLabel: '10ˣ',
        alphaLabel: 'BIN',
        alphaColor: 'cyan',
        onPress: () => {
          if (screen === 'basen') setBaseRadix('BIN');
          else insertToken('logbase(');
        },
        onShift: () => insertToken('10^('),
        onAlpha: () => {
          setScreen('basen');
          setBaseRadix('BIN');
        },
      },
      {
        id: 'ln',
        label: 'ln',
        ariaLabel: 'Natural log or e to the x or OCT',
        shiftLabel: 'eˣ',
        alphaLabel: 'OCT',
        alphaColor: 'cyan',
        onPress: () => {
          if (screen === 'basen') setBaseRadix('OCT');
          else insertToken('ln(');
        },
        onShift: () => insertToken('exp('),
        onAlpha: () => {
          setScreen('basen');
          setBaseRadix('OCT');
        },
      },
    ],
    [
      {
        id: 'neg',
        label: '(−)',
        ariaLabel: 'Negative or Log base 10 or Variable A',
        shiftLabel: 'log',
        alphaLabel: 'A',
        onPress: () => {
          if (screen === 'menu') {
            setScreen('ineq');
            return;
          }
          if (stoActive) handleStoreToVar('A');
          else insertToken('-');
        },
        onShift: () => insertToken('log('),
        onAlpha: () => handleAlphaVarPress('A'),
      },
      {
        id: 'dms',
        label: '° ′ ″',
        ariaLabel: 'DMS Degrees Minutes Seconds or Prime Factorization FACT or Variable B',
        shiftLabel: 'FACT',
        alphaLabel: 'B',
        onPress: () => (stoActive ? handleStoreToVar('B') : handleDmsToggle()),
        onShift: handlePrimeFactorize,
        onAlpha: () => handleAlphaVarPress('B'),
      },
      {
        id: 'inv',
        label: (
          <span className="italic font-serif text-[11px] leading-none">
            x<sup className="not-italic text-[7px]">−1</sup>
          </span>
        ),
        ariaLabel: 'Inverse or Factorial or Variable C',
        shiftLabel: 'x!',
        alphaLabel: 'C',
        onPress: () => {
          if (screen === 'menu') {
            setScreen('ratio');
            return;
          }
          if (stoActive) handleStoreToVar('C');
          else insertToken('⁻¹', true);
        },
        onShift: () => insertToken('!', true),
        onAlpha: () => handleAlphaVarPress('C'),
      },
      {
        id: 'sin',
        label: 'sin',
        ariaLabel: 'Sine or Inverse Sine or Variable D',
        shiftLabel: 'sin⁻¹',
        alphaLabel: 'D',
        onPress: () => (stoActive ? handleStoreToVar('D') : insertToken('sin(')),
        onShift: () => insertToken('sin⁻¹('),
        onAlpha: () => handleAlphaVarPress('D'),
      },
      {
        id: 'cos',
        label: 'cos',
        ariaLabel: 'Cosine or Inverse Cosine or Variable E',
        shiftLabel: 'cos⁻¹',
        alphaLabel: 'E',
        onPress: () => (stoActive ? handleStoreToVar('E') : insertToken('cos(')),
        onShift: () => insertToken('cos⁻¹('),
        onAlpha: () => handleAlphaVarPress('E'),
      },
      {
        id: 'tan',
        label: 'tan',
        ariaLabel: 'Tangent or Inverse Tangent or Variable F',
        shiftLabel: 'tan⁻¹',
        alphaLabel: 'F',
        onPress: () => (stoActive ? handleStoreToVar('F') : insertToken('tan(')),
        onShift: () => insertToken('tan⁻¹('),
        onAlpha: () => handleAlphaVarPress('F'),
      },
    ],
    [
      {
        id: 'sto',
        label: 'STO',
        ariaLabel: 'Store to variable or Recall',
        shiftLabel: 'RECALL',
        onPress: () => {
          setStoActive((s) => !s);
          clearModifiers();
        },
        onShift: () => {
          flashBanner(
            `A=${formatCasioDecimal(vars.A)} B=${formatCasioDecimal(vars.B)} X=${formatCasioDecimal(vars.X)} M=${formatCasioDecimal(vars.M)}`
          );
        },
      },
      {
        id: 'eng',
        label: 'ENG',
        ariaLabel: 'Engineering notation or imaginary unit i',
        shiftLabel: '←',
        alphaLabel: 'i',
        alphaColor: 'cyan',
        onPress: () => {
          if (screen === 'complex') {
            insertToken('i');
            return;
          }
          if (resultValue !== null) {
            setShowExact(false);
            setSpecialDisplay(null);
            setResultDecimal(
              resultValue.toExponential(4).replace('e+', '×10^').replace('e', '×10^')
            );
          }
        },
        onAlpha: () => {
          if (screen !== 'complex') setScreen('complex');
          else insertToken('i');
        },
      },
      {
        id: 'lparen',
        label: '(',
        ariaLabel: 'Open parenthesis or Absolute value or Variable X',
        shiftLabel: 'Abs',
        alphaLabel: 'x',
        onPress: () => (stoActive ? handleStoreToVar('X') : insertToken('(')),
        onShift: () => insertToken('abs('),
        onAlpha: () => handleAlphaVarPress('X'),
      },
      {
        id: 'rparen',
        label: ')',
        ariaLabel: 'Close parenthesis or Comma or Variable Y',
        shiftLabel: ',',
        alphaLabel: 'y',
        onPress: () => (stoActive ? handleStoreToVar('Y') : insertToken(')')),
        onShift: () => insertToken(','),
        onAlpha: () => handleAlphaVarPress('Y'),
      },
      {
        id: 'sd',
        label: 'S⇔D',
        ariaLabel: 'Standard to Decimal or Mixed Fraction toggle',
        shiftLabel: 'b/c⇔d/c',
        alphaLabel: 'z',
        onPress: handleToggleSD,
        onShift: handleToggleMixedFraction,
      },
      {
        id: 'mplus',
        label: 'M+',
        ariaLabel: 'Memory Add or Memory Subtract or Variable M',
        shiftLabel: 'M−',
        alphaLabel: 'M',
        onPress: () => (stoActive ? handleStoreToVar('M') : handleMemoryAdd(1)),
        onShift: () => handleMemoryAdd(-1),
        onAlpha: () => handleAlphaVarPress('M'),
      },
    ],
  ];

  // Authentic 4×5 main keypad
  const mainRows: MainKeyDef[][] = [
    [
      {
        id: '7',
        label: '7',
        ariaLabel: '7',
        shiftLabel: 'CONST',
        variant: 'white',
        onPress: () => handleDigitPress('7'),
      },
      {
        id: '8',
        label: '8',
        ariaLabel: '8',
        shiftLabel: 'CONV',
        variant: 'white',
        onPress: () => handleDigitPress('8'),
      },
      {
        id: '9',
        label: '9',
        ariaLabel: '9',
        shiftLabel: 'RESET',
        variant: 'white',
        onPress: () => handleDigitPress('9'),
        onShift: () => {
          setVars({ A: 0, B: 0, C: 0, D: 0, E: 0, F: 0, X: 0, Y: 0, M: 0 });
          setAns(0);
          setPreAns(0);
          handleAC();
          flashBanner('Reset All Memory');
        },
      },
      {
        id: 'del',
        label: 'DEL',
        ariaLabel: 'Delete or Undo',
        shiftLabel: 'INS',
        alphaLabel: 'UNDO',
        variant: 'blue',
        onPress: handleDel,
        onAlpha: () => {
          if (undoExpr !== expr) {
            setExpr(undoExpr);
            setCursorPos(undoExpr.length);
          }
        },
      },
      {
        id: 'ac',
        label: 'AC',
        ariaLabel: 'All Clear',
        shiftLabel: 'OFF',
        variant: 'blue',
        onPress: handleAC,
      },
    ],
    [
      { id: '4', label: '4', ariaLabel: '4', variant: 'white', onPress: () => handleDigitPress('4') },
      { id: '5', label: '5', ariaLabel: '5', variant: 'white', onPress: () => handleDigitPress('5') },
      { id: '6', label: '6', ariaLabel: '6', variant: 'white', onPress: () => handleDigitPress('6') },
      {
        id: 'mul',
        label: '×',
        ariaLabel: 'Multiply or nPr or GCD',
        shiftLabel: 'nPr',
        alphaLabel: 'GCD',
        variant: 'white',
        onPress: () => insertToken('×', true),
        onShift: () => insertToken('P', true),
        onAlpha: () => insertToken('GCD('),
      },
      {
        id: 'div',
        label: '÷',
        ariaLabel: 'Divide or nCr or LCM',
        shiftLabel: 'nCr',
        alphaLabel: 'LCM',
        variant: 'white',
        onPress: () => insertToken('÷', true),
        onShift: () => insertToken('C', true),
        onAlpha: () => insertToken('LCM('),
      },
    ],
    [
      { id: '1', label: '1', ariaLabel: '1', variant: 'white', onPress: () => handleDigitPress('1') },
      { id: '2', label: '2', ariaLabel: '2', variant: 'white', onPress: () => handleDigitPress('2') },
      { id: '3', label: '3', ariaLabel: '3', variant: 'white', onPress: () => handleDigitPress('3') },
      {
        id: 'add',
        label: '+',
        ariaLabel: 'Add or Int',
        shiftLabel: 'Pol',
        alphaLabel: 'Int',
        variant: 'white',
        onPress: () => insertToken('+', true),
        onAlpha: () => insertToken('Int('),
      },
      {
        id: 'sub',
        label: '−',
        ariaLabel: 'Subtract or Intg',
        shiftLabel: 'Rec',
        alphaLabel: 'Intg',
        variant: 'white',
        onPress: () => insertToken('−', true),
        onAlpha: () => insertToken('Intg('),
      },
    ],
    [
      {
        id: '0',
        label: '0',
        ariaLabel: '0 or Round',
        shiftLabel: 'Rnd',
        variant: 'white',
        onPress: () => handleDigitPress('0'),
        onShift: () => insertToken('Rnd('),
      },
      {
        id: 'dot',
        label: '•',
        ariaLabel: 'Decimal point or Random',
        shiftLabel: 'Ran#',
        alphaLabel: 'RanInt',
        variant: 'white',
        onPress: () => insertToken('.'),
        onShift: () => insertToken('Ran()'),
        onAlpha: () => insertToken('RanInt('),
      },
      {
        id: 'exp10',
        label: (
          <span className="text-[11px] font-bold tracking-tight leading-none">
            ×10<sup className="italic font-serif text-[8.5px]">x</sup>
          </span>
        ),
        ariaLabel: 'Times 10 to the x or Pi or Euler e',
        shiftLabel: 'π',
        alphaLabel: 'e',
        variant: 'white',
        onPress: () => insertToken('×10^', true),
        onShift: () => insertToken('π'),
        onAlpha: () => insertToken('e'),
      },
      {
        id: 'ans',
        label: <span className="text-[12px] font-bold tracking-tight">Ans</span>,
        ariaLabel: 'Ans or Percent or PreAns',
        shiftLabel: '%',
        alphaLabel: 'PreAns',
        variant: 'white',
        onPress: () => insertToken('Ans'),
        onShift: () => insertToken('%', true),
        onAlpha: () => insertToken('PreAns'),
      },
      {
        id: 'eq',
        label: '=',
        ariaLabel: 'Equals or Approximate',
        shiftLabel: '≈',
        variant: 'white',
        onPress: () => handleEvaluate(false),
        onShift: () => handleEvaluate(true),
      },
    ],
  ];

  // Computed outputs for dedicated fx-580VN X modes
  const sim2Result = useMemo(
    () =>
      solveLinear2x2(
        Number(sim2.a1),
        Number(sim2.b1),
        Number(sim2.c1),
        Number(sim2.a2),
        Number(sim2.b2),
        Number(sim2.c2)
      ),
    [sim2]
  );

  const sim3Result = useMemo(
    () =>
      solveLinear3x3([
        [Number(sim3[0][0]), Number(sim3[0][1]), Number(sim3[0][2]), Number(sim3[0][3])],
        [Number(sim3[1][0]), Number(sim3[1][1]), Number(sim3[1][2]), Number(sim3[1][3])],
        [Number(sim3[2][0]), Number(sim3[2][1]), Number(sim3[2][2]), Number(sim3[2][3])],
      ]),
    [sim3]
  );

  const quadResult = useMemo(
    () => solveQuadratic(Number(quad.a), Number(quad.b), Number(quad.c)),
    [quad]
  );

  const cubicResult = useMemo(
    () => solveCubic(Number(cubic.a), Number(cubic.b), Number(cubic.c), Number(cubic.d)),
    [cubic]
  );

  const quarticResult = useMemo(
    () =>
      solveQuartic(
        Number(quartic.a),
        Number(quartic.b),
        Number(quartic.c),
        Number(quartic.d),
        Number(quartic.e)
      ),
    [quartic]
  );

  const ineqResult = useMemo(
    () => solveQuadraticInequality(Number(ineq.a), Number(ineq.b), Number(ineq.c), ineq.op),
    [ineq]
  );

  const ratioResult = useMemo(
    () => solveRatio(ratioMode, Number(ratioVals.a), Number(ratioVals.b), Number(ratioVals.known)),
    [ratioMode, ratioVals]
  );

  const complexResult = useMemo(
    () => (screen === 'complex' ? evaluateComplexExpression(complexExpr, angleMode) : null),
    [screen, complexExpr, angleMode]
  );

  const baseNResult = useMemo(
    () => (screen === 'basen' ? convertBaseN(baseInput, baseRadix) : null),
    [screen, baseInput, baseRadix]
  );

  const stats1VarResult = useMemo(
    () => (screen === 'stats' && statsSubMode === '1var' ? computeStats1Var(parseNumberList(statsRaw)) : null),
    [screen, statsSubMode, statsRaw]
  );

  const linearRegResult = useMemo(
    () => (screen === 'stats' && statsSubMode === 'linreg' ? computeLinearRegression(parsePairsList(regRaw)) : null),
    [screen, statsSubMode, regRaw]
  );

  const tableRows = useMemo(
    () =>
      screen === 'table'
        ? generateFunctionTable(
            tableF,
            tableG,
            Number(tableStart),
            Number(tableEnd),
            Number(tableStep),
            angleMode
          )
        : [],
    [screen, tableF, tableG, tableStart, tableEnd, tableStep, angleMode]
  );

  const displayResultText = specialDisplay
    ? specialDisplay.text
    : showExact && resultExact
      ? resultExact
      : resultDecimal;

  const hasNonZeroMemory = Math.abs(vars.M ?? 0) > 1e-12;

  const copyTextToClipboard = (txt: string) => {
    const clean = txt.replace(/^x\s*=\s*/i, '').trim();
    if (!clean) return;
    try {
      void navigator.clipboard?.writeText(clean);
      flashBanner(`Copied: ${clean}`);
    } catch {
      // Ignore if clipboard blocked
    }
  };

  const screenModeTag: Record<CalcScreenMode, string> = {
    comp: 'Math',
    menu: 'MENU',
    setup: 'SETUP',
    optn: 'OPTN',
    solve: 'SOLVE',
    calc: 'CALC',
    deriv: 'd/dx',
    integral: '∫dx',
    complex: 'CMPLX',
    basen: `BASE-${baseRadix}`,
    stats: 'STAT',
    table: 'TABLE',
    'eq-menu': 'EQN',
    'eq-simul2': '2×2',
    'eq-simul3': '3×3',
    'eq-quad': 'QUAD',
    'eq-cubic': 'CUBIC',
    'eq-quartic': 'DEG-4',
    ineq: 'INEQ',
    ratio: 'RATIO',
  };

  const renderSciKey = (k: SciKeyDef) => {
    const isPressed = pressedKeyId === k.id;
    return (
      <div key={k.id} className="flex flex-col items-stretch">
        <div className="h-[10.5px] flex items-end justify-between px-[1px] text-[7.2px] font-bold leading-none select-none overflow-hidden">
          <span className="text-[#E6C255] truncate">{k.shiftLabel ?? ''}</span>
          <span
            className={
              k.alphaColor === 'cyan'
                ? 'text-[#6CCFF6] truncate'
                : 'text-[#EC7B7B] truncate'
            }
          >
            {k.alphaLabel ?? ''}
          </span>
        </div>
        <button
          type="button"
          aria-label={k.ariaLabel}
          onClick={() => dispatchKey(k.id, k.onPress, k.onShift, k.onAlpha)}
          className={`mt-[1.5px] h-[22px] rounded-[5px] text-white text-[10.5px] font-semibold flex items-center justify-center border border-[#0B0C0E] transition-all ${
            isPressed
              ? 'bg-[#3C4148] translate-y-[1px] shadow-none ring-1 ring-[#F5BC38]'
              : 'bg-gradient-to-b from-[#232528] to-[#121316] hover:from-[#2E3136] hover:to-[#1B1D21] active:translate-y-[0.5px] shadow-[0_1.5px_0_#0A0B0D,inset_0_0.5px_0_rgba(255,255,255,0.16)]'
          }`}
        >
          {k.label}
        </button>
      </div>
    );
  };

  return (
    <div ref={containerRef} className="p-2 bg-[#ECEFF3] select-none flex flex-col items-center gap-1.5">
      {/* Authentic Casio fx-580VN X white/silver outer chamfered body */}
      <div className="w-full max-w-[336px] rounded-[26px] bg-gradient-to-b from-[#F4F5F7] via-[#EAECEF] to-[#DDE0E5] p-[6px] border border-[#52565C] shadow-[0_10px_28px_rgba(15,23,42,0.28),inset_0_1px_0_#FFFFFF]">
        {/* Matte Carbon-Charcoal Inner Faceplate */}
        <div className="rounded-[20px] bg-gradient-to-b from-[#4C4D50] via-[#454649] to-[#3E3F42] px-3 pt-2.5 pb-2.5 border border-[#2C2D30] shadow-[inset_0_1px_1px_rgba(255,255,255,0.12)]">
          {/* Authentic Top Brand Plate: CASIO · CLASSWIZ · fx-580VN X */}
          <div className="mb-1.5">
            <div className="flex items-baseline justify-between px-0.5">
              <span className="text-white font-black tracking-[0.06em] text-[15px] leading-none font-sans">
                CASIO
              </span>
              <span className="text-[#F1F3F5] font-semibold tracking-[0.02em] text-[11px] leading-none">
                fx-580VN X
              </span>
            </div>
            <div className="text-center -mt-0.5">
              <span className="text-[#EE7D7D] font-bold tracking-[0.26em] text-[10px] leading-none uppercase">
                CLASSWIZ
              </span>
            </div>
          </div>

          {/* Thick Rounded Black Bezel + High-Res Sage-Green Dot-Matrix LCD */}
          <div className="rounded-[13px] bg-[#161719] p-[7px] shadow-[inset_0_1px_2px_rgba(255,255,255,0.08),0_2px_4px_rgba(0,0,0,0.4)] mb-2">
            <div
              data-testid="casio-lcd"
              className="rounded-[6px] bg-gradient-to-b from-[#D4DFCD] to-[#C8D5C0] border border-[#8D9A86] shadow-[inset_0_2px_5px_rgba(20,30,20,0.22)] px-2.5 py-1.5 text-[#151C15] font-mono"
            >
              {/* Top LCD Annunciators */}
              <div className="flex items-center justify-between text-[8.5px] font-bold border-b border-[#151C15]/15 pb-0.5 mb-1">
                <div className="flex items-center gap-1">
                  <span
                    className={`px-1 rounded-[2px] leading-tight ${
                      shiftActive ? 'bg-[#151C15] text-[#D4DFCD]' : 'text-[#151C15]/20'
                    }`}
                  >
                    S
                  </span>
                  <span
                    className={`px-1 rounded-[2px] leading-tight ${
                      alphaActive ? 'bg-[#151C15] text-[#D4DFCD]' : 'text-[#151C15]/20'
                    }`}
                  >
                    A
                  </span>
                  {stoActive && (
                    <span className="px-1 rounded-[2px] bg-[#151C15] text-[#D4DFCD] leading-tight">
                      STO
                    </span>
                  )}
                  {hasNonZeroMemory && (
                    <span className="px-1 rounded-[2px] bg-[#151C15]/85 text-[#D4DFCD] leading-tight">
                      M
                    </span>
                  )}
                  <span className="text-[8.5px] text-[#151C15]/80">√☐</span>
                  <button
                    type="button"
                    aria-label="Toggle angle mode"
                    onClick={() => setAngleMode((m) => (m === 'DEG' ? 'RAD' : 'DEG'))}
                    className="px-1 rounded-[2px] bg-[#151C15] text-[#D4DFCD] leading-tight hover:opacity-85"
                    title="Click to toggle Degree / Radian"
                  >
                    {angleMode === 'DEG' ? 'D' : 'R'}
                  </button>
                  <button
                    type="button"
                    aria-label={kbCaptureEnabled ? 'Disable PC keyboard typing' : 'Enable PC keyboard typing'}
                    onClick={() => setKbCaptureEnabled((v) => !v)}
                    title={
                      kbCaptureEnabled
                        ? 'PC Keyboard & Numpad typing ON (click to pause)'
                        : 'PC Keyboard typing paused (click to enable)'
                    }
                    className={`px-1 rounded-[2px] leading-tight border ${
                      kbCaptureEnabled
                        ? 'bg-[#151C15]/85 text-[#D4DFCD] border-[#151C15]'
                        : 'bg-transparent text-[#151C15]/45 border-[#151C15]/30'
                    }`}
                  >
                    KB
                  </button>
                </div>
                <span className="text-[8.5px] uppercase tracking-wider text-[#151C15]/80 font-extrabold">
                  {screenModeTag[screen]}
                </span>
              </div>

              {/* Screen 1: COMP (Natural-V.P.A.M. + Live Preview + Auto-SOLVE) */}
              {screen === 'comp' && (
                <div className="min-h-[64px] flex flex-col justify-between">
                  <div
                    data-testid="casio-expr"
                    className="text-[12.5px] leading-snug break-all min-h-[22px] text-[#151C15]"
                  >
                    {expr ? (
                      <>
                        <span>{expr.slice(0, cursorPos)}</span>
                        <span className="inline-block w-[1.5px] h-[13px] bg-[#151C15] align-middle animate-pulse" />
                        <span>{expr.slice(cursorPos)}</span>
                      </>
                    ) : (
                      <span className="inline-flex items-center gap-1.5">
                        <span className="inline-block w-[2px] h-[14px] bg-[#151C15] align-middle animate-pulse" />
                        <span className="text-[9.5px] text-[#151C15]/45 font-sans">
                          Type with keyboard or keypad…
                        </span>
                      </span>
                    )}
                  </div>
                  <div className="flex items-end justify-between gap-2 pt-0.5">
                    <span className="text-[8.5px] font-bold text-[#151C15]/70 truncate">
                      {statusBanner
                        ? statusBanner
                        : specialDisplay
                          ? specialDisplay.tag
                          : !showExact && resultExact
                            ? `≈ ${resultExact}`
                            : resultMixed && showExact && resultExact
                              ? 'SHIFT+S⇔D: mixed'
                              : livePreview
                                ? 'LIVE'
                                : ''}
                    </span>
                    <button
                      type="button"
                      onClick={() => copyTextToClipboard(displayResultText)}
                      title="Click to copy result"
                      data-testid="casio-result"
                      className="text-right text-[18px] font-bold leading-none tabular-nums tracking-tight max-w-[78%] truncate hover:opacity-80"
                    >
                      {errorMsg ? (
                        <span className="text-[11px] text-[#7F1D1D]">{errorMsg}</span>
                      ) : justEvaluated || specialDisplay ? (
                        renderNaturalOutput(displayResultText)
                      ) : livePreview ? (
                        <span className="text-[13px] text-[#151C15]/55 font-semibold">
                          = {livePreview}
                        </span>
                      ) : (
                        ''
                      )}
                    </button>
                  </div>
                </div>
              )}

              {/* Authentic 8-Mode Casio fx-580VN X MENU */}
              {screen === 'menu' && (
                <div className="min-h-[76px] grid grid-cols-2 gap-1 text-[9.5px] font-bold">
                  {[
                    { code: '1', label: '1: Calculate', target: 'comp' as CalcScreenMode },
                    { code: '2', label: '2: Complex', target: 'complex' as CalcScreenMode },
                    { code: '3', label: '3: Base-N', target: 'basen' as CalcScreenMode },
                    { code: '6', label: '6: Statistics', target: 'stats' as CalcScreenMode },
                    { code: '8', label: '8: Table f(x)', target: 'table' as CalcScreenMode },
                    { code: '9', label: '9: Equation', target: 'eq-menu' as CalcScreenMode },
                    { code: 'A', label: 'A: Inequality', target: 'ineq' as CalcScreenMode },
                    { code: 'C', label: 'C: Ratio', target: 'ratio' as CalcScreenMode },
                  ].map((item) => (
                    <button
                      key={item.code}
                      type="button"
                      onClick={() => setScreen(item.target)}
                      className="text-left px-1.5 py-0.5 rounded border border-[#151C15]/30 hover:bg-[#151C15] hover:text-[#D4DFCD] transition-colors truncate"
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              )}

              {/* OPTN Quick Tools Menu */}
              {screen === 'optn' && (
                <div className="min-h-[72px] grid grid-cols-2 gap-1 text-[9.5px] font-bold">
                  <button
                    type="button"
                    onClick={() => {
                      setSolveOutput(null);
                      setScreen('solve');
                    }}
                    className="text-left px-1.5 py-0.5 rounded border border-[#151C15]/30 hover:bg-[#151C15] hover:text-[#D4DFCD]"
                  >
                    1: SOLVE (x)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setCalcOutput(null);
                      setScreen('calc');
                    }}
                    className="text-left px-1.5 py-0.5 rounded border border-[#151C15]/30 hover:bg-[#151C15] hover:text-[#D4DFCD]"
                  >
                    2: CALC f(x)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setDerivOutput(null);
                      setScreen('deriv');
                    }}
                    className="text-left px-1.5 py-0.5 rounded border border-[#151C15]/30 hover:bg-[#151C15] hover:text-[#D4DFCD]"
                  >
                    3: d/dx Deriv
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIntOutput(null);
                      setScreen('integral');
                    }}
                    className="text-left px-1.5 py-0.5 rounded border border-[#151C15]/30 hover:bg-[#151C15] hover:text-[#D4DFCD]"
                  >
                    4: ∫ Definite
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setScreen('comp');
                      insertToken('sum(x,1,10)');
                    }}
                    className="text-left px-1.5 py-0.5 rounded border border-[#151C15]/30 hover:bg-[#151C15] hover:text-[#D4DFCD]"
                  >
                    5: Σ Sum(x,a,b)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setScreen('comp');
                      insertToken('prod(x,1,5)');
                    }}
                    className="text-left px-1.5 py-0.5 rounded border border-[#151C15]/30 hover:bg-[#151C15] hover:text-[#D4DFCD]"
                  >
                    6: Π Prod(x,a,b)
                  </button>
                </div>
              )}

              {/* SETUP Screen */}
              {screen === 'setup' && (
                <div className="min-h-[68px] space-y-1 text-[10px] font-bold">
                  <button
                    type="button"
                    onClick={() => {
                      setAngleMode('DEG');
                      setScreen('comp');
                    }}
                    className={`w-full text-left px-1.5 py-0.5 rounded ${
                      angleMode === 'DEG' ? 'bg-[#151C15] text-[#D4DFCD]' : 'hover:bg-[#151C15]/10'
                    }`}
                  >
                    1: Angle Unit — Degree (D)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAngleMode('RAD');
                      setScreen('comp');
                    }}
                    className={`w-full text-left px-1.5 py-0.5 rounded ${
                      angleMode === 'RAD' ? 'bg-[#151C15] text-[#D4DFCD]' : 'hover:bg-[#151C15]/10'
                    }`}
                  >
                    2: Angle Unit — Radian (R)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowExact((s) => !s);
                      setScreen('comp');
                    }}
                    className="w-full text-left px-1.5 py-0.5 rounded hover:bg-[#151C15]/10"
                  >
                    3: Output — {showExact ? 'MathIO Exact' : 'Decimal'}
                  </button>
                </div>
              )}

              {/* SOLVE Screen */}
              {screen === 'solve' && (
                <div className="min-h-[70px] space-y-1 text-[10px]">
                  <div className="flex items-center gap-1">
                    <span className="font-bold shrink-0">Eq:</span>
                    <input
                      type="text"
                      aria-label="Equation to solve for x"
                      value={solveEq}
                      onChange={(e) => setSolveEq(e.target.value)}
                      className="flex-1 min-w-0 bg-white/70 border border-[#151C15]/30 rounded px-1 py-0.5 text-[10.5px]"
                    />
                    <span className="font-bold shrink-0">x₀:</span>
                    <input
                      type="text"
                      aria-label="Initial x guess"
                      value={solveGuess}
                      onChange={(e) => setSolveGuess(e.target.value)}
                      className="w-9 bg-white/70 border border-[#151C15]/30 rounded px-1 py-0.5 text-[10.5px] text-center"
                    />
                  </div>
                  <div className="flex items-center justify-between pt-0.5">
                    <button
                      type="button"
                      onClick={() => handleEvaluate(false)}
                      className="px-2 py-0.5 rounded bg-[#151C15] text-[#D4DFCD] text-[9.5px] font-bold"
                    >
                      SOLVE (=)
                    </button>
                    <span className="font-bold text-[11px] truncate">{solveOutput ?? 'Ready'}</span>
                  </div>
                </div>
              )}

              {/* CALC Screen */}
              {screen === 'calc' && (
                <div className="min-h-[70px] space-y-1 text-[10px]">
                  <div className="flex items-center gap-1">
                    <span className="font-bold">f(x)=</span>
                    <input
                      type="text"
                      aria-label="Expression to evaluate"
                      value={calcExpr}
                      onChange={(e) => setCalcExpr(e.target.value)}
                      className="flex-1 min-w-0 bg-white/70 border border-[#151C15]/30 rounded px-1 py-0.5 text-[10.5px]"
                    />
                    <span className="font-bold">x=</span>
                    <input
                      type="text"
                      aria-label="Value of x"
                      value={calcX}
                      onChange={(e) => setCalcX(e.target.value)}
                      className="w-10 bg-white/70 border border-[#151C15]/30 rounded px-1 py-0.5 text-[10.5px] text-center"
                    />
                  </div>
                  <div className="flex items-center justify-between pt-0.5">
                    <button
                      type="button"
                      onClick={() => handleEvaluate(false)}
                      className="px-2 py-0.5 rounded bg-[#151C15] text-[#D4DFCD] text-[9.5px] font-bold"
                    >
                      CALC (=)
                    </button>
                    <span className="font-bold text-[11.5px] truncate">{calcOutput ?? '—'}</span>
                  </div>
                </div>
              )}

              {/* Derivative d/dx Screen */}
              {screen === 'deriv' && (
                <div className="min-h-[70px] space-y-1 text-[10px]">
                  <div className="flex items-center gap-1">
                    <span className="font-bold">d/dx(</span>
                    <input
                      type="text"
                      aria-label="Derivative expression"
                      value={derivExpr}
                      onChange={(e) => setDerivExpr(e.target.value)}
                      className="flex-1 min-w-0 bg-white/70 border border-[#151C15]/30 rounded px-1 py-0.5 text-[10.5px]"
                    />
                    <span className="font-bold">)|x=</span>
                    <input
                      type="text"
                      aria-label="Derivative evaluation point"
                      value={derivAt}
                      onChange={(e) => setDerivAt(e.target.value)}
                      className="w-9 bg-white/70 border border-[#151C15]/30 rounded px-1 py-0.5 text-[10.5px] text-center"
                    />
                  </div>
                  <div className="flex items-center justify-between pt-0.5">
                    <button
                      type="button"
                      onClick={() => handleEvaluate(false)}
                      className="px-2 py-0.5 rounded bg-[#151C15] text-[#D4DFCD] text-[9.5px] font-bold"
                    >
                      Compute (=)
                    </button>
                    <span className="font-bold text-[11.5px] truncate">{derivOutput ?? '—'}</span>
                  </div>
                </div>
              )}

              {/* Definite Integral Screen */}
              {screen === 'integral' && (
                <div className="min-h-[72px] space-y-1 text-[10px]">
                  <div className="flex items-center gap-1">
                    <span className="font-bold">∫</span>
                    <input
                      type="text"
                      aria-label="Integrand f(x)"
                      value={intExpr}
                      onChange={(e) => setIntExpr(e.target.value)}
                      className="flex-1 min-w-0 bg-white/70 border border-[#151C15]/30 rounded px-1 py-0.5 text-[10.5px]"
                    />
                    <span className="font-bold">dx</span>
                  </div>
                  <div className="flex items-center justify-between gap-1">
                    <div className="flex items-center gap-1">
                      <span className="font-bold">a:</span>
                      <input
                        type="text"
                        aria-label="Integral lower bound"
                        value={intLower}
                        onChange={(e) => setIntLower(e.target.value)}
                        className="w-9 bg-white/70 border border-[#151C15]/30 rounded px-1 py-0.5 text-center"
                      />
                      <span className="font-bold">b:</span>
                      <input
                        type="text"
                        aria-label="Integral upper bound"
                        value={intUpper}
                        onChange={(e) => setIntUpper(e.target.value)}
                        className="w-9 bg-white/70 border border-[#151C15]/30 rounded px-1 py-0.5 text-center"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => handleEvaluate(false)}
                      className="px-1.5 py-0.5 rounded bg-[#151C15] text-[#D4DFCD] text-[9px] font-bold"
                    >
                      ∫ (=)
                    </button>
                    <span className="font-bold text-[11px] truncate">{intOutput ?? '—'}</span>
                  </div>
                </div>
              )}

              {/* Mode 2: Complex Arithmetic (a+bi & r∠θ) */}
              {screen === 'complex' && (
                <div className="min-h-[72px] space-y-1 text-[10px]">
                  <div className="flex items-center gap-1">
                    <span className="font-bold shrink-0">z=</span>
                    <input
                      type="text"
                      aria-label="Complex expression"
                      value={complexExpr}
                      onChange={(e) => setComplexExpr(e.target.value)}
                      placeholder="(2+3i)(1-i)"
                      className="flex-1 min-w-0 bg-white/70 border border-[#151C15]/30 rounded px-1.5 py-0.5 text-[11px]"
                    />
                    <button
                      type="button"
                      onClick={() => setComplexPolar((p) => !p)}
                      className="px-1.5 py-0.5 rounded bg-[#151C15] text-[#D4DFCD] text-[8.5px] font-bold shrink-0"
                    >
                      {complexPolar ? 'r∠θ' : 'a+bi'}
                    </button>
                  </div>
                  <div className="flex items-baseline justify-between gap-1 pt-0.5">
                    <span className="text-[8.5px] text-[#151C15]/70">
                      {complexResult
                        ? complexPolar
                          ? `Rect: ${complexResult.rectLabel}`
                          : `Polar: ${complexResult.polarLabel}`
                        : 'Syntax ERROR'}
                    </span>
                    <span
                      data-testid="casio-complex-result"
                      className="text-[13px] font-bold truncate"
                    >
                      {complexResult
                        ? complexPolar
                          ? complexResult.polarLabel
                          : complexResult.rectLabel
                        : '—'}
                    </span>
                  </div>
                </div>
              )}

              {/* Mode 3: Base-N (DEC / HEX / BIN / OCT) */}
              {screen === 'basen' && (
                <div className="min-h-[76px] space-y-1 text-[9.5px]">
                  <div className="flex items-center gap-1">
                    {(['DEC', 'HEX', 'BIN', 'OCT'] as BaseNRadix[]).map((b) => (
                      <button
                        key={b}
                        type="button"
                        onClick={() => {
                          if (baseNResult?.valid) {
                            const nextVal =
                              b === 'DEC'
                                ? baseNResult.dec
                                : b === 'HEX'
                                  ? baseNResult.hex
                                  : b === 'BIN'
                                    ? baseNResult.bin
                                    : baseNResult.oct;
                            setBaseInput(nextVal);
                          }
                          setBaseRadix(b);
                        }}
                        className={`px-1.5 py-0.5 rounded text-[8.5px] font-bold ${
                          baseRadix === b
                            ? 'bg-[#151C15] text-[#D4DFCD]'
                            : 'border border-[#151C15]/30'
                        }`}
                      >
                        {b}
                      </button>
                    ))}
                    <input
                      type="text"
                      aria-label="Base-N input value"
                      value={baseInput}
                      onChange={(e) => setBaseInput(e.target.value.toUpperCase())}
                      className="flex-1 min-w-0 bg-white/70 border border-[#151C15]/30 rounded px-1 py-0.5 text-[10.5px] font-bold text-right"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-x-2 gap-y-0.5 text-[9.5px] font-bold tabular-nums">
                    <div className="truncate">DEC: {baseNResult?.dec ?? 'ERR'}</div>
                    <div className="truncate">HEX: {baseNResult?.hex ?? 'ERR'}</div>
                    <div className="truncate col-span-2">BIN: {baseNResult?.bin ?? 'ERR'}</div>
                    <div className="truncate">OCT: {baseNResult?.oct ?? 'ERR'}</div>
                  </div>
                </div>
              )}

              {/* Mode 6: Statistics (1-Var & Linear Regression y = a + bx) */}
              {screen === 'stats' && (
                <div className="min-h-[82px] space-y-1 text-[9.5px]">
                  <div className="flex items-center justify-between gap-1">
                    <div className="flex gap-1">
                      <button
                        type="button"
                        onClick={() => setStatsSubMode('1var')}
                        className={`px-1.5 py-0.5 rounded font-bold text-[8.5px] ${
                          statsSubMode === '1var'
                            ? 'bg-[#151C15] text-[#D4DFCD]'
                            : 'border border-[#151C15]/30'
                        }`}
                      >
                        1-Variable
                      </button>
                      <button
                        type="button"
                        onClick={() => setStatsSubMode('linreg')}
                        className={`px-1.5 py-0.5 rounded font-bold text-[8.5px] ${
                          statsSubMode === 'linreg'
                            ? 'bg-[#151C15] text-[#D4DFCD]'
                            : 'border border-[#151C15]/30'
                        }`}
                      >
                        y = a + bx
                      </button>
                    </div>
                  </div>

                  {statsSubMode === '1var' ? (
                    <>
                      <input
                        type="text"
                        aria-label="1-variable data values"
                        value={statsRaw}
                        onChange={(e) => setStatsRaw(e.target.value)}
                        placeholder="12, 15, 18, 20, 25"
                        className="w-full bg-white/70 border border-[#151C15]/30 rounded px-1 py-0.5 text-[10px]"
                      />
                      {stats1VarResult ? (
                        <div className="grid grid-cols-2 gap-x-2 text-[9px] font-bold tabular-nums leading-tight">
                          <span>x̄ = {formatCasioDecimal(stats1VarResult.mean)}</span>
                          <span>Med = {formatCasioDecimal(stats1VarResult.median)}</span>
                          <span>σx = {formatCasioDecimal(stats1VarResult.popStd)}</span>
                          <span>sx = {formatCasioDecimal(stats1VarResult.sampleStd)}</span>
                          <span>
                            Q1={formatCasioDecimal(stats1VarResult.q1)} Q3=
                            {formatCasioDecimal(stats1VarResult.q3)}
                          </span>
                          <span>
                            n={stats1VarResult.n} Σx={formatCasioDecimal(stats1VarResult.sumX)}
                          </span>
                        </div>
                      ) : (
                        <div className="text-[9.5px] text-[#7F1D1D] font-bold">
                          Enter comma-separated numbers
                        </div>
                      )}
                    </>
                  ) : (
                    <>
                      <input
                        type="text"
                        aria-label="Linear regression x,y pairs"
                        value={regRaw}
                        onChange={(e) => setRegRaw(e.target.value)}
                        placeholder="1,3; 2,5; 3,7"
                        className="w-full bg-white/70 border border-[#151C15]/30 rounded px-1 py-0.5 text-[10px]"
                      />
                      {linearRegResult ? (
                        <div className="grid grid-cols-2 gap-x-2 text-[9.5px] font-bold tabular-nums leading-tight">
                          <span>a = {formatCasioDecimal(linearRegResult.a)}</span>
                          <span>b = {formatCasioDecimal(linearRegResult.b)}</span>
                          <span>r = {formatCasioDecimal(linearRegResult.r)}</span>
                          <span>r² = {formatCasioDecimal(linearRegResult.r2)}</span>
                        </div>
                      ) : (
                        <div className="text-[9.5px] text-[#7F1D1D] font-bold">
                          Format: x1,y1; x2,y2; ...
                        </div>
                      )}
                    </>
                  )}
                </div>
              )}

              {/* Mode 9: Equation Sub-Menu (Authentic 2×2, 3×3, Quad, Cubic, Quartic) */}
              {screen === 'eq-menu' && (
                <div className="min-h-[76px] grid grid-cols-2 gap-1 text-[9.5px] font-bold">
                  <button
                    type="button"
                    onClick={() => setScreen('eq-simul2')}
                    className="text-left px-1.5 py-0.5 rounded border border-[#151C15]/30 hover:bg-[#151C15] hover:text-[#D4DFCD]"
                  >
                    1: Simul 2×2
                  </button>
                  <button
                    type="button"
                    onClick={() => setScreen('eq-simul3')}
                    className="text-left px-1.5 py-0.5 rounded border border-[#151C15]/30 hover:bg-[#151C15] hover:text-[#D4DFCD]"
                  >
                    2: Simul 3×3
                  </button>
                  <button
                    type="button"
                    onClick={() => setScreen('eq-quad')}
                    className="text-left px-1.5 py-0.5 rounded border border-[#151C15]/30 hover:bg-[#151C15] hover:text-[#D4DFCD]"
                  >
                    3: ax²+bx+c=0
                  </button>
                  <button
                    type="button"
                    onClick={() => setScreen('eq-cubic')}
                    className="text-left px-1.5 py-0.5 rounded border border-[#151C15]/30 hover:bg-[#151C15] hover:text-[#D4DFCD]"
                  >
                    4: ax³+bx²+cx+d
                  </button>
                  <button
                    type="button"
                    onClick={() => setScreen('eq-quartic')}
                    className="col-span-2 text-left px-1.5 py-0.5 rounded border border-[#151C15]/30 hover:bg-[#151C15] hover:text-[#D4DFCD]"
                  >
                    5: ax⁴+bx³+cx²+dx+e = 0
                  </button>
                </div>
              )}

              {/* Mode 9-1: 2×2 Linear System */}
              {screen === 'eq-simul2' && (
                <div className="min-h-[74px] space-y-1 text-[10px]">
                  <div className="grid grid-cols-3 gap-1">
                    {(['a1', 'b1', 'c1', 'a2', 'b2', 'c2'] as const).map((field) => (
                      <label key={field} className="flex items-center gap-0.5">
                        <span className="font-bold w-4">{field}</span>
                        <input
                          type="text"
                          value={sim2[field]}
                          onChange={(e) => setSim2((s) => ({ ...s, [field]: e.target.value }))}
                          className="w-full min-w-0 bg-white/70 border border-[#151C15]/30 rounded px-1 py-0.5 text-center"
                        />
                      </label>
                    ))}
                  </div>
                  <div className="font-bold text-[10.5px] pt-0.5 flex items-center justify-between">
                    {sim2Result.kind === 'unique' ? (
                      <>
                        <span>x = {sim2Result.xLabel}</span>
                        <span>y = {sim2Result.yLabel}</span>
                      </>
                    ) : (
                      <span>
                        {sim2Result.kind === 'infinite' ? 'Infinite Solutions' : 'No Solution'}
                      </span>
                    )}
                  </div>
                </div>
              )}

              {/* Mode 9-2: 3×3 Linear System */}
              {screen === 'eq-simul3' && (
                <div className="min-h-[82px] space-y-1 text-[9.5px]">
                  <div className="space-y-0.5">
                    {sim3.map((row, rIdx) => (
                      <div key={rIdx} className="grid grid-cols-4 gap-1">
                        {row.map((cell, cIdx) => (
                          <input
                            key={cIdx}
                            type="text"
                            aria-label={`Row ${rIdx + 1} Col ${cIdx + 1}`}
                            value={cell}
                            onChange={(e) =>
                              setSim3((prev) =>
                                prev.map((r, ri) =>
                                  ri === rIdx
                                    ? r.map((v, ci) => (ci === cIdx ? e.target.value : v))
                                    : r
                                )
                              )
                            }
                            className="w-full min-w-0 bg-white/70 border border-[#151C15]/30 rounded px-0.5 py-0.5 text-center text-[9.5px]"
                          />
                        ))}
                      </div>
                    ))}
                  </div>
                  <div className="font-bold text-[10px] flex items-center justify-between">
                    {sim3Result.kind === 'unique' ? (
                      <>
                        <span>x={sim3Result.xLabel}</span>
                        <span>y={sim3Result.yLabel}</span>
                        <span>z={sim3Result.zLabel}</span>
                      </>
                    ) : (
                      <span>No Unique Solution</span>
                    )}
                  </div>
                </div>
              )}

              {/* Mode 9-3: Quadratic Solver (EXACT Simplified Radicals + Vertex Min/Max!) */}
              {screen === 'eq-quad' && (
                <div className="min-h-[78px] space-y-1 text-[10px]">
                  <div className="grid grid-cols-3 gap-1">
                    {(['a', 'b', 'c'] as const).map((field) => (
                      <label key={field} className="flex items-center gap-1">
                        <span className="font-bold">{field}=</span>
                        <input
                          type="text"
                          aria-label={`Quadratic coefficient ${field}`}
                          value={quad[field]}
                          onChange={(e) => setQuad((q) => ({ ...q, [field]: e.target.value }))}
                          className="w-full min-w-0 bg-white/70 border border-[#151C15]/30 rounded px-1 py-0.5 text-center"
                        />
                      </label>
                    ))}
                  </div>
                  <div
                    data-testid="casio-quad-output"
                    className="font-bold text-[10px] leading-snug pt-0.5 space-y-0.5"
                  >
                    {quadResult.kind === 'two-real' && (
                      <>
                        <div className="flex flex-wrap items-center justify-between gap-x-2">
                          <span>
                            x₁ = {quadResult.x1}
                            {quadResult.x1Decimal && quadResult.x1Decimal !== quadResult.x1
                              ? ` (≈${quadResult.x1Decimal})`
                              : ''}
                          </span>
                          <span>
                            x₂ = {quadResult.x2}
                            {quadResult.x2Decimal && quadResult.x2Decimal !== quadResult.x2
                              ? ` (≈${quadResult.x2Decimal})`
                              : ''}
                          </span>
                        </div>
                        <div className="text-[9px] text-[#151C15]/75">
                          {quadResult.extremumType}: ({quadResult.vertexX}, {quadResult.vertexY})
                        </div>
                      </>
                    )}
                    {quadResult.kind === 'one-real' && (
                      <div>
                        Double root x = {quadResult.x1} · {quadResult.extremumType} (
                        {quadResult.vertexX}, {quadResult.vertexY})
                      </div>
                    )}
                    {quadResult.kind === 'complex' && (
                      <>
                        <div>
                          x₁ = {quadResult.x1} · x₂ = {quadResult.x2}
                        </div>
                        <div className="text-[9px] text-[#151C15]/75">
                          {quadResult.extremumType}: ({quadResult.vertexX}, {quadResult.vertexY})
                        </div>
                      </>
                    )}
                    {quadResult.kind === 'linear' && <div>Linear x = {quadResult.x1}</div>}
                    {quadResult.kind === 'invalid' && <div>Enter valid a, b, c</div>}
                  </div>
                </div>
              )}

              {/* Mode 9-4: Cubic Solver */}
              {screen === 'eq-cubic' && (
                <div className="min-h-[74px] space-y-1 text-[10px]">
                  <div className="grid grid-cols-4 gap-1">
                    {(['a', 'b', 'c', 'd'] as const).map((field) => (
                      <label key={field} className="flex items-center gap-0.5">
                        <span className="font-bold">{field}</span>
                        <input
                          type="text"
                          value={cubic[field]}
                          onChange={(e) => setCubic((q) => ({ ...q, [field]: e.target.value }))}
                          className="w-full min-w-0 bg-white/70 border border-[#151C15]/30 rounded px-0.5 py-0.5 text-center"
                        />
                      </label>
                    ))}
                  </div>
                  <div className="font-bold text-[10px] leading-snug pt-0.5">
                    {cubicResult.kind === 'ok'
                      ? cubicResult.roots.map((r, i) => `x${i + 1}=${r}`).join('  ')
                      : 'Enter a ≠ 0'}
                  </div>
                </div>
              )}

              {/* Mode 9-5: Quartic Solver */}
              {screen === 'eq-quartic' && (
                <div className="min-h-[74px] space-y-1 text-[9.5px]">
                  <div className="grid grid-cols-5 gap-1">
                    {(['a', 'b', 'c', 'd', 'e'] as const).map((field) => (
                      <label key={field} className="flex items-center gap-0.5">
                        <span className="font-bold">{field}</span>
                        <input
                          type="text"
                          value={quartic[field]}
                          onChange={(ev) =>
                            setQuartic((q) => ({ ...q, [field]: ev.target.value }))
                          }
                          className="w-full min-w-0 bg-white/70 border border-[#151C15]/30 rounded px-0.5 py-0.5 text-center"
                        />
                      </label>
                    ))}
                  </div>
                  <div className="font-bold text-[9.5px] leading-snug pt-0.5 break-words">
                    {quarticResult.kind === 'ok'
                      ? quarticResult.roots.map((r, i) => `x${i + 1}=${r}`).join('  ')
                      : 'Enter a ≠ 0'}
                  </div>
                </div>
              )}

              {/* Mode A: Quadratic Inequality Solver */}
              {screen === 'ineq' && (
                <div className="min-h-[76px] space-y-1 text-[10px]">
                  <div className="flex items-center gap-1">
                    {(['a', 'b', 'c'] as const).map((field) => (
                      <label key={field} className="flex items-center gap-0.5 flex-1">
                        <span className="font-bold">{field}</span>
                        <input
                          type="text"
                          value={ineq[field]}
                          onChange={(e) => setIneq((q) => ({ ...q, [field]: e.target.value }))}
                          className="w-full min-w-0 bg-white/70 border border-[#151C15]/30 rounded px-1 py-0.5 text-center"
                        />
                      </label>
                    ))}
                    <select
                      aria-label="Inequality sign"
                      value={ineq.op}
                      onChange={(e) =>
                        setIneq((q) => ({ ...q, op: e.target.value as InequalityOp }))
                      }
                      className="bg-[#151C15] text-[#D4DFCD] rounded px-1 py-0.5 font-bold text-[10px]"
                    >
                      <option value=">">&gt; 0</option>
                      <option value="<">&lt; 0</option>
                      <option value=">=">≥ 0</option>
                      <option value="<=">≤ 0</option>
                    </select>
                  </div>
                  <div
                    data-testid="casio-ineq-output"
                    className="font-bold text-[11px] pt-1 text-center"
                  >
                    {ineqResult.solution}
                  </div>
                </div>
              )}

              {/* Mode C: Ratio Solver */}
              {screen === 'ratio' && (
                <div className="min-h-[76px] space-y-1 text-[10px]">
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setRatioMode('X_IN_C')}
                      className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${
                        ratioMode === 'X_IN_C'
                          ? 'bg-[#151C15] text-[#D4DFCD]'
                          : 'border border-[#151C15]/30'
                      }`}
                    >
                      A:B = X:D
                    </button>
                    <button
                      type="button"
                      onClick={() => setRatioMode('X_IN_D')}
                      className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${
                        ratioMode === 'X_IN_D'
                          ? 'bg-[#151C15] text-[#D4DFCD]'
                          : 'border border-[#151C15]/30'
                      }`}
                    >
                      A:B = C:X
                    </button>
                  </div>
                  <div className="grid grid-cols-3 gap-1">
                    <label className="flex items-center gap-0.5">
                      <span className="font-bold">A</span>
                      <input
                        type="text"
                        value={ratioVals.a}
                        onChange={(e) => setRatioVals((r) => ({ ...r, a: e.target.value }))}
                        className="w-full min-w-0 bg-white/70 border border-[#151C15]/30 rounded px-1 py-0.5 text-center"
                      />
                    </label>
                    <label className="flex items-center gap-0.5">
                      <span className="font-bold">B</span>
                      <input
                        type="text"
                        value={ratioVals.b}
                        onChange={(e) => setRatioVals((r) => ({ ...r, b: e.target.value }))}
                        className="w-full min-w-0 bg-white/70 border border-[#151C15]/30 rounded px-1 py-0.5 text-center"
                      />
                    </label>
                    <label className="flex items-center gap-0.5">
                      <span className="font-bold">{ratioMode === 'X_IN_C' ? 'D' : 'C'}</span>
                      <input
                        type="text"
                        value={ratioVals.known}
                        onChange={(e) => setRatioVals((r) => ({ ...r, known: e.target.value }))}
                        className="w-full min-w-0 bg-white/70 border border-[#151C15]/30 rounded px-1 py-0.5 text-center"
                      />
                    </label>
                  </div>
                  <div className="font-bold text-[12px] text-right">
                    {ratioResult.valid ? `X = ${ratioResult.label}` : 'Math ERROR'}
                  </div>
                </div>
              )}

              {/* Mode 8: Function Table f(x) & g(x) */}
              {screen === 'table' && (
                <div className="space-y-1 text-[9.5px]">
                  <div className="grid grid-cols-2 gap-1">
                    <label className="flex items-center gap-0.5">
                      <span className="font-bold">f:</span>
                      <input
                        type="text"
                        value={tableF}
                        onChange={(e) => setTableF(e.target.value)}
                        className="w-full min-w-0 bg-white/70 border border-[#151C15]/30 rounded px-1 py-0.5"
                      />
                    </label>
                    <label className="flex items-center gap-0.5">
                      <span className="font-bold">g:</span>
                      <input
                        type="text"
                        value={tableG}
                        onChange={(e) => setTableG(e.target.value)}
                        className="w-full min-w-0 bg-white/70 border border-[#151C15]/30 rounded px-1 py-0.5"
                      />
                    </label>
                  </div>
                  <div className="grid grid-cols-3 gap-1">
                    <input
                      type="text"
                      aria-label="Table start"
                      value={tableStart}
                      onChange={(e) => setTableStart(e.target.value)}
                      className="bg-white/70 border border-[#151C15]/30 rounded px-1 text-center"
                      placeholder="Start"
                    />
                    <input
                      type="text"
                      aria-label="Table end"
                      value={tableEnd}
                      onChange={(e) => setTableEnd(e.target.value)}
                      className="bg-white/70 border border-[#151C15]/30 rounded px-1 text-center"
                      placeholder="End"
                    />
                    <input
                      type="text"
                      aria-label="Table step"
                      value={tableStep}
                      onChange={(e) => setTableStep(e.target.value)}
                      className="bg-white/70 border border-[#151C15]/30 rounded px-1 text-center"
                      placeholder="Step"
                    />
                  </div>
                  <div className="max-h-[70px] overflow-y-auto border-t border-[#151C15]/25 pt-0.5">
                    <table className="w-full text-[9.5px] tabular-nums">
                      <thead>
                        <tr className="border-b border-[#151C15]/20">
                          <th className="text-left">x</th>
                          <th className="text-right">f(x)</th>
                          <th className="text-right">g(x)</th>
                        </tr>
                      </thead>
                      <tbody>
                        {tableRows.map((row) => (
                          <tr key={row.x}>
                            <td>{row.x}</td>
                            <td className="text-right">
                              {row.fx !== null ? formatCasioDecimal(row.fx) : 'ERR'}
                            </td>
                            <td className="text-right">
                              {row.gx !== null ? formatCasioDecimal(row.gx) : '—'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Top Control Cluster: Round Silver Keys + Sculpted Oval D-Pad + Flanking Row */}
          <div className="grid grid-cols-6 gap-x-1.5 items-start mb-1.5">
            {/* Left 2 Columns */}
            <div className="col-span-2 flex flex-col gap-1.5">
              <div className="grid grid-cols-2 gap-1.5">
                <div className="flex flex-col items-center">
                  <span className="text-[7.5px] font-bold text-[#E6C255] leading-none mb-1">
                    SHIFT
                  </span>
                  <button
                    type="button"
                    aria-label="SHIFT"
                    aria-pressed={shiftActive}
                    onClick={() => {
                      setShiftActive((s) => !s);
                      setAlphaActive(false);
                      setStoActive(false);
                    }}
                    className={`w-[28px] h-[28px] rounded-full border transition-all shadow-[0_2px_3px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.45)] ${
                      shiftActive
                        ? 'bg-gradient-to-b from-[#F5D061] to-[#D4A429] border-[#FFF3B0] ring-2 ring-[#E6C255]/70'
                        : 'bg-gradient-to-b from-[#A9ADB3] to-[#7D8187] border-[#2B2D30] hover:from-[#B8BCC2]'
                    }`}
                  />
                </div>
                <div className="flex flex-col items-center">
                  <span className="text-[7.5px] font-bold text-[#EC7B7B] leading-none mb-1">
                    ALPHA
                  </span>
                  <button
                    type="button"
                    aria-label="ALPHA"
                    aria-pressed={alphaActive}
                    onClick={() => {
                      setAlphaActive((a) => !a);
                      setShiftActive(false);
                      setStoActive(false);
                    }}
                    className={`w-[28px] h-[28px] rounded-full border transition-all shadow-[0_2px_3px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.45)] ${
                      alphaActive
                        ? 'bg-gradient-to-b from-[#F08A8A] to-[#C94C4C] border-[#FFD0D0] ring-2 ring-[#EC7B7B]/70'
                        : 'bg-gradient-to-b from-[#A9ADB3] to-[#7D8187] border-[#2B2D30] hover:from-[#B8BCC2]'
                    }`}
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-1.5">{leftFlankKeys.map(renderSciKey)}</div>
            </div>

            {/* Center 2 Columns: Authentic Sculpted Oval Metallic D-Pad */}
            <div className="col-span-2 flex items-center justify-center pt-1.5">
              <div className="relative w-[86px] h-[64px] rounded-[999px] bg-[#2B2C2F] border border-[#1E1F22] shadow-[inset_0_2px_4px_rgba(0,0,0,0.65),0_1px_0_rgba(255,255,255,0.12)] flex items-center justify-center">
                <button
                  type="button"
                  aria-label="History up"
                  onClick={() => handleHistoryNav('up')}
                  className="absolute top-[4px] left-1/2 -translate-x-1/2 w-[36px] h-[16px] rounded-t-full bg-gradient-to-b from-[#A7ABB1] to-[#7F8389] hover:from-[#BEC2C8] active:scale-95 border border-[#222427] flex items-center justify-center text-[7px] text-[#2B2D30]"
                >
                  ▲
                </button>
                <button
                  type="button"
                  aria-label="History down"
                  onClick={() => handleHistoryNav('down')}
                  className="absolute bottom-[4px] left-1/2 -translate-x-1/2 w-[36px] h-[16px] rounded-b-full bg-gradient-to-b from-[#969AA0] to-[#73777D] hover:from-[#B2B6BC] active:scale-95 border border-[#222427] flex items-center justify-center text-[7px] text-[#2B2D30]"
                >
                  ▼
                </button>
                <button
                  type="button"
                  aria-label="Cursor left"
                  onClick={() => handleCursorNav('left')}
                  className="absolute left-[4px] top-1/2 -translate-y-1/2 w-[21px] h-[30px] rounded-l-full bg-gradient-to-r from-[#A5A9AF] to-[#7D8187] hover:from-[#BEC2C8] active:scale-95 border border-[#222427] flex items-center justify-center text-[7px] text-[#2B2D30]"
                >
                  ◀
                </button>
                <button
                  type="button"
                  aria-label="Cursor right"
                  onClick={() => handleCursorNav('right')}
                  className="absolute right-[4px] top-1/2 -translate-y-1/2 w-[21px] h-[30px] rounded-r-full bg-gradient-to-l from-[#A5A9AF] to-[#7D8187] hover:from-[#BEC2C8] active:scale-95 border border-[#222427] flex items-center justify-center text-[7px] text-[#2B2D30]"
                >
                  ▶
                </button>
                <div className="w-[30px] h-[20px] rounded-full bg-[#36373B] border border-[#222326] shadow-inner pointer-events-none" />
              </div>
            </div>

            {/* Right 2 Columns */}
            <div className="col-span-2 flex flex-col gap-1.5">
              <div className="grid grid-cols-2 gap-1.5">
                <div className="flex flex-col items-center">
                  <div className="text-[7px] font-bold leading-none mb-1 whitespace-nowrap">
                    <span className="text-white">MENU</span>{' '}
                    <span className="text-[#E6C255]">SETUP</span>
                  </div>
                  <button
                    type="button"
                    aria-label="MENU or SETUP"
                    onClick={() =>
                      dispatchKey(
                        'menu',
                        () => setScreen((s) => (s === 'menu' ? 'comp' : 'menu')),
                        () => setScreen((s) => (s === 'setup' ? 'comp' : 'setup'))
                      )
                    }
                    className={`w-[28px] h-[28px] rounded-full border transition-all shadow-[0_2px_3px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.45)] ${
                      screen === 'menu' || screen === 'setup'
                        ? 'bg-gradient-to-b from-[#CBD0D6] to-[#989DA4] border-white ring-1 ring-white/50'
                        : 'bg-gradient-to-b from-[#A9ADB3] to-[#7D8187] border-[#2B2D30] hover:from-[#B8BCC2]'
                    }`}
                  />
                </div>
                <div className="flex flex-col items-center">
                  <span className="text-[7.5px] font-bold text-white leading-none mb-1">ON</span>
                  <button
                    type="button"
                    aria-label="ON / Clear"
                    onClick={handleAC}
                    className="w-[28px] h-[28px] rounded-full bg-gradient-to-b from-[#A9ADB3] to-[#7D8187] hover:from-[#B8BCC2] border border-[#2B2D30] shadow-[0_2px_3px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.45)] transition-all"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-1.5">{rightFlankKeys.map(renderSciKey)}</div>
            </div>
          </div>

          {/* 3×6 Scientific Black Key Grid */}
          <div className="space-y-1 mb-2.5">
            {sciRows.map((row, rIdx) => (
              <div key={rIdx} className="grid grid-cols-6 gap-x-1.5">
                {row.map(renderSciKey)}
              </div>
            ))}
          </div>

          {/* 4×5 Main Numeric & Operator Key Grid */}
          <div className="space-y-1">
            {mainRows.map((row, rIdx) => (
              <div key={rIdx} className="grid grid-cols-5 gap-x-1.5">
                {row.map((k) => {
                  const isPressed = pressedKeyId === k.id;
                  return (
                    <div key={k.id} className="flex flex-col items-stretch">
                      <div className="h-[10.5px] flex items-end justify-between px-[1px] text-[7.2px] font-bold leading-none select-none overflow-hidden">
                        <span className="text-[#E6C255] truncate">{k.shiftLabel ?? ''}</span>
                        <span className="text-[#EC7B7B] truncate">{k.alphaLabel ?? ''}</span>
                      </div>
                      <button
                        type="button"
                        aria-label={k.ariaLabel}
                        onClick={() => dispatchKey(k.id, k.onPress, k.onShift, k.onAlpha)}
                        className={`mt-[1.5px] h-[29px] rounded-[6px] font-bold flex items-center justify-center transition-all ${
                          k.variant === 'blue'
                            ? isPressed
                              ? 'bg-[#6EA0FF] text-white text-[12px] border border-[#1E44A3] translate-y-[1px] ring-1 ring-[#F5BC38]'
                              : 'bg-gradient-to-b from-[#4E84F7] to-[#2F66DF] hover:from-[#5B8FF8] hover:to-[#3A70E8] active:translate-y-[0.5px] text-white text-[12px] border border-[#1E44A3] shadow-[0_2px_0_#1D3C8F,inset_0_1px_0_rgba(255,255,255,0.28)]'
                            : isPressed
                              ? 'bg-[#FDE68A] text-[#142B44] text-[15px] border border-[#B45309] translate-y-[1px]'
                              : 'bg-gradient-to-b from-[#FAFBFD] to-[#E5E8EE] hover:from-white hover:to-[#EEF1F5] active:translate-y-[0.5px] text-[#1A1C20] text-[15px] border border-[#2B2D30] shadow-[0_2px_0_#242629,inset_0_1px_0_#FFFFFF]'
                        }`}
                      >
                        {k.label}
                      </button>
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Compact PC Keyboard Shortcut Bar */}
      <div className="w-full max-w-[336px] px-1">
        <div className="flex items-center justify-between text-[10px] text-[#475569]">
          <span className="font-semibold">
            {kbCaptureEnabled
              ? 'Keyboard ready: 0–9, + − * / ^, Enter, Backspace'
              : 'Keyboard paused — click KB in LCD to resume'}
          </span>
          <button
            type="button"
            onClick={() => setShowKbHelp((h) => !h)}
            className="font-bold text-[#142B44] hover:text-[#D97836] underline underline-offset-2"
          >
            {showKbHelp ? 'Hide keys' : 'Shortcuts'}
          </button>
        </div>
        {showKbHelp && (
          <div className="mt-1 p-2 rounded-lg bg-white border border-[#CBD5E1] text-[10px] text-[#334155] grid grid-cols-2 gap-x-2 gap-y-0.5 font-mono">
            <span>Enter / Shift+Enter: = / ≈</span>
            <span>d: S⇔D · f: FACT</span>
            <span>r: √( · p: π · e: e</span>
            <span>s/c/t: sin/cos/tan</span>
            <span>l/n: log/ln · a: Ans</span>
            <span>m: MENU · x: var x</span>
            <span className="col-span-2 text-[#142B44] font-sans font-semibold pt-0.5">
              Tip: Type 2x+3=11 and press Enter to auto-SOLVE! Click result to copy.
            </span>
          </div>
        )}
      </div>
    </div>
  );
};
