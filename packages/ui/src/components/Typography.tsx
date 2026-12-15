import type { ReactNode } from 'react';
import { StyleSheet, Text, type StyleProp, type TextStyle } from 'react-native';
import { tokens } from '../tokens.js';

export type TypographyVariant =
  | 'brand'
  | 'title'
  | 'subtitle'
  | 'label'
  | 'body'
  | 'code';

export interface TypographyProps {
  variant?: TypographyVariant;
  style?: StyleProp<TextStyle>;
  children: ReactNode;
}

export const Typography = ({
  variant = 'body',
  style,
  children,
}: TypographyProps) => {
  return <Text style={[styles[variant], style]}>{children}</Text>;
};

const styles = StyleSheet.create({
  brand: {
    fontFamily: tokens.typography.fontFamily.extraBold,
    fontSize: tokens.typography.size.brand,
    color: tokens.colors.primary,
    marginBottom: tokens.spacing.xs,
  },
  title: {
    fontFamily: tokens.typography.fontFamily.bold,
    fontSize: tokens.typography.size.lg,
    color: tokens.colors.text,
    marginBottom: 6,
  },
  subtitle: {
    fontFamily: tokens.typography.fontFamily.regular,
    fontSize: tokens.typography.size.sm,
    color: tokens.colors.muted,
    marginBottom: 18,
  },
  label: {
    fontFamily: tokens.typography.fontFamily.semiBold,
    fontSize: tokens.typography.size.xs,
    color: tokens.colors.label,
    marginBottom: tokens.spacing.xs,
  },
  body: {
    fontFamily: tokens.typography.fontFamily.regular,
    fontSize: tokens.typography.size.sm,
    color: tokens.colors.text,
  },
  code: {
    fontFamily: tokens.typography.fontFamily.extraBold,
    fontSize: tokens.typography.size.xl,
    letterSpacing: 3,
    color: tokens.colors.primary,
    textAlign: 'center',
  },
});
