import type { CSSProperties } from 'react';
import { tokens } from '../tokens';
import type { LinkTextProps } from './LinkText';

export const LinkText = ({ prefix, actionLabel, onPress }: LinkTextProps) => {
  const buttonStyle: CSSProperties = {
    width: '100%',
    padding: `${tokens.spacing.sm}px 0`,
    border: 'none',
    background: 'transparent',
    textAlign: 'center',
    fontFamily: `"Montserrat", -apple-system, BlinkMacSystemFont, sans-serif`,
    fontSize: tokens.typography.size.sm,
    color: tokens.colors.muted,
    cursor: 'pointer',
    touchAction: 'manipulation',
  };

  const strongStyle: CSSProperties = {
    fontWeight: 700,
    color: tokens.colors.primary,
  };

  return (
    <button type="button" onClick={onPress} style={buttonStyle}>
      {prefix !== undefined ? `${prefix} ` : ''}
      <span style={strongStyle}>{actionLabel}</span>
    </button>
  );
};
