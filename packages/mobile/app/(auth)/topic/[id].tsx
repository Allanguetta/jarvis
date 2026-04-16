import React, { useEffect, useState } from 'react';
import {
  View,
  FlatList,
  Pressable,
  StyleSheet,
  SafeAreaView,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Text, Button, Skeleton } from '@/components/ui';
import { LessonRow } from '@/components/course/LessonRow';
import { colors, spacing, radius } from '@/theme';
import { api } from '@/lib/api';

export default function TopicDetailScreen() {
  const { id, courseId } = useLocalSearchParams<{ id: string; courseId: string }>();
  const router = useRouter();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    api
      .getTopicConcepts(id)
      .then(setData)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [id]);

  const concepts: any[] = data?.concepts ?? [];
  const topicTitle: string = data?.topic?.title ?? 'Topic';

  const renderItem = ({ item, index }: { item: any; index: number }) => (
    <LessonRow
      concept={item}
      index={index + 1}
      onPress={(c) => {
        router.push(`/lesson/${c.id}?courseId=${courseId}&topicId=${id}` as any);
      }}
    />
  );

  if (loading) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.header}>
          <Pressable onPress={() => router.back()} hitSlop={12}>
            <Ionicons name="arrow-back" size={24} color={colors.text} />
          </Pressable>
          <Skeleton width={160} height={22} />
          <View style={styles.headerSpacer} />
        </View>
        <View style={styles.body}>
          {[1, 2, 3, 4, 5].map((i) => (
            <Skeleton key={i} width="100%" height={72} radius={radius.md} />
          ))}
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
          {topicTitle}
        </Text>
        <View style={styles.headerSpacer} />
      </View>

      <FlatList
        data={concepts}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text variant="body" color={colors.secondary}>
              No lessons available yet.
            </Text>
          </View>
        }
      />

      <View style={styles.footer}>
        <View style={styles.footerButtons}>
          <Button
            title="Take Quiz"
            onPress={() => {
              router.push(`/quiz/${id}?courseId=${courseId}` as any);
            }}
            style={styles.footerBtn}
          />
          <Pressable
            style={styles.retrievalBtn}
            onPress={() => {
              router.push({
                pathname: '/(auth)/retrieval/[topicId]',
                params: { topicId: id ?? '', topicTitle: topicTitle },
              } as any);
            }}
          >
            <Ionicons name="brain" size={20} color={colors.teal} />
          </Pressable>
        </View>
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
    paddingVertical: spacing.sm + 4,
    gap: spacing.sm,
  },
  headerTitle: {
    flex: 1,
  },
  headerSpacer: {
    width: 24,
  },
  body: {
    padding: spacing.md,
    gap: spacing.sm,
  },
  listContent: {
    padding: spacing.md,
    paddingBottom: spacing.md,
  },
  separator: {
    height: spacing.sm,
  },
  empty: {
    alignItems: 'center',
    paddingVertical: spacing.xxl,
  },
  footer: {
    padding: spacing.md,
    paddingBottom: spacing.lg,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  footerButtons: {
    flexDirection: 'row',
    gap: spacing.sm,
    alignItems: 'center',
  },
  footerBtn: {
    flex: 1,
  },
  retrievalBtn: {
    width: 48,
    height: 48,
    borderRadius: radius.md,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.teal,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
