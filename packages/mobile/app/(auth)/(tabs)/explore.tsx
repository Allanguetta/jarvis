import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  View,
  TextInput,
  FlatList,
  ScrollView,
  Pressable,
  ActivityIndicator,
  RefreshControl,
  StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, radius, typography } from '@/theme';
import { Text, Card, Badge, Button } from '@/components/ui';
import { useExploreStore } from '@/stores/exploreStore';

const LEVELS = ['All', 'Beginner', 'Intermediate', 'Advanced'] as const;

const LEVEL_COLORS: Record<string, string> = {
  beginner: colors.success,
  intermediate: colors.warning,
  advanced: colors.coral,
};

export default function ExploreScreen() {
  const { courses, loading, query, level, search } = useExploreStore();
  const [searchText, setSearchText] = useState(query);
  const [activeLevel, setActiveLevel] = useState(level || 'All');
  const [enrollingId, setEnrollingId] = useState<string | null>(null);
  const [enrolledIds, setEnrolledIds] = useState<Set<string>>(new Set());
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    search({ q: '', level: '' });
  }, []);

  const handleSearchChange = useCallback(
    (text: string) => {
      setSearchText(text);
      if (debounceRef.current) clearTimeout(debounceRef.current);
      debounceRef.current = setTimeout(() => {
        const levelParam = activeLevel === 'All' ? '' : activeLevel.toLowerCase();
        search({ q: text, level: levelParam });
      }, 400);
    },
    [activeLevel, search],
  );

  const handleLevelPress = useCallback(
    (lvl: string) => {
      setActiveLevel(lvl);
      const levelParam = lvl === 'All' ? '' : lvl.toLowerCase();
      search({ q: searchText, level: levelParam });
    },
    [searchText, search],
  );

  const handleEnroll = useCallback(
    async (course: any) => {
      if (enrolledIds.has(course.id) || enrollingId) return;
      setEnrollingId(course.id);
      try {
        const { api } = await import('@/lib/api');
        await api.enrollCourse(course.id, course.share_code);
        setEnrolledIds((prev) => new Set(prev).add(course.id));
      } catch {
        // silently fail
      } finally {
        setEnrollingId(null);
      }
    },
    [enrolledIds, enrollingId],
  );

  const handleRefresh = useCallback(() => {
    const levelParam = activeLevel === 'All' ? '' : activeLevel.toLowerCase();
    search({ q: searchText, level: levelParam });
  }, [activeLevel, searchText, search]);

  const renderCourseCard = useCallback(
    ({ item }: { item: any }) => {
      const isEnrolled = enrolledIds.has(item.id) || item.is_enrolled;
      const levelColor = LEVEL_COLORS[item.experience_level] ?? colors.accent;

      return (
        <Card style={styles.courseCard}>
          <View style={styles.cardHeader}>
            <Text variant="heading" numberOfLines={1} style={styles.cardTitle}>
              {item.title}
            </Text>
          </View>

          {item.description ? (
            <Text
              variant="body"
              color={colors.secondary}
              numberOfLines={2}
              style={styles.cardDescription}
            >
              {item.description}
            </Text>
          ) : null}

          <View style={styles.cardMeta}>
            {item.creator_name ? (
              <View style={styles.creatorRow}>
                <Ionicons name="person-circle-outline" size={14} color={colors.muted} />
                <Text variant="caption" color={colors.muted}>
                  {item.creator_name}
                </Text>
              </View>
            ) : null}

            <View style={styles.badgeRow}>
              {item.experience_level ? (
                <Badge
                  label={item.experience_level.charAt(0).toUpperCase() + item.experience_level.slice(1)}
                  color={levelColor}
                />
              ) : null}
              {item.enrollment_count != null ? (
                <Badge
                  label={`${item.enrollment_count} enrolled`}
                  color={colors.teal}
                />
              ) : null}
            </View>
          </View>

          <Button
            title={isEnrolled ? 'Enrolled' : 'Enroll'}
            variant={isEnrolled ? 'secondary' : 'primary'}
            disabled={isEnrolled}
            loading={enrollingId === item.id}
            onPress={() => handleEnroll(item)}
            style={styles.enrollButton}
          />
        </Card>
      );
    },
    [enrolledIds, enrollingId, handleEnroll],
  );

  const renderEmpty = useCallback(() => {
    if (loading) return null;
    return (
      <View style={styles.emptyContainer}>
        <Ionicons name="search-outline" size={48} color={colors.muted} />
        <Text variant="heading" color={colors.muted} style={styles.emptyText}>
          No courses found
        </Text>
        <Text variant="body" color={colors.muted}>
          Try a different search or filter
        </Text>
      </View>
    );
  }, [loading]);

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <Text variant="title" style={styles.header}>
        Explore
      </Text>

      <View style={styles.searchBar}>
        <Ionicons name="search-outline" size={18} color={colors.muted} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search courses..."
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

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filterContainer}
        style={styles.filterScroll}
      >
        {LEVELS.map((lvl) => {
          const isActive = activeLevel === lvl;
          return (
            <Pressable
              key={lvl}
              onPress={() => handleLevelPress(lvl)}
              style={[styles.filterPill, isActive && styles.filterPillActive]}
            >
              <Text
                variant="caption"
                color={isActive ? colors.white : colors.secondary}
                style={{ fontWeight: '600' }}
              >
                {lvl}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      <FlatList
        data={courses}
        keyExtractor={(item) => item.id}
        renderItem={renderCourseCard}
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
  },
  searchInput: {
    flex: 1,
    ...typography.body,
    color: colors.text,
    padding: 0,
  },
  filterScroll: {
    flexGrow: 0,
    marginTop: spacing.md,
    marginBottom: spacing.sm,
  },
  filterContainer: {
    paddingHorizontal: spacing.lg,
    gap: spacing.sm,
  },
  filterPill: {
    paddingVertical: spacing.xs + 2,
    paddingHorizontal: spacing.md,
    borderRadius: radius.full,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
  },
  filterPillActive: {
    backgroundColor: colors.accent,
    borderColor: colors.accent,
  },
  listContent: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.xl,
    gap: spacing.md,
  },
  courseCard: {
    gap: spacing.sm,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cardTitle: {
    flex: 1,
  },
  cardDescription: {
    lineHeight: 20,
  },
  cardMeta: {
    gap: spacing.sm,
  },
  creatorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  badgeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  enrollButton: {
    marginTop: spacing.xs,
  },
  emptyContainer: {
    alignItems: 'center',
    paddingTop: spacing.xxl * 2,
    gap: spacing.sm,
  },
  emptyText: {
    marginTop: spacing.sm,
  },
  loader: {
    paddingVertical: spacing.lg,
  },
});
