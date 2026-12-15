import { useState, type CSSProperties } from 'react';
import { tokens } from '../tokens';
import type { TextFieldProps } from './TextField';

export const TextField = ({
  label,
  value,
  onChangeText,
  placeholder,
  secureTextEntry = false,
  showPasswordToggle = false,
  showPasswordLabel = 'Show',
  hidePasswordLabel = 'Hide',
  keyboardType = 'default',
}: TextFieldProps) => {
  const [isVisible, setIsVisible] = useState(false);
  const inputType = secureTextEntry
    ? isVisible
      ? 'text'
      : 'password'
    : keyboardType === 'email-address'
      ? 'email'
      : 'text';

  const containerStyle: CSSProperties = {
    marginBottom: tokens.spacing.md,
  };

  const labelStyle: CSSProperties = {
    display: 'block',
    fontFamily: `"Montserrat", -apple-system, BlinkMacSystemFont, sans-serif`,
    fontWeight: 600,
    fontSize: tokens.typography.size.xs,
    color: tokens.colors.label,
    marginBottom: tokens.spacing.xs,
  };

  const rowStyle: CSSProperties = {
    position: 'relative',
    display: 'flex',
    alignItems: 'center',
  };

  const inputStyle: CSSProperties = {
    width: '100%',
    boxSizing: 'border-box',
    padding:
      secureTextEntry && showPasswordToggle
        ? `11px 76px 11px ${tokens.spacing.md}px`
        : `11px ${tokens.spacing.md}px`,
    borderRadius: tokens.radius.md,
    border: `1px solid ${tokens.colors.border}`,
    backgroundColor: tokens.colors.surface,
    color: tokens.colors.text,
    fontFamily: `"Montserrat", -apple-system, BlinkMacSystemFont, sans-serif`,
    fontSize: tokens.typography.size.md,
  };

  const toggleStyle: CSSProperties = {
    position: 'absolute',
    right: 10,
    padding: '6px 8px',
    border: 'none',
    background: 'transparent',
    color: tokens.colors.primary,
    fontFamily: `"Montserrat", -apple-system, BlinkMacSystemFont, sans-serif`,
    fontWeight: 600,
    fontSize: tokens.typography.size.xs,
    cursor: 'pointer',
    touchAction: 'manipulation',
  };

  return (
    <div style={containerStyle}>
      <label style={labelStyle}>{label}</label>
      <div style={rowStyle}>
        <input
          type={inputType}
          value={value}
          onChange={(e) => onChangeText(e.target.value)}
          placeholder={placeholder}
          style={inputStyle}
        />
        {secureTextEntry && showPasswordToggle ? (
          <button
            type="button"
            onClick={() => setIsVisible((prev) => !prev)}
            style={toggleStyle}
          >
            {isVisible ? hidePasswordLabel : showPasswordLabel}
          </button>
        ) : null}
      </div>
    </div>
  );
};
