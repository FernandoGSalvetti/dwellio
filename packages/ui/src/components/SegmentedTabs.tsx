import { Pressable, StyleSheet, Text, View } from 'react-native';
import { tokens } from '../tokens.js';

export interface SegmentedTabOption<TValue extends string> {
  value: TValue;
  label: string;
}

export interface SegmentedTabsProps<TValue extends string> {
  options: readonly SegmentedTabOption<TValue>[];
  value: TValue;
  onChange: (value: TValue) => void;
}

export const SegmentedTabs = <TValue extends string>({
  options,
  value,
  onChange,
}: SegmentedTabsProps<TValue>) => {
  return (
    <View style={styles.track}>
      {options.map((option) => {
        const active = option.value === value;
        return (
          <Pressable
            key={option.value}
            onPress={() => onChange(option.value)}
            style={[styles.tab, active ? styles.activeTab : null]}
          >
            <Text style={[styles.label, active ? styles.activeLabel : null]}>
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  track: {
    flexDirection: 'row',
    backgroundColor: tokens.colors.tabTrack,
    padding: tokens.spacing.xs,
    borderRadius: tokens.radius.lg,
    gap: 6,
    marginBottom: tokens.spacing.lg,
  },
  tab: {
    flex: 1,
    paddingVertical: tokens.spacing.sm,
    borderRadius: tokens.radius.sm,
    alignItems: 'center',
  },
  activeTab: {
    backgroundColor: tokens.colors.surface,
  },
  label: {
    fontFamily: tokens.typography.fontFamily.semiBold,
    fontSize: tokens.typography.size.xs,
    color: tokens.colors.tabInactive,
  },
  activeLabel: {
    color: tokens.colors.primary,
  },
});
