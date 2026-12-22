import type { DocsService } from '@affine/core/modules/doc';
import { Text } from '@blocksuite/affine/store';

/**
 * Buat subhalaman: dokumen biasa dengan `noteParent`, ditambah tautan ke
 * dokumen itu di akhir halaman induk. Tanpa jenis block baru.
 */
export async function createSubpage(
  docsService: DocsService,
  parentId: string
): Promise<string> {
  const child = docsService.createDoc({ primaryMode: 'page' });
  child.setProperty('noteParent', parentId);

  const { doc, release } = docsService.open(parentId);
  const dispose = doc.addPriorityLoad(10);
  try {
    await doc.waitForSyncReady();
    const store = doc.blockSuiteDoc;
    const [note] = store.getBlocksByFlavour('affine:note');
    if (note) {
      store.captureSync();
      store.addBlock(
        'affine:paragraph' as never,
        {
          type: 'text',
          text: new Text([
            {
              insert: ' ',
              attributes: {
                reference: { type: 'LinkedPage', pageId: child.id },
              },
            },
          ] as never),
        } as never,
        note.id
      );
    }
  } finally {
    dispose();
    release();
  }
  return child.id;
}
