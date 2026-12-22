import { findCover, styleCss } from './presets';

/** Menerapkan style dokumen ke viewport yang memuatnya. */
export const NoteDocStyle = ({
  docId,
  style,
  font,
  cover,
}: {
  docId: string;
  style?: string | null;
  font?: string | null;
  cover?: string | null;
}) => {
  const marker = docId.replace(/[^\w-]/g, '');
  const { id, background } = findCover(cover);
  return (
    <>
      <span hidden data-note-doc={marker} />
      <style>{styleCss(marker, style, font)}</style>
      {background && (
        <div
          data-testid="note-cover"
          data-cover={id}
          aria-hidden
          style={{ height: 140, flexShrink: 0, background }}
        />
      )}
    </>
  );
};
