import { DocsService } from '@affine/core/modules/doc';
import { WorkspaceService } from '@affine/core/modules/workspace';
import { useLiveData, useService } from '@toeverything/infra';
import { useEffect, useMemo, useState } from 'react';

import { type NoteTask, parseTask } from './model';

/**
 * Semua task di workspace, dari index block (bagian `additional.task`).
 * Index dibangun ulang oleh indexer di klien, jadi hasilnya bisa tertinggal
 * beberapa detik di belakang editor.
 */
export function useNoteTasks() {
  const workspace = useService(WorkspaceService).workspace;
  const docsService = useService(DocsService);
  const liveIds = useLiveData(docsService.list.nonTrashDocsIds$);
  const docs = useLiveData(docsService.list.docs$);
  const [rows, setRows] = useState<NoteTask[] | null>(null);

  useEffect(() => {
    const subscription = workspace.engine.indexer
      .search$(
        'block',
        { type: 'match', field: 'flavour', match: 'affine:list' },
        {
          fields: ['docId', 'blockId', 'content', 'additional'],
          pagination: { limit: Infinity },
          prefer: 'local',
        }
      )
      .subscribe({
        next: ({ nodes }) => {
          const tasks: NoteTask[] = [];
          for (const node of nodes) {
            const task = parseTask(node.fields as Record<string, unknown>);
            if (task) tasks.push(task);
          }
          setRows(tasks);
        },
        error: error => console.error('[note-tasks]', error),
      });
    return () => subscription.unsubscribe();
  }, [workspace]);

  const live = useMemo(() => new Set(liveIds), [liveIds]);
  const tasks = useMemo(
    () => (rows ? rows.filter(task => live.has(task.docId)) : []),
    [rows, live]
  );
  const titles = useMemo(
    () =>
      new Map(docs.map(record => [record.id, record.title$.value || 'Untitled'])),
    [docs]
  );
  // docs ikut dihitung ulang saat properti berubah, jadi ini ikut segar.
  const inboxDocId = useMemo(
    () =>
      docs.find(
        record => record.getProperties().noteInbox === true && !record.trash$.value
      )?.id,
    [docs]
  );

  return { tasks, titles, inboxDocId, ready: rows !== null };
}
