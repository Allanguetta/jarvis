import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  View,
  TextInput,
  FlatList,
  Pressable,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Text, Card } from '@/components/ui';
import { api } from '@/lib/api';
import { colors, spacing, radius, typography } from '@/theme';

interface Discussion {
  id: string;
  content: string;
  display_name?: string;
  user_id: string;
  parent_id?: string;
  created_at: string;
}

function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

export default function DiscussionsScreen() {
  const { conceptId, lessonTitle } = useLocalSearchParams<{
    conceptId: string;
    lessonTitle?: string;
  }>();

  const [discussions, setDiscussions] = useState<Discussion[]>([]);
  const [loading, setLoading] = useState(true);
  const [input, setInput] = useState('');
  const [posting, setPosting] = useState(false);
  const flatListRef = useRef<FlatList>(null);

  const loadDiscussions = useCallback(async () => {
    if (!conceptId) return;
    try {
      const data = await api.getDiscussions(conceptId);
      setDiscussions(data.discussions ?? []);
    } catch {}
  }, [conceptId]);

  useEffect(() => {
    setLoading(true);
    loadDiscussions().finally(() => setLoading(false));
  }, [loadDiscussions]);

  const handlePost = useCallback(async () => {
    const text = input.trim();
    if (!text || posting || !conceptId) return;
    setPosting(true);
    try {
      const newPost = await api.postDiscussion(conceptId, text);
      setDiscussions((prev) => [...prev, newPost]);
      setInput('');
      setTimeout(() => flatListRef.current?.scrollToEnd({ animated: true }), 100);
    } catch {}
    setPosting(false);
  }, [input, posting, conceptId]);

  const renderItem = useCallback(({ item }: { item: Discussion }) => {
    return (
      <Card style={styles.postCard}>
        <View style={styles.postHeader}>
          <View style={styles.avatarSmall}>
            <Ionicons name="person" size={12} color={colors.accent} />
          </View>
          <Text variant="caption" style={{ fontWeight: '600' }}>
            {item.display_name || 'Student'}
          </Text>
          <Text variant="caption" color={colors.muted}>
            {timeAgo(item.created_at)}
          </Text>
        </View>
        <Text variant="body" color={colors.secondary} style={{ lineHeight: 22 }}>
          {item.content}
        </Text>
      </Card>
    );
  }, []);

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color={colors.text} />
        </Pressable>
        <View style={{ flex: 1 }}>
          <Text variant="heading" numberOfLines={1} style={{ fontSize: 16 }}>
            Discussion
          </Text>
          {lessonTitle && (
            <Text variant="caption" color={colors.muted} numberOfLines={1}>
              {lessonTitle}
            </Text>
          )}
        </View>
        <Pressable onPress={loadDiscussions}>
          <Ionicons name="refresh" size={20} color={colors.secondary} />
        </Pressable>
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {loading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={colors.accent} />
          </View>
        ) : (
          <FlatList
            ref={flatListRef}
            data={discussions}
            keyExtractor={(item) => item.id}
            renderItem={renderItem}
            contentContainerStyle={styles.list}
            showsVerticalScrollIndicator={false}
            ListEmptyComponent={
              <View style={styles.empty}>
                <Ionicons name="chatbubbles-outline" size={48} color={colors.muted} />
                <Text variant="heading" color={colors.muted}>
                  No discussion yet
                </Text>
                <Text variant="body" color={colors.muted} style={{ textAlign: 'center' }}>
                  Start the conversation — share questions or insights about this lesson.
                </Text>
              </View>
            }
          />
        )}

        <View style={styles.inputBar}>
          <TextInput
            style={styles.textInput}
            placeholder="Share a thought or question..."
            placeholderTextColor={colors.muted}
            value={input}
            onChangeText={setInput}
            multiline
            maxLength={1000}
            editable={!posting}
          />
          <Pressable
            onPress={handlePost}
            disabled={!input.trim() || posting}
            style={[styles.sendBtn, (!input.trim() || posting) && { opacity: 0.4 }]}
          >
            {posting ? (
              <ActivityIndicator size="small" color={colors.white} />
            ) : (
              <Ionicons name="send" size={18} color={colors.white} />
            )}
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  header: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: spacing.md, paddingVertical: spacing.sm + 2,
    gap: spacing.sm, borderBottomWidth: 1, borderBottomColor: colors.border,
  },
  backBtn: {
    width: 36, height: 36, borderRadius: radius.sm,
    alignItems: 'center', justifyContent: 'center', backgroundColor: colors.card,
  },
  loadingContainer: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  list: { padding: spacing.md, paddingBottom: spacing.lg, gap: spacing.sm },
  postCard: { gap: spacing.sm },
  postHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  avatarSmall: {
    width: 24, height: 24, borderRadius: 12,
    backgroundColor: colors.accentLight,
    alignItems: 'center', justifyContent: 'center',
  },
  empty: {
    alignItems: 'center', paddingTop: spacing.xxl * 2, gap: spacing.sm, paddingHorizontal: spacing.xl,
  },
  inputBar: {
    flexDirection: 'row', alignItems: 'flex-end',
    paddingHorizontal: spacing.md, paddingVertical: spacing.sm,
    borderTopWidth: 1, borderTopColor: colors.border,
    backgroundColor: colors.surface, gap: spacing.sm,
  },
  textInput: {
    flex: 1, ...typography.body, color: colors.text,
    backgroundColor: colors.card, borderRadius: radius.md,
    paddingHorizontal: spacing.md, paddingVertical: spacing.sm + 2,
    maxHeight: 100, borderWidth: 1, borderColor: colors.border,
  },
  sendBtn: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: colors.accent,
    alignItems: 'center', justifyContent: 'center',
  },
});
