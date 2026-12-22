import { cssVarV2 } from '@toeverything/theme/v2';
import { style } from '@vanilla-extract/css';

export const body = style({
  flex: 1,
  width: '100%',
  overflow: 'auto',
  color: cssVarV2('text/primary'),
});

export const column = style({
  maxWidth: 960,
  margin: '0 auto',
  padding: '16px 24px 64px',
  display: 'flex',
  flexDirection: 'column',
  gap: 16,
});

export const toolbar = style({
  display: 'flex',
  alignItems: 'center',
  gap: 8,
  flexWrap: 'wrap',
});

export const month = style({
  flex: 1,
  margin: 0,
  fontSize: 20,
  fontWeight: 600,
});

export const button = style({
  minHeight: 32,
  padding: '0 12px',
  borderRadius: 8,
  border: `1px solid ${cssVarV2('layer/insideBorder/border')}`,
  background: 'transparent',
  color: 'inherit',
  cursor: 'pointer',
  fontSize: 13,
});

export const grid = style({
  display: 'grid',
  gridTemplateColumns: 'repeat(7, minmax(0, 1fr))',
  border: `1px solid ${cssVarV2('layer/insideBorder/border')}`,
  borderRadius: 8,
  overflow: 'hidden',
});

export const weekday = style({
  padding: '6px 8px',
  fontSize: 12,
  fontWeight: 600,
  color: cssVarV2('text/secondary'),
  borderBottom: `1px solid ${cssVarV2('layer/insideBorder/border')}`,
});

export const cell = style({
  minHeight: 84,
  padding: 6,
  border: 0,
  borderRight: `1px solid ${cssVarV2('layer/insideBorder/border')}`,
  borderBottom: `1px solid ${cssVarV2('layer/insideBorder/border')}`,
  background: 'transparent',
  color: 'inherit',
  textAlign: 'left',
  cursor: 'pointer',
  display: 'flex',
  flexDirection: 'column',
  gap: 4,
  selectors: {
    '&:hover': { background: cssVarV2('layer/background/hoverOverlay') },
    '&[data-outside="true"]': { color: cssVarV2('text/secondary'), opacity: 0.6 },
    '&[aria-pressed="true"]': {
      outline: '2px solid var(--note-accent)',
      outlineOffset: -2,
    },
  },
});

export const dayNumber = style({
  fontSize: 13,
  selectors: {
    '&[data-today="true"]': {
      background: 'var(--note-accent)',
      color: '#fff',
      borderRadius: 999,
      padding: '0 6px',
      alignSelf: 'flex-start',
    },
  },
});

export const chip = style({
  fontSize: 11,
  lineHeight: '16px',
  padding: '0 6px',
  borderRadius: 4,
  background: 'var(--note-accent-soft)',
  overflow: 'hidden',
  textOverflow: 'ellipsis',
  whiteSpace: 'nowrap',
});

export const dot = style({
  width: 6,
  height: 6,
  borderRadius: 999,
  background: 'var(--note-accent)',
  alignSelf: 'flex-end',
});

export const panel = style({
  border: `1px solid ${cssVarV2('layer/insideBorder/border')}`,
  borderRadius: 8,
  padding: 16,
  display: 'flex',
  flexDirection: 'column',
  gap: 8,
});

export const panelRow = style({
  display: 'flex',
  alignItems: 'center',
  gap: 8,
});

export const empty = style({
  margin: 0,
  color: cssVarV2('text/secondary'),
  fontSize: 14,
});
