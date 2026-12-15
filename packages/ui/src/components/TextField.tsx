import { useState } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type KeyboardTypeOptions,
} from 'react-native';
import { tokens } from '../tokens';
import { Typography } from './Typography';

export interface TextFieldProps {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  placeholder?: string;
  secureTextEntry?: boolean;
  showPasswordToggle?: boolean;
  showPasswordLabel?: string;
  hidePasswordLabel?: string;
  autoCapitalize?: 'none' | 'sentences' | 'words' | 'characters';
  keyboardType?: KeyboardTypeOptions;
}

export const TextField = ({
  label,
  value,
  onChangeText,
  placeholder,
  secureTextEntry = false,
  showPasswordToggle = false,
  showPasswordLabel = 'Show',
  hidePasswordLabel = 'Hide',
  autoCapitalize = 'none',
  keyboardType = 'default',
}: TextFieldProps) => {
  const [isVisible, setIsVisible] = useState(false);
  const effectiveSecure = secureTextEntry && !isVisible;

  return (
    <View style={styles.container}>
      <Typography variant="label">{label}</Typography>
      <View style={styles.inputRow}>
        <TextInput
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={tokens.colors.muted}
          secureTextEntry={effectiveSecure}
          autoCapitalize={autoCapitalize}
          keyboardType={keyboardType}
          style={[
            styles.input,
            secureTextEntry && showPasswordToggle ? styles.inputWithToggle : null,
          ]}
        />
        {secureTextEntry && showPasswordToggle ? (
          <Pressable
            onPress={() => setIsVisible((prev) => !prev)}
            style={styles.toggleButton}
            accessibilityRole="button"
            accessibilityLabel={isVisible ? hidePasswordLabel : showPasswordLabel}
          >
            <Text style={styles.toggleText}>
              {isVisible ? hidePasswordLabel : showPasswordLabel}
            </Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: tokens.spacing.md,
  },
  inputRow: {
    position: 'relative',
    justifyContent: 'center',
  },
  input: {
    width: '100%',
    paddingVertical: 11,
    paddingHorizontal: tokens.spacing.md,
    borderRadius: tokens.radius.md,
    borderWidth: 1,
    borderColor: tokens.colors.border,
    backgroundColor: tokens.colors.surface,
    color: tokens.colors.text,
    fontFamily: tokens.typography.fontFamily.regular,
    fontSize: tokens.typography.size.md,
  },
  inputWithToggle: {
    paddingRight: 76,
  },
  toggleButton: {
    position: 'absolute',
    right: 10,
    paddingVertical: 6,
    paddingHorizontal: 8,
  },
  toggleText: {
    color: tokens.colors.primary,
    fontFamily: tokens.typography.fontFamily.semiBold,
    fontSize: tokens.typography.size.xs,
  },
});
