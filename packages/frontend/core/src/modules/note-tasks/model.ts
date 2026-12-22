// note: model task murni (M5). Tidak bergantung pada React atau BlockSuite
// supaya bisa diuji tanpa browser.

export type NoteTask = {
  docId: string;
  blockId: string;
  text: string;
  checked: boolean;
  schedule?: string;
  deadline?: string;
};

export type TaskView = 'inbox' | 'today' | 'upcoming' | 'all';

const ISO = /^\d{4}-\d{2}-\d{2}$/;
const pad = (n: number) => String(n).padStart(2, '0');

export const toIso = (date: Date) =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

export const isIso = (value: unknown): value is string =>
  typeof value === 'string' && ISO.test(value);

const first = (value: unknown) =>
  Array.isArray(value) ? (value[0] as unknown) : value;

/** Ubah satu baris hasil indexer menjadi task; null bila bukan todo. */
export function parseTask(fields: Record<string, unknown>): NoteTask | null {
  const docId = first(fields.docId);
  const blockId = first(fields.blockId);
  const additional = first(fields.additional);
  if (
    typeof docId !== 'string' ||
    typeof blockId !== 'string' ||
    typeof additional !== 'string'
  ) {
    return null;
  }
  let task: { checked?: unknown; schedule?: unknown; deadline?: unknown };
  try {
    task = JSON.parse(additional)?.task;
  } catch {
    return null;
  }
  if (!task || typeof task !== 'object') return null;
  const content = first(fields.content);
  return {
    docId,
    blockId,
    text: typeof content === 'string' ? content : '',
    checked: task.checked === true,
    schedule: isIso(task.schedule) ? task.schedule : undefined,
    deadline: isIso(task.deadline) ? task.deadline : undefined,
  };
}

/** Tanggal yang menentukan kapan task muncul: jadwal, kalau tidak ada deadline. */
export const effectiveDate = (task: NoteTask) =>
  task.schedule ?? task.deadline;

/** Terlambat hanya bila deadline sudah lewat; jadwal lama tidak dihitung. */
export const isOverdue = (task: NoteTask, today: string) =>
  !task.checked && !!task.deadline && task.deadline < today;

export function filterTasks(
  tasks: readonly NoteTask[],
  view: TaskView,
  options: { today: string; inboxDocId?: string; showCompleted?: boolean }
): NoteTask[] {
  const { today, inboxDocId, showCompleted } = options;
  const result = tasks.filter(task => {
    if (task.checked && !showCompleted) return false;
    const date = effectiveDate(task);
    switch (view) {
      case 'inbox':
        return !!inboxDocId && task.docId === inboxDocId;
      case 'today':
        return !!date && date <= today;
      case 'upcoming':
        return !!date && date > today;
      default:
        return true;
    }
  });
  return result.sort((a, b) => {
    if (a.checked !== b.checked) return a.checked ? 1 : -1;
    const da = effectiveDate(a) ?? '9999-99-99';
    const db = effectiveDate(b) ?? '9999-99-99';
    return da === db ? 0 : da < db ? -1 : 1;
  });
}

export type TaskGroup = { key: string; tasks: NoteTask[] };

export function groupTasks(
  tasks: readonly NoteTask[],
  by: 'date' | 'doc' | 'none'
): TaskGroup[] {
  if (by === 'none') return tasks.length ? [{ key: '', tasks: [...tasks] }] : [];
  const groups = new Map<string, NoteTask[]>();
  for (const task of tasks) {
    const key =
      by === 'doc' ? task.docId : (effectiveDate(task) ?? 'No date');
    const list = groups.get(key);
    if (list) list.push(task);
    else groups.set(key, [task]);
  }
  return Array.from(groups, ([key, list]) => ({ key, tasks: list }));
}

/** Aturan tampilan: Upcoming dikelompokkan per tanggal, lainnya per dokumen. */
export const groupingFor = (view: TaskView): 'date' | 'doc' | 'none' =>
  view === 'upcoming' ? 'date' : view === 'inbox' ? 'none' : 'doc';
