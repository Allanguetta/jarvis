import React from 'react';
import { Pressable, View, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Text } from '@/components/ui';
import { colors, spacing, radius } from '@/theme';

type ProgressStatus = 'not_started' | 'in_progress' | 'completed';

interface Concept {
  id: string;
  title: string;
  difficulty: number;
  estimated_minutes: number;
  mastery_level?: number;
  progress_status?: ProgressStatus;
}

interface LessonRowProps {
  concept: Concept;
  index: number;
  onPress: (concept: Concept) => void;
}

const DIFFICULTY_COLORS: Record<number, string> = {
  1: colors.success,
  2: colors.teal,
  3: colors.accent,
  4: colors.warning,
  5: colors.coral,
};

function getStatusIcon(status: ProgressStatus) {
  switch (status) {
    case 'not_started':
      return <Ionicons name="ellipse-outline" size={20} color={colors.muted} />;
    case 'in_progress':
      return <Ionicons name="half-circle-outline" size={20} color={colors.teal} />;
    case 'completed':
      return <Ionicons name="checkmark-circle" size={20} color={colors.success} />;
  }
}

function getDifficultyLabel(difficulty: number): string {
  const labels: Record<number, string> = {
    1: 'Easy',
    2: 'Moderate',
    3: 'Medium',
    4: 'Hard',
    5: 'Expert',
  };
  return labels[difficulty] ?? `Lvl ${difficulty}`;
}

export function LessonRow({ concept, index, onPress }: LessonRowProps) {
  const status: ProgressStatus = concept.progress_status ?? 'not_started';
  const diffColor = DIFFICULTY_COLORS[concept.difficulty] ?? colors.accent;

  return (
    <Pressable
      onPress={() => onPress(concept)}
      style={({ pressed }) => [
        styles.container,
        pressed && styles.pressed,
      ]}
    >
      <View style={styles.indexContainer}>
        <Text variant="caption" color={colors.secondary} style={styles.indexText}>
          {index}
        </Text>
      </View>

      <View style={styles.content}>
        <Text variant="body" numberOfLines={1} style={styles.title}>
          {concept.title}
        </Text>
        <View style={styles.meta}>
          <View style={[styles.diffBadge, { backgroundColor: `${diffColor}18` }]}>
            <Text variant="caption" color={diffColor}>
              {getDifficultyLabel(concept.difficulty)}
            </Text>
          </View>
          <Ionicons name="time-outline" size={13} color={colors.muted} />
          <Text variant="caption" color={colors.muted}>
            {concept.estimated_minutes} min
          </Text>
        </View>
      </View>

      <View style={styles.statusIcon}>{getStatusIcon(status)}</View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.card,
    borderRadius: radius.md,
    padding: spacing.md,
    gap: spacing.md,
  },
  pressed: {
    opacity: 0.8,
  },
  indexContainer: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.elevated,
    alignItems: 'center',
    justifyContent: 'center',
  },
  indexText: {
    fontWeight: '700',
    fontSize: 13,
  },
  content: {
    flex: 1,
    gap: spacing.xs,
  },
  title: {
    fontWeight: '600',
  },
  meta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs + 2,
  },
  diffBadge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: radius.full,
  },
  statusIcon: {
    paddingLeft: spacing.xs,
  },
});
