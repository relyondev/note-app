// note: ekspor CSV (M6). Murni, tanpa DOM, supaya bisa diuji.

/** Satu sel sesuai RFC 4180; sel berawalan rumus dinetralkan agar aman di spreadsheet. */
export function csvCell(value: string): string {
  let text = value.replace(/\r\n?/g, '\n');
  if (/^[=+\-@\t]/.test(text) && !/^[+-]?\d+([.,]\d+)?$/.test(text)) {
    text = `'${text}`;
  }
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

/** Tabel string menjadi teks CSV; BOM ditambahkan agar Excel membaca UTF-8. */
export function toCsv(rows: readonly (readonly string[])[]): string {
  return '\uFEFF' + rows.map(row => row.map(csvCell).join(',')).join('\r\n') + '\r\n';
}
