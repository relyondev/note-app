import { NOTE_PRODUCT_NAME } from '@affine/env/constant';

// Nilai bawaan server AFFiNE; dipakai untuk perbandingan, jangan diubah.
export const DEFAULT_SELF_HOSTED_SERVER_NAME = 'AFFiNE Self-hosted';

// note: yang ditampilkan adalah nama produk Note.
export function getSelfHostedServerName(serverName?: string | null) {
  return serverName && serverName !== DEFAULT_SELF_HOSTED_SERVER_NAME
    ? `${NOTE_PRODUCT_NAME} (${serverName})`
    : NOTE_PRODUCT_NAME;
}
