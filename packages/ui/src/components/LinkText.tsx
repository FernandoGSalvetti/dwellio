import { Pressable, StyleSheet, Text } from 'react-native';
import { tokens } from '../tokens';

export interface LinkTextProps {
  prefix?: string;
  actionLabel: string;
  onPress: () => void;
}

export const LinkText = ({ prefix, actionLabel, onPress }: LinkTextProps) => {
  return (
    <Pressable onPress={onPress} style={styles.wrap}>
      <Text style={styles.text}>
        {prefix !== undefined ? `${prefix} ` : ''}
        <Text style={styles.strong}>{actionLabel}</Text>
      </Text>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    paddingVertical: tokens.spacing.sm,
  },
  text: {
    fontFamily: tokens.typography.fontFamily.regular,
    fontSize: tokens.typography.size.sm,
    color: tokens.colors.muted,
  },
  strong: {
    fontFamily: tokens.typography.fontFamily.bold,
    color: tokens.colors.primary,
  },
});
