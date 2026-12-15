import { StyleSheet, Text, View } from 'react-native';
import { tokens } from '../tokens.js';

export interface ErrorBannerProps {
  message: string;
}

export const ErrorBanner = ({ message }: ErrorBannerProps) => {
  return (
    <View style={styles.container}>
      <Text style={styles.text}>{message}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: tokens.colors.errorBg,
    borderColor: tokens.colors.errorBorder,
    borderWidth: 1,
    borderRadius: tokens.radius.md,
    paddingVertical: 10,
    paddingHorizontal: tokens.spacing.md,
    marginBottom: tokens.spacing.md,
  },
  text: {
    color: tokens.colors.errorText,
    fontFamily: tokens.typography.fontFamily.semiBold,
    fontSize: tokens.typography.size.xs,
  },
});
