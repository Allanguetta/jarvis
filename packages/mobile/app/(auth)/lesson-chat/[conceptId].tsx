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
import { Text } from '@/components/ui';
import { api } from '@/lib/api';
import { colors, spacing, radius, typography } from '@/theme';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  created_at?: string;
}

export default function LessonChatScreen() {
  const { conceptId, lessonTitle } = useLocalSearchParams<{
    conceptId: string;
    lessonTitle?: string;
  }>();

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [mode, setMode] = useState<'direct' | 'socratic'>('direct');
  const flatListRef = useRef<FlatList>(null);

  useEffect(() => {
    if (!conceptId) return;
    setLoading(true);
    api
      .getLessonChat(conceptId)
      .then((data) => setMessages(data.messages ?? []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [conceptId]);

  const scrollToBottom = useCallback(() => {
    setTimeout(() => flatListRef.current?.scrollToEnd({ animated: true }), 100);
  }, []);

  const handleSend = useCallback(async () => {
    const text = input.trim();
    if (!text || sending || !conceptId) return;

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: text,
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setSending(true);
    scrollToBottom();

    try {
      const res = await api.postLessonChat(conceptId, text, mode);
      const assistantMsg: ChatMessage = {
        id: res.id ?? `assistant-${Date.now()}`,
        role: 'assistant',
        content: res.content ?? res.message ?? '',
      };
      setMessages((prev) => [...prev, assistantMsg]);
      scrollToBottom();
    } catch {
      setMessages((prev) => [
        ...prev,
        { id: `err-${Date.now()}`, role: 'assistant', content: 'Sorry, something went wrong. Try again.' },
      ]);
    } finally {
      setSending(false);
    }
  }, [input, sending, conceptId, mode, scrollToBottom]);

  const renderMessage = useCallback(
    ({ item }: { item: ChatMessage }) => {
      const isUser = item.role === 'user';
      return (
        <View
          style={[
            styles.messageBubble,
            isUser ? styles.userBubble : styles.assistantBubble,
          ]}
        >
          {!isUser && (
            <View style={styles.avatarRow}>
              <View style={styles.botAvatar}>
                <Ionicons name="sparkles" size={14} color={colors.accent} />
              </View>
              <Text variant="caption" color={colors.accent} style={{ fontWeight: '600' }}>
                AI Tutor
              </Text>
            </View>
          )}
          <Text variant="body" color={isUser ? colors.white : colors.text} style={styles.messageText}>
            {item.content}
          </Text>
        </View>
      );
    },
    [],
  );

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color={colors.text} />
        </Pressable>
        <View style={styles.headerCenter}>
          <Text variant="heading" numberOfLines={1} style={styles.headerTitle}>
            AI Tutor
          </Text>
          {lessonTitle && (
            <Text variant="caption" color={colors.muted} numberOfLines={1}>
              {lessonTitle}
            </Text>
          )}
        </View>
        <Pressable
          onPress={() => setMode((m) => (m === 'direct' ? 'socratic' : 'direct'))}
          style={[styles.modeToggle, mode === 'socratic' && styles.modeToggleActive]}
        >
          <Ionicons
            name={mode === 'socratic' ? 'help-circle' : 'chatbubble-ellipses'}
            size={18}
            color={mode === 'socratic' ? colors.accent : colors.secondary}
          />
        </Pressable>
      </View>

      {/* Mode indicator */}
      <View style={styles.modeBar}>
        <Text variant="caption" color={colors.muted}>
          Mode: {mode === 'socratic' ? 'Socratic (guided questions)' : 'Direct (explanations)'}
        </Text>
      </View>

      {/* Messages */}
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={0}
      >
        {loading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={colors.accent} />
          </View>
        ) : (
          <FlatList
            ref={flatListRef}
            data={messages}
            keyExtractor={(item) => item.id}
            renderItem={renderMessage}
            contentContainerStyle={styles.messagesList}
            showsVerticalScrollIndicator={false}
            onContentSizeChange={scrollToBottom}
            ListEmptyComponent={
              <View style={styles.emptyContainer}>
                <Ionicons name="chatbubbles-outline" size={48} color={colors.muted} />
                <Text variant="body" color={colors.muted} style={styles.emptyText}>
                  Ask anything about this lesson
                </Text>
              </View>
            }
          />
        )}

        {/* Input */}
        <View style={styles.inputBar}>
          <TextInput
            style={styles.textInput}
            placeholder="Ask a question..."
            placeholderTextColor={colors.muted}
            value={input}
            onChangeText={setInput}
            multiline
            maxLength={2000}
            editable={!sending}
          />
          <Pressable
            onPress={handleSend}
            disabled={!input.trim() || sending}
            style={[styles.sendBtn, (!input.trim() || sending) && styles.sendBtnDisabled]}
          >
            {sending ? (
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
  flex: { flex: 1 },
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
    width: 36, height: 36, borderRadius: radius.sm,
    alignItems: 'center', justifyContent: 'center', backgroundColor: colors.card,
  },
  headerCenter: { flex: 1 },
  headerTitle: { fontSize: 16 },
  modeToggle: {
    width: 36, height: 36, borderRadius: radius.sm,
    alignItems: 'center', justifyContent: 'center', backgroundColor: colors.card,
  },
  modeToggleActive: { backgroundColor: colors.accentLight },
  modeBar: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
    backgroundColor: colors.surface,
  },
  loadingContainer: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  messagesList: { padding: spacing.md, paddingBottom: spacing.lg, gap: spacing.sm },
  messageBubble: {
    maxWidth: '85%',
    padding: spacing.md,
    borderRadius: radius.lg,
    gap: spacing.xs,
  },
  userBubble: {
    alignSelf: 'flex-end',
    backgroundColor: colors.accent,
    borderBottomRightRadius: radius.xs ?? 4,
  },
  assistantBubble: {
    alignSelf: 'flex-start',
    backgroundColor: colors.card,
    borderBottomLeftRadius: radius.xs ?? 4,
  },
  avatarRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  botAvatar: {
    width: 22, height: 22, borderRadius: 11,
    backgroundColor: colors.accentLight,
    alignItems: 'center', justifyContent: 'center',
  },
  messageText: { lineHeight: 22 },
  emptyContainer: {
    alignItems: 'center', paddingTop: spacing.xxl * 2, gap: spacing.sm,
  },
  emptyText: { textAlign: 'center' },
  inputBar: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.surface,
    gap: spacing.sm,
  },
  textInput: {
    flex: 1,
    ...typography.body,
    color: colors.text,
    backgroundColor: colors.card,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
    maxHeight: 100,
    borderWidth: 1,
    borderColor: colors.border,
  },
  sendBtn: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: colors.accent,
    alignItems: 'center', justifyContent: 'center',
  },
  sendBtnDisabled: { opacity: 0.4 },
});
