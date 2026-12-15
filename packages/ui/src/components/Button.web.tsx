import type { CSSProperties } from 'react';
import { tokens } from '../tokens';
import type { ButtonProps } from './Button';

export const Button = ({
  label,
  onPress,
  variant = 'primary',
  loading = false,
  disabled = false,
}: ButtonProps) => {
  const isDisabled = disabled || loading;
  const isOutline = variant === 'outline';

  const style: CSSProperties = {
    width: '100%',
    padding: `${tokens.spacing.md}px ${tokens.spacing.lg}px`,
    borderRadius: tokens.radius.lg,
    border: isOutline ? `1px solid ${tokens.colors.primary}` : 'none',
    backgroundColor: isOutline ? 'transparent' : tokens.colors.primary,
    color: isOutline ? tokens.colors.primary : tokens.colors.white,
    fontFamily: `"Montserrat", -apple-system, BlinkMacSystemFont, sans-serif`,
    fontWeight: 700,
    fontSize: tokens.typography.size.md,
    minHeight: 46,
    cursor: isDisabled ? 'not-allowed' : 'pointer',
    opacity: isDisabled ? 0.6 : 1,
    touchAction: 'manipulation',
  };

  return (
    <button
      type="button"
      onClick={() => {
        if (!isDisabled) {
          onPress();
        }
      }}
      disabled={isDisabled}
      style={style}
    >
      {loading ? '...' : label}
    </button>
  );
};
