import React from 'react';
import { View, StyleSheet } from 'react-native';
import { Card, Text } from '@/components/ui';
import { colors, spacing } from '@/theme';

interface Stats {
  profile: {
    xp: number;
    level: number;
    streak_days: number;
  };
  courses: {
    total: number;
    active: number;
    completed: number;
  };
  sessions: {
    total_seconds: number;
  };
}

interface StatsCardProps {
  stats: Stats;
}

function formatStudyTime(totalSeconds: number): string {
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  if (hours > 0) {
    return `${hours}h ${minutes}m`;
  }
  return `${minutes}m`;
}

function StatItem({
  value,
  label,
}: {
  value: string;
  label: string;
}) {
  return (
    <View style={styles.statItem}>
      <Text variant="heading" color={colors.text} style={styles.statValue}>
        {value}
      </Text>
      <Text variant="label" color={colors.muted}>
        {label}
      </Text>
    </View>
  );
}

export function StatsCard({ stats }: StatsCardProps) {
  return (
    <Card style={styles.card}>
      <StatItem value={String(stats.profile.level)} label="Level" />
      <View style={styles.divider} />
      <StatItem value={String(stats.profile.xp)} label="XP" />
      <View style={styles.divider} />
      <StatItem
        value={`${stats.profile.streak_days}\u{1F525}`}
        label="Streak"
      />
      <View style={styles.divider} />
      <StatItem
        value={formatStudyTime(stats.sessions.total_seconds)}
        label="Study Time"
      />
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    backgroundColor: colors.elevated,
    borderColor: colors.accentGlow,
    borderWidth: 1,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.sm,
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
    gap: spacing.xs,
  },
  statValue: {
    fontSize: 20,
    fontWeight: '700',
  },
  divider: {
    width: 1,
    height: 28,
    backgroundColor: colors.border,
  },
});
