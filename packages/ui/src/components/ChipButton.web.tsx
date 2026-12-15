import type { CSSProperties } from 'react';
import { tokens } from '../tokens';
import type { ChipButtonProps } from './ChipButton';

export const ChipButton = ({
  label,
  onPress,
  selected = false,
}: ChipButtonProps) => {
  const style: CSSProperties = {
    padding: '7px 12px',
    borderRadius: tokens.radius.pill,
    border: `1px solid ${selected ? tokens.colors.primary : tokens.colors.border}`,
    backgroundColor: selected ? tokens.colors.primarySoft : tokens.colors.surface,
    color: selected ? tokens.colors.primary : tokens.colors.text,
    fontFamily: `"Montserrat", -apple-system, BlinkMacSystemFont, sans-serif`,
    fontWeight: 700,
    fontSize: tokens.typography.size.xs,
    cursor: 'pointer',
    touchAction: 'manipulation',
  };

  return (
    <button type="button" onClick={onPress} style={style}>
      {label}
    </button>
  );
};
