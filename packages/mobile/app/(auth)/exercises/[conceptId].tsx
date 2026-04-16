import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  ScrollView,
  TextInput,
  Pressable,
  ActivityIndicator,
  StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Text, Button, Card, Badge } from '@/components/ui';
import { api } from '@/lib/api';
import { colors, spacing, radius, typography } from '@/theme';

interface Exercise {
  id: string;
  type: 'fill_blank' | 'short_answer' | 'code' | 'multiple_choice' | 'true_false';
  question: string;
  options?: string[];
  answer?: string;
  correct_answer?: string;
  hint?: string;
  explanation?: string;
  difficulty?: string;
}

const TYPE_LABELS: Record<string, string> = {
  fill_blank: 'Fill in the Blank',
  short_answer: 'Short Answer',
  code: 'Code',
  multiple_choice: 'Multiple Choice',
  true_false: 'True / False',
};

const TYPE_COLORS: Record<string, string> = {
  fill_blank: colors.accent,
  short_answer: colors.teal,
  code: colors.warning,
  multiple_choice: colors.coral,
  true_false: colors.success,
};

export default function ExercisesScreen() {
  const { conceptId, courseId, lessonTitle } = useLocalSearchParams<{
    conceptId: string;
    courseId?: string;
    lessonTitle?: string;
  }>();

  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [userAnswer, setUserAnswer] = useState('');
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [showResults, setShowResults] = useState(false);
  const [score, setScore] = useState(0);

  useEffect(() => {
    if (!conceptId) return;
    setLoading(true);
    api
      .getConceptExercises(conceptId)
      .then((data) => setExercises(data.exercises ?? []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [conceptId]);

  const current = exercises[currentIdx];
  const correctAnswer = current?.correct_answer ?? current?.answer ?? '';
  const isMultipleChoice = current?.type === 'multiple_choice' || current?.type === 'true_false';
  const givenAnswer = isMultipleChoice ? selectedOption : userAnswer.trim();
  const isCorrect = givenAnswer?.toLowerCase() === correctAnswer.toLowerCase();

  const handleSubmit = useCallback(() => {
    if (!givenAnswer) return;
    setSubmitted(true);
    if (isCorrect) setScore((s) => s + 1);
  }, [givenAnswer, isCorrect]);

  const handleNext = useCallback(() => {
    if (currentIdx + 1 >= exercises.length) {
      // Report completion
      if (courseId && conceptId) {
        api.completeExercise({
          conceptId,
          courseId,
          exerciseId: current?.id ?? '',
          passed: score + (isCorrect ? 1 : 0) >= exercises.length * 0.7,
          finalScore: score + (isCorrect ? 1 : 0),
          maxScore: exercises.length,
        }).catch(() => {});
      }
      setShowResults(true);
    } else {
      setCurrentIdx((i) => i + 1);
      setUserAnswer('');
      setSelectedOption(null);
      setSubmitted(false);
    }
  }, [currentIdx, exercises.length, courseId, conceptId, current, score, isCorrect]);

  // Loading
  if (loading) {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <View style={styles.header}>
          <Pressable onPress={() => router.back()} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={22} color={colors.text} />
          </Pressable>
          <Text variant="heading" style={{ flex: 1, fontSize: 16 }}>Exercises</Text>
          <View style={{ width: 36 }} />
        </View>
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={colors.accent} />
          <Text variant="body" color={colors.muted} style={{ marginTop: spacing.md }}>
            Generating exercises...
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  // No exercises
  if (exercises.length === 0) {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <View style={styles.header}>
          <Pressable onPress={() => router.back()} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={22} color={colors.text} />
          </Pressable>
          <Text variant="heading" style={{ flex: 1, fontSize: 16 }}>Exercises</Text>
          <View style={{ width: 36 }} />
        </View>
        <View style={styles.centered}>
          <Ionicons name="barbell-outline" size={48} color={colors.muted} />
          <Text variant="body" color={colors.muted}>No exercises available for this lesson.</Text>
          <Button title="Go back" variant="secondary" onPress={() => router.back()} style={{ marginTop: spacing.md }} />
        </View>
      </SafeAreaView>
    );
  }

  // Results
  if (showResults) {
    const pct = Math.round((score / exercises.length) * 100);
    const passed = pct >= 70;
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <View style={styles.header}>
          <View style={{ width: 36 }} />
          <Text variant="heading" style={{ flex: 1, textAlign: 'center', fontSize: 16 }}>Results</Text>
          <View style={{ width: 36 }} />
        </View>
        <View style={styles.centered}>
          <View style={[styles.scoreCircle, { borderColor: passed ? colors.success : colors.warning }]}>
            <Text variant="title" color={passed ? colors.success : colors.warning}>
              {pct}%
            </Text>
            <Text variant="caption" color={colors.secondary}>
              {score}/{exercises.length}
            </Text>
          </View>
          <Text variant="heading" style={{ marginTop: spacing.lg }}>
            {passed ? 'Well done!' : 'Keep practicing!'}
          </Text>
          <Button title="Done" onPress={() => router.back()} style={{ marginTop: spacing.xl, paddingHorizontal: spacing.xxl }} />
        </View>
      </SafeAreaView>
    );
  }

  // Exercise view
  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="close" size={22} color={colors.text} />
        </Pressable>
        <Text variant="heading" style={{ flex: 1, textAlign: 'center', fontSize: 16 }}>
          Exercise {currentIdx + 1}/{exercises.length}
        </Text>
        <View style={{ width: 36 }} />
      </View>

      {/* Progress */}
      <View style={styles.progressRow}>
        <View style={styles.progressTrack}>
          <View style={[styles.progressFill, { width: `${((currentIdx + 1) / exercises.length) * 100}%` }]} />
        </View>
      </View>

      <ScrollView style={{ flex: 1 }} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Badge
          label={TYPE_LABELS[current.type] ?? current.type}
          color={TYPE_COLORS[current.type] ?? colors.accent}
        />

        <Text variant="heading" style={styles.question}>
          {current.question}
        </Text>

        {/* Multiple choice options */}
        {isMultipleChoice && (current.options ?? ['True', 'False']).map((opt, idx) => {
          const isSelected = selectedOption === opt;
          const isCorrectOpt = opt.toLowerCase() === correctAnswer.toLowerCase();
          let optStyle: any = styles.optDefault;
          if (submitted && isCorrectOpt) optStyle = styles.optCorrect;
          else if (submitted && isSelected && !isCorrectOpt) optStyle = styles.optWrong;
          else if (isSelected) optStyle = styles.optSelected;

          return (
            <Pressable
              key={idx}
              onPress={() => !submitted && setSelectedOption(opt)}
              disabled={submitted}
              style={[styles.option, optStyle]}
            >
              <Text variant="body" style={{ flex: 1, lineHeight: 22 }}>
                {opt}
              </Text>
              {submitted && isCorrectOpt && <Ionicons name="checkmark-circle" size={20} color={colors.success} />}
              {submitted && isSelected && !isCorrectOpt && <Ionicons name="close-circle" size={20} color={colors.error} />}
            </Pressable>
          );
        })}

        {/* Text input answer */}
        {!isMultipleChoice && (
          <TextInput
            style={styles.answerInput}
            placeholder="Type your answer..."
            placeholderTextColor={colors.muted}
            value={userAnswer}
            onChangeText={setUserAnswer}
            multiline
            editable={!submitted}
          />
        )}

        {/* Feedback */}
        {submitted && (
          <Card style={[styles.feedbackCard, { borderColor: isCorrect ? colors.success : colors.error }]}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
              <Ionicons
                name={isCorrect ? 'checkmark-circle' : 'close-circle'}
                size={20}
                color={isCorrect ? colors.success : colors.error}
              />
              <Text variant="body" color={isCorrect ? colors.success : colors.error} style={{ fontWeight: '600' }}>
                {isCorrect ? 'Correct!' : 'Not quite'}
              </Text>
            </View>
            {!isCorrect && (
              <Text variant="body" color={colors.secondary} style={{ lineHeight: 22 }}>
                Answer: {correctAnswer}
              </Text>
            )}
            {current.explanation && (
              <Text variant="body" color={colors.muted} style={{ lineHeight: 20, marginTop: spacing.xs }}>
                {current.explanation}
              </Text>
            )}
          </Card>
        )}

        <View style={{ height: 100 }} />
      </ScrollView>

      <View style={styles.bottomBar}>
        {!submitted ? (
          <Button
            title="Check Answer"
            onPress={handleSubmit}
            disabled={!givenAnswer}
            style={{ width: '100%' }}
          />
        ) : (
          <Button
            title={currentIdx + 1 >= exercises.length ? 'See Results' : 'Next'}
            onPress={handleNext}
            style={{ width: '100%' }}
          />
        )}
      </View>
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
  progressRow: { paddingHorizontal: spacing.md, paddingVertical: spacing.sm },
  progressTrack: { height: 4, borderRadius: 2, backgroundColor: colors.elevated, overflow: 'hidden' },
  progressFill: { height: '100%', backgroundColor: colors.accent, borderRadius: 2 },
  content: { padding: spacing.md, paddingTop: spacing.lg, gap: spacing.md },
  question: { lineHeight: 26, marginBottom: spacing.sm },
  option: {
    flexDirection: 'row', alignItems: 'center',
    padding: spacing.md, borderRadius: radius.md, borderWidth: 1, gap: spacing.sm,
  },
  optDefault: { backgroundColor: colors.card, borderColor: colors.border },
  optSelected: { backgroundColor: colors.accentLight, borderColor: colors.accent },
  optCorrect: { backgroundColor: 'rgba(52, 211, 153, 0.08)', borderColor: colors.success },
  optWrong: { backgroundColor: 'rgba(248, 113, 113, 0.08)', borderColor: colors.error },
  answerInput: {
    ...typography.body, color: colors.text, backgroundColor: colors.card,
    borderWidth: 1, borderColor: colors.border, borderRadius: radius.md,
    padding: spacing.md, minHeight: 80, textAlignVertical: 'top',
  },
  feedbackCard: { gap: spacing.sm, borderWidth: 1 },
  scoreCircle: {
    width: 140, height: 140, borderRadius: 70, borderWidth: 4,
    alignItems: 'center', justifyContent: 'center', backgroundColor: colors.card,
  },
  bottomBar: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    paddingHorizontal: spacing.md, paddingTop: spacing.sm, paddingBottom: spacing.lg,
    backgroundColor: colors.bg, borderTopWidth: 1, borderTopColor: colors.border,
  },
});
