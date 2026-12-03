export type CasioAngleMode = 'DEG' | 'RAD';

export interface CasioEvalOptions {
  angleMode: CasioAngleMode;
  ans?: number;
  preAns?: number;
  vars?: Record<string, number>;
}

export interface CasioEvalResult {
  value: number;
  exactLabel: string | null;
  mixedLabel: string | null;
  decimalLabel: string;
}

export interface Linear2x2Result {
  kind: 'unique' | 'infinite' | 'none';
  x?: number;
  y?: number;
  xLabel?: string;
  yLabel?: string;
}

export interface Linear3x3Result {
  kind: 'unique' | 'singular';
  x?: number;
  y?: number;
  z?: number;
  xLabel?: string;
  yLabel?: string;
  zLabel?: string;
}

export interface QuadraticResult {
  kind: 'two-real' | 'one-real' | 'complex' | 'linear' | 'invalid';
  discriminant?: number;
  x1?: string;
  x2?: string;
  x1Decimal?: string;
  x2Decimal?: string;
  vertexX?: string;
  vertexY?: string;
  extremumType?: 'Min' | 'Max';
}

export interface CubicResult {
  kind: 'ok' | 'invalid';
  roots: string[];
}

export interface QuarticResult {
  kind: 'ok' | 'invalid';
  roots: string[];
}

export type InequalityOp = '>' | '<' | '>=' | '<=';

export interface InequalityResult {
  kind: 'ok' | 'invalid';
  solution: string;
  rootsLabel?: string;
}

export interface Stats1VarResult {
  n: number;
  mean: number;
  sumX: number;
  sumX2: number;
  popStd: number;
  sampleStd: number;
  min: number;
  q1: number;
  median: number;
  q3: number;
  max: number;
}

export interface LinearRegResult {
  n: number;
  a: number; // intercept in y = a + bx (Casio convention!)
  b: number; // slope in y = a + bx
  r: number;
  r2: number;
}

export interface ComplexNumber {
  re: number;
  im: number;
}

export interface ComplexEvalResult {
  re: number;
  im: number;
  rectLabel: string;
  polarLabel: string;
  magnitude: number;
  argument: number;
}

export interface BaseNResult {
  valid: boolean;
  dec: string;
  hex: string;
  bin: string;
  oct: string;
}

export interface TableRow {
  x: number;
  fx: number | null;
  gx: number | null;
}

function gcdInt(a: number, b: number): number {
  let x = Math.abs(Math.round(a));
  let y = Math.abs(Math.round(b));
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x || 1;
}

function lcmInt(a: number, b: number): number {
  const x = Math.abs(Math.round(a));
  const y = Math.abs(Math.round(b));
  if (x === 0 || y === 0) return 0;
  return (x / gcdInt(x, y)) * y;
}

const SUPERSCRIPT_DIGITS = ['⁰', '¹', '²', '³', '⁴', '⁵', '⁶', '⁷', '⁸', '⁹'];

function toSuperscript(n: number): string {
  return String(n)
    .split('')
    .map((ch) => SUPERSCRIPT_DIGITS[Number(ch)] ?? ch)
    .join('');
}

/**
 * Casio fx-580VN X SHIFT + [° ′ ″] (FACT): Prime Factorization
 * Example: 360 -> "2³×3²×5"
 */
export function primeFactorize(val: number): string | null {
  if (!Number.isFinite(val)) return null;
  if (Math.abs(val - Math.round(val)) > 1e-9) return null;
  let n = Math.round(val);
  if (Math.abs(n) > 1e10) return null;
  if (n === 0 || Math.abs(n) === 1) return String(n);

  const negative = n < 0;
  n = Math.abs(n);
  const factors: Array<[number, number]> = [];
  let d = 2;
  while (d * d <= n) {
    if (n % d === 0) {
      let count = 0;
      while (n % d === 0) {
        n /= d;
        count++;
      }
      factors.push([d, count]);
    }
    d = d === 2 ? 3 : d + 2;
  }
  if (n > 1) factors.push([n, 1]);

  const body = factors
    .map(([prime, exp]) => (exp === 1 ? String(prime) : `${prime}${toSuperscript(exp)}`))
    .join('×');
  return negative ? `-${body}` : body;
}

/**
 * Casio fx-580VN X [° ′ ″] (DMS): Convert decimal degrees/hours to Degrees-Minutes-Seconds.
 * Example: 2.5 -> "2°30′0″", 30.25 -> "30°15′0″"
 */
export function toDmsLabel(val: number): string | null {
  if (!Number.isFinite(val) || Math.abs(val) > 1e7) return null;
  const neg = val < 0;
  const totalSec = Math.round(Math.abs(val) * 3600 * 100) / 100;
  const deg = Math.floor(totalSec / 3600);
  const remAfterDeg = totalSec - deg * 3600;
  const min = Math.floor(remAfterDeg / 60);
  const sec = Number((remAfterDeg - min * 60).toFixed(2));
  const secStr = Number.isInteger(sec) ? String(sec) : String(sec);
  return `${neg ? '-' : ''}${deg}°${min}′${secStr}″`;
}

function factorial(n: number): number {
  if (!Number.isFinite(n) || n < 0 || Math.abs(n - Math.round(n)) > 1e-9) return NaN;
  const k = Math.round(n);
  if (k > 170) return Infinity;
  let res = 1;
  for (let i = 2; i <= k; i++) res *= i;
  return res;
}

function nPr(n: number, r: number): number {
  const ni = Math.round(n);
  const ri = Math.round(r);
  if (
    Math.abs(n - ni) > 1e-9 ||
    Math.abs(r - ri) > 1e-9 ||
    ni < 0 ||
    ri < 0 ||
    ri > ni
  ) {
    return NaN;
  }
  let res = 1;
  for (let i = 0; i < ri; i++) res *= ni - i;
  return res;
}

function nCr(n: number, r: number): number {
  const ni = Math.round(n);
  const ri = Math.round(r);
  if (
    Math.abs(n - ni) > 1e-9 ||
    Math.abs(r - ri) > 1e-9 ||
    ni < 0 ||
    ri < 0 ||
    ri > ni
  ) {
    return NaN;
  }
  const k = Math.min(ri, ni - ri);
  let res = 1;
  for (let i = 1; i <= k; i++) {
    res = (res * (ni - k + i)) / i;
  }
  return Math.round(res);
}

/**
 * Formats a floating point number in clean Casio ClassWiz 10-digit precision.
 */
export function formatCasioDecimal(val: number): string {
  if (!Number.isFinite(val)) return 'Math ERROR';
  if (Math.abs(val) < 1e-12) return '0';
  const abs = Math.abs(val);
  if (abs >= 1e10 || (abs > 0 && abs < 1e-6)) {
    const expStr = val
      .toExponential(7)
      .replace(/\.?0+e/, 'e')
      .replace('e+', '×10^')
      .replace('e', '×10^');
    return expStr;
  }
  const rounded = Number(val.toPrecision(10));
  return String(rounded);
}

function rationalApprox(x: number, maxD: number, tol = 1e-9): [number, number] | null {
  if (!Number.isFinite(x)) return null;
  const sign = x < 0 ? -1 : 1;
  const ax = Math.abs(x);
  let h1 = 1;
  let h2 = 0;
  let k1 = 0;
  let k2 = 1;
  let b = ax;
  for (let iter = 0; iter < 32; iter++) {
    const a = Math.floor(b);
    const h = a * h1 + h2;
    const k = a * k1 + k2;
    if (k > maxD) break;
    h2 = h1;
    h1 = h;
    k2 = k1;
    k1 = k;
    if (Math.abs(ax - h1 / k1) <= tol * Math.max(1, ax)) {
      const g = gcdInt(h1, k1);
      return [(sign * h1) / g, k1 / g];
    }
    const rem = b - a;
    if (rem < 1e-12) break;
    b = 1 / rem;
  }
  return null;
}

/**
 * Casio fx-580VN X SHIFT + S⇔D (a b/c ⇔ d/c): Mixed fraction label when |value| > 1.
 * Example: 7/3 -> "2 1/3", -5/2 -> "-2 1/2"
 */
export function toMixedFractionLabel(value: number, maxDenom = 10000): string | null {
  const frac = rationalApprox(value, maxDenom);
  if (!frac) return null;
  const [p, q] = frac;
  if (q === 1 || Math.abs(p) <= q) return null;
  const sign = p < 0 ? '-' : '';
  const ap = Math.abs(p);
  const whole = Math.floor(ap / q);
  const rem = ap % q;
  if (rem === 0) return null;
  return `${sign}${whole} ${rem}/${q}`;
}

/**
 * Converts a real value into an exact Casio Natural-V.P.A.M. label when possible:
 * - Reduced fraction p/q (up to denominator 10000)
 * - Clean radical multiple (p√r)/q for r in {2,3,5,6,7,10,11,13,14,15}
 * - Clean π multiple (pπ)/q
 */
export function toExactCasioLabel(value: number, maxDenom = 10000): string | null {
  if (!Number.isFinite(value)) return null;
  if (Math.abs(value - Math.round(value)) < 1e-10) {
    return String(Math.round(value));
  }

  // 1. Try simple rational p/q
  const frac = rationalApprox(value, maxDenom);
  if (frac) {
    const [p, q] = frac;
    return q === 1 ? String(p) : `${p}/${q}`;
  }

  // 2. Try radical multiples (p√r)/q
  const rads = [2, 3, 5, 6, 7, 10, 11, 13, 14, 15];
  for (const r of rads) {
    const ratio = value / Math.sqrt(r);
    const rf = rationalApprox(ratio, 200, 1e-8);
    if (rf && rf[0] !== 0) {
      const [p, q] = rf;
      const sign = p < 0 ? '-' : '';
      const ap = Math.abs(p);
      const num = ap === 1 ? `√${r}` : `${ap}√${r}`;
      return q === 1 ? `${sign}${num}` : `${sign}${num}/${q}`;
    }
  }

  // 3. Try π multiples (pπ)/q
  const piRatio = value / Math.PI;
  const pf = rationalApprox(piRatio, 180, 1e-8);
  if (pf && pf[0] !== 0) {
    const [p, q] = pf;
    const sign = p < 0 ? '-' : '';
    const ap = Math.abs(p);
    const num = ap === 1 ? 'π' : `${ap}π`;
    return q === 1 ? `${sign}${num}` : `${sign}${num}/${q}`;
  }

  return null;
}

// --- Helper: Split top-level comma arguments for meta-functions like sum(expr, a, b), d/dx(expr, x0), int(expr, a, b) ---

function splitTopLevelArgs(argStr: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < argStr.length; i++) {
    const ch = argStr[i];
    if (ch === '(') depth++;
    else if (ch === ')') depth = Math.max(0, depth - 1);
    else if (ch === ',' && depth === 0) {
      parts.push(argStr.slice(start, i).trim());
      start = i + 1;
    }
  }
  parts.push(argStr.slice(start).trim());
  return parts;
}

function expandMetaFunctions(raw: string, options: CasioEvalOptions): string {
  // Expand sum(expr, start, end), prod(expr, start, end), ddx(expr, x0), deriv(expr, x0), integral(expr, a, b)
  const metaPattern = /\b(sum|prod|ddx|deriv|integral)\s*\(/gi;
  let result = raw;
  let safety = 0;

  while (safety < 12) {
    metaPattern.lastIndex = 0;
    const match = metaPattern.exec(result);
    if (!match) break;
    safety++;

    const fnName = match[1].toLowerCase();
    const openIdx = match.index + match[0].length - 1;
    let depth = 1;
    let closeIdx = openIdx + 1;
    while (closeIdx < result.length && depth > 0) {
      if (result[closeIdx] === '(') depth++;
      else if (result[closeIdx] === ')') depth--;
      closeIdx++;
    }
    if (depth !== 0) break;

    const inner = result.slice(openIdx + 1, closeIdx - 1);
    const args = splitTopLevelArgs(inner);
    let computed: number | null = null;

    if ((fnName === 'sum' || fnName === 'prod') && args.length === 3) {
      const startRes = evaluateCasioExpression(args[1], options);
      const endRes = evaluateCasioExpression(args[2], options);
      if (startRes && endRes) {
        const s = Math.round(startRes.value);
        const e = Math.round(endRes.value);
        if (e >= s && e - s <= 2000) {
          let acc = fnName === 'sum' ? 0 : 1;
          let ok = true;
          for (let k = s; k <= e; k++) {
            const term = evaluateCasioExpression(args[0], {
              ...options,
              vars: { ...(options.vars || {}), X: k },
            });
            if (!term) {
              ok = false;
              break;
            }
            acc = fnName === 'sum' ? acc + term.value : acc * term.value;
          }
          if (ok && Number.isFinite(acc)) computed = acc;
        }
      }
    } else if ((fnName === 'ddx' || fnName === 'deriv') && args.length === 2) {
      const atRes = evaluateCasioExpression(args[1], options);
      if (atRes) {
        const dRes = numericalDerivative(args[0], atRes.value, options.angleMode, options.vars);
        if (dRes) computed = dRes.value;
      }
    } else if (fnName === 'integral' && args.length === 3) {
      const aRes = evaluateCasioExpression(args[1], options);
      const bRes = evaluateCasioExpression(args[2], options);
      if (aRes && bRes) {
        const iRes = numericalIntegral(
          args[0],
          aRes.value,
          bRes.value,
          options.angleMode,
          options.vars
        );
        if (iRes) computed = iRes.value;
      }
    }

    if (computed === null) {
      return '__META_ERROR__';
    }
    result = result.slice(0, match.index) + `(${computed})` + result.slice(closeIdx);
  }

  return result;
}

// --- Safe Recursive-Descent Scientific Tokenizer & Parser ---

type TokType = 'NUM' | 'IDENT' | 'OP' | 'LPAREN' | 'RPAREN' | 'COMMA' | 'EOF';
interface Token {
  type: TokType;
  val: string;
}

const KNOWN_FUNCS = new Set([
  'sin',
  'cos',
  'tan',
  'asin',
  'acos',
  'atan',
  'sinh',
  'cosh',
  'tanh',
  'sqrt',
  'cbrt',
  'nthroot',
  'log',
  'ln',
  'logbase',
  'abs',
  'ncr',
  'npr',
  'gcd',
  'lcm',
  'int',
  'intg',
  'rnd',
  'exp',
  'ranint',
  'ran',
]);

function normalizeInput(raw: string): string {
  return raw
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/−/g, '-')
    .replace(/–/g, '-')
    .replace(/π/g, 'pi')
    .replace(/√\(/g, 'sqrt(')
    .replace(/√(\d+(?:\.\d+)?)/g, 'sqrt($1)')
    .replace(/∛\(/g, 'cbrt(')
    .replace(/∛(\d+(?:\.\d+)?)/g, 'cbrt($1)')
    .replace(/sin⁻¹\(/g, 'asin(')
    .replace(/cos⁻¹\(/g, 'acos(')
    .replace(/tan⁻¹\(/g, 'atan(')
    .replace(/²/g, '^2')
    .replace(/³/g, '^3')
    .replace(/⁻¹/g, '^(-1)')
    .replace(/×10\^/g, '*10^')
    .replace(/\s+/g, '');
}

function tokenize(input: string): Token[] {
  const s = normalizeInput(input);
  const rawTokens: Token[] = [];
  let i = 0;

  while (i < s.length) {
    const ch = s[i];
    if (
      (ch >= '0' && ch <= '9') ||
      (ch === '.' && i + 1 < s.length && s[i + 1] >= '0' && s[i + 1] <= '9')
    ) {
      let j = i;
      while (j < s.length && ((s[j] >= '0' && s[j] <= '9') || s[j] === '.')) j++;
      // Handle scientific notation: 1.5E-4, 1.5e-4, 1.5e+4, 1.5E4 (but leave "2e" as 2 * Math.E!)
      if (j < s.length && (s[j] === 'E' || s[j] === 'e')) {
        const isLowerE = s[j] === 'e';
        let k = j + 1;
        const hasSign = k < s.length && (s[k] === '+' || s[k] === '-');
        if (hasSign) k++;
        const digitsStart = k;
        while (k < s.length && s[k] >= '0' && s[k] <= '9') k++;
        if (k > digitsStart && (!isLowerE || hasSign || digitsStart === j + 1)) {
          // For lowercase 'e', treat 1e3 / 1.5e-3 as scientific notation, NOT 2e (no digits after e)
          j = k;
        }
      }
      rawTokens.push({ type: 'NUM', val: s.slice(i, j) });
      i = j;
      continue;
    }

    if ((ch >= 'a' && ch <= 'z') || (ch >= 'A' && ch <= 'Z')) {
      // Check for infix combinatorics C / P right after a number or ')' (e.g., 5C2 or 5P2)
      const prev = rawTokens[rawTokens.length - 1];
      if (
        (ch === 'C' || ch === 'P') &&
        prev &&
        (prev.type === 'NUM' || prev.type === 'RPAREN')
      ) {
        rawTokens.push({ type: 'OP', val: ch });
        i++;
        continue;
      }

      let j = i;
      while (
        j < s.length &&
        ((s[j] >= 'a' && s[j] <= 'z') || (s[j] >= 'A' && s[j] <= 'Z'))
      ) {
        j++;
      }
      const word = s.slice(i, j);
      rawTokens.push({ type: 'IDENT', val: word });
      i = j;
      continue;
    }

    if (ch === '(') {
      rawTokens.push({ type: 'LPAREN', val: '(' });
      i++;
      continue;
    }
    if (ch === ')') {
      rawTokens.push({ type: 'RPAREN', val: ')' });
      i++;
      continue;
    }
    if (ch === ',') {
      rawTokens.push({ type: 'COMMA', val: ',' });
      i++;
      continue;
    }
    if ('+-*/^!%'.includes(ch)) {
      rawTokens.push({ type: 'OP', val: ch });
      i++;
      continue;
    }
    throw new Error(`Unexpected symbol "${ch}"`);
  }

  // Insert implicit multiplication tokens (e.g. 2pi, 3(4+1), (2)(3), 2sin(30), 5!2, 2x)
  const tokens: Token[] = [];
  for (let idx = 0; idx < rawTokens.length; idx++) {
    const curr = rawTokens[idx];
    const prev = tokens[tokens.length - 1];
    if (prev) {
      const prevEndsValue =
        prev.type === 'NUM' ||
        prev.type === 'RPAREN' ||
        (prev.type === 'OP' && (prev.val === '!' || prev.val === '%')) ||
        (prev.type === 'IDENT' && !KNOWN_FUNCS.has(prev.val.toLowerCase()));
      const currStartsValue =
        curr.type === 'LPAREN' || curr.type === 'IDENT' || curr.type === 'NUM';
      if (prevEndsValue && currStartsValue) {
        tokens.push({ type: 'OP', val: '*' });
      }
    }
    tokens.push(curr);
  }

  tokens.push({ type: 'EOF', val: '' });
  return tokens;
}

export function evaluateCasioExpression(
  expression: string,
  options: CasioEvalOptions
): CasioEvalResult | null {
  const trimmed = expression.trim();
  if (!trimmed) return null;

  try {
    const expanded = expandMetaFunctions(trimmed, options);
    if (expanded === '__META_ERROR__') return null;

    const tokens = tokenize(expanded);
    let pos = 0;
    const peek = () => tokens[pos];
    const consume = () => tokens[pos++];

    const toRad = (v: number) => (options.angleMode === 'DEG' ? (v * Math.PI) / 180 : v);
    const fromRad = (v: number) => (options.angleMode === 'DEG' ? (v * 180) / Math.PI : v);

    const parseExpr = (): number => {
      let left = parseTerm();
      while (peek().type === 'OP' && (peek().val === '+' || peek().val === '-')) {
        const op = consume().val;
        const right = parseTerm();
        left = op === '+' ? left + right : left - right;
      }
      return left;
    };

    const parseTerm = (): number => {
      let left = parseUnary();
      while (
        peek().type === 'OP' &&
        (peek().val === '*' || peek().val === '/' || peek().val === 'C' || peek().val === 'P')
      ) {
        const op = consume().val;
        const right = parseUnary();
        if (op === '*') left *= right;
        else if (op === '/') {
          if (right === 0) return NaN;
          left /= right;
        } else if (op === 'C') left = nCr(left, right);
        else if (op === 'P') left = nPr(left, right);
      }
      return left;
    };

    const parseUnary = (): number => {
      if (peek().type === 'OP' && peek().val === '+') {
        consume();
        return parseUnary();
      }
      if (peek().type === 'OP' && peek().val === '-') {
        consume();
        return -parseUnary();
      }
      return parsePower();
    };

    const parsePower = (): number => {
      const base = parsePostfix();
      if (peek().type === 'OP' && peek().val === '^') {
        consume();
        const exp = parseUnary();
        return Math.pow(base, exp);
      }
      return base;
    };

    const parsePostfix = (): number => {
      let val = parsePrimary();
      while (peek().type === 'OP' && (peek().val === '!' || peek().val === '%')) {
        const op = consume().val;
        if (op === '!') val = factorial(val);
        else if (op === '%') val = val / 100;
      }
      return val;
    };

    const parsePrimary = (): number => {
      const tok = peek();
      if (tok.type === 'NUM') {
        consume();
        return Number(tok.val);
      }

      if (tok.type === 'LPAREN') {
        consume();
        const val = parseExpr();
        if (peek().type === 'RPAREN') consume();
        return val;
      }

      if (tok.type === 'IDENT') {
        consume();
        const nameLower = tok.val.toLowerCase();

        // Constants & variables
        if (nameLower === 'pi') return Math.PI;
        if (nameLower === 'e') return Math.E;
        if (nameLower === 'ans') return options.ans ?? 0;
        if (nameLower === 'preans') return options.preAns ?? 0;

        if (KNOWN_FUNCS.has(nameLower)) {
          const args: number[] = [];
          if (peek().type === 'LPAREN') {
            consume();
            if (peek().type !== 'RPAREN') {
              args.push(parseExpr());
              while (peek().type === 'COMMA') {
                consume();
                args.push(parseExpr());
              }
            }
            if (peek().type === 'RPAREN') consume();
          } else if (nameLower !== 'ran') {
            args.push(parseUnary());
          }
          const a0 = args[0];
          const a1 = args[1];
          switch (nameLower) {
            case 'sin':
              return Math.sin(toRad(a0));
            case 'cos':
              return Math.cos(toRad(a0));
            case 'tan': {
              if (
                options.angleMode === 'DEG' &&
                Math.abs((((a0 % 180) + 180) % 180) - 90) < 1e-9
              ) {
                return NaN;
              }
              return Math.tan(toRad(a0));
            }
            case 'asin':
              return fromRad(Math.asin(a0));
            case 'acos':
              return fromRad(Math.acos(a0));
            case 'atan':
              return fromRad(Math.atan(a0));
            case 'sinh':
              return Math.sinh(a0);
            case 'cosh':
              return Math.cosh(a0);
            case 'tanh':
              return Math.tanh(a0);
            case 'sqrt':
              return a0 < 0 ? NaN : Math.sqrt(a0);
            case 'cbrt':
              return Math.cbrt(a0);
            case 'nthroot': {
              if (!Number.isFinite(a0) || !Number.isFinite(a1) || a0 === 0) return NaN;
              if (a1 < 0) {
                const oddInt =
                  Math.abs(a0 - Math.round(a0)) < 1e-9 && Math.abs(Math.round(a0)) % 2 === 1;
                return oddInt ? -Math.pow(-a1, 1 / a0) : NaN;
              }
              return Math.pow(a1, 1 / a0);
            }
            case 'log':
              return a0 <= 0 ? NaN : Math.log10(a0);
            case 'ln':
              return a0 <= 0 ? NaN : Math.log(a0);
            case 'logbase':
              return a0 <= 0 || a0 === 1 || a1 <= 0 ? NaN : Math.log(a1) / Math.log(a0);
            case 'abs':
              return Math.abs(a0);
            case 'exp':
              return Math.exp(a0);
            case 'ncr':
              return nCr(a0, a1);
            case 'npr':
              return nPr(a0, a1);
            case 'gcd':
              return !Number.isFinite(a0) || !Number.isFinite(a1) ? NaN : gcdInt(a0, a1);
            case 'lcm':
              return !Number.isFinite(a0) || !Number.isFinite(a1) ? NaN : lcmInt(a0, a1);
            case 'int':
              return Math.trunc(a0);
            case 'intg':
              return Math.floor(a0);
            case 'rnd':
              return Math.round(a0);
            case 'ran':
              return Number(Math.random().toFixed(3));
            case 'ranint': {
              const lo = Math.ceil(Math.min(a0, a1));
              const hi = Math.floor(Math.max(a0, a1));
              if (!Number.isFinite(lo) || !Number.isFinite(hi) || hi < lo) return NaN;
              return Math.floor(Math.random() * (hi - lo + 1)) + lo;
            }
            default:
              return NaN;
          }
        }

        const upper = tok.val.toUpperCase();
        if (options.vars && upper in options.vars) return options.vars[upper];
        if (options.vars && nameLower in options.vars) return options.vars[nameLower];
        return NaN;
      }

      return NaN;
    };

    const result = parseExpr();
    if (peek().type !== 'EOF' || !Number.isFinite(result)) return null;

    const cleaned = Math.abs(result) < 1e-12 ? 0 : result;
    return {
      value: cleaned,
      exactLabel: toExactCasioLabel(cleaned),
      mixedLabel: toMixedFractionLabel(cleaned),
      decimalLabel: formatCasioDecimal(cleaned),
    };
  } catch {
    return null;
  }
}

// --- Symbolic Radical Simplifier for Exact Casio ClassWiz Quadratic Roots ---

function simplifySqrtInt(n: number): [number, number] {
  // Returns [outside, inside] such that √n = outside * √inside
  let outside = 1;
  let inside = Math.round(Math.abs(n));
  for (let d = 2; d * d <= inside; d++) {
    while (inside % (d * d) === 0) {
      outside *= d;
      inside /= d * d;
    }
  }
  return [outside, inside];
}

function formatSymbolicQuadraticRoot(
  p: number,
  q: number,
  rad: number,
  denom: number,
  sign: 1 | -1,
  isImaginary: boolean
): string {
  // Represents (p + sign * q√rad * (i?)) / denom with integer p, q > 0, rad > 1 (or rad=1 if imag), denom > 0
  let P = p;
  let Q = q;
  let D = denom;
  if (D < 0) {
    P = -P;
    D = -D;
    sign = (sign * -1) as 1 | -1;
  }
  const g = gcdInt(gcdInt(Math.abs(P), Math.abs(Q)), D);
  P /= g;
  Q /= g;
  D /= g;

  const radPart =
    rad === 1
      ? isImaginary
        ? Q === 1
          ? 'i'
          : `${Q}i`
        : String(Q)
      : `${Q === 1 ? '' : Q}√${rad}${isImaginary ? 'i' : ''}`;

  if (P === 0) {
    const core = `${sign < 0 ? '-' : ''}${radPart}`;
    return D === 1 ? core : `${core}/${D}`;
  }
  const op = sign > 0 ? ' + ' : ' − ';
  const num = `${P}${op}${radPart}`;
  return D === 1 ? num : `(${num})/${D}`;
}

/**
 * Casio fx-580VN X Mode 9-1-2: Simultaneous 2×2 Linear Equation Solver
 */
export function solveLinear2x2(
  a1: number,
  b1: number,
  c1: number,
  a2: number,
  b2: number,
  c2: number
): Linear2x2Result {
  const det = a1 * b2 - a2 * b1;
  const detX = c1 * b2 - c2 * b1;
  const detY = a1 * c2 - a2 * c1;
  if (Math.abs(det) < 1e-12) {
    if (Math.abs(detX) < 1e-12 && Math.abs(detY) < 1e-12) {
      return { kind: 'infinite' };
    }
    return { kind: 'none' };
  }
  const x = detX / det;
  const y = detY / det;
  return {
    kind: 'unique',
    x,
    y,
    xLabel: toExactCasioLabel(x) ?? formatCasioDecimal(x),
    yLabel: toExactCasioLabel(y) ?? formatCasioDecimal(y),
  };
}

/**
 * Casio fx-580VN X Mode 9-1-3: Simultaneous 3×3 Linear Equation Solver
 */
export function solveLinear3x3(
  m: [
    [number, number, number, number],
    [number, number, number, number],
    [number, number, number, number],
  ]
): Linear3x3Result {
  const det3 = (
    a: number,
    b: number,
    c: number,
    d: number,
    e: number,
    f: number,
    g: number,
    h: number,
    i: number
  ) => a * (e * i - f * h) - b * (d * i - f * g) + c * (d * h - e * g);

  const [r1, r2, r3] = m;
  const D = det3(r1[0], r1[1], r1[2], r2[0], r2[1], r2[2], r3[0], r3[1], r3[2]);
  if (!Number.isFinite(D) || Math.abs(D) < 1e-12) {
    return { kind: 'singular' };
  }
  const Dx = det3(r1[3], r1[1], r1[2], r2[3], r2[1], r2[2], r3[3], r3[1], r3[2]);
  const Dy = det3(r1[0], r1[3], r1[2], r2[0], r2[3], r2[2], r3[0], r3[3], r3[2]);
  const Dz = det3(r1[0], r1[1], r1[3], r2[0], r2[1], r2[3], r3[0], r3[1], r3[3]);
  const x = Dx / D;
  const y = Dy / D;
  const z = Dz / D;
  return {
    kind: 'unique',
    x,
    y,
    z,
    xLabel: toExactCasioLabel(x) ?? formatCasioDecimal(x),
    yLabel: toExactCasioLabel(y) ?? formatCasioDecimal(y),
    zLabel: toExactCasioLabel(z) ?? formatCasioDecimal(z),
  };
}

/**
 * Casio fx-580VN X Mode 9-2-2: Quadratic Polynomial Solver ax² + bx + c = 0
 * Produces EXACT simplified symbolic radical roots (p ± q√r)/d + exact Min/Max vertex!
 */
export function solveQuadratic(a: number, b: number, c: number): QuadraticResult {
  if (!Number.isFinite(a) || !Number.isFinite(b) || !Number.isFinite(c)) {
    return { kind: 'invalid' };
  }
  if (Math.abs(a) < 1e-12) {
    if (Math.abs(b) < 1e-12) return { kind: 'invalid' };
    const x = -c / b;
    return {
      kind: 'linear',
      x1: toExactCasioLabel(x) ?? formatCasioDecimal(x),
      x1Decimal: formatCasioDecimal(x),
    };
  }

  const disc = b * b - 4 * a * c;
  const vx = -b / (2 * a);
  const vy = a * vx * vx + b * vx + c;
  const vertexX = toExactCasioLabel(vx) ?? formatCasioDecimal(vx);
  const vertexY = toExactCasioLabel(vy) ?? formatCasioDecimal(vy);
  const extremumType = a > 0 ? 'Min' : 'Max';

  // Check if a, b, c can be scaled to clean integers for exact symbolic radical display
  const ra = rationalApprox(a, 100);
  const rb = rationalApprox(b, 100);
  const rc = rationalApprox(c, 100);
  const canSymbolic = Boolean(ra && rb && rc);
  let A = 0;
  let B = 0;
  let C = 0;
  if (ra && rb && rc) {
    const commonD = lcmInt(lcmInt(ra[1], rb[1]), rc[1]);
    if (commonD <= 1000) {
      A = Math.round((ra[0] * commonD) / ra[1]);
      B = Math.round((rb[0] * commonD) / rb[1]);
      C = Math.round((rc[0] * commonD) / rc[1]);
    }
  }

  if (Math.abs(disc) < 1e-11) {
    return {
      kind: 'one-real',
      discriminant: 0,
      x1: vertexX,
      x1Decimal: formatCasioDecimal(vx),
      vertexX,
      vertexY,
      extremumType,
    };
  }

  if (disc > 0) {
    const sqrtD = Math.sqrt(disc);
    const r1 = (-b + sqrtD) / (2 * a);
    const r2 = (-b - sqrtD) / (2 * a);

    let x1 = toExactCasioLabel(r1);
    let x2 = toExactCasioLabel(r2);

    if ((!x1 || !x2) && canSymbolic && A !== 0) {
      const intDisc = B * B - 4 * A * C;
      if (intDisc > 0 && intDisc <= 1e7) {
        const [out, rad] = simplifySqrtInt(intDisc);
        if (rad > 1) {
          x1 = formatSymbolicQuadraticRoot(-B, out, rad, 2 * A, 1, false);
          x2 = formatSymbolicQuadraticRoot(-B, out, rad, 2 * A, -1, false);
        }
      }
    }

    return {
      kind: 'two-real',
      discriminant: disc,
      x1: x1 ?? formatCasioDecimal(r1),
      x2: x2 ?? formatCasioDecimal(r2),
      x1Decimal: formatCasioDecimal(r1),
      x2Decimal: formatCasioDecimal(r2),
      vertexX,
      vertexY,
      extremumType,
    };
  }

  // Complex conjugate roots
  const realPart = -b / (2 * a);
  const imagPart = Math.sqrt(-disc) / Math.abs(2 * a);

  if (canSymbolic && A !== 0) {
    const intNegDisc = -(B * B - 4 * A * C);
    if (intNegDisc > 0 && intNegDisc <= 1e7) {
      const [out, rad] = simplifySqrtInt(intNegDisc);
      return {
        kind: 'complex',
        discriminant: disc,
        x1: formatSymbolicQuadraticRoot(-B, out, rad, 2 * A, 1, true),
        x2: formatSymbolicQuadraticRoot(-B, out, rad, 2 * A, -1, true),
        vertexX,
        vertexY,
        extremumType,
      };
    }
  }

  const rLabel = toExactCasioLabel(realPart) ?? formatCasioDecimal(realPart);
  const iLabel = toExactCasioLabel(imagPart) ?? formatCasioDecimal(imagPart);
  const imagTerm = iLabel === '1' ? 'i' : `${iLabel}i`;
  return {
    kind: 'complex',
    discriminant: disc,
    x1: Math.abs(realPart) < 1e-12 ? imagTerm : `${rLabel} + ${imagTerm}`,
    x2: Math.abs(realPart) < 1e-12 ? `-${imagTerm}` : `${rLabel} - ${imagTerm}`,
    vertexX,
    vertexY,
    extremumType,
  };
}

/**
 * Casio fx-580VN X Mode 9-2-3: Cubic Polynomial Solver ax³ + bx² + cx + d = 0
 */
export function solveCubic(a: number, b: number, c: number, d: number): CubicResult {
  if (!Number.isFinite(a) || Math.abs(a) < 1e-12) return { kind: 'invalid', roots: [] };

  const B = b / a;
  const C = c / a;
  const D = d / a;
  const p = C - (B * B) / 3;
  const q = (2 * B * B * B) / 27 - (B * C) / 3 + D;
  const shift = -B / 3;
  const disc = (q * q) / 4 + (p * p * p) / 27;

  const fmt = (v: number) => {
    const clean = Math.abs(v) < 1e-9 ? 0 : v;
    return toExactCasioLabel(clean, 500) ?? formatCasioDecimal(clean);
  };

  if (disc > 1e-10) {
    const sqrtDisc = Math.sqrt(disc);
    const u = Math.cbrt(-q / 2 + sqrtDisc);
    const v = Math.cbrt(-q / 2 - sqrtDisc);
    const x1 = u + v + shift;
    const realPart = -(u + v) / 2 + shift;
    const imagPart = (Math.sqrt(3) * Math.abs(u - v)) / 2;
    const rL = fmt(realPart);
    const iL = fmt(imagPart);
    return {
      kind: 'ok',
      roots: [fmt(x1), `${rL} + ${iL}i`, `${rL} - ${iL}i`],
    };
  }

  if (Math.abs(disc) <= 1e-10) {
    const u = Math.cbrt(-q / 2);
    const x1 = 2 * u + shift;
    const x2 = -u + shift;
    return {
      kind: 'ok',
      roots: Math.abs(x1 - x2) < 1e-9 ? [fmt(x1)] : [fmt(x1), fmt(x2)],
    };
  }

  const r = Math.sqrt((-p * p * p) / 27);
  const phi = Math.acos(Math.max(-1, Math.min(1, -q / (2 * r))));
  const m = 2 * Math.cbrt(r);
  const roots = [
    m * Math.cos(phi / 3) + shift,
    m * Math.cos((phi + 2 * Math.PI) / 3) + shift,
    m * Math.cos((phi + 4 * Math.PI) / 3) + shift,
  ]
    .sort((u, v) => v - u)
    .map(fmt);

  return { kind: 'ok', roots };
}

/**
 * Casio fx-580VN X Mode 9-2-4: Quartic Polynomial Solver ax⁴ + bx³ + cx² + dx + e = 0
 * Uses Durand-Kerner complex root finding for reliable real & complex roots.
 */
export function solveQuartic(
  a: number,
  b: number,
  c: number,
  d: number,
  e: number
): QuarticResult {
  if (!Number.isFinite(a) || Math.abs(a) < 1e-12) return { kind: 'invalid', roots: [] };
  const coeffs = [1, b / a, c / a, d / a, e / a];

  const cAdd = (x: ComplexNumber, y: ComplexNumber): ComplexNumber => ({
    re: x.re + y.re,
    im: x.im + y.im,
  });
  const cSub = (x: ComplexNumber, y: ComplexNumber): ComplexNumber => ({
    re: x.re - y.re,
    im: x.im - y.im,
  });
  const cMul = (x: ComplexNumber, y: ComplexNumber): ComplexNumber => ({
    re: x.re * y.re - x.im * y.im,
    im: x.re * y.im + x.im * y.re,
  });
  const cDiv = (x: ComplexNumber, y: ComplexNumber): ComplexNumber => {
    const den = y.re * y.re + y.im * y.im;
    if (den < 1e-18) return { re: 0, im: 0 };
    return {
      re: (x.re * y.re + x.im * y.im) / den,
      im: (x.im * y.re - x.re * y.im) / den,
    };
  };

  const evalPoly = (z: ComplexNumber): ComplexNumber => {
    let acc: ComplexNumber = { re: coeffs[0], im: 0 };
    for (let k = 1; k < coeffs.length; k++) {
      acc = cAdd(cMul(acc, z), { re: coeffs[k], im: 0 });
    }
    return acc;
  };

  // Asymmetric initial roots on complex circle
  const roots: ComplexNumber[] = [
    { re: 1.3, im: 0.2 },
    { re: -0.7, im: 1.1 },
    { re: -1.2, im: -0.6 },
    { re: 0.4, im: -1.4 },
  ];

  for (let iter = 0; iter < 150; iter++) {
    let maxStep = 0;
    for (let i = 0; i < 4; i++) {
      let denom: ComplexNumber = { re: 1, im: 0 };
      for (let j = 0; j < 4; j++) {
        if (i !== j) denom = cMul(denom, cSub(roots[i], roots[j]));
      }
      const delta = cDiv(evalPoly(roots[i]), denom);
      roots[i] = cSub(roots[i], delta);
      maxStep = Math.max(maxStep, Math.hypot(delta.re, delta.im));
    }
    if (maxStep < 1e-11) break;
  }

  const fmtReal = (v: number) => {
    const clean = Math.abs(v) < 1e-7 ? 0 : v;
    return toExactCasioLabel(clean, 500) ?? formatCasioDecimal(clean);
  };

  const realRoots: number[] = [];
  const complexLabels: string[] = [];
  for (const r of roots) {
    if (Math.abs(r.im) < 1e-5) {
      realRoots.push(r.re);
    } else {
      const reL = fmtReal(r.re);
      const imAbs = fmtReal(Math.abs(r.im));
      const sign = r.im >= 0 ? '+' : '−';
      const imTerm = imAbs === '1' ? 'i' : `${imAbs}i`;
      complexLabels.push(Math.abs(r.re) < 1e-7 ? `${r.im < 0 ? '-' : ''}${imTerm}` : `${reL} ${sign} ${imTerm}`);
    }
  }
  realRoots.sort((u, v) => v - u);

  return {
    kind: 'ok',
    roots: [...realRoots.map(fmtReal), ...complexLabels],
  };
}

/**
 * Casio fx-580VN X Mode A: Quadratic Inequality Solver ax² + bx + c (>, <, ≥, ≤) 0
 */
export function solveQuadraticInequality(
  a: number,
  b: number,
  c: number,
  op: InequalityOp
): InequalityResult {
  if (!Number.isFinite(a) || !Number.isFinite(b) || !Number.isFinite(c) || Math.abs(a) < 1e-12) {
    return { kind: 'invalid', solution: 'Enter a ≠ 0' };
  }

  // Normalize so leading coefficient is positive
  let A = a;
  let B = b;
  let C = c;
  let normOp: InequalityOp = op;
  if (A < 0) {
    A = -A;
    B = -B;
    C = -C;
    normOp = op === '>' ? '<' : op === '<' ? '>' : op === '>=' ? '<=' : '>=';
  }

  const disc = B * B - 4 * A * C;
  const strict = normOp === '>' || normOp === '<';
  const gt = normOp === '>' || normOp === '>=';
  const symLt = strict ? '<' : '≤';
  const symGt = strict ? '>' : '≥';

  if (disc < -1e-11) {
    return {
      kind: 'ok',
      solution: gt ? 'All Real Numbers' : 'No Solution',
    };
  }

  if (Math.abs(disc) <= 1e-11) {
    const r = -B / (2 * A);
    const rL = toExactCasioLabel(r) ?? formatCasioDecimal(r);
    if (normOp === '>=') return { kind: 'ok', solution: 'All Real Numbers', rootsLabel: `x₀ = ${rL}` };
    if (normOp === '>') return { kind: 'ok', solution: `x ≠ ${rL}`, rootsLabel: `x₀ = ${rL}` };
    if (normOp === '<=') return { kind: 'ok', solution: `x = ${rL}`, rootsLabel: `x₀ = ${rL}` };
    return { kind: 'ok', solution: 'No Solution', rootsLabel: `x₀ = ${rL}` };
  }

  const qRes = solveQuadratic(A, B, C);
  const sqrtD = Math.sqrt(disc);
  const loVal = (-B - sqrtD) / (2 * A);
  const hiVal = (-B + sqrtD) / (2 * A);
  // solveQuadratic returns x1 = (-B + √D)/(2A) >= x2 = (-B - √D)/(2A) when A > 0
  const loLabel = qRes.x2 ?? (toExactCasioLabel(loVal) ?? formatCasioDecimal(loVal));
  const hiLabel = qRes.x1 ?? (toExactCasioLabel(hiVal) ?? formatCasioDecimal(hiVal));

  if (gt) {
    return {
      kind: 'ok',
      solution: `x ${symLt} ${loLabel},  x ${symGt} ${hiLabel}`,
      rootsLabel: `${loLabel}, ${hiLabel}`,
    };
  }
  return {
    kind: 'ok',
    solution: `${loLabel} ${symLt} x ${symLt} ${hiLabel}`,
    rootsLabel: `${loLabel}, ${hiLabel}`,
  };
}

/**
 * Casio fx-580VN X Mode C: Ratio Solver (A : B = X : D  or  A : B = C : X)
 */
export function solveRatio(
  mode: 'X_IN_C' | 'X_IN_D',
  a: number,
  b: number,
  knownThird: number
): { valid: boolean; value?: number; label?: string } {
  if (!Number.isFinite(a) || !Number.isFinite(b) || !Number.isFinite(knownThird)) {
    return { valid: false };
  }
  if (mode === 'X_IN_C') {
    if (Math.abs(b) < 1e-12) return { valid: false };
    const x = (a * knownThird) / b;
    return { valid: true, value: x, label: toExactCasioLabel(x) ?? formatCasioDecimal(x) };
  }
  if (Math.abs(a) < 1e-12) return { valid: false };
  const x = (b * knownThird) / a;
  return { valid: true, value: x, label: toExactCasioLabel(x) ?? formatCasioDecimal(x) };
}

/**
 * Casio fx-580VN X Mode 6-1: 1-Variable Statistics (Mean, Median, Q1, Q3, σx, sx, Σx, Σx²)
 */
export function computeStats1Var(values: number[]): Stats1VarResult | null {
  const clean = values.filter((v) => Number.isFinite(v));
  const n = clean.length;
  if (n === 0) return null;

  const sorted = [...clean].sort((a, b) => a - b);
  const sumX = sorted.reduce((acc, v) => acc + v, 0);
  const sumX2 = sorted.reduce((acc, v) => acc + v * v, 0);
  const mean = sumX / n;
  const variancePop = sorted.reduce((acc, v) => acc + (v - mean) ** 2, 0) / n;
  const popStd = Math.sqrt(Math.max(0, variancePop));
  const sampleStd =
    n > 1 ? Math.sqrt(Math.max(0, (variancePop * n) / (n - 1))) : 0;

  const medianOf = (arr: number[]): number => {
    const m = arr.length;
    if (m === 0) return 0;
    const mid = Math.floor(m / 2);
    return m % 2 === 1 ? arr[mid] : (arr[mid - 1] + arr[mid]) / 2;
  };

  const median = medianOf(sorted);
  const lowerHalf = sorted.slice(0, Math.floor(n / 2));
  const upperHalf = sorted.slice(Math.ceil(n / 2));
  const q1 = lowerHalf.length > 0 ? medianOf(lowerHalf) : sorted[0];
  const q3 = upperHalf.length > 0 ? medianOf(upperHalf) : sorted[n - 1];

  return {
    n,
    mean,
    sumX,
    sumX2,
    popStd,
    sampleStd,
    min: sorted[0],
    q1,
    median,
    q3,
    max: sorted[n - 1],
  };
}

/**
 * Casio fx-580VN X Mode 6-2: Linear Regression y = a + bx
 */
export function computeLinearRegression(
  pairs: Array<[number, number]>
): LinearRegResult | null {
  const clean = pairs.filter(([x, y]) => Number.isFinite(x) && Number.isFinite(y));
  const n = clean.length;
  if (n < 2) return null;

  let sx = 0;
  let sy = 0;
  let sxx = 0;
  let syy = 0;
  let sxy = 0;
  for (const [x, y] of clean) {
    sx += x;
    sy += y;
    sxx += x * x;
    syy += y * y;
    sxy += x * y;
  }
  const denomX = n * sxx - sx * sx;
  if (Math.abs(denomX) < 1e-12) return null;

  const b = (n * sxy - sx * sy) / denomX;
  const a = (sy - b * sx) / n;
  const denomY = n * syy - sy * sy;
  const r =
    denomY <= 1e-12 ? 1 : (n * sxy - sx * sy) / Math.sqrt(Math.max(1e-18, denomX * denomY));

  return { n, a, b, r, r2: r * r };
}

/**
 * Casio fx-580VN X Mode 2: Complex Arithmetic Evaluator (a + bi)
 * Supports +, -, *, /, ^ (integer powers), parentheses, and i.
 */
export function evaluateComplexExpression(
  expression: string,
  angleMode: CasioAngleMode = 'DEG'
): ComplexEvalResult | null {
  const s = expression
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/−/g, '-')
    .replace(/\s+/g, '');
  if (!s) return null;

  type CTok = { type: 'NUM' | 'I' | 'OP' | 'LP' | 'RP' | 'EOF'; val: string };
  const raw: CTok[] = [];
  let idx = 0;
  while (idx < s.length) {
    const ch = s[idx];
    if ((ch >= '0' && ch <= '9') || ch === '.') {
      let j = idx;
      while (j < s.length && ((s[j] >= '0' && s[j] <= '9') || s[j] === '.')) j++;
      raw.push({ type: 'NUM', val: s.slice(idx, j) });
      idx = j;
    } else if (ch === 'i' || ch === 'I') {
      raw.push({ type: 'I', val: 'i' });
      idx++;
    } else if (ch === '(') {
      raw.push({ type: 'LP', val: '(' });
      idx++;
    } else if (ch === ')') {
      raw.push({ type: 'RP', val: ')' });
      idx++;
    } else if ('+-*/^'.includes(ch)) {
      raw.push({ type: 'OP', val: ch });
      idx++;
    } else {
      return null;
    }
  }

  // Insert implicit multiplication (2i, (1+i)(2-i), i(3+i))
  const toks: CTok[] = [];
  for (const t of raw) {
    const prev = toks[toks.length - 1];
    if (
      prev &&
      (prev.type === 'NUM' || prev.type === 'I' || prev.type === 'RP') &&
      (t.type === 'I' || t.type === 'LP' || t.type === 'NUM')
    ) {
      toks.push({ type: 'OP', val: '*' });
    }
    toks.push(t);
  }
  toks.push({ type: 'EOF', val: '' });

  let pos = 0;
  const peek = () => toks[pos];
  const consume = () => toks[pos++];

  const add = (a: ComplexNumber, b: ComplexNumber): ComplexNumber => ({
    re: a.re + b.re,
    im: a.im + b.im,
  });
  const sub = (a: ComplexNumber, b: ComplexNumber): ComplexNumber => ({
    re: a.re - b.re,
    im: a.im - b.im,
  });
  const mul = (a: ComplexNumber, b: ComplexNumber): ComplexNumber => ({
    re: a.re * b.re - a.im * b.im,
    im: a.re * b.im + a.im * b.re,
  });
  const div = (a: ComplexNumber, b: ComplexNumber): ComplexNumber => {
    const den = b.re * b.re + b.im * b.im;
    if (den < 1e-15) return { re: NaN, im: NaN };
    return { re: (a.re * b.re + a.im * b.im) / den, im: (a.im * b.re - a.re * b.im) / den };
  };
  const pow = (base: ComplexNumber, exp: ComplexNumber): ComplexNumber => {
    if (Math.abs(exp.im) > 1e-9 || Math.abs(exp.re - Math.round(exp.re)) > 1e-9) {
      const r = Math.hypot(base.re, base.im);
      const theta = Math.atan2(base.im, base.re);
      const mag = Math.pow(r, exp.re);
      const ang = theta * exp.re;
      return { re: mag * Math.cos(ang), im: mag * Math.sin(ang) };
    }
    const n = Math.round(exp.re);
    if (n === 0) return { re: 1, im: 0 };
    const neg = n < 0;
    let res: ComplexNumber = { re: 1, im: 0 };
    let b = base;
    let k = Math.abs(n);
    while (k > 0) {
      if (k & 1) res = mul(res, b);
      b = mul(b, b);
      k >>= 1;
    }
    return neg ? div({ re: 1, im: 0 }, res) : res;
  };

  const parseE = (): ComplexNumber => {
    let left = parseT();
    while (peek().type === 'OP' && (peek().val === '+' || peek().val === '-')) {
      const op = consume().val;
      const right = parseT();
      left = op === '+' ? add(left, right) : sub(left, right);
    }
    return left;
  };
  const parseT = (): ComplexNumber => {
    let left = parseU();
    while (peek().type === 'OP' && (peek().val === '*' || peek().val === '/')) {
      const op = consume().val;
      const right = parseU();
      left = op === '*' ? mul(left, right) : div(left, right);
    }
    return left;
  };
  const parseU = (): ComplexNumber => {
    if (peek().type === 'OP' && peek().val === '+') {
      consume();
      return parseU();
    }
    if (peek().type === 'OP' && peek().val === '-') {
      consume();
      const v = parseU();
      return { re: -v.re, im: -v.im };
    }
    return parseP();
  };
  const parseP = (): ComplexNumber => {
    const base = parseAtom();
    if (peek().type === 'OP' && peek().val === '^') {
      consume();
      return pow(base, parseU());
    }
    return base;
  };
  const parseAtom = (): ComplexNumber => {
    const t = peek();
    if (t.type === 'NUM') {
      consume();
      return { re: Number(t.val), im: 0 };
    }
    if (t.type === 'I') {
      consume();
      return { re: 0, im: 1 };
    }
    if (t.type === 'LP') {
      consume();
      const v = parseE();
      if (peek().type === 'RP') consume();
      return v;
    }
    return { re: NaN, im: NaN };
  };

  const res = parseE();
  if (peek().type !== 'EOF' || !Number.isFinite(res.re) || !Number.isFinite(res.im)) {
    return null;
  }
  const re = Math.abs(res.re) < 1e-11 ? 0 : res.re;
  const im = Math.abs(res.im) < 1e-11 ? 0 : res.im;
  const reL = toExactCasioLabel(re) ?? formatCasioDecimal(re);
  const imAbsL = toExactCasioLabel(Math.abs(im)) ?? formatCasioDecimal(Math.abs(im));
  const imTerm = imAbsL === '1' ? 'i' : `${imAbsL}i`;

  let rectLabel: string;
  if (im === 0) rectLabel = reL;
  else if (re === 0) rectLabel = im < 0 ? `-${imTerm}` : imTerm;
  else rectLabel = `${reL} ${im < 0 ? '−' : '+'} ${imTerm}`;

  const mag = Math.hypot(re, im);
  const argRad = Math.atan2(im, re);
  const arg = angleMode === 'DEG' ? (argRad * 180) / Math.PI : argRad;
  const magL = toExactCasioLabel(mag, 200) ?? formatCasioDecimal(mag);
  const argL = formatCasioDecimal(Number(arg.toFixed(4)));

  return {
    re,
    im,
    rectLabel,
    polarLabel: `${magL} ∠ ${argL}${angleMode === 'DEG' ? '°' : ' rad'}`,
    magnitude: mag,
    argument: arg,
  };
}

/**
 * Casio fx-580VN X Mode 3: Base-N Converter (DEC / HEX / BIN / OCT)
 */
export function convertBaseN(
  input: string,
  base: 'DEC' | 'HEX' | 'BIN' | 'OCT'
): BaseNResult {
  const clean = input.trim().toUpperCase();
  if (!clean) return { valid: false, dec: '0', hex: '0', bin: '0', oct: '0' };
  const radix = base === 'DEC' ? 10 : base === 'HEX' ? 16 : base === 'BIN' ? 2 : 8;
  const validRegex =
    base === 'DEC'
      ? /^-?\d+$/
      : base === 'HEX'
        ? /^[0-9A-F]+$/
        : base === 'BIN'
          ? /^[01]+$/
          : /^[0-7]+$/;
  if (!validRegex.test(clean)) {
    return { valid: false, dec: 'ERR', hex: 'ERR', bin: 'ERR', oct: 'ERR' };
  }
  const num = parseInt(clean, radix);
  if (!Number.isSafeInteger(num)) {
    return { valid: false, dec: 'ERR', hex: 'ERR', bin: 'ERR', oct: 'ERR' };
  }
  const u32 = num < 0 ? num >>> 0 : num;
  return {
    valid: true,
    dec: String(num),
    hex: u32.toString(16).toUpperCase(),
    bin: u32.toString(2),
    oct: u32.toString(8),
  };
}

/**
 * Casio fx-580VN X Mode 8: Function Table f(x) & optional g(x)
 */
export function generateFunctionTable(
  exprF: string,
  exprG: string,
  start: number,
  end: number,
  step: number,
  angleMode: CasioAngleMode = 'DEG'
): TableRow[] {
  if (!Number.isFinite(start) || !Number.isFinite(end) || !Number.isFinite(step) || step <= 0) {
    return [];
  }
  const rows: TableRow[] = [];
  const maxRows = 45;
  for (let i = 0; i < maxRows; i++) {
    const x = Number((start + i * step).toPrecision(10));
    if (x > end + 1e-9) break;
    const fRes = exprF.trim()
      ? evaluateCasioExpression(exprF, { angleMode, vars: { X: x } })
      : null;
    const gRes = exprG.trim()
      ? evaluateCasioExpression(exprG, { angleMode, vars: { X: x } })
      : null;
    rows.push({
      x,
      fx: fRes ? fRes.value : null,
      gx: gRes ? gRes.value : null,
    });
  }
  return rows;
}

export interface SolveNumericResult {
  solved: boolean;
  x?: number;
  xLabel?: string;
  residual?: number;
}

/**
 * Casio fx-580VN X SHIFT + CALC (SOLVE): Numerical equation solver (Newton-Secant hybrid).
 * Accepts either "lhs = rhs" or "expr" (interpreted as expr = 0).
 */
export function solveEquationNumeric(
  equation: string,
  initialGuess = 0,
  angleMode: CasioAngleMode = 'DEG',
  vars: Record<string, number> = {}
): SolveNumericResult {
  const trimmed = equation.trim();
  if (!trimmed) return { solved: false };

  const eqParts = trimmed.split('=');
  if (eqParts.length > 2) return { solved: false };
  const targetExpr = eqParts.length === 2 ? `(${eqParts[0]}) - (${eqParts[1]})` : trimmed;

  const evalAt = (xVal: number): number | null => {
    const r = evaluateCasioExpression(targetExpr, {
      angleMode,
      vars: { ...vars, X: xVal },
    });
    return r && Number.isFinite(r.value) ? r.value : null;
  };

  const seeds = [initialGuess, initialGuess + 0.37, 1, -1, 5, -5, 10, -10, 0.1, -0.1];
  for (const seed of seeds) {
    let x = seed;
    for (let iter = 0; iter < 80; iter++) {
      const fx = evalAt(x);
      if (fx === null) break;
      if (Math.abs(fx) < 1e-10) {
        const cleaned = Math.abs(x) < 1e-11 ? 0 : x;
        return {
          solved: true,
          x: cleaned,
          xLabel: toExactCasioLabel(cleaned) ?? formatCasioDecimal(cleaned),
          residual: 0,
        };
      }
      const h = Math.max(1e-6, Math.abs(x) * 1e-6);
      const fp = evalAt(x + h);
      const fm = evalAt(x - h);
      if (fp === null || fm === null) break;
      const deriv = (fp - fm) / (2 * h);
      if (!Number.isFinite(deriv) || Math.abs(deriv) < 1e-12) break;
      const step = fx / deriv;
      const clampedStep = Math.max(-1e4, Math.min(1e4, step));
      x -= clampedStep;
      if (Math.abs(clampedStep) < 1e-11) {
        const finalF = evalAt(x);
        if (finalF !== null && Math.abs(finalF) < 1e-6) {
          const cleaned = Math.abs(x) < 1e-11 ? 0 : x;
          return {
            solved: true,
            x: cleaned,
            xLabel: toExactCasioLabel(cleaned) ?? formatCasioDecimal(cleaned),
            residual: Math.abs(finalF),
          };
        }
        break;
      }
    }
  }

  return { solved: false };
}

/**
 * Casio fx-580VN X SHIFT + ∫ (d/dx): 4th-order central-difference numerical derivative at x = x0.
 */
export function numericalDerivative(
  expr: string,
  atX: number,
  angleMode: CasioAngleMode = 'DEG',
  vars: Record<string, number> = {}
): CasioEvalResult | null {
  if (!expr.trim() || !Number.isFinite(atX)) return null;
  const h = Math.max(1e-5, Math.abs(atX) * 1e-5);
  const fPlus = evaluateCasioExpression(expr, { angleMode, vars: { ...vars, X: atX + h } });
  const fMinus = evaluateCasioExpression(expr, { angleMode, vars: { ...vars, X: atX - h } });
  const fPlus2 = evaluateCasioExpression(expr, { angleMode, vars: { ...vars, X: atX + 2 * h } });
  const fMinus2 = evaluateCasioExpression(expr, { angleMode, vars: { ...vars, X: atX - 2 * h } });
  if (!fPlus || !fMinus || !fPlus2 || !fMinus2) return null;
  const raw = (-fPlus2.value + 8 * fPlus.value - 8 * fMinus.value + fMinus2.value) / (12 * h);
  if (!Number.isFinite(raw)) return null;
  const cleaned = Math.abs(raw) < 1e-10 ? 0 : raw;
  return {
    value: cleaned,
    exactLabel: toExactCasioLabel(cleaned, 1000),
    mixedLabel: toMixedFractionLabel(cleaned, 1000),
    decimalLabel: formatCasioDecimal(cleaned),
  };
}

/**
 * Casio fx-580VN X ∫ (Definite Integral): Composite Simpson's Rule on [a, b].
 */
export function numericalIntegral(
  expr: string,
  a: number,
  b: number,
  angleMode: CasioAngleMode = 'DEG',
  vars: Record<string, number> = {}
): CasioEvalResult | null {
  if (!expr.trim() || !Number.isFinite(a) || !Number.isFinite(b)) return null;
  if (Math.abs(b - a) < 1e-12) {
    return { value: 0, exactLabel: '0', mixedLabel: null, decimalLabel: '0' };
  }
  const n = 200;
  const h = (b - a) / n;
  let sum = 0;
  for (let i = 0; i <= n; i++) {
    const x = a + i * h;
    const res = evaluateCasioExpression(expr, { angleMode, vars: { ...vars, X: x } });
    if (!res || !Number.isFinite(res.value)) return null;
    const weight = i === 0 || i === n ? 1 : i % 2 === 1 ? 4 : 2;
    sum += weight * res.value;
  }
  const raw = (h / 3) * sum;
  if (!Number.isFinite(raw)) return null;
  const cleaned = Math.abs(raw) < 1e-10 ? 0 : raw;
  return {
    value: cleaned,
    exactLabel: toExactCasioLabel(cleaned, 1000),
    mixedLabel: toMixedFractionLabel(cleaned, 1000),
    decimalLabel: formatCasioDecimal(cleaned),
  };
}
