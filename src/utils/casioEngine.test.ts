import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeLinearRegression,
  computeStats1Var,
  convertBaseN,
  evaluateCasioExpression,
  evaluateComplexExpression,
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
} from './casioEngine';

test('evaluates basic arithmetic, powers, roots, and implicit multiplication', () => {
  const r1 = evaluateCasioExpression('2(3 + 4)^2 - √(49)', { angleMode: 'DEG' });
  assert.ok(r1);
  assert.equal(r1.value, 91);

  const r2 = evaluateCasioExpression('∛(27) + 5!', { angleMode: 'DEG' });
  assert.ok(r2);
  assert.equal(r2.value, 123);

  const r3 = evaluateCasioExpression('nthroot(4, 16)', { angleMode: 'DEG' });
  assert.ok(r3);
  assert.equal(r3.value, 2);
});

test('handles scientific notation 1.5e-3 distinctly from Euler constant 2e', () => {
  const sci = evaluateCasioExpression('1.5e-3 * 2000', { angleMode: 'DEG' });
  assert.ok(sci);
  assert.ok(Math.abs(sci.value - 3) < 1e-10);

  const euler = evaluateCasioExpression('2e', { angleMode: 'DEG' });
  assert.ok(euler);
  assert.ok(Math.abs(euler.value - 2 * Math.E) < 1e-10);
});

test('supports inline sum, prod, ddx, and integral inside expressions', () => {
  const s = evaluateCasioExpression('sum(x^2, 1, 4)', { angleMode: 'DEG' });
  assert.equal(s?.value, 30);

  const p = evaluateCasioExpression('prod(x, 1, 5)', { angleMode: 'DEG' });
  assert.equal(p?.value, 120);

  const d = evaluateCasioExpression('ddx(x^3, 2)', { angleMode: 'DEG' });
  assert.ok(d);
  assert.equal(d.exactLabel, '12');

  const integ = evaluateCasioExpression('integral(3x^2, 0, 2)', { angleMode: 'DEG' });
  assert.ok(integ);
  assert.equal(integ.exactLabel, '8');
});

test('respects DEG vs RAD trig modes and exact radical/fraction S<=>D labels', () => {
  const sin30 = evaluateCasioExpression('sin(30)', { angleMode: 'DEG' });
  assert.ok(sin30);
  assert.ok(Math.abs(sin30.value - 0.5) < 1e-10);
  assert.equal(sin30.exactLabel, '1/2');

  const cos30 = evaluateCasioExpression('cos(30)', { angleMode: 'DEG' });
  assert.ok(cos30);
  assert.equal(cos30.exactLabel, '√3/2');

  const sinPiOver6 = evaluateCasioExpression('sin(π/6)', { angleMode: 'RAD' });
  assert.ok(sinPiOver6);
  assert.equal(sinPiOver6.exactLabel, '1/2');
});

test('supports combinatorics (nCr, nPr), GCD/LCM, logs, and Ans/PreAns memory', () => {
  const comb = evaluateCasioExpression('10C3', { angleMode: 'DEG' });
  assert.equal(comb?.value, 120);

  const perm = evaluateCasioExpression('5P2', { angleMode: 'DEG' });
  assert.equal(perm?.value, 20);

  const g = evaluateCasioExpression('GCD(36, 48)', { angleMode: 'DEG' });
  assert.equal(g?.value, 12);

  const l = evaluateCasioExpression('LCM(12, 18)', { angleMode: 'DEG' });
  assert.equal(l?.value, 36);

  const logBase = evaluateCasioExpression('logbase(2, 32)', { angleMode: 'DEG' });
  assert.equal(logBase?.value, 5);

  const withAns = evaluateCasioExpression('Ans * 2 + PreAns', { angleMode: 'DEG', ans: 14, preAns: 5 });
  assert.equal(withAns?.value, 33);
});

test('converts decimals to exact fractions, mixed fractions, radicals, DMS, and FACT prime factors', () => {
  assert.equal(toExactCasioLabel(0.75), '3/4');
  assert.equal(toExactCasioLabel(1 / 3), '1/3');
  assert.equal(toExactCasioLabel(Math.sqrt(2)), '√2');
  assert.equal(toExactCasioLabel(Math.PI / 4), 'π/4');
  assert.equal(toMixedFractionLabel(7 / 4), '1 3/4');
  assert.equal(toMixedFractionLabel(-9 / 4), '-2 1/4');
  assert.equal(toDmsLabel(2.5), '2°30′0″');

  assert.equal(primeFactorize(360), '2³×3²×5');
  assert.equal(primeFactorize(97), '97');
  assert.equal(primeFactorize(-12), '-2²×3');
  assert.equal(primeFactorize(3.5), null);
});

test('solves equations numerically (SHIFT+CALC SOLVE) and computes d/dx & definite integrals', () => {
  const s1 = solveEquationNumeric('2x + 3 = 11', 0, 'DEG');
  assert.equal(s1.solved, true);
  assert.equal(s1.xLabel, '4');

  const s2 = solveEquationNumeric('x^2 - 5x + 6 = 0', 4, 'DEG');
  assert.equal(s2.solved, true);
  assert.equal(s2.xLabel, '3');

  const d1 = numericalDerivative('x^3', 2, 'DEG');
  assert.ok(d1);
  assert.equal(d1.exactLabel, '12');

  const i1 = numericalIntegral('x^2', 0, 3, 'DEG');
  assert.ok(i1);
  assert.equal(i1.exactLabel, '9');
});

test('solves 2x2 and 3x3 simultaneous linear systems accurately', () => {
  const res = solveLinear2x2(2, 3, 13, 1, -1, -1);
  assert.equal(res.kind, 'unique');
  assert.equal(res.xLabel, '2');
  assert.equal(res.yLabel, '3');

  const parallel = solveLinear2x2(2, 4, 5, 1, 2, 1);
  assert.equal(parallel.kind, 'none');

  // x + y + z = 6, 2x - y + z = 3, x + 2y - z = 2 => x = 1, y = 2, z = 3
  const sys3 = solveLinear3x3([
    [1, 1, 1, 6],
    [2, -1, 1, 3],
    [1, 2, -1, 2],
  ]);
  assert.equal(sys3.kind, 'unique');
  assert.equal(sys3.xLabel, '1');
  assert.equal(sys3.yLabel, '2');
  assert.equal(sys3.zLabel, '3');
});

test('solves quadratic equations with exact symbolic radicals and ClassWiz Min/Max vertex', () => {
  const q = solveQuadratic(1, -5, 6);
  assert.equal(q.kind, 'two-real');
  assert.equal(q.x1, '3');
  assert.equal(q.x2, '2');
  assert.equal(q.vertexX, '5/2');
  assert.equal(q.vertexY, '-1/4');
  assert.equal(q.extremumType, 'Min');

  // Exact simplified radical: x^2 - 3x + 1 = 0 => (3 ± √5)/2
  const qRad = solveQuadratic(1, -3, 1);
  assert.equal(qRad.kind, 'two-real');
  assert.equal(qRad.x1, '(3 + √5)/2');
  assert.equal(qRad.x2, '(3 − √5)/2');

  // Complex roots: x^2 + 4 = 0 => 2i, -2i
  const qc = solveQuadratic(1, 0, 4);
  assert.equal(qc.kind, 'complex');
  assert.equal(qc.x1, '2i');
  assert.equal(qc.x2, '-2i');
});

test('solves cubic, quartic, quadratic inequalities, and ratio problems', () => {
  const cubic = solveCubic(1, -6, 11, -6);
  assert.equal(cubic.kind, 'ok');
  assert.deepEqual(cubic.roots, ['3', '2', '1']);

  // (x - 2)(x - 1)(x + 1)(x + 2) = x^4 - 5x^2 + 4 = 0
  const quartic = solveQuartic(1, 0, -5, 0, 4);
  assert.equal(quartic.kind, 'ok');
  assert.deepEqual(quartic.roots, ['2', '1', '-1', '-2']);

  const ineq = solveQuadraticInequality(1, -5, 6, '<');
  assert.equal(ineq.kind, 'ok');
  assert.equal(ineq.solution, '2 < x < 3');

  const ratio = solveRatio('X_IN_C', 3, 4, 20);
  assert.equal(ratio.valid, true);
  assert.equal(ratio.label, '15');
});

test('computes 1-var statistics, linear regression, complex arithmetic, and Base-N conversions', () => {
  const st = computeStats1Var([2, 4, 6, 8, 10]);
  assert.ok(st);
  assert.equal(st.mean, 6);
  assert.equal(st.median, 6);
  assert.equal(st.q1, 3);
  assert.equal(st.q3, 9);

  const reg = computeLinearRegression([
    [1, 3],
    [2, 5],
    [3, 7],
  ]);
  assert.ok(reg);
  assert.ok(Math.abs(reg.a - 1) < 1e-10);
  assert.ok(Math.abs(reg.b - 2) < 1e-10);
  assert.ok(Math.abs(reg.r - 1) < 1e-10);

  const cmp = evaluateComplexExpression('(3 + 2i)(1 - i)', 'DEG');
  assert.ok(cmp);
  assert.equal(cmp.rectLabel, '5 − i');

  const base = convertBaseN('255', 'DEC');
  assert.equal(base.valid, true);
  assert.equal(base.hex, 'FF');
  assert.equal(base.bin, '11111111');
  assert.equal(base.oct, '377');
});

test('generates Casio Table rows for f(x) and g(x)', () => {
  const rows = generateFunctionTable('x^2 - 1', '2x + 1', 0, 3, 1, 'DEG');
  assert.equal(rows.length, 4);
  assert.deepEqual(rows[0], { x: 0, fx: -1, gx: 1 });
  assert.deepEqual(rows[3], { x: 3, fx: 8, gx: 7 });
});
