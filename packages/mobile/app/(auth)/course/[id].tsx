import React, { useEffect, useState } from 'react';
import {
  View,
  ScrollView,
  Pressable,
  StyleSheet,
  SafeAreaView,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Text, ProgressBar, Skeleton, Card } from '@/components/ui';
import { TopicRow } from '@/components/course/TopicRow';
import { colors, spacing, radius } from '@/theme';
import { api } from '@/lib/api';

export default function CourseDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const [course, setCourse] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    api
      .getCourse(id)
      .then(setCourse)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [id]);

  const topics: any[] = course?.topics ?? [];
  const completedTopics = topics.filter(
    (t: any) => t.status === 'completed',
  ).length;
  const overallProgress = topics.length > 0 ? completedTopics / topics.length : 0;

  if (loading) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.header}>
          <Pressable onPress={() => router.back()} hitSlop={12}>
            <Ionicons name="arrow-back" size={24} color={colors.text} />
          </Pressable>
          <Skeleton width={180} height={22} />
          <View style={styles.headerSpacer} />
        </View>
        <View style={styles.body}>
          <Skeleton width="100%" height={16} />
          <Skeleton width="70%" height={16} />
          <View style={styles.skeletonGap} />
          <Skeleton width="100%" height={8} radius={4} />
          <View style={styles.skeletonGap} />
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} width="100%" height={90} radius={radius.md} style={styles.skeletonRow} />
          ))}
        </View>
      </SafeAreaView>
    );
  }

  if (!course) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.header}>
          <Pressable onPress={() => router.back()} hitSlop={12}>
            <Ionicons name="arrow-back" size={24} color={colors.text} />
          </Pressable>
          <Text variant="heading">Course not found</Text>
          <View style={styles.headerSpacer} />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} hitSlop={12}>
          <Ionicons name="arrow-back" size={24} color={colors.text} />
        </Pressable>
        <Text variant="heading" numberOfLines={1} style={styles.headerTitle}>
          {course.title}
        </Text>
        <View style={styles.headerSpacer} />
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <Text
          variant="body"
          color={colors.secondary}
          numberOfLines={3}
          style={styles.description}
        >
          {course.description}
        </Text>

        <View style={styles.progressSection}>
          <ProgressBar progress={overallProgress} />
          <Text variant="caption" color={colors.muted}>
            {completedTopics} of {topics.length} topics completed
          </Text>
        </View>

        {/* Course tools */}
        <View style={styles.courseTools}>
          <Pressable
            style={styles.courseToolBtn}
            onPress={() =>
              router.push({
                pathname: '/(auth)/study-chat/[courseId]',
                params: { courseId: id ?? '', courseTitle: course.title },
              } as any)
            }
          >
            <Ionicons name="chatbubbles" size={20} color={colors.accent} />
            <Text variant="caption" color={colors.secondary}>Study Chat</Text>
          </Pressable>
          <Pressable
            style={styles.courseToolBtn}
            onPress={() =>
              router.push({
                pathname: '/(auth)/review/[courseId]',
                params: { courseId: id ?? '', courseTitle: course.title },
              } as any)
            }
          >
            <Ionicons name="albums" size={20} color={colors.xp} />
            <Text variant="caption" color={colors.secondary}>Review</Text>
          </Pressable>
          <Pressable
            style={styles.courseToolBtn}
            onPress={() =>
              router.push({
                pathname: '/(auth)/knowledge-map/[courseId]',
                params: { courseId: id ?? '', courseTitle: course.title },
              } as any)
            }
          >
            <Ionicons name="map" size={20} color={colors.teal} />
            <Text variant="caption" color={colors.secondary}>Mastery</Text>
          </Pressable>
        </View>

        <View style={styles.topicsList}>
          {topics
            .sort((a: any, b: any) => a.order_index - b.order_index)
            .map((topic: any, idx: number) => (
              <TopicRow
                key={topic.id}
                topic={topic}
                index={idx + 1}
                onPress={(t) => {
                  if (t.status === 'locked') return;
                  router.push(`/topic/${t.id}?courseId=${id}` as any);
                }}
              />
            ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 4,
    gap: spacing.sm,
  },
  headerTitle: {
    flex: 1,
  },
  headerSpacer: {
    width: 24,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    padding: spacing.md,
    paddingBottom: spacing.xxl,
  },
  description: {
    lineHeight: 22,
    marginBottom: spacing.lg,
  },
  progressSection: {
    gap: spacing.xs + 2,
    marginBottom: spacing.lg,
  },
  courseTools: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginBottom: spacing.lg,
  },
  courseToolBtn: {
    flex: 1,
    alignItems: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.md,
    backgroundColor: colors.card,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  topicsList: {
    gap: spacing.sm,
  },
  body: {
    padding: spacing.md,
    gap: spacing.sm,
  },
  skeletonGap: {
    height: spacing.md,
  },
  skeletonRow: {
    marginTop: spacing.xs,
  },
});
