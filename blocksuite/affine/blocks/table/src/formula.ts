// note: rumus tabel (M6). Murni, tanpa DOM atau BlockSuite, supaya bisa diuji.
// Rumus disimpan sebagai teks sel biasa ("=SUM(A1:A3)") dan dihitung saat tampil,
// jadi klien stok hanya melihat teks rumusnya.

export type CellReader = (column: number, row: number) => string | undefined;

export class FormulaError extends Error {
  constructor(readonly code: string) {
    super(code);
  }
}

export const isFormula = (text: string | undefined): text is string =>
  typeof text === 'string' && text.trimStart().startsWith('=');

type Token = { t: 'num' | 'id' | 'op'; v: string };

function tokenize(source: string): Token[] {
  const tokens: Token[] = [];
  const re = /\s*(?:(\d+(?:\.\d+)?|\.\d+)|([A-Za-z]+\d*)|([-+*/(),:]))/y;
  let pos = 0;
  while (pos < source.length) {
    if (/^\s*$/.test(source.slice(pos))) break;
    re.lastIndex = pos;
    const m = re.exec(source);
    if (!m) throw new FormulaError('#ERR');
    if (m[1] !== undefined) tokens.push({ t: 'num', v: m[1] });
    else if (m[2] !== undefined) tokens.push({ t: 'id', v: m[2].toUpperCase() });
    else tokens.push({ t: 'op', v: m[3] ?? '' });
    pos = re.lastIndex;
  }
  return tokens;
}

/** "A" → 0, "B" → 1, "AA" → 26. */
export function columnIndex(letters: string): number {
  let n = 0;
  for (const ch of letters) n = n * 26 + (ch.charCodeAt(0) - 64);
  return n - 1;
}

export const columnName = (index: number): string => {
  let n = index + 1;
  let out = '';
  while (n > 0) {
    out = String.fromCharCode(65 + ((n - 1) % 26)) + out;
    n = Math.floor((n - 1) / 26);
  }
  return out;
};

type Ref = { column: number; row: number };

function parseRef(id: string): Ref | null {
  const m = /^([A-Z]+)(\d+)$/.exec(id);
  if (!m || Number(m[2]) < 1) return null;
  return { column: columnIndex(m[1] ?? ''), row: Number(m[2]) - 1 };
}

const FUNCTIONS = new Set(['SUM', 'AVG', 'AVERAGE', 'MIN', 'MAX', 'COUNT']);

/** Hitung satu sel; angka, atau lempar FormulaError (#ERR, #CYCLE, #REF, #DIV/0, #VALUE). */
function evaluate(
  source: string,
  read: CellReader,
  stack: readonly string[]
): number {
  const tokens = tokenize(source);
  let i = 0;
  const peek = () => tokens[i];
  const take = (): Token | undefined => tokens[i++];
  const isOp = (v: string) => peek()?.t === 'op' && peek()?.v === v;

  const cellValue = (ref: Ref, strict: boolean): number | undefined => {
    const key = `${ref.column},${ref.row}`;
    const text = read(ref.column, ref.row);
    if (text === undefined) throw new FormulaError('#REF');
    if (stack.includes(key)) throw new FormulaError('#CYCLE');
    const trimmed = text.trim();
    if (trimmed.startsWith('=')) {
      return evaluate(trimmed.slice(1), read, [...stack, key]);
    }
    if (trimmed === '') {
      if (strict) return 0;
      return undefined;
    }
    const n = Number(trimmed.replace(/,/g, ''));
    if (Number.isNaN(n)) {
      if (strict) throw new FormulaError('#VALUE');
      return undefined;
    }
    return n;
  };

  const range = (a: Ref, b: Ref): number[] => {
    const out: number[] = [];
    for (let r = Math.min(a.row, b.row); r <= Math.max(a.row, b.row); r++) {
      for (
        let c = Math.min(a.column, b.column);
        c <= Math.max(a.column, b.column);
        c++
      ) {
        const v = cellValue({ column: c, row: r }, false);
        if (v !== undefined) out.push(v);
      }
    }
    return out;
  };

  const argument = (): number[] => {
    const t = peek();
    if (t?.t === 'id' && !FUNCTIONS.has(t.v)) {
      const a = parseRef(t.v);
      const next = tokens[i + 1];
      if (a && next?.t === 'op' && next.v === ':') {
        take();
        take();
        const idTok = take();
        const b = idTok?.t === 'id' ? parseRef(idTok.v) : null;
        if (!b) throw new FormulaError('#REF');
        return range(a, b);
      }
    }
    return [expr()];
  };

  const call = (name: string): number => {
    take(); // (
    const values: number[] = [];
    if (!isOp(')')) {
      do {
        values.push(...argument());
      } while (isOp(',') && take());
    }
    if (!isOp(')')) throw new FormulaError('#ERR');
    take();
    switch (name) {
      case 'SUM':
        return values.reduce((a, b) => a + b, 0);
      case 'COUNT':
        return values.length;
      case 'MIN':
        return values.length ? Math.min(...values) : 0;
      case 'MAX':
        return values.length ? Math.max(...values) : 0;
      default:
        if (!values.length) throw new FormulaError('#DIV/0');
        return values.reduce((a, b) => a + b, 0) / values.length;
    }
  };

  const primary = (): number => {
    const t = take();
    if (!t) throw new FormulaError('#ERR');
    if (t.t === 'num') return Number(t.v);
    if (t.t === 'op' && t.v === '(') {
      const v = expr();
      if (!isOp(')')) throw new FormulaError('#ERR');
      take();
      return v;
    }
    if (t.t === 'id') {
      if (FUNCTIONS.has(t.v) && isOp('(')) return call(t.v);
      const ref = parseRef(t.v);
      if (!ref) throw new FormulaError('#REF');
      if (isOp(':')) throw new FormulaError('#VALUE');
      return cellValue(ref, true) ?? 0;
    }
    throw new FormulaError('#ERR');
  };

  const unary = (): number => {
    if (isOp('-')) {
      take();
      return -unary();
    }
    if (isOp('+')) {
      take();
      return unary();
    }
    return primary();
  };

  const term = (): number => {
    let v = unary();
    while (isOp('*') || isOp('/')) {
      const op = take()?.v;
      const r = unary();
      if (op === '/' && r === 0) throw new FormulaError('#DIV/0');
      v = op === '*' ? v * r : v / r;
    }
    return v;
  };

  function expr(): number {
    let v = term();
    while (isOp('+') || isOp('-')) {
      const op = take()?.v;
      const r = term();
      v = op === '+' ? v + r : v - r;
    }
    return v;
  }

  const result = expr();
  if (i < tokens.length) throw new FormulaError('#ERR');
  return result;
}

/**
 * Nilai tampilan sebuah rumus. `self` adalah posisi sel itu sendiri, dipakai
 * untuk mendeteksi siklus. Hasil berupa angka terformat atau kode galat.
 */
export function evaluateFormula(
  text: string,
  read: CellReader,
  self: { column: number; row: number }
): { ok: true; value: number; text: string } | { ok: false; text: string } {
  try {
    const value = evaluate(
      text.trim().replace(/^=/, ''),
      read,
      [`${self.column},${self.row}`]
    );
    if (!Number.isFinite(value)) throw new FormulaError('#VALUE');
    return { ok: true, value, text: String(Number(value.toPrecision(12))) };
  } catch (error) {
    return {
      ok: false,
      text: error instanceof FormulaError ? error.code : '#ERR',
    };
  }
}
