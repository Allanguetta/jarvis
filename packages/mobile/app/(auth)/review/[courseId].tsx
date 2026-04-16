import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Pressable,
  Animated,
  Dimensions,
  StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Text, Button, Card, Badge, Skeleton } from '@/components/ui';
import { api } from '@/lib/api';
import { colors, spacing, radius } from '@/theme';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

interface ReviewItem {
  concept_id: string;
  concept_title: string;
  topic_title?: string;
  question?: string;
  answer?: string;
  key_points?: string[];
  next_review?: string;
  interval?: number;
}

const QUALITY_LABELS = [
  { label: 'Again', color: colors.error, quality: 1, icon: 'close-circle' as const },
  { label: 'Hard', color: colors.coral, quality: 2, icon: 'alert-circle' as const },
  { label: 'Good', color: colors.warning, quality: 3, icon: 'checkmark-circle' as const },
  { label: 'Easy', color: colors.success, quality: 4, icon: 'star' as const },
];

export default function ReviewScreen() {
  const { courseId, courseTitle } = useLocalSearchParams<{
    courseId: string;
    courseTitle?: string;
  }>();

  const [queue, setQueue] = useState<ReviewItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [reviewed, setReviewed] = useState(0);
  const [flipAnim] = useState(new Animated.Value(0));

  useEffect(() => {
    if (!courseId) return;
    setLoading(true);
    api
      .getReviewQueue(courseId)
      .then((data) => setQueue(data.queue ?? data.items ?? data.concepts ?? []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [courseId]);

  const current = queue[currentIdx];
  const totalCards = queue.length;
  const done = currentIdx >= totalCards;

  const handleFlip = useCallback(() => {
    Animated.spring(flipAnim, {
      toValue: flipped ? 0 : 1,
      useNativeDriver: true,
      friction: 8,
      tension: 10,
    }).start();
    setFlipped((f) => !f);
  }, [flipped, flipAnim]);

  const handleRate = useCallback(
    async (quality: number) => {
      if (!current || !courseId) return;
      // Record review in background
      api.recordSRReview(current.concept_id, courseId, quality).catch(() => {});
      setReviewed((r) => r + 1);
      setFlipped(false);
      flipAnim.setValue(0);
      setCurrentIdx((i) => i + 1);
    },
    [current, courseId, flipAnim],
  );

  const frontInterpolate = flipAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '180deg'],
  });
  const backInterpolate = flipAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['180deg', '360deg'],
  });

  if (loading) {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <View style={styles.header}>
          <Pressable onPress={() => router.back()} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={22} color={colors.text} />
          </Pressable>
          <Text variant="heading" style={{ flex: 1, fontSize: 16 }}>Daily Review</Text>
          <View style={{ width: 36 }} />
        </View>
        <View style={styles.centered}>
          <Skeleton width={SCREEN_WIDTH - 64} height={300} radius={radius.lg} />
        </View>
      </SafeAreaView>
    );
  }

  if (totalCards === 0 || done) {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <View style={styles.header}>
          <Pressable onPress={() => router.back()} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={22} color={colors.text} />
          </Pressable>
          <Text variant="heading" style={{ flex: 1, fontSize: 16 }}>Daily Review</Text>
          <View style={{ width: 36 }} />
        </View>
        <View style={styles.centered}>
          <View style={styles.doneIcon}>
            <Ionicons name="checkmark-done-circle" size={64} color={colors.success} />
          </View>
          <Text variant="heading" style={{ marginTop: spacing.lg }}>
            {totalCards === 0 ? 'No cards due!' : 'All done!'}
          </Text>
          <Text variant="body" color={colors.secondary} style={{ textAlign: 'center', marginTop: spacing.sm }}>
            {totalCards === 0
              ? 'You have no concepts due for review right now. Keep studying!'
              : `You reviewed ${reviewed} card${reviewed !== 1 ? 's' : ''}. Great work!`}
          </Text>
          <Button title="Back to Course" onPress={() => router.back()} style={{ marginTop: spacing.xl }} />
        </View>
      </SafeAreaView>
    );
  }

  const frontContent = current?.question ?? current?.concept_title ?? '';
  const backContent =
    current?.answer ??
    current?.key_points?.join('\n\n') ??
    'No answer available';

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="close" size={22} color={colors.text} />
        </Pressable>
        <View style={{ flex: 1, alignItems: 'center' }}>
          <Text variant="heading" style={{ fontSize: 16 }}>Review</Text>
          <Text variant="caption" color={colors.muted}>
            {currentIdx + 1} of {totalCards}
          </Text>
        </View>
        <Badge label={`${reviewed} done`} color={colors.success} />
      </View>

      <View style={styles.progressRow}>
        <View style={styles.progressTrack}>
          <View style={[styles.progressFill, { width: `${((currentIdx + 1) / totalCards) * 100}%` }]} />
        </View>
      </View>

      {/* Flashcard */}
      <View style={styles.cardContainer}>
        <Pressable onPress={handleFlip} style={styles.cardPressable}>
          {/* Front */}
          <Animated.View
            style={[
              styles.flashcard,
              styles.flashcardFront,
              { transform: [{ rotateY: frontInterpolate }] },
            ]}
          >
            {current?.topic_title && (
              <Badge label={current.topic_title} color={colors.teal} />
            )}
            <Text variant="heading" style={styles.cardText}>
              {frontContent}
            </Text>
            <Text variant="caption" color={colors.muted} style={{ marginTop: 'auto' }}>
              Tap to reveal answer
            </Text>
          </Animated.View>

          {/* Back */}
          <Animated.View
            style={[
              styles.flashcard,
              styles.flashcardBack,
              { transform: [{ rotateY: backInterpolate }] },
            ]}
          >
            <Text variant="caption" color={colors.accent} style={{ fontWeight: '600' }}>
              ANSWER
            </Text>
            <Text variant="body" style={styles.cardText}>
              {backContent}
            </Text>
          </Animated.View>
        </Pressable>
      </View>

      {/* Rating buttons */}
      {flipped && (
        <View style={styles.ratingRow}>
          <Text variant="caption" color={colors.muted} style={{ textAlign: 'center', marginBottom: spacing.sm }}>
            How well did you remember?
          </Text>
          <View style={styles.ratingButtons}>
            {QUALITY_LABELS.map((q) => (
              <Pressable
                key={q.quality}
                onPress={() => handleRate(q.quality)}
                style={[styles.rateBtn, { borderColor: q.color }]}
              >
                <Ionicons name={q.icon} size={20} color={q.color} />
                <Text variant="caption" color={q.color} style={{ fontWeight: '600' }}>
                  {q.label}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>
      )}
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
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.xl },
  doneIcon: {
    width: 100, height: 100, borderRadius: 50,
    backgroundColor: 'rgba(52, 211, 153, 0.1)',
    alignItems: 'center', justifyContent: 'center',
  },
  progressRow: { paddingHorizontal: spacing.md, paddingVertical: spacing.sm },
  progressTrack: { height: 4, borderRadius: 2, backgroundColor: colors.elevated, overflow: 'hidden' },
  progressFill: { height: '100%', backgroundColor: colors.xp, borderRadius: 2 },
  cardContainer: {
    flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.md,
  },
  cardPressable: { width: SCREEN_WIDTH - 48, height: 320 },
  flashcard: {
    position: 'absolute', width: '100%', height: '100%',
    backgroundColor: colors.card, borderRadius: radius.lg,
    padding: spacing.lg, alignItems: 'center', justifyContent: 'center',
    gap: spacing.md, borderWidth: 1, borderColor: colors.border,
    backfaceVisibility: 'hidden',
  },
  flashcardFront: {},
  flashcardBack: { backgroundColor: colors.elevated },
  cardText: { textAlign: 'center', lineHeight: 26 },
  ratingRow: {
    paddingHorizontal: spacing.md, paddingBottom: spacing.lg,
  },
  ratingButtons: {
    flexDirection: 'row', justifyContent: 'space-around', gap: spacing.sm,
  },
  rateBtn: {
    flex: 1, alignItems: 'center', gap: spacing.xs,
    paddingVertical: spacing.sm + 2, borderRadius: radius.md,
    borderWidth: 1, backgroundColor: colors.card,
  },
});
