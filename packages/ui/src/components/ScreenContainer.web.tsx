import type { CSSProperties } from 'react';
import { tokens } from '../tokens';
import type { ScreenContainerProps } from './ScreenContainer';

export const ScreenContainer = ({ children, footer }: ScreenContainerProps) => {
  const outerStyle: CSSProperties = {
    minHeight: '100dvh',
    backgroundColor: tokens.colors.bg,
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'space-between',
    padding: tokens.spacing.xl,
    boxSizing: 'border-box',
    overflowY: 'auto',
  };

  const sectionStyle: CSSProperties = {
    width: '100%',
    maxWidth: 440,
    margin: '0 auto',
    display: 'flex',
    flexDirection: 'column',
  };

  const footerStyle: CSSProperties = {
    ...sectionStyle,
    marginTop: tokens.spacing.lg,
  };

  return (
    <div style={outerStyle}>
      <div style={sectionStyle}>{children}</div>
      {footer !== undefined ? <div style={footerStyle}>{footer}</div> : null}
    </div>
  );
};
