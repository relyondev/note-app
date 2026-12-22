import { cssVarV2 } from '@toeverything/theme/v2';
import { style } from '@vanilla-extract/css';

export const body = style({
  flex: 1,
  width: '100%',
  overflow: 'auto',
  color: cssVarV2('text/primary'),
});

export const column = style({
  maxWidth: 720,
  margin: '0 auto',
  padding: '16px 24px 64px',
  display: 'flex',
  flexDirection: 'column',
  gap: 16,
});

export const toolbar = style({
  display: 'flex',
  alignItems: 'center',
  gap: 12,
  flexWrap: 'wrap',
});

export const tabs = style({
  display: 'flex',
  gap: 4,
  flex: 1,
});

export const tab = style({
  minHeight: 32,
  padding: '0 12px',
  borderRadius: 8,
  border: 0,
  background: 'transparent',
  color: cssVarV2('text/secondary'),
  cursor: 'pointer',
  fontSize: 14,
  selectors: {
    '&[aria-selected="true"]': {
      background: 'var(--note-accent-soft)',
      color: cssVarV2('text/primary'),
      fontWeight: 600,
    },
  },
});

export const toggle = style({
  minHeight: 32,
  padding: '0 12px',
  borderRadius: 8,
  border: `1px solid ${cssVarV2('layer/insideBorder/border')}`,
  background: 'transparent',
  fontSize: 13,
  color: cssVarV2('text/secondary'),
  cursor: 'pointer',
  selectors: {
    '&[aria-checked="true"]': {
      background: 'var(--note-accent-soft)',
      borderColor: 'var(--note-accent)',
      color: cssVarV2('text/primary'),
    },
  },
});

export const addButton = style({
  minHeight: 32,
  padding: '0 12px',
  borderRadius: 8,
  border: `1px solid ${cssVarV2('layer/insideBorder/border')}`,
  background: 'transparent',
  color: 'inherit',
  cursor: 'pointer',
  fontSize: 13,
});

export const groupTitle = style({
  margin: '12px 0 4px',
  fontSize: 12,
  fontWeight: 600,
  color: cssVarV2('text/secondary'),
  textTransform: 'uppercase',
  letterSpacing: '0.04em',
});

export const row = style({
  display: 'flex',
  alignItems: 'flex-start',
  gap: 10,
  padding: '6px 4px',
  borderRadius: 8,
  selectors: {
    '&:hover': { background: cssVarV2('layer/background/hoverOverlay') },
  },
});

export const check = style({
  flex: 'none',
  width: 20,
  height: 20,
  marginTop: 2,
  borderRadius: 5,
  border: `1.5px solid ${cssVarV2('icon/primary')}`,
  background: 'transparent',
  color: '#fff',
  cursor: 'pointer',
  display: 'inline-flex',
  alignItems: 'center',
  justifyContent: 'center',
  fontSize: 13,
  selectors: {
    '&[aria-checked="true"]': {
      background: 'var(--note-accent)',
      borderColor: 'var(--note-accent)',
    },
  },
});

export const text = style({
  flex: 1,
  minWidth: 0,
  border: 0,
  padding: 0,
  background: 'transparent',
  color: 'inherit',
  textAlign: 'left',
  font: 'inherit',
  lineHeight: '24px',
  cursor: 'pointer',
  selectors: {
    '&[data-checked="true"]': {
      color: cssVarV2('text/secondary'),
      textDecoration: 'line-through',
    },
  },
});

export const meta = style({
  display: 'inline-flex',
  gap: 6,
  flex: 'none',
  fontSize: 12,
  lineHeight: '24px',
  color: cssVarV2('text/secondary'),
});

export const overdue = style({ color: cssVarV2('status/error') });

export const empty = style({
  padding: '48px 0',
  textAlign: 'center',
  color: cssVarV2('text/secondary'),
});
