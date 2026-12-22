// note: model kalender agenda (M6). Murni, tanpa React, supaya bisa diuji.
import { effectiveDate, isIso, type NoteTask, toIso } from './model';

/** Awal minggu: Senin (0) sampai Minggu (6). */
export const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

/** 42 tanggal ISO (6 minggu) yang menutupi satu bulan; minggu mulai Senin. */
export function monthGrid(year: number, month: number): string[] {
  const first = new Date(year, month, 1);
  const offset = (first.getDay() + 6) % 7;
  return Array.from({ length: 42 }, (_, i) =>
    toIso(new Date(year, month, 1 - offset + i))
  );
}

/** Geser bulan; month 0–11, hasilnya tetap valid lintas tahun. */
export function shiftMonth(
  year: number,
  month: number,
  delta: number
): { year: number; month: number } {
  const d = new Date(year, month + delta, 1);
  return { year: d.getFullYear(), month: d.getMonth() };
}

/** Task per hari: muncul di tanggal jadwal, dan deadline bila berbeda dari jadwal. */
export function tasksByDay(
  tasks: readonly NoteTask[],
  options: { showCompleted?: boolean } = {}
): Map<string, NoteTask[]> {
  const map = new Map<string, NoteTask[]>();
  const add = (day: string, task: NoteTask) => {
    const list = map.get(day);
    if (list) list.push(task);
    else map.set(day, [task]);
  };
  for (const task of tasks) {
    if (task.checked && !options.showCompleted) continue;
    const days = new Set<string>();
    const main = effectiveDate(task);
    if (main && isIso(main)) days.add(main);
    if (task.deadline && isIso(task.deadline)) days.add(task.deadline);
    for (const day of days) add(day, task);
  }
  return map;
}

export const monthLabel = (year: number, month: number) =>
  new Date(year, month, 1).toLocaleDateString(undefined, {
    month: 'long',
    year: 'numeric',
  });
