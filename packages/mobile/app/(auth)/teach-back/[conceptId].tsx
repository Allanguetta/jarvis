import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  TextInput,
  ScrollView,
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

interface Evaluation {
  score: number;
  feedback: string;
  strengths?: string[];
  gaps?: string[];
  suggestions?: string[];
}

export default function TeachBackScreen() {
  const { conceptId, lessonTitle } = useLocalSearchParams<{
    conceptId: string;
    lessonTitle?: string;
  }>();

  const [explanation, setExplanation] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [evaluation, setEvaluation] = useState<Evaluation | null>(null);
  const [pastAttempts, setPastAttempts] = useState<any[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(true);

  useEffect(() => {
    if (!conceptId) return;
    setLoadingHistory(true);
    api
      .getTeachBackAttempts(conceptId)
      .then((data) => setPastAttempts(data.attempts ?? []))
      .catch(() => {})
      .finally(() => setLoadingHistory(false));
  }, [conceptId]);

  const handleSubmit = useCallback(async () => {
    if (!conceptId || explanation.trim().length < 20 || submitting) return;
    setSubmitting(true);
    try {
      const result = await api.submitTeachBack(conceptId, explanation.trim());
      setEvaluation(result);
      setPastAttempts((prev) => [result, ...prev]);
    } catch {
      setEvaluation({ score: 0, feedback: 'Failed to evaluate. Please try again.' });
    }
    setSubmitting(false);
  }, [conceptId, explanation, submitting]);

  const handleReset = useCallback(() => {
    setExplanation('');
    setEvaluation(null);
  }, []);

  const scoreColor = (score: number) => {
    if (score >= 80) return colors.success;
    if (score >= 50) return colors.warning;
    return colors.coral;
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color={colors.text} />
        </Pressable>
        <View style={{ flex: 1 }}>
          <Text variant="heading" numberOfLines={1} style={{ fontSize: 16 }}>
            Teach Back
          </Text>
          {lessonTitle && (
            <Text variant="caption" color={colors.muted} numberOfLines={1}>
              {lessonTitle}
            </Text>
          )}
        </View>
        <Badge label="XP" color={colors.xp} />
      </View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* Instructions */}
        <Card style={styles.instructionCard}>
          <View style={styles.instructionHeader}>
            <Ionicons name="school-outline" size={20} color={colors.accent} />
            <Text variant="heading" color={colors.accent}>
              Explain what you learned
            </Text>
          </View>
          <Text variant="body" color={colors.secondary} style={{ lineHeight: 22 }}>
            Pretend you're teaching this concept to a classmate. Explain it in your own words
            — the AI will evaluate your understanding and give feedback.
          </Text>
        </Card>

        {/* Evaluation result */}
        {evaluation ? (
          <View style={styles.evalSection}>
            <Card style={[styles.scoreCard, { borderColor: scoreColor(evaluation.score) }]}>
              <Text variant="title" color={scoreColor(evaluation.score)}>
                {evaluation.score}%
              </Text>
              <Text variant="caption" color={colors.secondary}>
                Understanding Score
              </Text>
            </Card>

            <Card style={styles.feedbackCard}>
              <Text variant="heading">Feedback</Text>
              <Text variant="body" color={colors.secondary} style={{ lineHeight: 22 }}>
                {evaluation.feedback}
              </Text>
            </Card>

            {evaluation.strengths && evaluation.strengths.length > 0 && (
              <Card style={styles.feedbackCard}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
                  <Ionicons name="checkmark-circle" size={18} color={colors.success} />
                  <Text variant="heading" color={colors.success}>Strengths</Text>
                </View>
                {evaluation.strengths.map((s, i) => (
                  <Text key={i} variant="body" color={colors.secondary} style={{ lineHeight: 20 }}>
                    {'\u2022'} {s}
                  </Text>
                ))}
              </Card>
            )}

            {evaluation.gaps && evaluation.gaps.length > 0 && (
              <Card style={styles.feedbackCard}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
                  <Ionicons name="alert-circle" size={18} color={colors.warning} />
                  <Text variant="heading" color={colors.warning}>Gaps</Text>
                </View>
                {evaluation.gaps.map((g, i) => (
                  <Text key={i} variant="body" color={colors.secondary} style={{ lineHeight: 20 }}>
                    {'\u2022'} {g}
                  </Text>
                ))}
              </Card>
            )}

            {evaluation.suggestions && evaluation.suggestions.length > 0 && (
              <Card style={styles.feedbackCard}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
                  <Ionicons name="bulb" size={18} color={colors.accent} />
                  <Text variant="heading" color={colors.accent}>Suggestions</Text>
                </View>
                {evaluation.suggestions.map((s, i) => (
                  <Text key={i} variant="body" color={colors.secondary} style={{ lineHeight: 20 }}>
                    {'\u2022'} {s}
                  </Text>
                ))}
              </Card>
            )}

            <Button title="Try Again" variant="secondary" onPress={handleReset} />
          </View>
        ) : (
          <View style={styles.inputSection}>
            <TextInput
              style={styles.explanationInput}
              placeholder="Start explaining the concept in your own words... (minimum 20 characters)"
              placeholderTextColor={colors.muted}
              value={explanation}
              onChangeText={setExplanation}
              multiline
              editable={!submitting}
              textAlignVertical="top"
            />

            <Text variant="caption" color={colors.muted} style={{ textAlign: 'right' }}>
              {explanation.length} characters
            </Text>

            <Button
              title={submitting ? 'Evaluating...' : 'Submit Explanation'}
              onPress={handleSubmit}
              disabled={explanation.trim().length < 20 || submitting}
              loading={submitting}
            />
          </View>
        )}

        {/* Past attempts */}
        {pastAttempts.length > 0 && !evaluation && (
          <View style={styles.historySection}>
            <Text variant="heading" style={{ marginBottom: spacing.sm }}>
              Past Attempts
            </Text>
            {pastAttempts.slice(0, 5).map((attempt, idx) => (
              <Card key={attempt.id ?? idx} style={styles.attemptCard}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Badge
                    label={`${attempt.score ?? attempt.understanding_score ?? 0}%`}
                    color={scoreColor(attempt.score ?? attempt.understanding_score ?? 0)}
                  />
                  <Text variant="caption" color={colors.muted}>
                    {attempt.created_at ? new Date(attempt.created_at).toLocaleDateString() : ''}
                  </Text>
                </View>
                <Text variant="body" color={colors.secondary} numberOfLines={2} style={{ lineHeight: 20 }}>
                  {attempt.feedback ?? attempt.explanation?.slice(0, 100) ?? ''}
                </Text>
              </Card>
            ))}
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
  instructionCard: { gap: spacing.sm },
  instructionHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  evalSection: { gap: spacing.md },
  scoreCard: {
    alignItems: 'center', paddingVertical: spacing.lg,
    gap: spacing.xs, borderWidth: 1,
  },
  feedbackCard: { gap: spacing.sm },
  inputSection: { gap: spacing.md },
  explanationInput: {
    ...typography.body, color: colors.text, backgroundColor: colors.card,
    borderWidth: 1, borderColor: colors.border, borderRadius: radius.md,
    padding: spacing.md, minHeight: 160, textAlignVertical: 'top',
    lineHeight: 22,
  },
  historySection: { marginTop: spacing.lg },
  attemptCard: { gap: spacing.sm, marginBottom: spacing.sm },
});
