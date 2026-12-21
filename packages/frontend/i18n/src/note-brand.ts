// note: nama produk. Teks terjemahan upstream menyebut "AFFiNE"; teks itu
// diganti saat ditampilkan, sehingga 27 file bahasa tetap sama dengan upstream.
import type { PostProcessorModule } from 'i18next';

export const NOTE_PRODUCT_NAME = 'Note';
export const NOTE_SYNC_NAME = `${NOTE_PRODUCT_NAME} Sync`;

const BRAND_PATTERN = /AFFiNE(?: (Cloud|Sync)\b)?/g;

export function applyNoteBrand(text: string): string {
  if (!text.includes('AFFiNE')) return text;
  return text.replace(BRAND_PATTERN, (_match, service?: string) =>
    service ? NOTE_SYNC_NAME : NOTE_PRODUCT_NAME
  );
}

export const noteBrandPostProcessor: PostProcessorModule = {
  type: 'postProcessor',
  name: 'note-brand',
  process: (value: string) =>
    typeof value === 'string' ? applyNoteBrand(value) : value,
};
