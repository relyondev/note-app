// note: dialog task cepat (⌘J), task masuk ke dokumen Inbox (M5).
import { notify } from '@affine/component';
import { registerAffineCommand } from '@affine/core/commands';
import { DocsService } from '@affine/core/modules/doc';
import { useService } from '@toeverything/infra';
import { useEffect, useRef, useState } from 'react';

import { addInboxTask } from './actions';
import { OPEN_QUICK_TASK_EVENT, openQuickTask } from './events';
import * as styles from './quick-task.css';

export const QuickTask = () => {
  const docsService = useService(DocsService);
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  const [schedule, setSchedule] = useState('');
  const [deadline, setDeadline] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const returnFocus = useRef<Element | null>(null);

  useEffect(() => {
    const show = () => {
      returnFocus.current = document.activeElement;
      setOpen(true);
    };
    window.addEventListener(OPEN_QUICK_TASK_EVENT, show);
    const unregister = registerAffineCommand({
      id: 'note:quick-task',
      category: 'affine:creation',
      label: 'New task',
      icon: null,
      keyBinding: { binding: '$mod+j' },
      run: openQuickTask,
    });
    return () => {
      window.removeEventListener(OPEN_QUICK_TASK_EVENT, show);
      unregister();
    };
  }, []);

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  const close = () => {
    setOpen(false);
    setText('');
    setSchedule('');
    setDeadline('');
    setError(null);
    (returnFocus.current as HTMLElement | null)?.focus?.();
  };

  const submit = async () => {
    if (!text.trim() || busy) return;
    setBusy(true);
    try {
      await addInboxTask(docsService, {
        text,
        schedule: schedule || undefined,
        deadline: deadline || undefined,
      });
      notify.success({ title: 'Task added to Inbox' });
      close();
    } catch (e) {
      console.error(e);
      setError('Could not add the task. Try again.');
    } finally {
      setBusy(false);
    }
  };

  if (!open) return null;
  return (
    <div
      className={styles.backdrop}
      onMouseDown={e => e.target === e.currentTarget && close()}
    >
      <form
        className={styles.dialog}
        role="dialog"
        aria-modal="true"
        aria-labelledby="note-quick-task-title"
        data-testid="quick-task"
        onSubmit={e => {
          e.preventDefault();
          submit().catch(console.error);
        }}
        onKeyDown={e => {
          if (e.key === 'Escape') {
            e.stopPropagation();
            close();
          }
        }}
      >
        <h2 id="note-quick-task-title" className={styles.heading}>
          New task
        </h2>
        <input
          ref={inputRef}
          className={styles.input}
          data-testid="quick-task-text"
          aria-label="Task"
          placeholder="What needs to be done?"
          value={text}
          onChange={e => setText(e.target.value)}
        />
        <div className={styles.dates}>
          <label className={styles.dateField}>
            Schedule
            <input
              type="date"
              className={styles.input}
              data-testid="quick-task-schedule"
              value={schedule}
              onChange={e => setSchedule(e.target.value)}
            />
          </label>
          <label className={styles.dateField}>
            Deadline
            <input
              type="date"
              className={styles.input}
              data-testid="quick-task-deadline"
              value={deadline}
              onChange={e => setDeadline(e.target.value)}
            />
          </label>
        </div>
        {error ? (
          <p className={styles.error} role="alert">
            {error}
          </p>
        ) : null}
        <div className={styles.actions}>
          <button type="button" className={styles.button} onClick={close}>
            Cancel
          </button>
          <button
            type="submit"
            className={`${styles.button} ${styles.primary}`}
            data-testid="quick-task-submit"
            disabled={!text.trim() || busy}
          >
            Add to Inbox
          </button>
        </div>
      </form>
    </div>
  );
};
