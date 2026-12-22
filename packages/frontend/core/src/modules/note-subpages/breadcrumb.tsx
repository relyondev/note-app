import { DocsService } from '@affine/core/modules/doc';
import { WorkbenchService } from '@affine/core/modules/workbench';
import { useLiveData, useService } from '@toeverything/infra';
import { useMemo } from 'react';

import { ancestors } from './model';

/** Jejak induk di header dokumen; tidak tampil bila dokumen bukan subhalaman. */
export const SubpageBreadcrumb = ({ docId }: { docId: string }) => {
  const docsService = useService(DocsService);
  const workbench = useService(WorkbenchService).workbench;
  const docs = useLiveData(docsService.list.docs$);

  const crumbs = useMemo(() => {
    const byId = new Map(docs.map(record => [record.id, record]));
    const chain = ancestors(
      docId,
      id => byId.get(id)?.getProperties().noteParent
    ).filter(id => byId.has(id) && !byId.get(id)?.trash$.value);
    return chain.map(id => ({
      id,
      title: byId.get(id)?.title$.value || 'Untitled',
    }));
  }, [docs, docId]);

  if (crumbs.length === 0) return null;
  return (
    <nav
      aria-label="Parent pages"
      data-testid="subpage-breadcrumb"
      style={{ display: 'flex', alignItems: 'center', gap: 4, minWidth: 0 }}
    >
      {crumbs.map(crumb => (
        <span key={crumb.id} style={{ display: 'inline-flex', gap: 4 }}>
          <button
            type="button"
            data-testid="subpage-crumb"
            onClick={() => workbench.openDoc(crumb.id)}
            style={{
              border: 0,
              background: 'transparent',
              color: 'inherit',
              cursor: 'pointer',
              maxWidth: 140,
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
              opacity: 0.7,
            }}
          >
            {crumb.title}
          </button>
          <span aria-hidden="true">/</span>
        </span>
      ))}
    </nav>
  );
};
