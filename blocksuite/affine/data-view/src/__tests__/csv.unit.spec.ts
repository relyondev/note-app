import { describe, expect, it } from 'vitest';

import { csvCell, toCsv } from '../core/utils/csv.js';

describe('csv', () => {
  it('menutup sel yang berisi koma, kutip, atau baris baru', () => {
    expect(csvCell('a,b')).toBe('"a,b"');
    expect(csvCell('say "hi"')).toBe('"say ""hi"""');
    expect(csvCell('x\ny')).toBe('"x\ny"');
    expect(csvCell('plain')).toBe('plain');
  });
  it('menetralkan awalan rumus tapi tidak angka negatif', () => {
    expect(csvCell('=SUM(A1)')).toBe("'=SUM(A1)");
    expect(csvCell('@cmd')).toBe("'@cmd");
    expect(csvCell('-5')).toBe('-5');
  });
  it('baris dipisah CRLF dan diawali BOM', () => {
    expect(toCsv([['a', 'b'], ['1', '2']])).toBe('\uFEFFa,b\r\n1,2\r\n');
  });
});
