import React, { useEffect, useState } from 'react';
import { View, Pressable, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Text, Card } from '@/components/ui';
import { api } from '@/lib/api';
import { colors, spacing, radius } from '@/theme';

interface Connection {
  id: string;
  title: string;
  topic_title?: string;
  relationship?: string;
  course_title?: string;
}

interface Props {
  conceptId: string;
  onNavigate?: (conceptId: string) => void;
}

const RELATIONSHIP_LABELS: Record<string, { label: string; icon: React.ComponentProps<typeof Ionicons>['name']; color: string }> = {
  prerequisite: { label: 'Prerequisite', icon: 'arrow-back-circle', color: colors.warning },
  builds_on: { label: 'Builds on', icon: 'layers-outline', color: colors.teal },
  next_in_sequence: { label: 'Next up', icon: 'arrow-forward-circle', color: colors.accent },
  related: { label: 'Related', icon: 'git-network-outline', color: colors.coral },
};

export function ConceptConnections({ conceptId, onNavigate }: Props) {
  const [data, setData] = useState<{
    buildingOn: Connection[];
    leadsTo: Connection[];
    crossLinks: Connection[];
  } | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!conceptId) return;
    setLoading(true);
    api
      .getConceptConnections(conceptId)
      .then(setData)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [conceptId]);

  if (loading || !data) return null;

  const hasConnections =
    (data.buildingOn?.length ?? 0) +
    (data.leadsTo?.length ?? 0) +
    (data.crossLinks?.length ?? 0) > 0;

  if (!hasConnections) return null;

  const renderConnection = (conn: Connection, relationship: string) => {
    const cfg = RELATIONSHIP_LABELS[relationship] ?? RELATIONSHIP_LABELS.related;
    return (
      <Pressable
        key={conn.id}
        onPress={() => onNavigate?.(conn.id)}
        style={styles.connectionRow}
      >
        <View style={[styles.iconBg, { backgroundColor: `${cfg.color}18` }]}>
          <Ionicons name={cfg.icon} size={16} color={cfg.color} />
        </View>
        <View style={{ flex: 1 }}>
          <Text variant="body" numberOfLines={1} style={{ fontWeight: '500' }}>
            {conn.title}
          </Text>
          <Text variant="caption" color={colors.muted}>
            {cfg.label}
            {conn.topic_title ? ` · ${conn.topic_title}` : ''}
          </Text>
        </View>
        <Ionicons name="chevron-forward" size={16} color={colors.muted} />
      </Pressable>
    );
  };

  return (
    <Card style={styles.container}>
      <View style={styles.header}>
        <Ionicons name="git-network" size={18} color={colors.accent} />
        <Text variant="heading" color={colors.accent}>
          Connections
        </Text>
      </View>

      {data.buildingOn?.map((c) => renderConnection(c, c.relationship ?? 'builds_on'))}
      {data.leadsTo?.map((c) => renderConnection(c, c.relationship ?? 'next_in_sequence'))}
      {data.crossLinks?.map((c) => renderConnection(c, 'related'))}
    </Card>
  );
}

const styles = StyleSheet.create({
  container: { gap: spacing.sm },
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.xs },
  connectionRow: {
    flexDirection: 'row', alignItems: 'center', gap: spacing.sm,
    paddingVertical: spacing.sm, borderTopWidth: 1, borderTopColor: colors.borderSub,
  },
  iconBg: {
    width: 32, height: 32, borderRadius: 16,
    alignItems: 'center', justifyContent: 'center',
  },
});
