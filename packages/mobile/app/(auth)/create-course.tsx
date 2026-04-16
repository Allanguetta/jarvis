import React, { useCallback, useState } from 'react';
import {
  View,
  TextInput,
  ScrollView,
  Pressable,
  ActivityIndicator,
  StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Text, Button, Card, Badge } from '@/components/ui';
import { api } from '@/lib/api';
import { colors, spacing, radius, typography } from '@/theme';

const LEVELS = ['beginner', 'intermediate', 'advanced'] as const;
const DAILY_OPTIONS = [10, 15, 20, 30, 45, 60] as const;

export default function CreateCourseScreen() {
  const [step, setStep] = useState(0);
  const [topic, setTopic] = useState('');
  const [level, setLevel] = useState<string>('beginner');
  const [goals, setGoals] = useState('');
  const [dailyMinutes, setDailyMinutes] = useState(15);
  const [creating, setCreating] = useState(false);
  const [courseId, setCourseId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleCreate = useCallback(async () => {
    if (!topic.trim() || creating) return;
    setCreating(true);
    setError(null);
    try {
      const fullTopic = `${topic.trim()} (Level: ${level}, Goals: ${goals.trim() || 'understand the concepts'})`;
      const result = await api.createCourse({
        topic: fullTopic,
        title: topic.trim(),
        dailyMinutes,
      });
      setCourseId(result.id ?? result.courseId);
      setStep(3); // Success
    } catch (err: any) {
      setError(err.message || 'Failed to create course');
    }
    setCreating(false);
  }, [topic, level, goals, dailyMinutes, creating]);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name={step === 3 ? 'checkmark' : 'close'} size={22} color={colors.text} />
        </Pressable>
        <Text variant="heading" style={{ flex: 1, textAlign: 'center', fontSize: 16 }}>
          Create Course
        </Text>
        <View style={{ width: 36 }} />
      </View>

      {/* Step indicators */}
      {step < 3 && (
        <View style={styles.stepRow}>
          {[0, 1, 2].map((s) => (
            <View
              key={s}
              style={[styles.stepDot, s <= step && styles.stepDotActive]}
            />
          ))}
        </View>
      )}

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* Step 0: Topic */}
        {step === 0 && (
          <View style={styles.stepContent}>
            <View style={styles.stepIconContainer}>
              <Ionicons name="bulb-outline" size={40} color={colors.accent} />
            </View>
            <Text variant="heading" style={styles.stepTitle}>
              What do you want to learn?
            </Text>
            <Text variant="body" color={colors.secondary} style={styles.stepSubtitle}>
              Enter any topic — the AI will create a personalized course for you.
            </Text>
            <TextInput
              style={styles.topicInput}
              placeholder="e.g. Quantum Physics, Machine Learning, Spanish..."
              placeholderTextColor={colors.muted}
              value={topic}
              onChangeText={setTopic}
              autoFocus
              returnKeyType="next"
            />
            <Button
              title="Next"
              onPress={() => setStep(1)}
              disabled={!topic.trim()}
              style={{ marginTop: spacing.md }}
            />
          </View>
        )}

        {/* Step 1: Level & Goals */}
        {step === 1 && (
          <View style={styles.stepContent}>
            <View style={styles.stepIconContainer}>
              <Ionicons name="trending-up-outline" size={40} color={colors.teal} />
            </View>
            <Text variant="heading" style={styles.stepTitle}>
              Your experience level
            </Text>

            <View style={styles.levelRow}>
              {LEVELS.map((l) => (
                <Pressable
                  key={l}
                  onPress={() => setLevel(l)}
                  style={[styles.levelPill, level === l && styles.levelPillActive]}
                >
                  <Text
                    variant="body"
                    color={level === l ? colors.white : colors.secondary}
                    style={{ fontWeight: '600', textTransform: 'capitalize' }}
                  >
                    {l}
                  </Text>
                </Pressable>
              ))}
            </View>

            <Text variant="heading" style={[styles.stepTitle, { marginTop: spacing.lg }]}>
              What are your goals?
            </Text>
            <TextInput
              style={[styles.topicInput, { minHeight: 80 }]}
              placeholder="e.g. Pass my exam, build a project, general understanding..."
              placeholderTextColor={colors.muted}
              value={goals}
              onChangeText={setGoals}
              multiline
              textAlignVertical="top"
            />

            <View style={styles.navRow}>
              <Button title="Back" variant="secondary" onPress={() => setStep(0)} style={{ flex: 1 }} />
              <Button title="Next" onPress={() => setStep(2)} style={{ flex: 1 }} />
            </View>
          </View>
        )}

        {/* Step 2: Study Preferences */}
        {step === 2 && (
          <View style={styles.stepContent}>
            <View style={styles.stepIconContainer}>
              <Ionicons name="time-outline" size={40} color={colors.warning} />
            </View>
            <Text variant="heading" style={styles.stepTitle}>
              Daily study time
            </Text>
            <Text variant="body" color={colors.secondary} style={styles.stepSubtitle}>
              How many minutes per day can you commit?
            </Text>

            <View style={styles.timeGrid}>
              {DAILY_OPTIONS.map((mins) => (
                <Pressable
                  key={mins}
                  onPress={() => setDailyMinutes(mins)}
                  style={[styles.timePill, dailyMinutes === mins && styles.timePillActive]}
                >
                  <Text
                    variant="heading"
                    color={dailyMinutes === mins ? colors.white : colors.text}
                  >
                    {mins}
                  </Text>
                  <Text
                    variant="caption"
                    color={dailyMinutes === mins ? colors.white : colors.muted}
                  >
                    min
                  </Text>
                </Pressable>
              ))}
            </View>

            {error && (
              <Card style={{ borderColor: colors.error, borderWidth: 1 }}>
                <Text variant="body" color={colors.error}>{error}</Text>
              </Card>
            )}

            <View style={styles.navRow}>
              <Button title="Back" variant="secondary" onPress={() => setStep(1)} style={{ flex: 1 }} />
              <Button
                title={creating ? 'Creating...' : 'Create Course'}
                onPress={handleCreate}
                loading={creating}
                disabled={creating}
                style={{ flex: 1 }}
              />
            </View>
          </View>
        )}

        {/* Step 3: Success */}
        {step === 3 && (
          <View style={styles.stepContent}>
            <View style={[styles.stepIconContainer, { backgroundColor: 'rgba(52, 211, 153, 0.1)' }]}>
              <Ionicons name="checkmark-circle" size={48} color={colors.success} />
            </View>
            <Text variant="heading" style={styles.stepTitle}>
              Course is being created!
            </Text>
            <Text variant="body" color={colors.secondary} style={styles.stepSubtitle}>
              The AI is generating your personalized course on "{topic}". This usually takes 1-3 minutes.
              You can check back on the dashboard.
            </Text>

            <Card style={styles.summaryCard}>
              <View style={styles.summaryRow}>
                <Text variant="caption" color={colors.muted}>Topic</Text>
                <Text variant="body">{topic}</Text>
              </View>
              <View style={styles.summaryRow}>
                <Text variant="caption" color={colors.muted}>Level</Text>
                <Badge label={level} color={colors.teal} />
              </View>
              <View style={styles.summaryRow}>
                <Text variant="caption" color={colors.muted}>Daily time</Text>
                <Text variant="body">{dailyMinutes} minutes</Text>
              </View>
            </Card>

            <Button
              title="Go to Dashboard"
              onPress={() => router.replace('/(auth)/(tabs)/' as any)}
              style={{ marginTop: spacing.md }}
            />
            {courseId && (
              <Button
                title="View Course"
                variant="secondary"
                onPress={() => router.replace(`/course/${courseId}` as any)}
                style={{ marginTop: spacing.sm }}
              />
            )}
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
  stepRow: {
    flexDirection: 'row', justifyContent: 'center', gap: spacing.sm,
    paddingVertical: spacing.md,
  },
  stepDot: {
    width: 8, height: 8, borderRadius: 4, backgroundColor: colors.elevated,
  },
  stepDotActive: { backgroundColor: colors.accent, width: 24 },
  content: { paddingBottom: spacing.xxl },
  stepContent: { padding: spacing.lg, gap: spacing.md },
  stepIconContainer: {
    width: 80, height: 80, borderRadius: 40,
    backgroundColor: colors.accentLight,
    alignItems: 'center', justifyContent: 'center', alignSelf: 'center',
    marginBottom: spacing.sm,
  },
  stepTitle: { textAlign: 'center' },
  stepSubtitle: { textAlign: 'center', lineHeight: 22 },
  topicInput: {
    ...typography.body, color: colors.text, backgroundColor: colors.card,
    borderWidth: 1, borderColor: colors.border, borderRadius: radius.md,
    paddingHorizontal: spacing.md, paddingVertical: spacing.md,
  },
  levelRow: { flexDirection: 'row', gap: spacing.sm, justifyContent: 'center' },
  levelPill: {
    flex: 1, alignItems: 'center', paddingVertical: spacing.sm + 2,
    borderRadius: radius.md, backgroundColor: colors.card,
    borderWidth: 1, borderColor: colors.border,
  },
  levelPillActive: { backgroundColor: colors.accent, borderColor: colors.accent },
  timeGrid: {
    flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, justifyContent: 'center',
  },
  timePill: {
    width: '30%', alignItems: 'center', paddingVertical: spacing.md,
    borderRadius: radius.md, backgroundColor: colors.card,
    borderWidth: 1, borderColor: colors.border, gap: spacing.xs,
  },
  timePillActive: { backgroundColor: colors.accent, borderColor: colors.accent },
  navRow: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md },
  summaryCard: { gap: spacing.md },
  summaryRow: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
  },
});
