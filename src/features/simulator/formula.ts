/**
 * The expression language of the game's battle tables: skill values such as
 * `S.P_61*(4.2+(Lv-1)*0.4)`, conditions, and the shared functions of the damage
 * pipeline. It has numbers, `+ - * / % ^`, comparisons, `&& ||`, `?:` and
 * references, which a FormulaContext resolves:
 *
 * - `Lv`: the level of the skill running the formula;
 * - `$FUNC$`: the raw value a shared function wraps (damage before defenses);
 * - `F_<id>`: shared function `<id>` (UniversalFunction);
 * - `<scope>.P_<id>`: property `<id>` (Prop) of a unit, where the scope names the
 *   unit: `S` the acting unit, `T` the target, `C` a buff's caster, and others;
 *   `<scope>.PB_<id>` is its value before buffs;
 * - `<scope>.Buff_<kind>_<id>`: a fact about buff `<id>` on a unit;
 * - `<scope>.IFF_<other>`: how two units relate (as in `P2.IFF_S==1||P2.IFF_S==2`,
 *   "P2 is this unit or an ally");
 * - any other name, passed to the context as is.
 */

export type FormulaRef =
  | { kind: 'level' }
  | { kind: 'raw' }
  | { kind: 'function'; id: number }
  | { kind: 'prop'; scope: string; id: number; base?: true }
  | { kind: 'buff'; scope: string; fact: string; id: number }
  | { kind: 'relation'; scope: string; other: string }
  | { kind: 'name'; name: string };

export interface FormulaContext {
  resolve(ref: FormulaRef): number;
}

export type CompiledFormula = (context: FormulaContext) => number;

export class FormulaError extends Error {
  readonly source: string;

  constructor(message: string, source: string) {
    super(`${message} in formula "${source}"`);
    this.name = 'FormulaError';
    this.source = source;
  }
}

type Token =
  | { type: 'number'; value: number }
  | { type: 'name'; value: string }
  | { type: 'op'; value: string };

const OPERATORS = [
  '&&',
  // Longer operators first, so `&&` is never read as two `&`.
  '&',
  '||',
  '==',
  '!=',
  '>=',
  '<=',
  '>',
  '<',
  '+',
  '-',
  '*',
  '/',
  '%',
  '^',
  '(',
  ')',
  '?',
  ':',
];
const NUMBER = /^(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?/;
const NAME = /^[A-Za-z_$][A-Za-z0-9_.$]*/;

function tokenize(source: string): Token[] {
  const tokens: Token[] = [];
  let rest = source;
  while (rest.length > 0) {
    const space = /^\s+/.exec(rest);
    if (space) {
      rest = rest.slice(space[0].length);
      continue;
    }
    const number = NUMBER.exec(rest);
    if (number) {
      tokens.push({ type: 'number', value: Number(number[0]) });
      rest = rest.slice(number[0].length);
      continue;
    }
    const name = NAME.exec(rest);
    if (name) {
      tokens.push({ type: 'name', value: name[0] });
      rest = rest.slice(name[0].length);
      continue;
    }
    const op = OPERATORS.find((candidate) => rest.startsWith(candidate));
    if (!op) {
      throw new FormulaError(`Unexpected "${rest[0]}"`, source);
    }
    tokens.push({ type: 'op', value: op });
    rest = rest.slice(op.length);
  }
  return tokens;
}

const SCOPED = /^([A-Za-z]+\d*)\.(.+)$/;

export function parseRef(name: string): FormulaRef {
  if (name === 'Lv') return { kind: 'level' };
  if (name === '$FUNC$') return { kind: 'raw' };
  const fn = /^F_(\d+)$/.exec(name);
  if (fn) return { kind: 'function', id: Number(fn[1]) };
  const scoped = SCOPED.exec(name);
  if (scoped) {
    const [, scope, member] = scoped;
    const prop = /^P_(\d+)$/.exec(member);
    if (prop) return { kind: 'prop', scope, id: Number(prop[1]) };
    // `PB_` is the value before buffs: "+30% of base move speed" is `T.PB_65*0.3`.
    const base = /^PB_(\d+)$/.exec(member);
    if (base) return { kind: 'prop', scope, id: Number(base[1]), base: true };
    const buff = /^Buff_([A-Z])_(\d+)$/.exec(member);
    if (buff)
      return { kind: 'buff', scope, fact: buff[1], id: Number(buff[2]) };
    const relation = /^IFF_([A-Za-z]+\d*)$/.exec(member);
    if (relation) return { kind: 'relation', scope, other: relation[1] };
  }
  return { kind: 'name', name };
}

const BINARY: Record<string, [number, (a: number, b: number) => number]> = {
  '||': [1, (a, b) => (a !== 0 || b !== 0 ? 1 : 0)],
  '&&': [2, (a, b) => (a !== 0 && b !== 0 ? 1 : 0)],
  // On conditions, which are 0 or 1, as C#'s `&` on bools: [Arcane Roar]'s
  // passive is gated on `111&136&&3`.
  '&': [2, (a, b) => (a !== 0 && b !== 0 ? 1 : 0)],
  '==': [3, (a, b) => (a === b ? 1 : 0)],
  '!=': [3, (a, b) => (a !== b ? 1 : 0)],
  '>=': [4, (a, b) => (a >= b ? 1 : 0)],
  '<=': [4, (a, b) => (a <= b ? 1 : 0)],
  '>': [4, (a, b) => (a > b ? 1 : 0)],
  '<': [4, (a, b) => (a < b ? 1 : 0)],
  '+': [5, (a, b) => a + b],
  '-': [5, (a, b) => a - b],
  '*': [6, (a, b) => a * b],
  '/': [6, (a, b) => a / b],
  '%': [6, (a, b) => a % b],
  '^': [8, (a, b) => a ** b],
};
const UNARY_PRECEDENCE = 7;

class Parser {
  private index = 0;
  private readonly tokens: Token[];
  private readonly source: string;

  constructor(tokens: Token[], source: string) {
    this.tokens = tokens;
    this.source = source;
  }

  parse(): CompiledFormula {
    const formula = this.expression();
    if (this.index < this.tokens.length) {
      throw this.error('Unexpected token');
    }
    return formula;
  }

  private expression(): CompiledFormula {
    const condition = this.binary(1);
    if (!this.accept('?')) return condition;
    const whenTrue = this.expression();
    this.expect(':');
    const whenFalse = this.expression();
    return (context) =>
      condition(context) !== 0 ? whenTrue(context) : whenFalse(context);
  }

  private binary(minimum: number): CompiledFormula {
    let left = this.unary();
    for (;;) {
      const token = this.tokens[this.index];
      const operator = token?.type === 'op' ? BINARY[token.value] : undefined;
      if (!operator || operator[0] < minimum) return left;
      this.index += 1;
      const [precedence, apply] = operator;
      // `^` is right-associative; the rest are left-associative.
      const right = this.binary(
        token.value === '^' ? precedence : precedence + 1,
      );
      const lhs = left;
      left = (context) => apply(lhs(context), right(context));
    }
  }

  private unary(): CompiledFormula {
    if (this.accept('-')) {
      const operand = this.binary(UNARY_PRECEDENCE);
      return (context) => -operand(context);
    }
    if (this.accept('+')) return this.binary(UNARY_PRECEDENCE);
    return this.primary();
  }

  private primary(): CompiledFormula {
    const token = this.tokens[this.index];
    if (!token) throw this.error('Unexpected end');
    this.index += 1;
    if (token.type === 'number') {
      const value = token.value;
      return () => value;
    }
    if (token.type === 'name') {
      const ref = parseRef(token.value);
      return (context) => context.resolve(ref);
    }
    if (token.value === '(') {
      const inner = this.expression();
      this.closeParen();
      return inner;
    }
    this.index -= 1;
    throw this.error(`Unexpected "${token.value}"`);
  }

  private accept(op: string): boolean {
    const token = this.tokens[this.index];
    if (token?.type === 'op' && token.value === op) {
      this.index += 1;
      return true;
    }
    return false;
  }

  /**
   * A few skill formulas in the game data miss a `)` before a ternary's `:` or at
   * the end, such as `(T.P_79>=4)?(S.P_61*1.4*(1.6+(Lv-1)*0.15):(...)`; the
   * parenthesis is taken as closed there, which is the only reading that parses.
   */
  private closeParen(): void {
    if (this.accept(')')) return;
    const token = this.tokens[this.index];
    if (token === undefined || (token.type === 'op' && token.value === ':')) {
      return;
    }
    throw this.error('Expected ")"');
  }

  private expect(op: string): void {
    if (!this.accept(op)) throw this.error(`Expected "${op}"`);
  }

  private error(message: string): FormulaError {
    return new FormulaError(`${message} at token ${this.index}`, this.source);
  }
}

const cache = new Map<string, CompiledFormula>();

/** Compile a formula once; an empty formula is 0, as the tables use it. */
export function compileFormula(source: string): CompiledFormula {
  const cached = cache.get(source);
  if (cached) return cached;
  const trimmed = source.trim();
  const compiled =
    trimmed === '' ? () => 0 : new Parser(tokenize(trimmed), trimmed).parse();
  cache.set(source, compiled);
  return compiled;
}

export function evaluateFormula(
  source: string,
  context: FormulaContext,
): number {
  return compileFormula(source)(context);
}
