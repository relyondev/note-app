// note: preset style dokumen. Disimpan sebagai properti dokumen
// (noteStyle, noteFont, noteCover); klien AFFiNE stok mengabaikannya.
type Tone = { paper: string; title: string };

export const STYLE_PRESETS = [
  { id: 'plain', label: 'Plain', light: null, dark: null },
  {
    id: 'paper',
    label: 'Paper',
    light: { paper: '#faf6ec', title: '#6b4a12' },
    dark: { paper: '#1f1c15', title: '#e3c888' },
  },
  {
    id: 'pine',
    label: 'Pine',
    light: { paper: '#f1f7f4', title: '#0f6a55' },
    dark: { paper: '#121c19', title: '#7fd1ba' },
  },
  {
    id: 'sky',
    label: 'Sky',
    light: { paper: '#f2f5fb', title: '#24458f' },
    dark: { paper: '#131823', title: '#a9c1f5' },
  },
] as const satisfies ReadonlyArray<{
  id: string;
  label: string;
  light: Tone | null;
  dark: Tone | null;
}>;

export const FONTS = [
  { id: 'default', label: 'Default', family: null },
  { id: 'sans', label: 'Sans', family: 'var(--affine-font-sans-family)' },
  { id: 'serif', label: 'Serif', family: 'var(--affine-font-serif-family)' },
  { id: 'mono', label: 'Mono', family: 'var(--affine-font-mono-family)' },
] as const;

export const COVERS = [
  { id: 'none', label: 'None', background: null },
  {
    id: 'dawn',
    label: 'Dawn',
    background: 'linear-gradient(120deg, #f6d5a8, #e8a0a0 55%, #9d8bc4)',
  },
  {
    id: 'forest',
    label: 'Forest',
    background: 'linear-gradient(120deg, #0f4c3f, #2f8f72 60%, #b9dcae)',
  },
  {
    id: 'tide',
    label: 'Tide',
    background: 'linear-gradient(120deg, #172b57, #2f6f9f 60%, #9ed3d6)',
  },
] as const;

export const findPreset = (id?: string | null) =>
  STYLE_PRESETS.find(p => p.id === id) ?? STYLE_PRESETS[0];
export const findFont = (id?: string | null) =>
  FONTS.find(f => f.id === id) ?? FONTS[0];
export const findCover = (id?: string | null) =>
  COVERS.find(c => c.id === id) ?? COVERS[0];

/** CSS untuk viewport yang memuat penanda dokumen ini. */
export function styleCss(
  marker: string,
  style?: string | null,
  font?: string | null
) {
  const viewport = `.affine-page-viewport:has([data-note-doc="${marker}"])`;
  const preset = findPreset(style);
  const family = findFont(font).family;
  const rules: string[] = [];
  if (family) rules.push(`${viewport}{--affine-font-family:${family};}`);
  for (const [scope, tone] of [
    ['', preset.light],
    ["[data-theme='dark'] ", preset.dark],
  ] as const) {
    if (!tone) continue;
    rules.push(
      `${scope}${viewport}{background:${tone.paper};--affine-background-primary-color:${tone.paper};}`,
      `${scope}${viewport} doc-title .doc-title-container{color:${tone.title};}`
    );
  }
  return rules.join('\n');
}
