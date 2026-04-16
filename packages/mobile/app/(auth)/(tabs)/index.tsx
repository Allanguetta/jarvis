import React, { useEffect, useCallback, useState } from 'react';
import {
  View,
  FlatList,
  RefreshControl,
  Pressable,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Text, Button, Card, Skeleton } from '@/components/ui';
import { CourseCard } from '@/components/course/CourseCard';
import { StatsCard } from '@/components/progress/StatsCard';
import { useCourseStore } from '@/stores/courseStore';
import { useProgressStore } from '@/stores/progressStore';
import { colors, spacing, radius } from '@/theme';

function DashboardSkeleton() {
  return (
    <View style={styles.skeletonContainer}>
      <Skeleton width="100%" height={88} radius={radius.lg} />
      <View style={styles.sectionHeader}>
        <Skeleton width={120} height={20} />
      </View>
      {[1, 2, 3].map((i) => (
        <Skeleton
          key={i}
          width="100%"
          height={110}
          radius={radius.lg}
          style={styles.skeletonCard}
        />
      ))}
    </View>
  );
}

function EmptyState() {
  return (
    <View style={styles.emptyContainer}>
      <View style={styles.emptyIcon}>
        <Ionicons name="school-outline" size={64} color={colors.muted} />
      </View>
      <Text variant="heading" color={colors.secondary} style={styles.emptyTitle}>
        Start learning
      </Text>
      <Text
        variant="body"
        color={colors.muted}
        style={styles.emptyDescription}
      >
        Create your first course and begin your study journey.
      </Text>
      <Button
        title="Explore courses"
        onPress={() => router.push('/(auth)/(tabs)/explore' as any)}
        style={styles.emptyButton}
      />
    </View>
  );
}

export default function DashboardScreen() {
  const { courses, loading: coursesLoading, fetchCourses } = useCourseStore();
  const { stats, loading: statsLoading, fetchStats } = useProgressStore();
  const [refreshing, setRefreshing] = useState(false);
  const [initialLoad, setInitialLoad] = useState(true);

  useEffect(() => {
    async function load() {
      await Promise.all([fetchCourses(), fetchStats()]);
      setInitialLoad(false);
    }
    load();
  }, [fetchCourses, fetchStats]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await Promise.all([fetchCourses(), fetchStats()]);
    setRefreshing(false);
  }, [fetchCourses, fetchStats]);

  const handleCoursePress = useCallback((course: any) => {
    router.push(`/course/${course.id}` as any);
  }, []);

  const isLoading = initialLoad && (coursesLoading || statsLoading);

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <Text variant="title" color={colors.accent}>
          StudyForge
        </Text>
        <Text variant="body" color={colors.secondary} style={styles.greeting}>
          Ready to learn something new?
        </Text>
      </View>

      {/* Create Course FAB */}
      <Pressable
        style={styles.fab}
        onPress={() => router.push('/(auth)/create-course' as any)}
      >
        <Ionicons name="add" size={28} color={colors.white} />
      </Pressable>

      {isLoading ? (
        <DashboardSkeleton />
      ) : (
        <FlatList
          data={courses}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={colors.accent}
              colors={[colors.accent]}
            />
          }
          ListHeaderComponent={
            <View>
              {stats && <StatsCard stats={stats} />}
              <View style={styles.sectionHeader}>
                <Text variant="heading">My Courses</Text>
                {courses.length > 0 && (
                  <View style={styles.countBadge}>
                    <Text variant="caption" color={colors.accent}>
                      {courses.length}
                    </Text>
                  </View>
                )}
              </View>
            </View>
          }
          renderItem={({ item }) => (
            <View style={styles.cardWrapper}>
              <CourseCard course={item} onPress={handleCoursePress} />
            </View>
          )}
          ListEmptyComponent={<EmptyState />}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  header: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
  },
  greeting: {
    marginTop: spacing.xs,
  },
  listContent: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xxl,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: spacing.lg,
    marginBottom: spacing.md,
  },
  countBadge: {
    backgroundColor: colors.accentLight,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs / 2,
    borderRadius: radius.full,
  },
  cardWrapper: {
    marginBottom: spacing.md,
  },
  skeletonContainer: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
  },
  skeletonCard: {
    marginTop: spacing.md,
  },
  emptyContainer: {
    alignItems: 'center',
    paddingTop: spacing.xxl + spacing.xl,
    paddingHorizontal: spacing.lg,
  },
  emptyIcon: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: colors.elevated,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.lg,
  },
  emptyTitle: {
    marginBottom: spacing.sm,
  },
  emptyDescription: {
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: spacing.lg,
  },
  emptyButton: {
    paddingHorizontal: spacing.xl,
  },
  fab: {
    position: 'absolute',
    bottom: spacing.lg,
    right: spacing.lg,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
    elevation: 5,
    shadowColor: colors.accent,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
});
