import React from 'react';
import { Pressable, View, ActivityIndicator, StyleSheet } from 'react-native';
import { Card, Text, ProgressBar, Badge } from '@/components/ui';
import { colors, spacing, radius } from '@/theme';

const ACCENT_COLORS: Record<string, string> = {
  gold: '#FBBF24',
  blue: '#60A5FA',
  green: '#34D399',
  purple: '#A78BFA',
  red: '#F87171',
};

interface Course {
  id: string;
  title: string;
  description: string;
  total_concepts: number;
  completed_concepts: number;
  status: 'generating' | 'active' | 'completed';
  cover_color: string;
}

interface CourseCardProps {
  course: Course;
  onPress: (course: Course) => void;
}

function getStatusBadge(status: Course['status']) {
  switch (status) {
    case 'generating':
      return { label: 'Generating', color: colors.warning };
    case 'active':
      return { label: 'Active', color: colors.teal };
    case 'completed':
      return { label: 'Completed', color: colors.success };
  }
}

export function CourseCard({ course, onPress }: CourseCardProps) {
  const accentColor = ACCENT_COLORS[course.cover_color] ?? colors.accent;
  const progress =
    course.total_concepts > 0
      ? course.completed_concepts / course.total_concepts
      : 0;
  const badge = getStatusBadge(course.status);

  return (
    <Pressable
      onPress={() => onPress(course)}
      style={({ pressed }) => [pressed && styles.pressed]}
    >
      <Card style={styles.card}>
        <View style={[styles.accentStrip, { backgroundColor: accentColor }]} />

        <View style={styles.content}>
          <View style={styles.header}>
            <Text variant="heading" numberOfLines={1} style={styles.title}>
              {course.title}
            </Text>
            <View style={styles.badgeRow}>
              {course.status === 'generating' && (
                <ActivityIndicator
                  size="small"
                  color={colors.warning}
                  style={styles.spinner}
                />
              )}
              <Badge label={badge.label} color={badge.color} />
            </View>
          </View>

          <Text
            variant="caption"
            color={colors.secondary}
            numberOfLines={1}
            style={styles.description}
          >
            {course.description}
          </Text>

          <View style={styles.progressSection}>
            <ProgressBar progress={progress} color={accentColor} />
            <Text variant="caption" color={colors.muted} style={styles.caption}>
              {course.completed_concepts} of {course.total_concepts} lessons
            </Text>
          </View>
        </View>
      </Card>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    padding: 0,
    overflow: 'hidden',
  },
  pressed: {
    opacity: 0.85,
  },
  accentStrip: {
    width: 5,
    borderTopLeftRadius: radius.lg,
    borderBottomLeftRadius: radius.lg,
  },
  content: {
    flex: 1,
    padding: spacing.md,
    gap: spacing.sm,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  title: {
    flex: 1,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  spinner: {
    marginRight: spacing.xs,
  },
  description: {
    lineHeight: 18,
  },
  progressSection: {
    gap: spacing.xs + 2,
  },
  caption: {
    marginTop: 2,
  },
});
