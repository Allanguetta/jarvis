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

interface Prompt {
  id: string;
  question: string;
  type?: string;
  difficulty?: string;
}

export default function RetrievalPracticeScreen() {
  const { topicId, topicTitle } = useLocalSearchParams<{
    topicId: string;
    topicTitle?: string;
  }>();

  const [prompts, setPrompts] = useState<Prompt[]>([]);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [responses, setResponses] = useState<Record<number, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [evaluation, setEvaluation] = useState<any>(null);

  useEffect(() => {
    if (!topicId) return;
    setLoading(true);
    api
      .generateRetrieval(topicId)
      .then((data) => {
        setPrompts(data.promptSet?.prompts ?? []);
        setSessionId(data.sessionId);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [topicId]);

  const currentPrompt = prompts[currentIdx];
  const currentResponse = responses[currentIdx] ?? '';

  const handleResponseChange = useCallback(
    (text: string) => {
      setResponses((prev) => ({ ...prev, [currentIdx]: text }));
    },
    [currentIdx],
  );

  const handleNext = useCallback(() => {
    if (currentIdx + 1 < prompts.length) {
      setCurrentIdx((i) => i + 1);
    }
  }, [currentIdx, prompts.length]);

  const handlePrev = useCallback(() => {
    if (currentIdx > 0) setCurrentIdx((i) => i - 1);
  }, [currentIdx]);

  const handleSubmitAll = useCallback(async () => {
    if (!sessionId || submitting) return;
    setSubmitting(true);
    try {
      const responseArray = prompts.map((p, idx) => ({
        promptId: p.id,
        text: responses[idx] ?? '',
      }));
      const result = await api.evaluateRetrieval(sessionId, responseArray);
      setEvaluation(result);
    } catch {
      setEvaluation({ error: 'Evaluation failed. Please try again.' });
    }
    setSubmitting(false);
  }, [sessionId, submitting, prompts, responses]);

  const allAnswered = prompts.every((_, idx) => (responses[idx] ?? '').trim().length > 0);

  if (loading) {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <View style={styles.header}>
          <Pressable onPress={() => router.back()} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={22} color={colors.text} />
          </Pressable>
          <Text variant="heading" style={{ flex: 1, fontSize: 16 }}>Retrieval Practice</Text>
          <View style={{ width: 36 }} />
        </View>
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={colors.accent} />
          <Text variant="body" color={colors.muted} style={{ marginTop: spacing.md }}>
            Generating recall prompts...
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  if (evaluation) {
    const items = evaluation.evaluations ?? evaluation.results ?? [];
    const overallScore = evaluation.overall_score ?? evaluation.score ?? 0;
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <View style={styles.header}>
          <View style={{ width: 36 }} />
          <Text variant="heading" style={{ flex: 1, textAlign: 'center', fontSize: 16 }}>
            Results
          </Text>
          <View style={{ width: 36 }} />
        </View>
        <ScrollView contentContainerStyle={styles.resultsContent} showsVerticalScrollIndicator={false}>
          <Card style={[styles.scoreCard, { borderColor: overallScore >= 70 ? colors.success : colors.warning }]}>
            <Text variant="title" color={overallScore >= 70 ? colors.success : colors.warning}>
              {overallScore}%
            </Text>
            <Text variant="caption" color={colors.secondary}>Retrieval Score</Text>
          </Card>

          {evaluation.feedback && (
            <Card style={styles.feedbackCard}>
              <Text variant="heading">Overall Feedback</Text>
              <Text variant="body" color={colors.secondary} style={{ lineHeight: 22 }}>
                {evaluation.feedback}
              </Text>
            </Card>
          )}

          {items.map((item: any, idx: number) => (
            <Card key={idx} style={styles.feedbackCard}>
              <Text variant="body" style={{ fontWeight: '600' }}>
                Q{idx + 1}: {prompts[idx]?.question ?? ''}
              </Text>
              <Text variant="body" color={colors.secondary} style={{ lineHeight: 20 }}>
                {item.feedback ?? item.evaluation ?? ''}
              </Text>
              {item.score != null && (
                <Badge
                  label={`${item.score}%`}
                  color={item.score >= 70 ? colors.success : colors.warning}
                />
              )}
            </Card>
          ))}

          <Button title="Done" onPress={() => router.back()} style={{ marginTop: spacing.md }} />
        </ScrollView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="close" size={22} color={colors.text} />
        </Pressable>
        <View style={{ flex: 1 }}>
          <Text variant="heading" numberOfLines={1} style={{ fontSize: 16 }}>
            Retrieval Practice
          </Text>
          {topicTitle && <Text variant="caption" color={colors.muted}>{topicTitle}</Text>}
        </View>
        <Text variant="caption" color={colors.accent}>
          {currentIdx + 1}/{prompts.length}
        </Text>
      </View>

      <View style={styles.progressRow}>
        <View style={styles.progressTrack}>
          <View style={[styles.progressFill, { width: `${((currentIdx + 1) / prompts.length) * 100}%` }]} />
        </View>
      </View>

      <ScrollView style={{ flex: 1 }} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Card style={styles.promptCard}>
          <Ionicons name="help-circle-outline" size={24} color={colors.accent} />
          <Text variant="heading" style={{ lineHeight: 26 }}>
            {currentPrompt?.question ?? ''}
          </Text>
        </Card>

        <Text variant="caption" color={colors.muted}>
          Write from memory — no peeking at the lesson!
        </Text>

        <TextInput
          style={styles.responseInput}
          placeholder="Type your answer from memory..."
          placeholderTextColor={colors.muted}
          value={currentResponse}
          onChangeText={handleResponseChange}
          multiline
          textAlignVertical="top"
        />

        <View style={styles.navRow}>
          <Pressable onPress={handlePrev} disabled={currentIdx === 0} style={[styles.navBtn, currentIdx === 0 && { opacity: 0.3 }]}>
            <Ionicons name="chevron-back" size={20} color={colors.text} />
            <Text variant="body">Prev</Text>
          </Pressable>

          {currentIdx + 1 < prompts.length ? (
            <Pressable onPress={handleNext} style={styles.navBtn}>
              <Text variant="body">Next</Text>
              <Ionicons name="chevron-forward" size={20} color={colors.text} />
            </Pressable>
          ) : (
            <Button
              title="Submit All"
              onPress={handleSubmitAll}
              disabled={!allAnswered || submitting}
              loading={submitting}
              style={{ paddingHorizontal: spacing.lg }}
            />
          )}
        </View>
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
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.xl },
  progressRow: { paddingHorizontal: spacing.md, paddingVertical: spacing.sm },
  progressTrack: { height: 4, borderRadius: 2, backgroundColor: colors.elevated, overflow: 'hidden' },
  progressFill: { height: '100%', backgroundColor: colors.teal, borderRadius: 2 },
  content: { padding: spacing.md, gap: spacing.md, paddingBottom: spacing.xxl },
  promptCard: { gap: spacing.sm, alignItems: 'center', paddingVertical: spacing.lg },
  responseInput: {
    ...typography.body, color: colors.text, backgroundColor: colors.card,
    borderWidth: 1, borderColor: colors.border, borderRadius: radius.md,
    padding: spacing.md, minHeight: 140, textAlignVertical: 'top', lineHeight: 22,
  },
  navRow: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    marginTop: spacing.sm,
  },
  navBtn: {
    flexDirection: 'row', alignItems: 'center', gap: spacing.xs,
    paddingVertical: spacing.sm, paddingHorizontal: spacing.md,
  },
  resultsContent: { padding: spacing.md, paddingBottom: spacing.xxl, gap: spacing.md },
  scoreCard: {
    alignItems: 'center', paddingVertical: spacing.lg, gap: spacing.xs, borderWidth: 1,
  },
  feedbackCard: { gap: spacing.sm },
});
