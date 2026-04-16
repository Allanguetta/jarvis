import React, { useCallback, useEffect } from 'react';
import {
  View,
  ScrollView,
  Pressable,
  StyleSheet,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '@clerk/clerk-expo';
import { colors, spacing, radius, typography } from '@/theme';
import { Text, Card, ProgressBar, Button } from '@/components/ui';
import { useProgressStore } from '@/stores/progressStore';

const XP_PER_LEVEL = 1000;

function getLevelInfo(xp: number) {
  const level = Math.floor(xp / XP_PER_LEVEL) + 1;
  const currentLevelXP = xp % XP_PER_LEVEL;
  const progress = currentLevelXP / XP_PER_LEVEL;
  return { level, currentLevelXP, progress, nextLevelXP: XP_PER_LEVEL };
}

interface StatItemProps {
  icon: React.ComponentProps<typeof Ionicons>['name'];
  label: string;
  value: string | number;
  color: string;
}

function StatItem({ icon, label, value, color }: StatItemProps) {
  return (
    <Card style={styles.statCard}>
      <View style={[styles.statIconBg, { backgroundColor: `${color}18` }]}>
        <Ionicons name={icon} size={20} color={color} />
      </View>
      <Text variant="heading" style={styles.statValue}>
        {value}
      </Text>
      <Text variant="caption" color={colors.muted}>
        {label}
      </Text>
    </Card>
  );
}

const WEEKDAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

export default function ProfileScreen() {
  const profileRouter = useRouter();
  const { signOut } = useAuth();
  const { stats, profile, loading, fetchStats, fetchProfile } = useProgressStore();

  useEffect(() => {
    fetchStats();
    fetchProfile();
  }, []);

  const handleSignOut = useCallback(() => {
    Alert.alert('Sign Out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign Out',
        style: 'destructive',
        onPress: () => signOut(),
      },
    ]);
  }, [signOut]);

  const displayName = profile?.display_name || profile?.name || 'Student';
  const totalXP = stats?.total_xp ?? profile?.xp ?? 0;
  const levelInfo = getLevelInfo(totalXP);

  const totalCourses = stats?.total_courses ?? 0;
  const studyTime = stats?.study_time_minutes ?? 0;
  const questionsAnswered = stats?.questions_answered ?? 0;
  const accuracy = stats?.accuracy ?? 0;

  const currentStreak = stats?.current_streak ?? 0;
  const longestStreak = stats?.longest_streak ?? 0;
  const weeklyActivity: boolean[] = stats?.weekly_activity ?? Array(7).fill(false);

  const studyTimeDisplay =
    studyTime >= 60
      ? `${Math.floor(studyTime / 60)}h ${studyTime % 60}m`
      : `${studyTime}m`;

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <Text variant="title" style={styles.header}>
          Profile
        </Text>

        {/* User Info Card */}
        <Card style={styles.userCard}>
          <View style={styles.avatarContainer}>
            <View style={styles.avatar}>
              <Ionicons name="person" size={32} color={colors.accent} />
            </View>
          </View>

          <Text variant="heading" style={styles.userName}>
            {displayName}
          </Text>

          <View style={styles.levelBadge}>
            <Ionicons name="shield-outline" size={14} color={colors.xp} />
            <Text variant="caption" color={colors.xp} style={{ fontWeight: '700' }}>
              Level {levelInfo.level}
            </Text>
          </View>

          <View style={styles.xpSection}>
            <View style={styles.xpTextRow}>
              <Text variant="caption" color={colors.secondary}>
                {levelInfo.currentLevelXP} / {levelInfo.nextLevelXP} XP
              </Text>
              <Text variant="caption" color={colors.xp}>
                {totalXP} total
              </Text>
            </View>
            <ProgressBar progress={levelInfo.progress} color={colors.xp} height={8} />
          </View>
        </Card>

        {/* Stats Grid */}
        <View style={styles.statsGrid}>
          <StatItem
            icon="book-outline"
            label="Total Courses"
            value={totalCourses}
            color={colors.accent}
          />
          <StatItem
            icon="time-outline"
            label="Study Time"
            value={studyTimeDisplay}
            color={colors.teal}
          />
          <StatItem
            icon="help-circle-outline"
            label="Questions"
            value={questionsAnswered}
            color={colors.warning}
          />
          <StatItem
            icon="checkmark-circle-outline"
            label="Accuracy"
            value={`${Math.round(accuracy)}%`}
            color={colors.success}
          />
        </View>

        {/* Streak Section */}
        <Card style={styles.streakCard}>
          <View style={styles.streakHeader}>
            <Ionicons name="flame-outline" size={20} color={colors.coral} />
            <Text variant="heading">Streak</Text>
          </View>

          <View style={styles.streakNumbers}>
            <View style={styles.streakStat}>
              <Text variant="title" color={colors.coral}>
                {currentStreak}
              </Text>
              <Text variant="caption" color={colors.muted}>
                Current
              </Text>
            </View>
            <View style={styles.streakDivider} />
            <View style={styles.streakStat}>
              <Text variant="title" color={colors.secondary}>
                {longestStreak}
              </Text>
              <Text variant="caption" color={colors.muted}>
                Longest
              </Text>
            </View>
          </View>

          <View style={styles.weekRow}>
            {WEEKDAYS.map((day, idx) => {
              const active = weeklyActivity[idx] ?? false;
              return (
                <View key={idx} style={styles.weekDay}>
                  <View
                    style={[
                      styles.weekDot,
                      active ? styles.weekDotActive : styles.weekDotInactive,
                    ]}
                  />
                  <Text variant="caption" color={colors.muted}>
                    {day}
                  </Text>
                </View>
              );
            })}
          </View>
        </Card>

        {/* Settings */}
        <Card style={styles.settingsCard}>
          <Pressable
            style={styles.settingsRow}
            onPress={() => profileRouter.push('/(auth)/focus-settings' as any)}
          >
            <View style={[styles.settingsIconBg, { backgroundColor: `${colors.teal}18` }]}>
              <Ionicons name="timer-outline" size={20} color={colors.teal} />
            </View>
            <View style={{ flex: 1 }}>
              <Text variant="body" style={{ fontWeight: '500' }}>Focus Settings</Text>
              <Text variant="caption" color={colors.muted}>
                Session limits, breaks & daily goals
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={colors.muted} />
          </Pressable>
        </Card>

        {/* Sign Out */}
        <Button
          title="Sign Out"
          variant="secondary"
          onPress={handleSignOut}
          style={styles.signOutButton}
        />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  scrollContent: {
    paddingBottom: spacing.xxl,
  },
  header: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.md,
  },
  userCard: {
    marginHorizontal: spacing.lg,
    alignItems: 'center',
    paddingVertical: spacing.lg,
    gap: spacing.sm,
  },
  avatarContainer: {
    marginBottom: spacing.sm,
  },
  avatar: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: colors.accentLight,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: colors.accent,
  },
  userName: {
    fontSize: 20,
  },
  levelBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    backgroundColor: `${colors.xp}18`,
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.md,
    borderRadius: radius.full,
  },
  xpSection: {
    width: '100%',
    marginTop: spacing.sm,
    gap: spacing.xs,
  },
  xpTextRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: spacing.lg,
    marginTop: spacing.md,
    gap: spacing.md,
  },
  statCard: {
    width: '47%',
    flexGrow: 1,
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.md,
  },
  statIconBg: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statValue: {
    fontSize: 20,
  },
  streakCard: {
    marginHorizontal: spacing.lg,
    marginTop: spacing.md,
    gap: spacing.md,
  },
  streakHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  streakNumbers: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xl,
  },
  streakStat: {
    alignItems: 'center',
    gap: spacing.xs,
  },
  streakDivider: {
    width: 1,
    height: 40,
    backgroundColor: colors.border,
  },
  weekRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginTop: spacing.sm,
  },
  weekDay: {
    alignItems: 'center',
    gap: spacing.xs,
  },
  weekDot: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  weekDotActive: {
    backgroundColor: colors.coral,
  },
  weekDotInactive: {
    backgroundColor: colors.elevated,
  },
  settingsCard: {
    marginHorizontal: spacing.lg,
    marginTop: spacing.md,
  },
  settingsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  settingsIconBg: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  signOutButton: {
    marginHorizontal: spacing.lg,
    marginTop: spacing.lg,
    borderColor: colors.error,
  },
});
