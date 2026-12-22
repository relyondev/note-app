// note: halaman Tasks lintas dokumen (M5): Inbox, Today, Upcoming, All.
import { DocsService } from '@affine/core/modules/doc';
import {
  filterTasks,
  groupingFor,
  groupTasks,
  isOverdue,
  type NoteTask,
  OPEN_QUICK_TASK_EVENT,
  setTaskChecked,
  type TaskView,
  toIso,
  useNoteTasks,
} from '@affine/core/modules/note-tasks';
import {
  ViewBody,
  ViewHeader,
  ViewIcon,
  ViewTitle,
  WorkbenchService,
} from '@affine/core/modules/workbench';
import { useService } from '@toeverything/infra';
import { useMemo, useState } from 'react';

import * as styles from './tasks.css';

const VIEWS: { id: TaskView; label: string; empty: string }[] = [
  { id: 'inbox', label: 'Inbox', empty: 'Nothing in the Inbox. Press ⌘J to add a task.' },
  { id: 'today', label: 'Today', empty: 'Nothing scheduled for today.' },
  { id: 'upcoming', label: 'Upcoming', empty: 'No upcoming tasks.' },
  { id: 'all', label: 'All', empty: 'No tasks yet. Add a checkbox in any document.' },
];

const dayLabel = (iso: string, today: string) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return iso;
  const [y, m, d] = iso.split('-').map(Number);
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  if (iso === today) return 'Today';
  if (iso === toIso(tomorrow)) return 'Tomorrow';
  return new Date(y, m - 1, d).toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
};

export const Component = () => {
  const [view, setView] = useState<TaskView>('today');
  const [showCompleted, setShowCompleted] = useState(false);
  const { tasks, titles, inboxDocId, ready } = useNoteTasks();
  const docsService = useService(DocsService);
  const workbench = useService(WorkbenchService).workbench;
  const today = toIso(new Date());

  const visible = useMemo(
    () => filterTasks(tasks, view, { today, inboxDocId, showCompleted }),
    [tasks, view, today, inboxDocId, showCompleted]
  );
  const groups = useMemo(
    () => groupTasks(visible, groupingFor(view)),
    [visible, view]
  );
  const counts = useMemo(
    () =>
      Object.fromEntries(
        VIEWS.map(v => [
          v.id,
          filterTasks(tasks, v.id, { today, inboxDocId }).length,
        ])
      ) as Record<TaskView, number>,
    [tasks, today, inboxDocId]
  );

  const groupHeading = (key: string) =>
    view === 'upcoming'
      ? dayLabel(key, today)
      : titles.get(key) ?? key;

  const toggle = (task: NoteTask) => {
    setTaskChecked(docsService, task, !task.checked).catch(console.error);
  };

  const open = (task: NoteTask) =>
    workbench.openDoc({ docId: task.docId, blockIds: [task.blockId] });

  return (
    <>
      <ViewTitle title="Tasks" />
      <ViewIcon icon="allDocs" />
      <ViewHeader>
        <div
          data-testid="tasks-title"
          style={{ display: 'flex', alignItems: 'center', height: '100%' }}
        >
          Tasks
        </div>
      </ViewHeader>
      <ViewBody>
        <div className={styles.body}>
          <div className={styles.column}>
            <div className={styles.toolbar}>
              <div className={styles.tabs} role="tablist" aria-label="Task views">
                {VIEWS.map(v => (
                  <button
                    key={v.id}
                    type="button"
                    role="tab"
                    className={styles.tab}
                    aria-selected={view === v.id}
                    data-testid={`tasks-tab-${v.id}`}
                    onClick={() => setView(v.id)}
                  >
                    {v.label}
                    {counts[v.id] ? ` ${counts[v.id]}` : ''}
                  </button>
                ))}
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={showCompleted}
                className={styles.toggle}
                data-testid="tasks-show-completed"
                onClick={() => setShowCompleted(value => !value)}
              >
                Show completed
              </button>
              <button
                type="button"
                className={styles.addButton}
                data-testid="tasks-new"
                onClick={() =>
                  window.dispatchEvent(new CustomEvent(OPEN_QUICK_TASK_EVENT))
                }
              >
                New task ⌘J
              </button>
            </div>

            {ready && groups.length === 0 ? (
              <p className={styles.empty} data-testid="tasks-empty">
                {VIEWS.find(v => v.id === view)?.empty}
              </p>
            ) : null}

            {groups.map(group => (
              <section key={group.key} aria-label={group.key || undefined}>
                {group.key ? (
                  <h3 className={styles.groupTitle}>{groupHeading(group.key)}</h3>
                ) : null}
                {group.tasks.map(task => (
                  <div
                    key={`${task.docId}:${task.blockId}`}
                    className={styles.row}
                    data-testid="task-row"
                  >
                    <button
                      type="button"
                      role="checkbox"
                      aria-checked={task.checked}
                      aria-label={`Mark "${task.text}" ${task.checked ? 'open' : 'done'}`}
                      className={styles.check}
                      data-testid="task-checkbox"
                      onClick={() => toggle(task)}
                    >
                      {task.checked ? '✓' : ''}
                    </button>
                    <button
                      type="button"
                      className={styles.text}
                      data-checked={task.checked}
                      onClick={() => open(task)}
                    >
                      {task.text || 'Untitled task'}
                    </button>
                    <span className={styles.meta}>
                      {view !== 'upcoming' && task.schedule ? (
                        <span>{dayLabel(task.schedule, today)}</span>
                      ) : null}
                      {task.deadline ? (
                        <span
                          className={isOverdue(task, today) ? styles.overdue : undefined}
                        >
                          ⚑ {dayLabel(task.deadline, today)}
                        </span>
                      ) : null}
                      {view === 'inbox' || view === 'upcoming' ? (
                        <span>{titles.get(task.docId)}</span>
                      ) : null}
                    </span>
                  </div>
                ))}
              </section>
            ))}
          </div>
        </div>
      </ViewBody>
    </>
  );
};
