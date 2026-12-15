import { Pressable, StyleSheet, Text } from 'react-native';
import { tokens } from '../tokens';

export interface ChipButtonProps {
  label: string;
  onPress: () => void;
  selected?: boolean;
}

export const ChipButton = ({
  label,
  onPress,
  selected = false,
}: ChipButtonProps) => {
  return (
    <Pressable
      onPress={onPress}
      style={[styles.base, selected ? styles.selected : styles.unselected]}
    >
      <Text style={[styles.label, selected ? styles.selectedLabel : styles.unselectedLabel]}>
        {label}
      </Text>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  base: {
    paddingVertical: 7,
    paddingHorizontal: 12,
    borderRadius: tokens.radius.pill,
    borderWidth: 1,
  },
  selected: {
    backgroundColor: tokens.colors.primarySoft,
    borderColor: tokens.colors.primary,
  },
  unselected: {
    backgroundColor: tokens.colors.surface,
    borderColor: tokens.colors.border,
  },
  label: {
    fontFamily: tokens.typography.fontFamily.bold,
    fontSize: tokens.typography.size.xs,
  },
  selectedLabel: {
    color: tokens.colors.primary,
  },
  unselectedLabel: {
    color: tokens.colors.text,
  },
});
