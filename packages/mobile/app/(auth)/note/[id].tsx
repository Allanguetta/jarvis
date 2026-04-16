import React, { useEffect, useState } from 'react';
import {
  View,
  ScrollView,
  Pressable,
  ActivityIndicator,
  StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, radius, typography } from '@/theme';
import { Text, Card } from '@/components/ui';
import { api } from '@/lib/api';

interface NoteData {
  id: string;
  title: string;
  summary?: string;
  key_points?: string[];
  definitions?: { term: string; definition: string }[];
  formulas?: { label: string; formula: string }[];
  connections?: string[];
  cheat_sheet?: string;
  course_name?: string;
}

export default function NoteDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const [note, setNote] = useState<NoteData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    api
      .getNote(id)
      .then((data: any) => setNote(data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.accent} />
        </View>
      </SafeAreaView>
    );
  }

  if (!note) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.headerRow}>
          <Pressable onPress={() => router.back()} style={styles.backButton}>
            <Ionicons name="chevron-back" size={24} color={colors.text} />
          </Pressable>
          <Text variant="heading">Note not found</Text>
        </View>
      </SafeAreaView>
    );
  }

  const keyPoints = note.key_points ?? [];
  const definitions = note.definitions ?? [];
  const formulas = note.formulas ?? [];
  const connections = note.connections ?? [];
  const cheatSheet = note.cheat_sheet ?? '';

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.headerRow}>
        <Pressable onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="chevron-back" size={24} color={colors.text} />
        </Pressable>
        <Text variant="heading" numberOfLines={2} style={styles.headerTitle}>
          {note.title || 'Note'}
        </Text>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Summary */}
        {note.summary ? (
          <Card style={styles.sectionCard}>
            <View style={styles.sectionHeader}>
              <Ionicons name="reader-outline" size={18} color={colors.accent} />
              <Text variant="heading" color={colors.accent}>
                Summary
              </Text>
            </View>
            <Text variant="body" color={colors.secondary} style={styles.sectionBody}>
              {note.summary}
            </Text>
          </Card>
        ) : null}

        {/* Key Points */}
        {keyPoints.length > 0 ? (
          <Card style={styles.sectionCard}>
            <View style={styles.sectionHeader}>
              <Ionicons name="list-outline" size={18} color={colors.teal} />
              <Text variant="heading" color={colors.teal}>
                Key Points
              </Text>
            </View>
            <View style={styles.bulletList}>
              {keyPoints.map((point, idx) => (
                <View key={idx} style={styles.bulletRow}>
                  <View style={[styles.bulletDot, { backgroundColor: colors.teal }]} />
                  <Text variant="body" color={colors.secondary} style={styles.bulletText}>
                    {point}
                  </Text>
                </View>
              ))}
            </View>
          </Card>
        ) : null}

        {/* Definitions */}
        {definitions.length > 0 ? (
          <Card style={styles.sectionCard}>
            <View style={styles.sectionHeader}>
              <Ionicons name="book-outline" size={18} color={colors.warning} />
              <Text variant="heading" color={colors.warning}>
                Definitions
              </Text>
            </View>
            <View style={styles.definitionsList}>
              {definitions.map((def, idx) => (
                <View key={idx} style={styles.definitionItem}>
                  <Text variant="body" style={styles.definitionTerm}>
                    {def.term}
                  </Text>
                  <Text variant="body" color={colors.secondary}>
                    {def.definition}
                  </Text>
                </View>
              ))}
            </View>
          </Card>
        ) : null}

        {/* Formulas */}
        {formulas.length > 0 ? (
          <Card style={styles.sectionCard}>
            <View style={styles.sectionHeader}>
              <Ionicons name="calculator-outline" size={18} color={colors.coral} />
              <Text variant="heading" color={colors.coral}>
                Formulas
              </Text>
            </View>
            <View style={styles.formulasList}>
              {formulas.map((f, idx) => (
                <View key={idx} style={styles.formulaItem}>
                  <Text variant="caption" color={colors.muted}>
                    {f.label}
                  </Text>
                  <Text variant="body" style={styles.formulaText}>
                    {f.formula}
                  </Text>
                </View>
              ))}
            </View>
          </Card>
        ) : null}

        {/* Connections */}
        {connections.length > 0 ? (
          <Card style={styles.sectionCard}>
            <View style={styles.sectionHeader}>
              <Ionicons name="git-network-outline" size={18} color={colors.accent} />
              <Text variant="heading" color={colors.accent}>
                Connections
              </Text>
            </View>
            <View style={styles.bulletList}>
              {connections.map((conn, idx) => (
                <View key={idx} style={styles.bulletRow}>
                  <Ionicons name="link-outline" size={14} color={colors.accent} />
                  <Text variant="body" color={colors.secondary} style={styles.bulletText}>
                    {conn}
                  </Text>
                </View>
              ))}
            </View>
          </Card>
        ) : null}

        {/* Cheat Sheet */}
        {cheatSheet ? (
          <Card style={[styles.sectionCard, styles.cheatSheetCard]}>
            <View style={styles.sectionHeader}>
              <Ionicons name="flash-outline" size={18} color={colors.xp} />
              <Text variant="heading" color={colors.xp}>
                Cheat Sheet
              </Text>
            </View>
            <Text variant="body" color={colors.text} style={styles.sectionBody}>
              {cheatSheet}
            </Text>
          </Card>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    gap: spacing.sm,
  },
  backButton: {
    width: 36,
    height: 36,
    borderRadius: radius.sm,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xxl,
    gap: spacing.md,
  },
  sectionCard: {
    gap: spacing.sm,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.xs,
  },
  sectionBody: {
    lineHeight: 22,
  },
  bulletList: {
    gap: spacing.sm,
  },
  bulletRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
    paddingRight: spacing.sm,
  },
  bulletDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginTop: 7,
  },
  bulletText: {
    flex: 1,
    lineHeight: 20,
  },
  definitionsList: {
    gap: spacing.md,
  },
  definitionItem: {
    gap: spacing.xs,
    paddingBottom: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderSub,
  },
  definitionTerm: {
    fontWeight: '600',
  },
  formulasList: {
    gap: spacing.md,
  },
  formulaItem: {
    backgroundColor: colors.elevated,
    borderRadius: radius.sm,
    padding: spacing.md,
    gap: spacing.xs,
  },
  formulaText: {
    fontFamily: 'monospace',
    fontSize: 14,
    color: colors.text,
  },
  cheatSheetCard: {
    borderColor: `${colors.xp}30`,
    backgroundColor: `${colors.xp}08`,
  },
});
