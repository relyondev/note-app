// note: uji kode murni milik blocksuite (rumus tabel dan CSV). Test blocksuite
// tidak dijalankan CI, jadi modul murninya diuji dari sini. Impor dinamis
// dipakai agar typecheck tidak menarik file di luar proyek ini.
import { resolve } from 'node:path';

import { describe, expect, test } from 'vitest';

type Formula = {
  evaluateFormula: (
    text: string,
    read: (column: number, row: number) => string | undefined,
    self: { column: number; row: number }
  ) => { ok: boolean; text: string };
  columnName: (index: number) => string;
};
type Csv = { toCsv: (rows: string[][]) => string };

const root = resolve(__dirname, '../../../../../../blocksuite/affine');
const { evaluateFormula, columnName } = (await import(
  /* @vite-ignore */ resolve(root, 'blocks/table/src/formula.ts')
)) as Formula;
const { toCsv } = (await import(
  /* @vite-ignore */ resolve(root, 'data-view/src/core/utils/csv.ts')
)) as Csv;

const grid = (rows: string[][]) => (c: number, r: number) => rows[r]?.[c];
const calc = (rows: string[][], formula: string, col = 0, row = 0) =>
  evaluateFormula(formula, grid(rows), { column: col, row }).text;

describe('rumus tabel', () => {
  test('aritmetika dan prioritas operator', () => {
    expect(calc([['']], '=1+2*3')).toBe('7');
    expect(calc([['']], '=(1+2)*3')).toBe('9');
    expect(calc([['']], '=-4+10/4')).toBe('-1.5');
  });
  test('rujukan sel dan fungsi rentang', () => {
    const rows = [['12', ''], ['8', '']];
    expect(calc(rows, '=A1+A2', 1, 0)).toBe('20');
    expect(calc(rows, '=SUM(A1:A2)', 1, 0)).toBe('20');
    expect(calc(rows, '=AVG(A1:A2)', 1, 0)).toBe('10');
    expect(calc(rows, '=MAX(A1:A2, 3)', 1, 0)).toBe('12');
    expect(calc(rows, '=COUNT(A1:A2)', 1, 0)).toBe('2');
  });
  test('mengikuti perubahan sel sumber', () => {
    expect(calc([['12'], ['10']], '=SUM(A1:A2)', 1, 0)).toBe('22');
  });
  test('rumus bersarang', () => {
    const rows = [['5', '=A1*2', '=B1+1']];
    expect(calc(rows, '=C1+1', 3, 0)).toBe('12');
  });
  test('siklus ditandai galat', () => {
    expect(calc([['=B1', '=A1']], '=A1', 2, 0)).toBe('#CYCLE');
    expect(calc([['=A1']], '=A1', 0, 0)).toBe('#CYCLE');
  });
  test('galat sintaks, rujukan, nilai, dan bagi nol', () => {
    expect(calc([['x']], '=1+')).toBe('#ERR');
    expect(calc([['x']], '=Z9', 1, 0)).toBe('#REF');
    expect(calc([['x']], '=A1+1', 1, 0)).toBe('#VALUE');
    expect(calc([['']], '=1/0')).toBe('#DIV/0');
  });
  test('nama kolom', () => {
    expect([0, 25, 26, 27].map(columnName)).toEqual(['A', 'Z', 'AA', 'AB']);
  });
});

describe('csv', () => {
  test('kutip, koma, rumus, dan BOM', () => {
    expect(toCsv([['a,b', '=x', '-5']])).toBe('\uFEFF"a,b",\'=x,-5\r\n');
  });
});

describe('performa kode murni', () => {
  test('rentang 2000 sel dan rantai rumus dalam batas waktu', () => {
    const rows = Array.from({ length: 2000 }, (_, i) => [String(i)]);
    const t0 = performance.now();
    expect(calc(rows, '=SUM(A1:A2000)', 1, 0)).toBe(String((1999 * 2000) / 2));
    // rantai B1 = A1, B2 = B1+1, ... sedalam 150
    const chain = Array.from({ length: 150 }, (_, i) => [
      '1',
      i === 0 ? '=A1' : `=B${i}+1`,
    ]);
    expect(calc(chain, '=B150', 2, 0)).toBe('150');
    expect(performance.now() - t0).toBeLessThan(500);
  });
  test('CSV 5000 baris x 8 kolom dalam batas waktu', () => {
    const data = Array.from({ length: 5000 }, (_, r) =>
      Array.from({ length: 8 }, (_, c) => `r${r},c${c} "x"`)
    );
    const t0 = performance.now();
    const out = toCsv(data);
    expect(out.split('\r\n')).toHaveLength(5001 + 1);
    expect(performance.now() - t0).toBeLessThan(500);
  });
});
