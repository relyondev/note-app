import { cssVarV2 } from '@toeverything/theme/v2';
import { style } from '@vanilla-extract/css';

export const panel = style({
  display: 'flex',
  flexDirection: 'column',
  gap: 20,
  padding: '12px 16px',
  fontSize: 13,
  color: cssVarV2('text/primary'),
});

export const group = style({
  border: 0,
  margin: 0,
  padding: 0,
  display: 'flex',
  flexWrap: 'wrap',
  gap: 6,
});

export const legend = style({
  padding: 0,
  marginBottom: 8,
  color: cssVarV2('text/secondary'),
  fontSize: 12,
});

export const option = style({
  minHeight: 32,
  padding: '0 10px',
  display: 'inline-flex',
  alignItems: 'center',
  gap: 6,
  borderRadius: 8,
  border: `1px solid ${cssVarV2('layer/insideBorder/border')}`,
  background: 'transparent',
  color: 'inherit',
  cursor: 'pointer',
  selectors: {
    '&[aria-pressed="true"]': {
      borderColor: 'var(--note-accent)',
      background: 'var(--note-accent-soft)',
    },
    '&:disabled': { cursor: 'default', opacity: 0.5 },
  },
});

export const swatch = style({
  width: 14,
  height: 14,
  borderRadius: 4,
  border: `1px solid ${cssVarV2('layer/insideBorder/border')}`,
});

export const stats = style({
  display: 'grid',
  gridTemplateColumns: '1fr auto',
  gap: '6px 12px',
  margin: 0,
  fontVariantNumeric: 'tabular-nums',
});
