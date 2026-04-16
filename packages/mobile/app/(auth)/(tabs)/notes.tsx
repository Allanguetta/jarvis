import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  View,
  TextInput,
  FlatList,
  Pressable,
  ActivityIndicator,
  RefreshControl,
  StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { colors, spacing, radius, typography } from '@/theme';
import { Text, Card } from '@/components/ui';
import { useNotesStore } from '@/stores/notesStore';

function formatDate(dateStr: string): string {
  try {
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  } catch {
    return '';
  }
}

export default function NotesScreen() {
  const router = useRouter();
  const { notes, loading, fetchNotes, searchNotes } = useNotesStore();
  const [searchText, setSearchText] = useState('');
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    fetchNotes();
  }, []);

  const handleSearchChange = useCallback(
    (text: string) => {
      setSearchText(text);
      if (debounceRef.current) clearTimeout(debounceRef.current);
      debounceRef.current = setTimeout(() => {
        if (text.trim()) {
          searchNotes(text.trim());
        } else {
          fetchNotes();
        }
      }, 400);
    },
    [fetchNotes, searchNotes],
  );

  const handleRefresh = useCallback(() => {
    setSearchText('');
    fetchNotes();
  }, [fetchNotes]);

  const renderNoteCard = useCallback(
    ({ item }: { item: any }) => (
      <Pressable onPress={() => router.push(`/note/${item.id}` as any)}>
        <Card style={styles.noteCard}>
          <Text variant="heading" numberOfLines={1}>
            {item.title || 'Untitled Note'}
          </Text>

          {item.summary ? (
            <Text
              variant="body"
              color={colors.secondary}
              numberOfLines={2}
              style={styles.summary}
            >
              {item.summary}
            </Text>
          ) : null}

          <View style={styles.noteMeta}>
            {item.course_name ? (
              <View style={styles.metaChip}>
                <Ionicons name="book-outline" size={12} color={colors.accent} />
                <Text variant="caption" color={colors.accent}>
                  {item.course_name}
                </Text>
              </View>
            ) : null}

            {item.created_at ? (
              <Text variant="caption" color={colors.muted}>
                {formatDate(item.created_at)}
              </Text>
            ) : null}
          </View>
        </Card>
      </Pressable>
    ),
    [router],
  );

  const renderEmpty = useCallback(() => {
    if (loading) return null;
    return (
      <View style={styles.emptyContainer}>
        <Ionicons name="document-text-outline" size={48} color={colors.muted} />
        <Text variant="heading" color={colors.muted} style={styles.emptyTitle}>
          No notes yet
        </Text>
        <Text variant="body" color={colors.muted} style={styles.emptySubtitle}>
          Complete lessons to generate notes
        </Text>
      </View>
    );
  }, [loading]);

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <Text variant="title" style={styles.header}>
        My Notes
      </Text>

      <View style={styles.searchBar}>
        <Ionicons name="search-outline" size={18} color={colors.muted} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search notes..."
          placeholderTextColor={colors.muted}
          value={searchText}
          onChangeText={handleSearchChange}
          returnKeyType="search"
        />
        {searchText.length > 0 && (
          <Pressable onPress={() => handleSearchChange('')}>
            <Ionicons name="close-circle" size={18} color={colors.muted} />
          </Pressable>
        )}
      </View>

      <FlatList
        data={notes}
        keyExtractor={(item) => item.id}
        renderItem={renderNoteCard}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={renderEmpty}
        ListFooterComponent={
          loading ? (
            <ActivityIndicator
              size="small"
              color={colors.accent}
              style={styles.loader}
            />
          ) : null
        }
        refreshControl={
          <RefreshControl
            refreshing={loading}
            onRefresh={handleRefresh}
            tintColor={colors.accent}
            colors={[colors.accent]}
          />
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  header: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    marginHorizontal: spacing.lg,
    paddingHorizontal: spacing.md,
    height: 44,
    gap: spacing.sm,
    marginBottom: spacing.sm,
  },
  searchInput: {
    flex: 1,
    ...typography.body,
    color: colors.text,
    padding: 0,
  },
  listContent: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.xl,
    gap: spacing.md,
  },
  noteCard: {
    gap: spacing.sm,
  },
  summary: {
    lineHeight: 20,
  },
  noteMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.xs,
  },
  metaChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    backgroundColor: colors.accentLight,
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.sm,
    borderRadius: radius.full,
  },
  emptyContainer: {
    alignItems: 'center',
    paddingTop: spacing.xxl * 2,
    gap: spacing.sm,
  },
  emptyTitle: {
    marginTop: spacing.sm,
  },
  emptySubtitle: {
    textAlign: 'center',
    paddingHorizontal: spacing.xl,
  },
  loader: {
    paddingVertical: spacing.lg,
  },
});
