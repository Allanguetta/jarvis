import React, { useEffect, useState } from 'react';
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
import { Text, Card, Badge, ProgressBar, Skeleton } from '@/components/ui';
import { api } from '@/lib/api';
import { colors, spacing, radius } from '@/theme';

interface ConceptNode {
  concept_id: string;
  concept_title: string;
  topic_title?: string;
  mastery: number; // 0-1
  status: 'not_started' | 'learning' | 'reviewing' | 'mastered';
  next_review?: string;
  attempts?: number;
}

const STATUS_CONFIG: Record<string, { color: string; label: string; icon: React.ComponentProps<typeof Ionicons>['name'] }> = {
  not_started: { color: colors.muted, label: 'Not Started', icon: 'ellipse-outline' },
  learning: { color: colors.warning, label: 'Learning', icon: 'book-outline' },
  reviewing: { color: colors.accent, label: 'Reviewing', icon: 'refresh-outline' },
  mastered: { color: colors.success, label: 'Mastered', icon: 'checkmark-circle' },
};

export default function KnowledgeMapScreen() {
  const { courseId, courseTitle } = useLocalSearchParams<{
    courseId: string;
    courseTitle?: string;
  }>();

  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!courseId) return;
    setLoading(true);
    api
      .getKnowledgeMap(courseId)
      .then(setData)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [courseId]);

  const concepts: ConceptNode[] = data?.concepts ?? data?.nodes ?? [];
  const overall = data?.overall_mastery ?? data?.averageMastery ?? 0;
  const masteredCount = concepts.filter((c) => c.status === 'mastered').length;
  const learningCount = concepts.filter((c) => c.status === 'learning' || c.status === 'reviewing').length;

  // Group by topic
  const grouped: Record<string, ConceptNode[]> = {};
  for (const c of concepts) {
    const topic = c.topic_title ?? 'General';
    if (!grouped[topic]) grouped[topic] = [];
    grouped[topic].push(c);
  }

  if (loading) {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <View style={styles.header}>
          <Pressable onPress={() => router.back()} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={22} color={colors.text} />
          </Pressable>
          <Text variant="heading" style={{ flex: 1, fontSize: 16 }}>Knowledge Map</Text>
          <View style={{ width: 36 }} />
        </View>
        <View style={{ padding: spacing.md, gap: spacing.md }}>
          <Skeleton width="100%" height={100} radius={radius.lg} />
          <Skeleton width="100%" height={60} radius={radius.md} />
          <Skeleton width="100%" height={60} radius={radius.md} />
          <Skeleton width="100%" height={60} radius={radius.md} />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color={colors.text} />
        </Pressable>
        <View style={{ flex: 1 }}>
          <Text variant="heading" numberOfLines={1} style={{ fontSize: 16 }}>
            Knowledge Map
          </Text>
          {courseTitle && <Text variant="caption" color={colors.muted}>{courseTitle}</Text>}
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Overall summary */}
        <Card style={styles.summaryCard}>
          <View style={styles.summaryHeader}>
            <View style={[styles.summaryCircle, { borderColor: overall >= 0.7 ? colors.success : colors.accent }]}>
              <Text variant="title" color={overall >= 0.7 ? colors.success : colors.accent}>
                {Math.round(overall * 100)}%
              </Text>
            </View>
            <View style={styles.summaryStats}>
              <View style={styles.statRow}>
                <Ionicons name="checkmark-circle" size={16} color={colors.success} />
                <Text variant="body">{masteredCount} mastered</Text>
              </View>
              <View style={styles.statRow}>
                <Ionicons name="book" size={16} color={colors.warning} />
                <Text variant="body">{learningCount} in progress</Text>
              </View>
              <View style={styles.statRow}>
                <Ionicons name="ellipse-outline" size={16} color={colors.muted} />
                <Text variant="body">{concepts.length - masteredCount - learningCount} not started</Text>
              </View>
            </View>
          </View>
          <ProgressBar progress={overall} color={colors.success} height={8} />
        </Card>

        {/* Grouped concepts */}
        {Object.entries(grouped).map(([topicTitle, topicConcepts]) => (
          <View key={topicTitle} style={styles.topicGroup}>
            <Text variant="heading" style={styles.topicLabel}>
              {topicTitle}
            </Text>
            {topicConcepts.map((concept) => {
              const cfg = STATUS_CONFIG[concept.status] ?? STATUS_CONFIG.not_started;
              return (
                <Card key={concept.concept_id} style={styles.conceptCard}>
                  <View style={styles.conceptRow}>
                    <Ionicons name={cfg.icon} size={20} color={cfg.color} />
                    <View style={{ flex: 1, gap: spacing.xs }}>
                      <Text variant="body" numberOfLines={1} style={{ fontWeight: '500' }}>
                        {concept.concept_title}
                      </Text>
                      <ProgressBar progress={concept.mastery} color={cfg.color} height={4} />
                    </View>
                    <Text variant="caption" color={cfg.color} style={{ fontWeight: '600' }}>
                      {Math.round(concept.mastery * 100)}%
                    </Text>
                  </View>
                </Card>
              );
            })}
          </View>
        ))}

        {concepts.length === 0 && (
          <View style={styles.emptyState}>
            <Ionicons name="map-outline" size={48} color={colors.muted} />
            <Text variant="body" color={colors.muted} style={{ textAlign: 'center' }}>
              Start studying to see your knowledge map grow.
            </Text>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  header: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: spacing.md, paddingVertical: spacing.sm + 2,
    gap: spacing.sm, borderBottomWidth: 1, borderBottomColor: colors.border,
  },
  backBtn: {
    width: 36, height: 36, borderRadius: radius.sm,
    alignItems: 'center', justifyContent: 'center', backgroundColor: colors.card,
  },
  content: { padding: spacing.md, paddingBottom: spacing.xxl, gap: spacing.md },
  summaryCard: { gap: spacing.md, paddingVertical: spacing.lg },
  summaryHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg },
  summaryCircle: {
    width: 90, height: 90, borderRadius: 45, borderWidth: 3,
    alignItems: 'center', justifyContent: 'center', backgroundColor: colors.elevated,
  },
  summaryStats: { flex: 1, gap: spacing.sm },
  statRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  topicGroup: { gap: spacing.sm },
  topicLabel: { marginBottom: spacing.xs },
  conceptCard: { paddingVertical: spacing.sm + 2 },
  conceptRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  emptyState: {
    alignItems: 'center', paddingTop: spacing.xxl * 2, gap: spacing.md,
    paddingHorizontal: spacing.xl,
  },
});
