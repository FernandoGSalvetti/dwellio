import type { ReactNode } from 'react';
import { SafeAreaView, ScrollView, StyleSheet, View } from 'react-native';
import { tokens } from '../tokens.js';

export interface ScreenContainerProps {
  children: ReactNode;
  footer?: ReactNode;
}

export const ScreenContainer = ({ children, footer }: ScreenContainerProps) => {
  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.body}>{children}</View>
        {footer !== undefined ? <View style={styles.footer}>{footer}</View> : null}
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: tokens.colors.bg,
  },
  scrollContent: {
    flexGrow: 1,
    padding: tokens.spacing.xl,
    justifyContent: 'space-between',
  },
  body: {
    width: '100%',
    maxWidth: 440,
    alignSelf: 'center',
  },
  footer: {
    width: '100%',
    maxWidth: 440,
    alignSelf: 'center',
    marginTop: tokens.spacing.lg,
  },
});
