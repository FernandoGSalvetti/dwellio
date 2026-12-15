import type { CSSProperties } from 'react';
import { tokens } from '../tokens';
import type { SegmentedTabsProps } from './SegmentedTabs';

export const SegmentedTabs = <TValue extends string>({
  options,
  value,
  onChange,
}: SegmentedTabsProps<TValue>) => {
  const trackStyle: CSSProperties = {
    display: 'flex',
    flexDirection: 'row',
    backgroundColor: tokens.colors.tabTrack,
    padding: tokens.spacing.xs,
    borderRadius: tokens.radius.lg,
    gap: 6,
    marginBottom: tokens.spacing.lg,
  };

  return (
    <div style={trackStyle}>
      {options.map((option) => {
        const active = option.value === value;
        const tabStyle: CSSProperties = {
          flex: 1,
          padding: `${tokens.spacing.sm}px 0`,
          borderRadius: tokens.radius.sm,
          border: 'none',
          backgroundColor: active ? tokens.colors.surface : 'transparent',
          color: active ? tokens.colors.primary : tokens.colors.tabInactive,
          fontFamily: `"Montserrat", -apple-system, BlinkMacSystemFont, sans-serif`,
          fontWeight: 600,
          fontSize: tokens.typography.size.xs,
          cursor: 'pointer',
          touchAction: 'manipulation',
        };
        return (
          <button
            key={option.value}
            type="button"
            onClick={() => onChange(option.value)}
            style={tabStyle}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
};
