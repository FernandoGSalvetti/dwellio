import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { tokens } from '../tokens.js';

export interface CardProps {
  children: ReactNode;
}

export const Card = ({ children }: CardProps) => {
  return <View style={styles.card}>{children}</View>;
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: tokens.colors.surface,
    borderWidth: 1,
    borderColor: tokens.colors.border,
    borderRadius: tokens.radius.card,
    padding: tokens.spacing.lg,
    marginBottom: 14,
  },
});
