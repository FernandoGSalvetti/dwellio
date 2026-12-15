import { StyleSheet, Text, View } from 'react-native';
import { tokens } from '../tokens.js';

export interface AvatarProps {
  name: string;
}

export const Avatar = ({ name }: AvatarProps) => {
  const initial = name.trim().charAt(0).toUpperCase() || '?';
  return (
    <View style={styles.circle}>
      <Text style={styles.initial}>{initial}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  circle: {
    width: 26,
    height: 26,
    borderRadius: tokens.radius.pill,
    backgroundColor: tokens.colors.avatarBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  initial: {
    color: tokens.colors.primary,
    fontFamily: tokens.typography.fontFamily.bold,
    fontSize: tokens.typography.size.xs,
  },
});
