// note: dokumen yang belum dimasukkan ke folder mana pun (M3).
import {
  createDocExplorerContext,
  DocExplorerContext,
} from '@affine/core/components/explorer/context';
import { DocsExplorer } from '@affine/core/components/explorer/docs-view/docs-list';
import { CollectionRulesService } from '@affine/core/modules/collection-rules';
import { WorkspaceDBService } from '@affine/core/modules/db';
import {
  ViewBody,
  ViewHeader,
  ViewIcon,
  ViewTitle,
} from '@affine/core/modules/workbench';
import { useService } from '@toeverything/infra';
import { useEffect, useState } from 'react';
import { combineLatest, map } from 'rxjs';

import * as allStyles from '../all-page/all-page.css';

export const Component = () => {
  const rules = useService(CollectionRulesService);
  const db = useService(WorkspaceDBService).db;
  const [context] = useState(() =>
    createDocExplorerContext({
      view: 'list',
      displayProperties: ['system:updatedAt', 'system:tags'],
      orderBy: { type: 'system', key: 'updatedAt', desc: true },
      // tanpa ini, bawaan konteks mengelompokkan per tanggal
      groupBy: undefined,
      showDocIcon: true,
      showDocPreview: true,
      quickFavorite: true,
      showDragHandle: true,
      showMoreOperation: true,
    })
  );
  const [count, setCount] = useState<number | null>(null);

  useEffect(() => {
    const subscription = combineLatest([
      rules.watch({
        filters: [
          { type: 'system', key: 'trash', method: 'is', value: 'false' },
        ],
        extraFilters: [
          { type: 'system', key: 'empty-journal', method: 'is', value: 'false' },
        ],
        orderBy: { type: 'system', key: 'updatedAt', desc: true },
      }),
      db.folders.find$({ type: 'doc' }),
    ])
      .pipe(
        map(([result, links]) => {
          const filed = new Set(links.map(link => link.data));
          return result.groups.map(group => ({
            ...group,
            items: group.items.filter(id => !filed.has(id)),
          }));
        })
      )
      .subscribe({
        next: groups => {
          context.groups$.next(groups);
          setCount(groups.reduce((n, g) => n + g.items.length, 0));
        },
        error: error => console.error(error),
      });
    return () => subscription.unsubscribe();
  }, [context, db, rules]);

  return (
    <DocExplorerContext.Provider value={context}>
      <ViewTitle title="Unsorted" />
      <ViewIcon icon="allDocs" />
      <ViewHeader>
        <div
          data-testid="unsorted-title"
          style={{ display: 'flex', alignItems: 'center', height: '100%' }}
        >
          Unsorted
        </div>
      </ViewHeader>
      <ViewBody>
        <div className={allStyles.body}>
          <div className={allStyles.scrollArea}>
            {count === 0 ? (
              <p style={{ padding: '24px', textAlign: 'center' }}>
                Every document is in a folder.
              </p>
            ) : (
              <DocsExplorer />
            )}
          </div>
        </div>
      </ViewBody>
    </DocExplorerContext.Provider>
  );
};
