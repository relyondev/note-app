import { useGuard } from '@affine/core/components/guard';
import { DocService } from '@affine/core/modules/doc';
import { EditorSettingService } from '@affine/core/modules/editor-setting';
import type { Store } from '@blocksuite/affine/store';
import { useLiveData, useService } from '@toeverything/infra';
import { useEffect, useState } from 'react';

import * as styles from './panel.css';
import {
  COVERS,
  findCover,
  findFont,
  findPreset,
  FONTS,
  STYLE_PRESETS,
} from './presets';
import { textStats } from './stats';

// Teks yang terlihat di mode halaman: judul dan block di dalam note.
function pageTexts(store: Store) {
  const texts: string[] = [];
  const walk = (model: NonNullable<Store['root']>) => {
    const { displayMode } =
      (model as { props?: { displayMode?: string } }).props ?? {};
    if (model.flavour === 'affine:surface' || displayMode === 'edgeless') return;
    const text = model.text?.toString();
    if (text) texts.push(text);
    model.children.forEach(walk);
  };
  const root = store.root;
  if (root) {
    const title = (root as { props?: { title?: { toString(): string } } }).props
      ?.title;
    if (title) texts.push(title.toString());
    root.children.forEach(walk);
  }
  return texts;
}

function useStats(store: Store) {
  const [stats, setStats] = useState(() => textStats([]));
  useEffect(() => {
    let timer = 0;
    const run = () => setStats(textStats(pageTexts(store)));
    const schedule = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(run, 300);
    };
    run();
    // dokumen bisa belum selesai dimuat saat panel dibuka
    schedule();
    store.spaceDoc.on('update', schedule);
    return () => {
      window.clearTimeout(timer);
      store.spaceDoc.off('update', schedule);
    };
  }, [store]);
  return stats;
}

function Choices<T extends { id: string; label: string }>({
  legend,
  items,
  value,
  disabled,
  onChange,
  swatch,
}: {
  legend: string;
  items: ReadonlyArray<T>;
  value: string;
  disabled: boolean;
  onChange: (id: string) => void;
  swatch?: (item: T) => string | null | undefined;
}) {
  return (
    <fieldset className={styles.group}>
      <legend className={styles.legend}>{legend}</legend>
      {items.map(item => (
        <button
          key={item.id}
          type="button"
          className={styles.option}
          aria-pressed={item.id === value}
          disabled={disabled}
          onClick={() => onChange(item.id)}
        >
          {swatch ? (
            <span
              aria-hidden
              className={styles.swatch}
              style={{ background: swatch(item) ?? 'transparent' }}
            />
          ) : null}
          {item.label}
        </button>
      ))}
    </fieldset>
  );
}

export const NoteStylePanel = () => {
  const doc = useService(DocService).doc;
  const properties = useLiveData(doc.record.properties$);
  const fullWidthDefault = useLiveData(
    useService(EditorSettingService).editorSetting.settings$.selector(
      s => s.fullWidthLayout
    )
  );
  const canEdit = useGuard('Doc_Update', doc.id);
  const trashed = useLiveData(doc.meta$.selector(m => m.trash));
  const disabled = !canEdit || !!trashed;
  const stats = useStats(doc.blockSuiteDoc);
  const fullWidth = properties.pageWidth
    ? properties.pageWidth === 'fullWidth'
    : fullWidthDefault;

  return (
    <div className={styles.panel} data-testid="note-style-panel">
      <Choices
        legend="Style"
        items={STYLE_PRESETS}
        value={findPreset(properties.noteStyle).id}
        disabled={disabled}
        onChange={id => doc.record.setProperty('noteStyle', id)}
        swatch={p => p.light?.title}
      />
      <Choices
        legend="Font"
        items={FONTS}
        value={findFont(properties.noteFont).id}
        disabled={disabled}
        onChange={id => doc.record.setProperty('noteFont', id)}
      />
      <Choices
        legend="Cover"
        items={COVERS}
        value={findCover(properties.noteCover).id}
        disabled={disabled}
        onChange={id => doc.record.setProperty('noteCover', id)}
        swatch={c => c.background}
      />
      <Choices
        legend="Width"
        items={[
          { id: 'standard', label: 'Standard' },
          { id: 'fullWidth', label: 'Wide' },
        ]}
        value={fullWidth ? 'fullWidth' : 'standard'}
        disabled={disabled}
        onChange={id => doc.record.setProperty('pageWidth', id)}
      />
      <dl className={styles.stats} data-testid="note-stats">
        <dt>Words</dt>
        <dd data-testid="note-stats-words">{stats.words}</dd>
        <dt>Characters</dt>
        <dd data-testid="note-stats-characters">{stats.characters}</dd>
        <dt>Reading time</dt>
        <dd>{stats.readingMinutes} min</dd>
      </dl>
    </div>
  );
};
