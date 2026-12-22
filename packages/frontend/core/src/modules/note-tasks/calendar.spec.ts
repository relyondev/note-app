import { describe, expect, test } from 'vitest';

import { monthGrid, shiftMonth, tasksByDay } from './calendar';
import type { NoteTask } from './model';

const task = (over: Partial<NoteTask>): NoteTask => ({
  docId: 'd',
  blockId: 'b',
  text: 't',
  checked: false,
  ...over,
});

describe('monthGrid', () => {
  test('42 hari, mulai Senin, memuat seluruh bulan', () => {
    const grid = monthGrid(2026, 11); // Desember 2026, 1 Des = Selasa
    expect(grid).toHaveLength(42);
    expect(grid[0]).toBe('2026-11-30');
    expect(grid[1]).toBe('2026-12-01');
    expect(grid).toContain('2026-12-31');
  });
  test('bulan yang diawali Senin tidak menambah hari sebelumnya', () => {
    expect(monthGrid(2026, 5)[0]).toBe('2026-06-01'); // 1 Jun 2026 = Senin
  });
});

describe('shiftMonth', () => {
  test('lintas tahun', () => {
    expect(shiftMonth(2026, 11, 1)).toEqual({ year: 2027, month: 0 });
    expect(shiftMonth(2026, 0, -1)).toEqual({ year: 2025, month: 11 });
  });
});

describe('tasksByDay', () => {
  test('jadwal dan deadline berbeda muncul di dua hari', () => {
    const m = tasksByDay([
      task({ schedule: '2026-12-22', deadline: '2026-12-25' }),
    ]);
    expect(m.get('2026-12-22')).toHaveLength(1);
    expect(m.get('2026-12-25')).toHaveLength(1);
  });
  test('tanggal yang sama tidak diganda', () => {
    const m = tasksByDay([
      task({ schedule: '2026-12-22', deadline: '2026-12-22' }),
    ]);
    expect(m.get('2026-12-22')).toHaveLength(1);
  });
  test('selesai disembunyikan kecuali diminta; tanpa tanggal diabaikan', () => {
    const list = [task({ schedule: '2026-12-22', checked: true }), task({})];
    expect(tasksByDay(list).size).toBe(0);
    expect(tasksByDay(list, { showCompleted: true }).size).toBe(1);
  });
});
