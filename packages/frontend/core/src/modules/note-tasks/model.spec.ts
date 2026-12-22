import { describe, expect, test } from 'vitest';

import {
  filterTasks,
  groupTasks,
  isOverdue,
  type NoteTask,
  parseTask,
  toIso,
} from './model';

const task = (over: Partial<NoteTask>): NoteTask => ({
  docId: 'd1',
  blockId: 'b1',
  text: 'x',
  checked: false,
  ...over,
});
const today = '2026-12-22';

describe('parseTask', () => {
  const row = (task: unknown) => ({
    docId: 'd',
    blockId: 'b',
    content: 'Kirim brief',
    additional: JSON.stringify({ displayMode: 'page', task }),
  });

  test('membaca todo dengan jadwal dan deadline', () => {
    expect(
      parseTask(
        row({ checked: false, schedule: '2026-12-23', deadline: '2026-12-26' })
      )
    ).toEqual({
      docId: 'd',
      blockId: 'b',
      text: 'Kirim brief',
      checked: false,
      schedule: '2026-12-23',
      deadline: '2026-12-26',
    });
  });

  test('menolak block biasa dan data rusak', () => {
    expect(parseTask(row(undefined))).toBeNull();
    expect(parseTask({ docId: 'd', blockId: 'b', additional: '{' })).toBeNull();
    expect(parseTask({ docId: 'd' })).toBeNull();
  });

  test('tanggal yang bukan YYYY-MM-DD dibuang', () => {
    const parsed = parseTask(row({ checked: true, schedule: 'besok' }));
    expect(parsed?.schedule).toBeUndefined();
    expect(parsed?.checked).toBe(true);
  });

  test('menerima field berbentuk array dari indexer', () => {
    expect(
      parseTask({
        docId: ['d'],
        blockId: ['b'],
        content: ['isi'],
        additional: [JSON.stringify({ task: { checked: false } })],
      })?.text
    ).toBe('isi');
  });
});

describe('filterTasks', () => {
  const all = [
    task({ blockId: 'a', schedule: '2026-12-20' }),
    task({ blockId: 'b', schedule: today }),
    task({ blockId: 'c', schedule: '2026-12-25' }),
    task({ blockId: 'd', deadline: '2026-12-21' }),
    task({ blockId: 'e' }),
    task({ blockId: 'f', schedule: today, checked: true }),
    task({ blockId: 'g', docId: 'inbox' }),
  ];
  const ids = (list: NoteTask[]) => list.map(t => t.blockId);

  test('Today: jadwal hari ini dan task lama yang belum selesai', () => {
    expect(ids(filterTasks(all, 'today', { today }))).toEqual(['a', 'd', 'b']);
  });

  test('Upcoming: hanya jadwal setelah hari ini', () => {
    expect(ids(filterTasks(all, 'upcoming', { today }))).toEqual(['c']);
  });

  test('Inbox: task di dokumen Inbox, kosong bila belum ada Inbox', () => {
    expect(ids(filterTasks(all, 'inbox', { today, inboxDocId: 'inbox' }))).toEqual(
      ['g']
    );
    expect(filterTasks(all, 'inbox', { today })).toEqual([]);
  });

  test('task selesai tersembunyi kecuali diminta, dan diurutkan terakhir', () => {
    expect(ids(filterTasks(all, 'all', { today }))).not.toContain('f');
    const shown = ids(filterTasks(all, 'all', { today, showCompleted: true }));
    expect(shown[shown.length - 1]).toBe('f');
  });
});

describe('isOverdue', () => {
  test('hanya deadline yang lewat dan belum selesai', () => {
    expect(isOverdue(task({ deadline: '2026-12-21' }), today)).toBe(true);
    expect(isOverdue(task({ deadline: today }), today)).toBe(false);
    expect(isOverdue(task({ schedule: '2026-12-01' }), today)).toBe(false);
    expect(isOverdue(task({ deadline: '2026-12-21', checked: true }), today)).toBe(
      false
    );
  });
});

describe('groupTasks', () => {
  test('per tanggal dan per dokumen', () => {
    const list = [
      task({ blockId: '1', schedule: '2026-12-25' }),
      task({ blockId: '2', schedule: '2026-12-25', docId: 'd2' }),
      task({ blockId: '3' }),
    ];
    expect(groupTasks(list, 'date').map(g => g.key)).toEqual([
      '2026-12-25',
      'No date',
    ]);
    expect(groupTasks(list, 'doc').map(g => g.key)).toEqual(['d1', 'd2']);
  });
});

test('toIso memakai tanggal lokal', () => {
  expect(toIso(new Date(2026, 11, 2))).toBe('2026-12-02');
});
