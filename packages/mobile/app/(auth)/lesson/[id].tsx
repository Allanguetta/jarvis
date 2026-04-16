import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  ScrollView,
  Pressable,
  ActivityIndicator,
  StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Text, Button, Badge, Skeleton } from '@/components/ui';
import ContentBlockRenderer from '@/components/lesson/ContentBlockRenderer';
import { ConceptConnections } from '@/components/lesson/ConceptConnections';
import { api } from '@/lib/api';
import { colors, spacing, radius, typography } from '@/theme';

export default function LessonScreen() {
  const { id, courseId, topicId } = useLocalSearchParams<{
    id: string;
    courseId: string;
    topicId: string;
  }>();

  const [lesson, setLesson] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [completing, setCompleting] = useState(false);
  const [completed, setCompleted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    api
      .getLesson(id)
      .then(setLesson)
      .catch((err) => setError(err.message ?? 'Failed to load lesson'))
      .finally(() => setLoading(false));
  }, [id]);

  const handleComplete = useCallback(async () => {
    if (!id || !courseId || !topicId || completing) return;
    setCompleting(true);
    try {
      await api.completeLesson({ conceptId: id, courseId, topicId });
      setCompleted(true);
      setTimeout(() => router.back(), 1200);
    } catch {
      setError('Failed to complete lesson');
    } finally {
      setCompleting(false);
    }
  }, [id, courseId, topicId, completing]);

  const hasQuiz =
    lesson?.quiz_questions?.length > 0 || lesson?.has_quiz === true;

  const handleQuiz = useCallback(() => {
    router.push({
      pathname: '/(auth)/quiz/[topicId]',
      params: { topicId: topicId ?? '', courseId: courseId ?? '', conceptId: id ?? '' },
    } as any);
  }, [topicId, courseId, id]);

  // ── Loading state ───────────────────────────────────────────────────

  if (loading) {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <View style={styles.header}>
          <Pressable onPress={() => router.back()} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={22} color={colors.text} />
          </Pressable>
        </View>
        <View style={styles.loadingContainer}>
          <Skeleton width="60%" height={24} radius={radius.sm} />
          <Skeleton width="30%" height={16} radius={radius.sm} style={{ marginTop: spacing.sm }} />
          <Skeleton width="100%" height={120} radius={radius.md} style={{ marginTop: spacing.lg }} />
          <Skeleton width="100%" height={80} radius={radius.md} style={{ marginTop: spacing.md }} />
          <Skeleton width="100%" height={100} radius={radius.md} style={{ marginTop: spacing.md }} />
        </View>
      </SafeAreaView>
    );
  }

  // ── Error state ─────────────────────────────────────────────────────

  if (error && !lesson) {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <View style={styles.header}>
          <Pressable onPress={() => router.back()} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={22} color={colors.text} />
          </Pressable>
        </View>
        <View style={styles.centeredContainer}>
          <Ionicons name="alert-circle-outline" size={48} color={colors.error} />
          <Text variant="body" color={colors.secondary} style={{ marginTop: spacing.sm, textAlign: 'center' }}>
            {error}
          </Text>
          <Button title="Go back" variant="secondary" onPress={() => router.back()} style={{ marginTop: spacing.md }} />
        </View>
      </SafeAreaView>
    );
  }

  // ── Lesson content ──────────────────────────────────────────────────

  const blocks: any[] = lesson?.content_blocks ?? lesson?.blocks ?? [];

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color={colors.text} />
        </Pressable>
        <View style={styles.headerCenter}>
          <Text variant="heading" numberOfLines={1} style={styles.headerTitle}>
            {lesson?.title ?? lesson?.concept_title ?? 'Lesson'}
          </Text>
        </View>
        {lesson?.estimated_minutes ? (
          <Badge label={`${lesson.estimated_minutes} min`} color={colors.teal} />
        ) : (
          <View style={{ width: 48 }} />
        )}
      </View>

      {/* Completed toast */}
      {completed && (
        <View style={styles.toastBar}>
          <Ionicons name="checkmark-circle" size={20} color={colors.success} />
          <Text variant="body" color={colors.success} style={{ fontWeight: '600' }}>
            Lesson completed!
          </Text>
        </View>
      )}

      {/* Content */}
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {blocks.map((block: any, idx: number) => (
          <View key={block.id ?? idx} style={styles.blockWrapper}>
            <ContentBlockRenderer block={block} />
          </View>
        ))}

        {/* Concept Connections */}
        {id && (
          <ConceptConnections
            conceptId={id}
            onNavigate={(cId) =>
              router.push(`/lesson/${cId}?courseId=${courseId}&topicId=${topicId}` as any)
            }
          />
        )}

        {/* Learning tools */}
        <View style={styles.toolsSection}>
          <Text variant="heading" style={styles.toolsTitle}>
            Learning Tools
          </Text>
          <View style={styles.toolsGrid}>
            <Pressable
              style={styles.toolBtn}
              onPress={() =>
                router.push({
                  pathname: '/(auth)/lesson-chat/[conceptId]',
                  params: { conceptId: id ?? '', lessonTitle: lesson?.title ?? '' },
                } as any)
              }
            >
              <Ionicons name="chatbubbles" size={22} color={colors.accent} />
              <Text variant="caption" color={colors.secondary}>AI Tutor</Text>
            </Pressable>
            <Pressable
              style={styles.toolBtn}
              onPress={() =>
                router.push({
                  pathname: '/(auth)/exercises/[conceptId]',
                  params: { conceptId: id ?? '', courseId: courseId ?? '', lessonTitle: lesson?.title ?? '' },
                } as any)
              }
            >
              <Ionicons name="barbell" size={22} color={colors.teal} />
              <Text variant="caption" color={colors.secondary}>Exercises</Text>
            </Pressable>
            <Pressable
              style={styles.toolBtn}
              onPress={() =>
                router.push({
                  pathname: '/(auth)/teach-back/[conceptId]',
                  params: { conceptId: id ?? '', lessonTitle: lesson?.title ?? '' },
                } as any)
              }
            >
              <Ionicons name="school" size={22} color={colors.warning} />
              <Text variant="caption" color={colors.secondary}>Teach Back</Text>
            </Pressable>
            <Pressable
              style={styles.toolBtn}
              onPress={() =>
                router.push({
                  pathname: '/(auth)/discussions/[conceptId]',
                  params: { conceptId: id ?? '', lessonTitle: lesson?.title ?? '' },
                } as any)
              }
            >
              <Ionicons name="people" size={22} color={colors.coral} />
              <Text variant="caption" color={colors.secondary}>Discuss</Text>
            </Pressable>
          </View>
        </View>

        {/* Bottom spacer for sticky button */}
        <View style={{ height: 100 }} />
      </ScrollView>

      {/* Bottom action */}
      <View style={styles.bottomBar}>
        {hasQuiz ? (
          <Button title="Take Quiz" onPress={handleQuiz} style={styles.actionBtn} />
        ) : (
          <Button
            title={completed ? 'Completed' : 'Complete Lesson'}
            onPress={handleComplete}
            loading={completing}
            disabled={completed}
            style={styles.actionBtn}
          />
        )}
      </View>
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
    paddingVertical: spacing.sm + 2,
    gap: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.card,
  },
  headerCenter: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 16,
  },
  loadingContainer: {
    padding: spacing.lg,
  },
  centeredContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
  },
  toastBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.sm,
    backgroundColor: 'rgba(52, 211, 153, 0.1)',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: spacing.md,
    paddingTop: spacing.lg,
  },
  blockWrapper: {
    marginBottom: spacing.lg,
  },
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
    paddingBottom: spacing.lg,
    backgroundColor: colors.bg,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  actionBtn: {
    width: '100%',
  },
  toolsSection: {
    marginTop: spacing.md,
    gap: spacing.md,
  },
  toolsTitle: {
    marginBottom: spacing.xs,
  },
  toolsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    gap: spacing.sm,
  },
  toolBtn: {
    alignItems: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.sm,
    backgroundColor: colors.card,
    borderRadius: radius.md,
    flex: 1,
    borderWidth: 1,
    borderColor: colors.border,
  },
});
