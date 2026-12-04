/**
 * GXV expression evaluation (§8.3), mirroring Go's expression package
 * operator-for-operator and quirk-for-quirk:
 *
 * - Namespaces: data, ui, user, permissions, state, env.
 * - Operators: ! > >= < <= == != && ||, parens. Comparisons are
 *   non-associative; && / || chains associate left.
 * - Falsy: false, null, 0, "". Everything else is truthy.
 * - Missing references read as null — never throws.
 * - !, &&, || always yield booleans; && / || short-circuit.
 *
 * Offsets are UTF-16 code-unit indices (JS strings), not Go rune
 * offsets: they feed error columns only, never semantics.
 */

export type ExprValue = string | number | boolean | null;

export type Lookup = (path: string[]) => unknown;

type TokenKind =
  | 'ident'
  | 'dot'
  | 'string'
  | 'number'
  | 'true'
  | 'false'
  | 'null'
  | 'eq'
  | 'neq'
  | 'gt'
  | 'gte'
  | 'lt'
  | 'lte'
  | 'and'
  | 'or'
  | 'not'
  | 'lparen'
  | 'rparen';

interface Token {
  kind: TokenKind;
  text: string;
  offset: number;
}

export class ExpressionError extends Error {
  readonly column: number;
  constructor(message: string, offset: number) {
    super(message);
    this.name = 'ExpressionError';
    this.column = offset + 1;
  }
}

function isDigit(c: string): boolean {
  return c >= '0' && c <= '9';
}

function isIdentStart(c: string): boolean {
  return c === '_' || (c >= 'a' && c <= 'z') || (c >= 'A' && c <= 'Z');
}

function isIdentChar(c: string): boolean {
  return isIdentStart(c) || isDigit(c);
}

function lex(src: string): Token[] {
  const toks: Token[] = [];
  let i = 0;
  const fail = (offset: number, msg: string): never => {
    throw new ExpressionError(msg, offset);
  };
  while (i < src.length) {
    const c = src[i]!;
    if (c === ' ' || c === '\t' || c === '\n' || c === '\r') {
      i++;
      continue;
    }
    const two = src.slice(i, i + 2);
    if (two === '==' || two === '!=' || two === '>=' || two === '<=' || two === '&&' || two === '||') {
      const kind =
        two === '==' ? 'eq' : two === '!=' ? 'neq' : two === '>=' ? 'gte' : two === '<=' ? 'lte' : two === '&&' ? 'and' : 'or';
      toks.push({ kind, text: two, offset: i });
      i += 2;
      continue;
    }
    switch (c) {
      case '(':
        toks.push({ kind: 'lparen', text: c, offset: i++ });
        continue;
      case ')':
        toks.push({ kind: 'rparen', text: c, offset: i++ });
        continue;
      case '.':
        toks.push({ kind: 'dot', text: c, offset: i++ });
        continue;
      case '>':
        toks.push({ kind: 'gt', text: c, offset: i++ });
        continue;
      case '<':
        toks.push({ kind: 'lt', text: c, offset: i++ });
        continue;
      case '!':
        toks.push({ kind: 'not', text: c, offset: i++ });
        continue;
      case '"':
      case "'": {
        const quote = c;
        const start = i++;
        let out = '';
        for (;;) {
          if (i >= src.length) throw new ExpressionError('unterminated string literal', start);
          const d = src[i]!;
          if (d === '\n') throw new ExpressionError('unterminated string literal', start);
          if (d === quote) {
            i++;
            break;
          }
          if (d === '\\') {
            i++;
            if (i >= src.length) throw new ExpressionError('unterminated string literal', start);
            const e = src[i]!;
            if (e === '\\' || e === '"' || e === "'") out += e;
            else if (e === 'n') out += '\n';
            else if (e === 't') out += '\t';
            else if (e === 'r') out += '\r';
            else throw new ExpressionError(`unknown escape '\\${e}'`, i);
            i++;
            continue;
          }
          out += d;
          i++;
        }
        toks.push({ kind: 'string', text: out, offset: start });
        continue;
      }
      default:
        break;
    }
    if (c === '-' && i + 1 < src.length && isDigit(src[i + 1]!)) {
      const start = i++;
      while (i < src.length && isDigit(src[i]!)) i++;
      if (src[i] === '.' && i + 1 < src.length && isDigit(src[i + 1]!)) {
        i++;
        while (i < src.length && isDigit(src[i]!)) i++;
      }
      toks.push({ kind: 'number', text: src.slice(start, i), offset: start });
      continue;
    }
    if (c === '-' || c === '=' || c === '&' || c === '|') {
      const hint =
        c === '='
          ? 'assignments are not supported'
          : c === '-'
            ? 'arithmetic is not supported'
            : `did you mean '${c}${c}'?`;
      fail(i, `unexpected '${c}': ${hint}`);
    }
    if (isDigit(c)) {
      const start = i;
      while (i < src.length && isDigit(src[i]!)) i++;
      if (src[i] === '.' && i + 1 < src.length && isDigit(src[i + 1]!)) {
        i++;
        while (i < src.length && isDigit(src[i]!)) i++;
      }
      toks.push({ kind: 'number', text: src.slice(start, i), offset: start });
      continue;
    }
    if (isIdentStart(c)) {
      const start = i;
      while (i < src.length && isIdentChar(src[i]!)) i++;
      const word = src.slice(start, i);
      const kind: TokenKind = word === 'true' ? 'true' : word === 'false' ? 'false' : word === 'null' ? 'null' : 'ident';
      toks.push({ kind, text: word, offset: start });
      continue;
    }
    fail(i, `unexpected character ${JSON.stringify(c)}`);
  }
  return toks;
}

const NAMESPACES = new Set(['data', 'ui', 'user', 'permissions', 'state', 'env']);

type Expr =
  | { kind: 'or' | 'and'; left: Expr; right: Expr }
  | { kind: 'eq' | 'neq' | 'gt' | 'gte' | 'lt' | 'lte'; left: Expr; right: Expr }
  | { kind: 'not'; operand: Expr }
  | { kind: 'literal'; value: ExprValue }
  | { kind: 'ref'; path: string[] };

class Parser {
  private pos = 0;
  constructor(private readonly toks: Token[]) {}

  private peek(): Token | undefined {
    return this.toks[this.pos];
  }

  private next(): Token {
    const t = this.toks[this.pos];
    this.pos++;
    return t!;
  }

  parse(): Expr {
    const e = this.parseOr();
    const t = this.peek();
    if (!t) return e;
    if (t.kind === 'eq' || t.kind === 'neq' || t.kind === 'gt' || t.kind === 'gte' || t.kind === 'lt' || t.kind === 'lte') {
      throw new ExpressionError('at most one comparison per chain; combine with && and parentheses', t.offset);
    }
    throw new ExpressionError(`unexpected ${describe(t)}`, t.offset);
  }

  private parseOr(): Expr {
    let left = this.parseAnd();
    for (;;) {
      const t = this.peek();
      if (!t || t.kind !== 'or') return left;
      this.pos++;
      left = { kind: 'or', left, right: this.parseAnd() };
    }
  }

  private parseAnd(): Expr {
    let left = this.parseEquality();
    for (;;) {
      const t = this.peek();
      if (!t || t.kind !== 'and') return left;
      this.pos++;
      left = { kind: 'and', left, right: this.parseEquality() };
    }
  }

  private parseComparison(next: () => Expr, kinds: Partial<Record<TokenKind, Expr['kind']>>): Expr {
    const left = next();
    const t = this.peek();
    if (!t) return left;
    const kind = kinds[t.kind];
    if (!kind) return left;
    this.pos++;
    return { kind, left, right: next() } as Expr;
  }

  private parseEquality(): Expr {
    return this.parseComparison(() => this.parseRelational(), { eq: 'eq', neq: 'neq' });
  }

  private parseRelational(): Expr {
    return this.parseComparison(() => this.parseUnary(), { gt: 'gt', gte: 'gte', lt: 'lt', lte: 'lte' });
  }

  private parseUnary(): Expr {
    const t = this.peek();
    if (t && t.kind === 'not') {
      this.pos++;
      return { kind: 'not', operand: this.parseUnary() };
    }
    return this.parsePrimary();
  }

  private parsePrimary(): Expr {
    const t = this.peek();
    if (!t) throw new ExpressionError('unexpected end of expression', this.endOffset());
    switch (t.kind) {
      case 'lparen': {
        this.pos++;
        const e = this.parseOr();
        const c = this.peek();
        if (!c || c.kind !== 'rparen') throw new ExpressionError('missing closing parenthesis', c ? c.offset : this.endOffset());
        this.pos++;
        return e;
      }
      case 'true':
        this.pos++;
        return { kind: 'literal', value: true };
      case 'false':
        this.pos++;
        return { kind: 'literal', value: false };
      case 'null':
        this.pos++;
        return { kind: 'literal', value: null };
      case 'string':
        this.pos++;
        return { kind: 'literal', value: t.text };
      case 'number': {
        this.pos++;
        const n = Number(t.text);
        if (!Number.isFinite(n)) throw new ExpressionError(`number ${JSON.stringify(t.text)} out of range`, t.offset);
        return { kind: 'literal', value: n };
      }
      case 'ident':
        return this.parseReference();
      default:
        throw new ExpressionError(`unexpected ${describe(t)}`, t.offset);
    }
  }

  private parseReference(): Expr {
    const head = this.next();
    const after = this.peek();
    if (after && after.kind === 'lparen') throw new ExpressionError('function calls are not supported', head.offset);
    if (!NAMESPACES.has(head.text)) throw new ExpressionError(`unknown namespace ${JSON.stringify(head.text)}`, head.offset);
    const dot = this.peek();
    if (!dot || dot.kind !== 'dot') throw new ExpressionError(`expected reference like ${JSON.stringify(head.text + '.field')}, got bare ${JSON.stringify(head.text)}`, head.offset);
    this.pos++;
    const path = [head.text];
    for (;;) {
      const seg = this.peek();
      if (!seg || seg.kind !== 'ident') throw new ExpressionError('expected field name after "."', seg ? seg.offset : this.endOffset());
      path.push(seg.text);
      this.pos++;
      const d = this.peek();
      if (!d || d.kind !== 'dot') break;
      this.pos++;
    }
    return { kind: 'ref', path };
  }

  private endOffset(): number {
    const last = this.toks[this.toks.length - 1];
    return last ? last.offset + last.text.length : 0;
  }
}

function describe(t: Token): string {
  switch (t.kind) {
    case 'ident':
      return JSON.stringify(t.text);
    case 'string':
      return `string ${JSON.stringify(t.text)}`;
    case 'number':
      return `number ${JSON.stringify(t.text)}`;
    default:
      return t.kind;
  }
}

function isTruthy(v: ExprValue): boolean {
  return v !== false && v !== null && v !== 0 && v !== '';
}

function lookupRef(path: string[], lookup: Lookup): ExprValue {
  const v = lookup(path);
  if (v === undefined) return null;
  if (typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean' || v === null) return v;
  return null;
}

function evalExpr(e: Expr, lookup: Lookup): ExprValue {
  switch (e.kind) {
    case 'literal':
      return e.value;
    case 'ref':
      return lookupRef(e.path, lookup);
    case 'not':
      return !isTruthy(evalExpr(e.operand, lookup));
    case 'or': {
      // Short-circuit, mirroring Go exactly (adapters must agree).
      if (isTruthy(evalExpr(e.left, lookup))) return true;
      return isTruthy(evalExpr(e.right, lookup));
    }
    case 'and': {
      if (!isTruthy(evalExpr(e.left, lookup))) return false;
      return isTruthy(evalExpr(e.right, lookup));
    }
    case 'eq':
      return strictEqual(evalExpr(e.left, lookup), evalExpr(e.right, lookup));
    case 'neq':
      return !strictEqual(evalExpr(e.left, lookup), evalExpr(e.right, lookup));
    case 'gt':
      return compare(evalExpr(e.left, lookup), evalExpr(e.right, lookup), (a, b) => a > b);
    case 'gte':
      return compare(evalExpr(e.left, lookup), evalExpr(e.right, lookup), (a, b) => a >= b);
    case 'lt':
      return compare(evalExpr(e.left, lookup), evalExpr(e.right, lookup), (a, b) => a < b);
    case 'lte':
      return compare(evalExpr(e.left, lookup), evalExpr(e.right, lookup), (a, b) => a <= b);
  }
}

function strictEqual(a: ExprValue, b: ExprValue): boolean {
  if (typeof a !== typeof b) return false;
  return a === b;
}

function compare(a: ExprValue, b: ExprValue, op: (x: number | string, y: number | string) => boolean): boolean {
  if (typeof a === 'number' && typeof b === 'number') return op(a, b);
  if (typeof a === 'string' && typeof b === 'string') return op(a, b);
  return false;
}

/**
 * Evaluate an expression source against frontend-owned and
 * application-provided state. Total: missing references read as null,
 * mismatched comparisons are false, and nothing throws for
 * well-formed-but-absent data. Malformed sources throw
 * {@link ExpressionError} with a 1-based `column`.
 */
export function evaluate(source: string, lookup: Lookup): ExprValue {
  const parser = new Parser(lex(source));
  return evalExpr(parser.parse(), lookup);
}

/** Build a Lookup from nested plain objects (mirrors Go's test helper;
 * handy for wiring application data and UI state). */
export function fromObject(obj: unknown): Lookup {
  return (path: string[]): unknown => {
    let cur: unknown = obj;
    for (const p of path) {
      if (typeof cur !== 'object' || cur === null) return undefined;
      cur = (cur as Record<string, unknown>)[p];
      if (cur === undefined) return undefined;
    }
    return cur;
  };
}
