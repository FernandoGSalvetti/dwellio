import type { CSSProperties } from 'react';
import { tokens } from '../tokens';
import type { TaskItemCardProps } from './TaskItemCard';

export const TaskItemCard = ({
  title,
  assigneeName,
  dueLabel,
  completed,
  overdue,
  onToggleComplete,
  onPress,
}: TaskItemCardProps) => {
  const cardStyle: CSSProperties = {
    display: 'flex',
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: tokens.spacing.md,
    backgroundColor: tokens.colors.surface,
    border: `1px solid ${tokens.colors.border}`,
    borderRadius: tokens.radius.card,
    padding: 14,
    marginBottom: 10,
  };

  const checkStyle: CSSProperties = {
    width: 24,
    height: 24,
    borderRadius: tokens.radius.pill,
    border: `2px solid ${completed ? '#16A34A' : tokens.colors.primary}`,
    backgroundColor: completed ? '#16A34A' : 'transparent',
    color: tokens.colors.white,
    fontWeight: 800,
    fontSize: 12,
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
    cursor: 'pointer',
    touchAction: 'manipulation',
  };

  const bodyBtnStyle: CSSProperties = {
    flex: 1,
    border: 'none',
    background: 'transparent',
    padding: 0,
    textAlign: 'left',
    cursor: 'pointer',
    touchAction: 'manipulation',
  };

  const titleStyle: CSSProperties = {
    fontFamily: `"Montserrat", -apple-system, BlinkMacSystemFont, sans-serif`,
    fontWeight: 700,
    fontSize: tokens.typography.size.md,
    color: completed ? tokens.colors.muted : tokens.colors.text,
    textDecoration: completed ? 'line-through' : 'none',
    marginBottom: 4,
    display: 'block',
  };

  const metaStyle: CSSProperties = {
    fontFamily: `"Montserrat", -apple-system, BlinkMacSystemFont, sans-serif`,
    fontSize: tokens.typography.size.xs,
    color: tokens.colors.muted,
    display: 'flex',
    gap: 6,
    flexWrap: 'wrap',
  };

  return (
    <div style={cardStyle}>
      <button
        type="button"
        onClick={onToggleComplete}
        style={checkStyle}
        aria-label={title}
      >
        {completed ? '✓' : ''}
      </button>
      <button type="button" onClick={onPress} style={bodyBtnStyle}>
        <span style={titleStyle}>{title}</span>
        <span style={metaStyle}>
          <span>{assigneeName}</span>
          <span>•</span>
          <span
            style={{
              color:
                overdue && !completed
                  ? tokens.colors.errorText
                  : tokens.colors.muted,
              fontWeight: overdue && !completed ? 700 : 400,
            }}
          >
            {dueLabel}
          </span>
        </span>
      </button>
    </div>
  );
};
