import assert from 'node:assert/strict';
import test from 'node:test';
import {
  compileFormula,
  evaluateFormula,
  FormulaError,
  parseRef,
} from '../../src/features/simulator/formula.ts';

const constant = (values = {}) => ({
  resolve(ref) {
    const key =
      ref.kind === 'prop'
        ? `${ref.scope}.P_${ref.id}`
        : ref.kind === 'buff'
          ? `${ref.scope}.Buff_${ref.fact}_${ref.id}`
          : ref.kind === 'function'
            ? `F_${ref.id}`
            : ref.kind === 'name'
              ? ref.name
              : ref.kind;
    if (!(key in values)) throw new Error(`unexpected ${key}`);
    return values[key];
  },
});

test('skill formulas evaluate with level and properties', () => {
  const context = constant({ level: 9, 'S.P_61': 1000 });
  assert.equal(evaluateFormula('S.P_61*(4.2+(Lv-1)*0.4)', context), 7400);
});

test('operators follow precedence and associativity', () => {
  const context = constant();
  assert.equal(evaluateFormula('2+3*4', context), 14);
  assert.equal(evaluateFormula('(2+3)*4', context), 20);
  assert.equal(evaluateFormula('2^3^2', context), 512);
  assert.equal(evaluateFormula('-2^2', context), -4);
  assert.equal(evaluateFormula('10-4-3', context), 3);
  assert.equal(evaluateFormula('7%4', context), 3);
  assert.equal(evaluateFormula('1+2>=3&&4!=5', context), 1);
  assert.equal(evaluateFormula('0||0', context), 0);
  assert.equal(evaluateFormula('1&1&&1', context), 1);
  assert.equal(evaluateFormula('1&0&&1', context), 0);
  assert.equal(evaluateFormula('3<=-1', context), 0);
});

test('ternaries nest to the right', () => {
  const context = constant({ 'T.P_62': 300, 'T.P_28': 2 });
  assert.equal(
    evaluateFormula(
      '(T.P_62)>=(T.P_28*125)?(T.P_62>500?1:2):(T.P_62)',
      context,
    ),
    2,
  );
  assert.equal(evaluateFormula('0?1:0?2:3', context), 3);
});

test('references name functions, buffs, event params and the raw value', () => {
  assert.deepEqual(parseRef('F_900011'), { kind: 'function', id: 900011 });
  assert.deepEqual(parseRef('P3.Buff_T_25'), {
    kind: 'buff',
    scope: 'P3',
    fact: 'T',
    id: 25,
  });
  assert.deepEqual(parseRef('C.P_722'), { kind: 'prop', scope: 'C', id: 722 });
  assert.deepEqual(parseRef('$FUNC$'), { kind: 'raw' });
  assert.deepEqual(parseRef('D2'), { kind: 'name', name: 'D2' });
  assert.deepEqual(parseRef('P1.IFF_P3'), {
    kind: 'relation',
    scope: 'P1',
    other: 'P3',
  });
  const context = constant({ raw: 50, 'C.P_722': 20, 'C.P_723': 5 });
  assert.equal(
    evaluateFormula('($FUNC$)*(C.P_722/100+1)+C.P_723', context),
    65,
  );
});

test('a missing closing parenthesis before ":" or at the end is implied', () => {
  const context = constant({ 'T.P_79': 5, 'S.P_61': 100, level: 1 });
  assert.equal(
    evaluateFormula(
      '(T.P_79>=4)?(S.P_61*1.4*(1.6+(Lv-1)*0.15):(S.P_61*(1.6+(Lv-1)*0.15)',
      context,
    ),
    224,
  );
  assert.equal(evaluateFormula('(-(36+(Lv-1)*2)*0.25', context), -9);
});

test('malformed formulas raise FormulaError', () => {
  assert.throws(
    () => compileFormula('(-(60+(Lv-1)*2))*0.25)*(1+S.P_998)'),
    FormulaError,
  );
  assert.throws(() => compileFormula('4_10#5_10'), FormulaError);
  assert.throws(() => compileFormula('1+'), FormulaError);
});

test('an empty formula is zero', () => {
  assert.equal(evaluateFormula('', constant()), 0);
  assert.equal(evaluateFormula('  ', constant()), 0);
});
