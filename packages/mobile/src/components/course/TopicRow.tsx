import React from 'react';
import { Pressable, View, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Text, ProgressBar } from '@/components/ui';
import { colors, spacing, radius } from '@/theme';

type TopicStatus = 'locked' | 'available' | 'in_progress' | 'completed';

interface Topic {
  id: string;
  title: string;
  description: string;
  status: TopicStatus;
  total_concepts: number;
  completed_concepts: number;
  order_index: number;
}

interface TopicRowProps {
  topic: Topic;
  index: number;
  onPress: (topic: Topic) => void;
}

const STATUS_COLORS: Record<TopicStatus, string> = {
  locked: colors.muted,
  available: colors.accent,
  in_progress: colors.teal,
  completed: colors.success,
};

function getTrailingIcon(status: TopicStatus) {
  switch (status) {
    case 'locked':
      return <Ionicons name="lock-closed" size={18} color={colors.muted} />;
    case 'available':
    case 'in_progress':
      return <Ionicons name="chevron-forward" size={20} color={colors.secondary} />;
    case 'completed':
      return <Ionicons name="checkmark-circle" size={20} color={colors.success} />;
  }
}

export function TopicRow({ topic, index, onPress }: TopicRowProps) {
  const isLocked = topic.status === 'locked';
  const circleColor = STATUS_COLORS[topic.status];
  const progress =
    topic.total_concepts > 0
      ? topic.completed_concepts / topic.total_concepts
      : 0;

  return (
    <Pressable
      onPress={() => onPress(topic)}
      disabled={isLocked}
      style={({ pressed }) => [
        styles.container,
        isLocked && styles.dimmed,
        pressed && !isLocked && styles.pressed,
      ]}
    >
      <View style={[styles.circle, { backgroundColor: circleColor }]}>
        <Text variant="caption" color={colors.white} style={styles.circleText}>
          {index}
        </Text>
      </View>

      <View style={styles.middle}>
        <Text variant="body" numberOfLines={1} style={styles.title}>
          {topic.title}
        </Text>
        <Text variant="caption" color={colors.secondary} numberOfLines={1}>
          {topic.description}
        </Text>
        <Text variant="caption" color={colors.muted} style={styles.progressText}>
          {topic.completed_concepts}/{topic.total_concepts} completed
        </Text>
        <ProgressBar
          progress={progress}
          color={circleColor}
          height={4}
        />
      </View>

      <View style={styles.trailing}>{getTrailingIcon(topic.status)}</View>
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
  dimmed: {
    opacity: 0.5,
  },
  pressed: {
    opacity: 0.8,
  },
  circle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  circleText: {
    fontWeight: '700',
    fontSize: 14,
  },
  middle: {
    flex: 1,
    gap: spacing.xs,
  },
  title: {
    fontWeight: '600',
  },
  progressText: {
    marginTop: 2,
  },
  trailing: {
    paddingLeft: spacing.xs,
  },
});
