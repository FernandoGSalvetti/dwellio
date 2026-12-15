import { Pressable, StyleSheet, Text, View } from 'react-native';
import { tokens } from '../tokens';

export interface TaskItemCardProps {
  title: string;
  assigneeName: string;
  dueLabel: string;
  completed: boolean;
  overdue: boolean;
  onToggleComplete: () => void;
  onPress: () => void;
}

export const TaskItemCard = ({
  title,
  assigneeName,
  dueLabel,
  completed,
  overdue,
  onToggleComplete,
  onPress,
}: TaskItemCardProps) => {
  return (
    <View style={styles.card}>
      <Pressable
        onPress={onToggleComplete}
        style={[styles.check, completed ? styles.checkDone : null]}
        accessibilityRole="checkbox"
        accessibilityState={{ checked: completed }}
      >
        {completed ? <Text style={styles.checkMark}>✓</Text> : null}
      </Pressable>
      <Pressable onPress={onPress} style={styles.content}>
        <Text style={[styles.title, completed ? styles.titleDone : null]}>
          {title}
        </Text>
        <View style={styles.metaRow}>
          <Text style={styles.meta}>{assigneeName}</Text>
          <Text style={styles.meta}>•</Text>
          <Text style={[styles.meta, overdue && !completed ? styles.overdue : null]}>
            {dueLabel}
          </Text>
        </View>
      </Pressable>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: tokens.spacing.md,
    backgroundColor: tokens.colors.surface,
    borderWidth: 1,
    borderColor: tokens.colors.border,
    borderRadius: tokens.radius.card,
    padding: 14,
    marginBottom: 10,
  },
  check: {
    width: 22,
    height: 22,
    borderRadius: tokens.radius.pill,
    borderWidth: 2,
    borderColor: tokens.colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  checkDone: {
    backgroundColor: '#16A34A',
    borderColor: '#16A34A',
  },
  checkMark: {
    color: tokens.colors.white,
    fontFamily: tokens.typography.fontFamily.extraBold,
    fontSize: 12,
  },
  content: {
    flex: 1,
  },
  title: {
    fontFamily: tokens.typography.fontFamily.bold,
    fontSize: tokens.typography.size.md,
    color: tokens.colors.text,
    marginBottom: 4,
  },
  titleDone: {
    textDecorationLine: 'line-through',
    color: tokens.colors.muted,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexWrap: 'wrap',
  },
  meta: {
    fontFamily: tokens.typography.fontFamily.regular,
    fontSize: tokens.typography.size.xs,
    color: tokens.colors.muted,
  },
  overdue: {
    color: tokens.colors.errorText,
    fontFamily: tokens.typography.fontFamily.bold,
  },
});
