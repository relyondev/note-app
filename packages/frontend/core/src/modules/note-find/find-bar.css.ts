import { cssVarV2 } from '@toeverything/theme/v2';
import { style } from '@vanilla-extract/css';

export const bar = style({
  position: 'absolute',
  top: 8,
  right: 16,
  zIndex: 3,
  display: 'flex',
  alignItems: 'center',
  gap: 4,
  padding: 6,
  borderRadius: 10,
  border: `1px solid ${cssVarV2('layer/insideBorder/border')}`,
  background: cssVarV2('layer/background/overlayPanel'),
  boxShadow: 'var(--note-shadow-1)',
  maxWidth: 'calc(100% - 32px)',
  '@media': { print: { display: 'none' } },
});

export const input = style({
  width: 200,
  minWidth: 0,
  height: 28,
  padding: '0 8px',
  borderRadius: 6,
  border: `1px solid ${cssVarV2('input/border/default')}`,
  background: 'transparent',
  color: cssVarV2('text/primary'),
  fontSize: 14,
});

export const count = style({
  minWidth: 56,
  textAlign: 'center',
  fontSize: 12,
  fontVariantNumeric: 'tabular-nums',
  color: cssVarV2('text/secondary'),
});

export const toggle = style({
  height: 28,
  minWidth: 28,
  padding: '0 6px',
  border: 0,
  borderRadius: 6,
  background: 'transparent',
  color: cssVarV2('text/secondary'),
  fontSize: 12,
  cursor: 'pointer',
  selectors: {
    '&[aria-pressed="true"]': {
      background: 'var(--note-accent-soft)',
      color: cssVarV2('text/primary'),
    },
  },
});
