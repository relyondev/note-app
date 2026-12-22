import type { DocRecord, DocsService } from '@affine/core/modules/doc';
import { Text } from '@blocksuite/affine/store';

import { isIso } from './model';

const INBOX_TITLE = 'Inbox';

/** Dokumen Inbox: dokumen biasa yang ditandai `noteInbox` di docProperties. */
export function findInboxDoc(docsService: DocsService): DocRecord | undefined {
  return docsService.list.docs$.value.find(
    record => record.getProperties().noteInbox === true && !record.trash$.value
  );
}

async function openReady(docsService: DocsService, docId: string) {
  const { doc, release } = docsService.open(docId);
  const disposePriorityLoad = doc.addPriorityLoad(10);
  try {
    await doc.waitForSyncReady();
  } finally {
    disposePriorityLoad();
  }
  return { doc, release };
}

/** Centang atau lepas centang task di dokumen asalnya. */
export async function setTaskChecked(
  docsService: DocsService,
  task: { docId: string; blockId: string },
  checked: boolean
) {
  const { doc, release } = await openReady(docsService, task.docId);
  try {
    const store = doc.blockSuiteDoc;
    const model = store.getBlock(task.blockId)?.model;
    if (!model) throw new Error('Task no longer exists');
    store.captureSync();
    store.updateBlock(model, { checked } as never);
  } finally {
    release();
  }
}

/** Tambahkan task ke Inbox; Inbox dibuat bila belum ada. */
export async function addInboxTask(
  docsService: DocsService,
  input: { text: string; schedule?: string; deadline?: string }
) {
  const text = input.text.trim();
  if (!text) throw new Error('Task text is empty');

  let inbox = findInboxDoc(docsService);
  if (!inbox) {
    inbox = docsService.createDoc({ title: INBOX_TITLE, primaryMode: 'page' });
    inbox.setProperty('noteInbox', true);
  }
  const { doc, release } = await openReady(docsService, inbox.id);
  try {
    const store = doc.blockSuiteDoc;
    const [note] = store.getBlocksByFlavour('affine:note');
    if (!note) throw new Error('Inbox has no note block');
    const props: Record<string, unknown> = {
      type: 'todo',
      checked: false,
      text: new Text(text),
    };
    if (isIso(input.schedule)) props['note:schedule'] = input.schedule;
    if (isIso(input.deadline)) props['note:deadline'] = input.deadline;
    store.captureSync();
    return store.addBlock('affine:list' as never, props as never, note.id);
  } finally {
    release();
  }
}
