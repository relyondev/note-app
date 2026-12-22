import { cssVarV2 } from '@toeverything/theme/v2';
import { style } from '@vanilla-extract/css';

export const backdrop = style({
  position: 'fixed',
  inset: 0,
  zIndex: 1000,
  display: 'flex',
  alignItems: 'flex-start',
  justifyContent: 'center',
  paddingTop: '18vh',
  background: 'rgba(0, 0, 0, 0.32)',
});

export const dialog = style({
  width: 'min(480px, calc(100vw - 32px))',
  display: 'flex',
  flexDirection: 'column',
  gap: 12,
  padding: 16,
  borderRadius: 12,
  background: cssVarV2('layer/background/overlayPanel'),
  color: cssVarV2('text/primary'),
  border: `1px solid ${cssVarV2('layer/insideBorder/border')}`,
  boxShadow: '0 12px 40px rgba(0, 0, 0, 0.24)',
});

export const heading = style({ margin: 0, fontSize: 15, fontWeight: 600 });

export const input = style({
  font: 'inherit',
  fontSize: 15,
  padding: '8px 10px',
  borderRadius: 8,
  border: `1px solid ${cssVarV2('layer/insideBorder/border')}`,
  background: 'transparent',
  color: 'inherit',
});

export const dates = style({ display: 'flex', gap: 12, flexWrap: 'wrap' });

export const dateField = style({
  display: 'flex',
  flexDirection: 'column',
  gap: 4,
  fontSize: 12,
  color: cssVarV2('text/secondary'),
});

export const actions = style({
  display: 'flex',
  justifyContent: 'flex-end',
  gap: 8,
});

export const button = style({
  minHeight: 32,
  padding: '0 14px',
  borderRadius: 8,
  border: `1px solid ${cssVarV2('layer/insideBorder/border')}`,
  background: 'transparent',
  color: 'inherit',
  cursor: 'pointer',
  selectors: {
    '&:disabled': { opacity: 0.5, cursor: 'default' },
  },
});

export const primary = style({
  background: 'var(--note-accent)',
  borderColor: 'var(--note-accent)',
  color: '#fff',
});

export const error = style({
  margin: 0,
  fontSize: 12,
  color: cssVarV2('status/error'),
});
