/**
 * Safe recursive-descent math expression evaluator (no eval / no Function).
 * Supports +, -, *, /, ^, parentheses, unary negation, variable x, constants pi & e,
 * and functions: sin, cos, tan, sqrt, abs, ln, log.
 */

type Token =
  | { type: 'num'; value: number }
  | { type: 'id'; value: string }
  | { type: 'op'; value: string }
  | { type: 'lparen' }
  | { type: 'rparen' };

function tokenize(expr: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;
  const s = expr.replace(/\s+/g, '');

  while (i < s.length) {
    const ch = s[i];
    if (/[0-9.]/.test(ch)) {
      let numStr = '';
      while (i < s.length && /[0-9.]/.test(s[i])) {
        numStr += s[i++];
      }
      const value = Number(numStr);
      if (Number.isNaN(value)) throw new Error('Invalid number');
      tokens.push({ type: 'num', value });
      continue;
    }
    if (/[a-zA-Z]/.test(ch)) {
      let id = '';
      while (i < s.length && /[a-zA-Z]/.test(s[i])) {
        id += s[i++];
      }
      tokens.push({ type: 'id', value: id.toLowerCase() });
      continue;
    }
    if ('+-*/^'.includes(ch)) {
      tokens.push({ type: 'op', value: ch });
      i++;
      continue;
    }
    if (ch === '(') {
      tokens.push({ type: 'lparen' });
      i++;
      continue;
    }
    if (ch === ')') {
      tokens.push({ type: 'rparen' });
      i++;
      continue;
    }
    throw new Error(`Unexpected character: ${ch}`);
  }

  // Insert implicit multiplication (e.g. 2x -> 2*x, 2(x+1) -> 2*(x+1), (x)(x) -> (x)*(x))
  const expanded: Token[] = [];
  for (let idx = 0; idx < tokens.length; idx++) {
    const cur = tokens[idx];
    const prev = expanded[expanded.length - 1];
    if (prev) {
      const prevEndsValue =
        prev.type === 'num' ||
        prev.type === 'rparen' ||
        (prev.type === 'id' && (prev.value === 'x' || prev.value === 'pi' || prev.value === 'e'));
      const curStartsValue =
        cur.type === 'id' || cur.type === 'lparen' || cur.type === 'num';
      if (prevEndsValue && curStartsValue) {
        expanded.push({ type: 'op', value: '*' });
      }
    }
    expanded.push(cur);
  }
  return expanded;
}

export function evaluateMathExpression(rawExpr: string, xVal = 0): number | null {
  try {
    const cleaned = rawExpr.replace(/^y\s*=\s*/i, '').trim();
    if (!cleaned) return null;
    const tokens = tokenize(cleaned);
    let pos = 0;

    const peek = () => tokens[pos];
    const consume = () => tokens[pos++];

    function parseExpression(): number {
      let left = parseTerm();
      while (peek()?.type === 'op' && (peek() as { value: string }).value === '+' || (peek()?.type === 'op' && (peek() as { value: string }).value === '-')) {
        const op = (consume() as { type: 'op'; value: string }).value;
        const right = parseTerm();
        left = op === '+' ? left + right : left - right;
      }
      return left;
    }

    function parseTerm(): number {
      let left = parsePower();
      while (peek()?.type === 'op' && ((peek() as { value: string }).value === '*' || (peek() as { value: string }).value === '/')) {
        const op = (consume() as { type: 'op'; value: string }).value;
        const right = parsePower();
        left = op === '*' ? left * right : left / right;
      }
      return left;
    }

    function parsePower(): number {
      const base = parseUnary();
      if (peek()?.type === 'op' && (peek() as { value: string }).value === '^') {
        consume();
        const exp = parsePower();
        return Math.pow(base, exp);
      }
      return base;
    }

    function parseUnary(): number {
      if (peek()?.type === 'op' && (peek() as { value: string }).value === '-') {
        consume();
        return -parseUnary();
      }
      if (peek()?.type === 'op' && (peek() as { value: string }).value === '+') {
        consume();
        return parseUnary();
      }
      return parsePrimary();
    }

    function parsePrimary(): number {
      const tok = peek();
      if (!tok) throw new Error('Unexpected end');
      if (tok.type === 'num') {
        consume();
        return tok.value;
      }
      if (tok.type === 'lparen') {
        consume();
        const val = parseExpression();
        if (peek()?.type !== 'rparen') throw new Error('Missing )');
        consume();
        return val;
      }
      if (tok.type === 'id') {
        consume();
        if (tok.value === 'x') return xVal;
        if (tok.value === 'pi') return Math.PI;
        if (tok.value === 'e') return Math.E;

        // Function call
        if (peek()?.type !== 'lparen') throw new Error(`Expected ( after ${tok.value}`);
        consume();
        const arg = parseExpression();
        if (peek()?.type !== 'rparen') throw new Error('Missing )');
        consume();

        switch (tok.value) {
          case 'sin':
            return Math.sin(arg);
          case 'cos':
            return Math.cos(arg);
          case 'tan':
            return Math.tan(arg);
          case 'sqrt':
            return Math.sqrt(arg);
          case 'abs':
            return Math.abs(arg);
          case 'ln':
            return Math.log(arg);
          case 'log':
            return Math.log10(arg);
          default:
            throw new Error(`Unknown function ${tok.value}`);
        }
      }
      throw new Error('Unexpected token');
    }

    const result = parseExpression();
    if (pos !== tokens.length || !Number.isFinite(result)) return null;
    return result;
  } catch {
    return null;
  }
}
