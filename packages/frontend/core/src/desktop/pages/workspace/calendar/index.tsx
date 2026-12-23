// note: kalender agenda (M6): task terjadwal dan jurnal per hari.
import { JournalService } from '@affine/core/modules/journal';
import {
  monthGrid,
  monthLabel,
  OPEN_QUICK_TASK_EVENT,
  shiftMonth,
  tasksByDay,
  toIso,
  useNoteTasks,
  WEEKDAYS,
} from '@affine/core/modules/note-tasks';
import {
  ViewBody,
  ViewHeader,
  ViewIcon,
  ViewTitle,
  WorkbenchService,
} from '@affine/core/modules/workbench';
import { useLiveData, useService } from '@toeverything/infra';
import { useMemo, useState } from 'react';

import * as styles from './calendar.css';

const dayName = (iso: string) =>
  new Date(`${iso}T00:00:00`).toLocaleDateString(undefined, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

export const Component = () => {
  const now = new Date();
  const today = toIso(now);
  const [cursor, setCursor] = useState({
    year: now.getFullYear(),
    month: now.getMonth(),
  });
  const [selected, setSelected] = useState(today);
  const { tasks, ready } = useNoteTasks();
  const workbench = useService(WorkbenchService).workbench;
  const journalDates = useLiveData(useService(JournalService).allJournalDates$);

  const grid = useMemo(
    () => monthGrid(cursor.year, cursor.month),
    [cursor.year, cursor.month]
  );
  const byDay = useMemo(() => tasksByDay(tasks), [tasks]);
  const dayTasks = byDay.get(selected) ?? [];

  const openJournal = () => workbench.open(`/journals?date=${selected}`);

  return (
    <>
      <ViewTitle title="Calendar" />
      <ViewIcon icon="journal" />
      <ViewHeader>
        <div
          data-testid="calendar-title"
          style={{ display: 'flex', alignItems: 'center', height: '100%' }}
        >
          Calendar
        </div>
      </ViewHeader>
      <ViewBody>
        <div className={styles.body}>
          <div className={styles.column}>
            <div className={styles.toolbar}>
              <h2 className={styles.month} data-testid="calendar-month">
                {monthLabel(cursor.year, cursor.month)}
              </h2>
              <button
                type="button"
                className={styles.button}
                data-testid="calendar-prev"
                aria-label="Previous month"
                onClick={() => setCursor(c => shiftMonth(c.year, c.month, -1))}
              >
                ←
              </button>
              <button
                type="button"
                className={styles.button}
                data-testid="calendar-today"
                onClick={() => {
                  setCursor({ year: now.getFullYear(), month: now.getMonth() });
                  setSelected(today);
                }}
              >
                Today
              </button>
              <button
                type="button"
                className={styles.button}
                data-testid="calendar-next"
                aria-label="Next month"
                onClick={() => setCursor(c => shiftMonth(c.year, c.month, 1))}
              >
                →
              </button>
            </div>

            <div className={styles.grid} role="group" aria-label="Month">
              {WEEKDAYS.map(day => (
                <div key={day} className={styles.weekday} aria-hidden="true">
                  {day}
                </div>
              ))}
              {grid.map(day => {
                const list = byDay.get(day) ?? [];
                const outside = Number(day.slice(5, 7)) - 1 !== cursor.month;
                return (
                  <button
                    key={day}
                    type="button"
                    className={styles.cell}
                    data-testid={`calendar-day-${day}`}
                    data-outside={outside}
                    aria-pressed={selected === day}
                    aria-label={`${dayName(day)}${list.length ? `, ${list.length} ${list.length === 1 ? 'task' : 'tasks'}` : ''}${journalDates.has(day) ? ', journal' : ''}`}
                    onClick={() => setSelected(day)}
                  >
                    <span className={styles.dayNumber} data-today={day === today}>
                      {Number(day.slice(8))}
                    </span>
                    {list.slice(0, 2).map(task => (
                      <span
                        key={`${task.docId}:${task.blockId}`}
                        className={styles.chip}
                      >
                        {task.text || 'Untitled task'}
                      </span>
                    ))}
                    {list.length > 2 ? (
                      <span className={styles.chip}>+{list.length - 2}</span>
                    ) : null}
                    {journalDates.has(day) ? (
                      <span
                        className={styles.dot}
                        data-testid={`calendar-journal-${day}`}
                        title="Journal"
                      />
                    ) : null}
                  </button>
                );
              })}
            </div>

            <section
              className={styles.panel}
              data-testid="calendar-panel"
              aria-label={selected}
            >
              <div className={styles.panelRow}>
                <strong style={{ flex: 1 }} data-testid="calendar-selected">
                  {selected}
                </strong>
                <button
                  type="button"
                  className={styles.button}
                  data-testid="calendar-open-journal"
                  onClick={openJournal}
                >
                  {journalDates.has(selected) ? 'Open journal' : 'Create journal'}
                </button>
                <button
                  type="button"
                  className={styles.button}
                  data-testid="calendar-new-task"
                  onClick={() =>
                    window.dispatchEvent(new CustomEvent(OPEN_QUICK_TASK_EVENT))
                  }
                >
                  New task ⌘J
                </button>
              </div>
              {ready && dayTasks.length === 0 ? (
                <p className={styles.empty} data-testid="calendar-empty">
                  No tasks on this day.
                </p>
              ) : null}
              {dayTasks.map(task => (
                <button
                  key={`${task.docId}:${task.blockId}`}
                  type="button"
                  className={styles.button}
                  style={{ textAlign: 'left' }}
                  data-testid="calendar-task"
                  onClick={() =>
                    workbench.openDoc({
                      docId: task.docId,
                      blockIds: [task.blockId],
                    })
                  }
                >
                  {task.checked ? '✓ ' : ''}
                  {task.text || 'Untitled task'}
                </button>
              ))}
            </section>
          </div>
        </div>
      </ViewBody>
    </>
  );
};
