import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  ScrollView,
  Pressable,
  StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Text, Button, Skeleton } from '@/components/ui';
import { api } from '@/lib/api';
import { colors, spacing, radius, typography } from '@/theme';

const OPTION_LETTERS = ['A', 'B', 'C', 'D'] as const;

export default function QuizScreen() {
  const { topicId, courseId, conceptId } = useLocalSearchParams<{
    topicId: string;
    courseId: string;
    conceptId?: string;
  }>();

  const [questions, setQuestions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Quiz state
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [revealed, setRevealed] = useState(false);
  const [showResults, setShowResults] = useState(false);

  useEffect(() => {
    if (!conceptId && !topicId) return;
    setLoading(true);
    const fetchId = conceptId ?? topicId ?? '';
    api
      .getConceptQuiz(fetchId)
      .then((data) => setQuestions(data.questions ?? []))
      .catch((err) => setError(err.message ?? 'Failed to load quiz'))
      .finally(() => setLoading(false));
  }, [conceptId, topicId]);

  const currentQ = questions[currentIndex];
  const totalQuestions = questions.length;
  const selected = answers[currentIndex] ?? null;

  const correctAnswer: string | undefined =
    currentQ?.correct_answer ?? currentQ?.correctAnswer ?? currentQ?.answer;

  const isCorrect = selected === correctAnswer;

  const handleSelect = useCallback(
    (option: string) => {
      if (revealed) return;
      setAnswers((prev) => ({ ...prev, [currentIndex]: option }));
      setRevealed(true);
    },
    [currentIndex, revealed],
  );

  const handleNext = useCallback(() => {
    if (currentIndex + 1 >= totalQuestions) {
      setShowResults(true);
    } else {
      setCurrentIndex((i) => i + 1);
      setRevealed(false);
    }
  }, [currentIndex, totalQuestions]);

  const score = questions.reduce((acc, q, idx) => {
    const correct = q.correct_answer ?? q.correctAnswer ?? q.answer;
    return acc + (answers[idx] === correct ? 1 : 0);
  }, 0);

  const xpEarned = score * 10;

  // ── Loading state ───────────────────────────────────────────────────

  if (loading) {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <View style={styles.header}>
          <Pressable onPress={() => router.back()} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={22} color={colors.text} />
          </Pressable>
          <Text variant="heading" style={styles.headerTitle}>Quiz</Text>
          <View style={{ width: 36 }} />
        </View>
        <View style={styles.loadingContainer}>
          <Skeleton width="80%" height={24} radius={radius.sm} />
          <Skeleton width="100%" height={56} radius={radius.md} style={{ marginTop: spacing.lg }} />
          <Skeleton width="100%" height={56} radius={radius.md} style={{ marginTop: spacing.sm }} />
          <Skeleton width="100%" height={56} radius={radius.md} style={{ marginTop: spacing.sm }} />
          <Skeleton width="100%" height={56} radius={radius.md} style={{ marginTop: spacing.sm }} />
        </View>
      </SafeAreaView>
    );
  }

  // ── Error state ─────────────────────────────────────────────────────

  if (error || totalQuestions === 0) {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <View style={styles.header}>
          <Pressable onPress={() => router.back()} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={22} color={colors.text} />
          </Pressable>
          <Text variant="heading" style={styles.headerTitle}>Quiz</Text>
          <View style={{ width: 36 }} />
        </View>
        <View style={styles.centeredContainer}>
          <Ionicons name="help-circle-outline" size={48} color={colors.muted} />
          <Text variant="body" color={colors.secondary} style={{ marginTop: spacing.sm, textAlign: 'center' }}>
            {error ?? 'No quiz questions available'}
          </Text>
          <Button title="Go back" variant="secondary" onPress={() => router.back()} style={{ marginTop: spacing.md }} />
        </View>
      </SafeAreaView>
    );
  }

  // ── Results screen ──────────────────────────────────────────────────

  if (showResults) {
    const percentage = Math.round((score / totalQuestions) * 100);
    const passed = percentage >= 70;

    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <View style={styles.header}>
          <View style={{ width: 36 }} />
          <Text variant="heading" style={styles.headerTitle}>Results</Text>
          <View style={{ width: 36 }} />
        </View>
        <View style={styles.centeredContainer}>
          <View style={[styles.scoreCircle, { borderColor: passed ? colors.success : colors.warning }]}>
            <Text variant="title" color={passed ? colors.success : colors.warning}>
              {percentage}%
            </Text>
            <Text variant="caption" color={colors.secondary}>
              {score}/{totalQuestions}
            </Text>
          </View>

          <Text variant="heading" style={{ marginTop: spacing.lg, textAlign: 'center' }}>
            {passed ? 'Great job!' : 'Keep practicing!'}
          </Text>

          {xpEarned > 0 && (
            <View style={styles.xpBadge}>
              <Ionicons name="flash" size={18} color={colors.xp} />
              <Text variant="body" color={colors.xp} style={{ fontWeight: '700' }}>
                +{xpEarned} XP
              </Text>
            </View>
          )}

          <View style={styles.resultsActions}>
            <Button
              title="Back to Topic"
              onPress={() => router.back()}
              style={{ flex: 1 }}
            />
          </View>
        </View>
      </SafeAreaView>
    );
  }

  // ── Quiz question ───────────────────────────────────────────────────

  const options: string[] =
    currentQ?.options ?? currentQ?.choices ?? [];

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="close" size={22} color={colors.text} />
        </Pressable>
        <Text variant="heading" style={styles.headerTitle}>Quiz</Text>
        <View style={{ width: 36 }} />
      </View>

      {/* Progress */}
      <View style={styles.progressRow}>
        <Text variant="caption" color={colors.secondary}>
          Question {currentIndex + 1} of {totalQuestions}
        </Text>
        <View style={styles.progressTrack}>
          <View
            style={[
              styles.progressFill,
              { width: `${((currentIndex + 1) / totalQuestions) * 100}%` },
            ]}
          />
        </View>
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Question */}
        <Text variant="heading" style={styles.questionText}>
          {currentQ?.question ?? currentQ?.text ?? ''}
        </Text>

        {/* Options */}
        <View style={styles.optionsContainer}>
          {options.map((option: string, idx: number) => {
            const letter = OPTION_LETTERS[idx] ?? String(idx + 1);
            const isSelected = selected === option;
            const isCorrectOption = option === correctAnswer;

            let optionStyle: any = styles.optionDefault;
            let letterBgStyle: any = styles.letterBgDefault;

            if (revealed) {
              if (isCorrectOption) {
                optionStyle = styles.optionCorrect;
                letterBgStyle = styles.letterBgCorrect;
              } else if (isSelected && !isCorrectOption) {
                optionStyle = styles.optionIncorrect;
                letterBgStyle = styles.letterBgIncorrect;
              }
            } else if (isSelected) {
              optionStyle = styles.optionSelected;
              letterBgStyle = styles.letterBgSelected;
            }

            return (
              <Pressable
                key={idx}
                onPress={() => handleSelect(option)}
                disabled={revealed}
                style={[styles.optionBtn, optionStyle] as any}
              >
                <View style={[styles.letterBg, letterBgStyle] as any}>
                  <Text variant="body" style={styles.letterText}>
                    {letter}
                  </Text>
                </View>
                <Text variant="body" style={styles.optionText}>
                  {option}
                </Text>
                {revealed && isCorrectOption && (
                  <Ionicons name="checkmark-circle" size={20} color={colors.success} style={{ marginLeft: 'auto' }} />
                )}
                {revealed && isSelected && !isCorrectOption && (
                  <Ionicons name="close-circle" size={20} color={colors.error} style={{ marginLeft: 'auto' }} />
                )}
              </Pressable>
            );
          })}
        </View>

        {/* Explanation */}
        {revealed && (currentQ?.explanation ?? currentQ?.hint) ? (
          <View style={styles.explanationCard}>
            <View style={styles.explanationHeader}>
              <Ionicons
                name={isCorrect ? 'checkmark-circle' : 'information-circle'}
                size={20}
                color={isCorrect ? colors.success : colors.accent}
              />
              <Text variant="body" color={isCorrect ? colors.success : colors.accent} style={{ fontWeight: '600' }}>
                {isCorrect ? 'Correct!' : 'Explanation'}
              </Text>
            </View>
            <Text variant="body" color={colors.secondary} style={{ lineHeight: 22 }}>
              {currentQ?.explanation ?? currentQ?.hint}
            </Text>
          </View>
        ) : null}

        <View style={{ height: 100 }} />
      </ScrollView>

      {/* Next button */}
      {revealed && (
        <View style={styles.bottomBar}>
          <Button
            title={currentIndex + 1 >= totalQuestions ? 'See Results' : 'Next Question'}
            onPress={handleNext}
            style={styles.nextBtn}
          />
        </View>
      )}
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
  headerTitle: {
    flex: 1,
    textAlign: 'center',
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

  // Progress
  progressRow: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
    gap: spacing.sm,
  },
  progressTrack: {
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.elevated,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: colors.accent,
    borderRadius: 2,
  },

  // Content
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: spacing.md,
    paddingTop: spacing.lg,
  },
  questionText: {
    lineHeight: 26,
    marginBottom: spacing.lg,
  },

  // Options
  optionsContainer: {
    gap: spacing.sm,
  },
  optionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    gap: spacing.sm + 2,
  },
  optionDefault: {
    backgroundColor: colors.card,
    borderColor: colors.border,
  },
  optionSelected: {
    backgroundColor: colors.accentLight,
    borderColor: colors.accent,
  },
  optionCorrect: {
    backgroundColor: 'rgba(52, 211, 153, 0.08)',
    borderColor: colors.success,
  },
  optionIncorrect: {
    backgroundColor: 'rgba(248, 113, 113, 0.08)',
    borderColor: colors.error,
  },
  optionText: {
    flex: 1,
    lineHeight: 22,
  },

  // Letter circle
  letterBg: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  letterBgDefault: {
    backgroundColor: colors.elevated,
  },
  letterBgSelected: {
    backgroundColor: colors.accent,
  },
  letterBgCorrect: {
    backgroundColor: colors.success,
  },
  letterBgIncorrect: {
    backgroundColor: colors.error,
  },
  letterText: {
    fontWeight: '700',
    fontSize: 14,
    color: colors.white,
  },

  // Explanation
  explanationCard: {
    marginTop: spacing.lg,
    backgroundColor: colors.card,
    borderRadius: radius.md,
    padding: spacing.md,
    gap: spacing.sm,
  },
  explanationHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },

  // Results
  scoreCircle: {
    width: 140,
    height: 140,
    borderRadius: 70,
    borderWidth: 4,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.card,
  },
  xpBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs + 2,
    marginTop: spacing.md,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: radius.full,
    backgroundColor: 'rgba(251, 191, 36, 0.1)',
  },
  resultsActions: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.xl,
    width: '100%',
  },

  // Bottom bar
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
  nextBtn: {
    width: '100%',
  },
});
