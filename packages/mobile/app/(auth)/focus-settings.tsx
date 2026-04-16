import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  ScrollView,
  Pressable,
  Switch,
  StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Text, Card, Button } from '@/components/ui';
import { api } from '@/lib/api';
import { colors, spacing, radius } from '@/theme';

interface AttentionSettings {
  session_limit_minutes: number;
  break_duration_minutes: number;
  daily_limit_minutes: number;
  break_reminder_enabled: boolean;
  daily_done_screen_enabled: boolean;
}

const SESSION_OPTIONS = [15, 25, 30, 45, 60, 90];
const BREAK_OPTIONS = [3, 5, 10, 15];
const DAILY_OPTIONS = [30, 60, 90, 120, 180, 240];

export default function FocusSettingsScreen() {
  const [settings, setSettings] = useState<AttentionSettings>({
    session_limit_minutes: 25,
    break_duration_minutes: 5,
    daily_limit_minutes: 120,
    break_reminder_enabled: true,
    daily_done_screen_enabled: true,
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setLoading(true);
    api
      .getAttentionSettings()
      .then((data) => {
        if (data) setSettings(data);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const handleSave = useCallback(async () => {
    setSaving(true);
    try {
      await api.updateAttentionSettings(settings);
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch {}
    setSaving(false);
  }, [settings]);

  const updateField = useCallback((field: keyof AttentionSettings, value: any) => {
    setSettings((prev) => ({ ...prev, [field]: value }));
    setSaved(false);
  }, []);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color={colors.text} />
        </Pressable>
        <Text variant="heading" style={{ flex: 1, fontSize: 16 }}>Focus Settings</Text>
        <View style={{ width: 36 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Session length */}
        <Card style={styles.sectionCard}>
          <View style={styles.sectionHeader}>
            <Ionicons name="timer-outline" size={20} color={colors.accent} />
            <Text variant="heading">Session Length</Text>
          </View>
          <Text variant="body" color={colors.secondary} style={{ lineHeight: 20 }}>
            Get a break reminder after this many minutes of studying.
          </Text>
          <View style={styles.optionGrid}>
            {SESSION_OPTIONS.map((mins) => (
              <Pressable
                key={mins}
                onPress={() => updateField('session_limit_minutes', mins)}
                style={[
                  styles.optionPill,
                  settings.session_limit_minutes === mins && styles.optionPillActive,
                ]}
              >
                <Text
                  variant="body"
                  color={settings.session_limit_minutes === mins ? colors.white : colors.text}
                  style={{ fontWeight: '600' }}
                >
                  {mins}m
                </Text>
              </Pressable>
            ))}
          </View>
        </Card>

        {/* Break duration */}
        <Card style={styles.sectionCard}>
          <View style={styles.sectionHeader}>
            <Ionicons name="cafe-outline" size={20} color={colors.teal} />
            <Text variant="heading">Break Duration</Text>
          </View>
          <Text variant="body" color={colors.secondary} style={{ lineHeight: 20 }}>
            Suggested break length between study sessions.
          </Text>
          <View style={styles.optionGrid}>
            {BREAK_OPTIONS.map((mins) => (
              <Pressable
                key={mins}
                onPress={() => updateField('break_duration_minutes', mins)}
                style={[
                  styles.optionPill,
                  settings.break_duration_minutes === mins && styles.optionPillActive,
                  settings.break_duration_minutes === mins && { backgroundColor: colors.teal, borderColor: colors.teal },
                ]}
              >
                <Text
                  variant="body"
                  color={settings.break_duration_minutes === mins ? colors.white : colors.text}
                  style={{ fontWeight: '600' }}
                >
                  {mins}m
                </Text>
              </Pressable>
            ))}
          </View>
        </Card>

        {/* Daily limit */}
        <Card style={styles.sectionCard}>
          <View style={styles.sectionHeader}>
            <Ionicons name="today-outline" size={20} color={colors.warning} />
            <Text variant="heading">Daily Limit</Text>
          </View>
          <Text variant="body" color={colors.secondary} style={{ lineHeight: 20 }}>
            Maximum study time per day to prevent burnout.
          </Text>
          <View style={styles.optionGrid}>
            {DAILY_OPTIONS.map((mins) => {
              const label = mins >= 60 ? `${mins / 60}h` : `${mins}m`;
              return (
                <Pressable
                  key={mins}
                  onPress={() => updateField('daily_limit_minutes', mins)}
                  style={[
                    styles.optionPill,
                    settings.daily_limit_minutes === mins && styles.optionPillActive,
                    settings.daily_limit_minutes === mins && { backgroundColor: colors.warning, borderColor: colors.warning },
                  ]}
                >
                  <Text
                    variant="body"
                    color={settings.daily_limit_minutes === mins ? colors.white : colors.text}
                    style={{ fontWeight: '600' }}
                  >
                    {label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </Card>

        {/* Toggles */}
        <Card style={styles.sectionCard}>
          <View style={styles.sectionHeader}>
            <Ionicons name="notifications-outline" size={20} color={colors.coral} />
            <Text variant="heading">Notifications</Text>
          </View>

          <View style={styles.toggleRow}>
            <View style={{ flex: 1, gap: spacing.xs }}>
              <Text variant="body">Break reminders</Text>
              <Text variant="caption" color={colors.muted}>
                Remind you to take breaks between sessions
              </Text>
            </View>
            <Switch
              value={settings.break_reminder_enabled}
              onValueChange={(v) => updateField('break_reminder_enabled', v)}
              trackColor={{ false: colors.elevated, true: colors.accent }}
              thumbColor={colors.white}
            />
          </View>

          <View style={styles.divider} />

          <View style={styles.toggleRow}>
            <View style={{ flex: 1, gap: spacing.xs }}>
              <Text variant="body">Daily goal screen</Text>
              <Text variant="caption" color={colors.muted}>
                Show a completion screen when you hit your daily limit
              </Text>
            </View>
            <Switch
              value={settings.daily_done_screen_enabled}
              onValueChange={(v) => updateField('daily_done_screen_enabled', v)}
              trackColor={{ false: colors.elevated, true: colors.accent }}
              thumbColor={colors.white}
            />
          </View>
        </Card>

        {/* Save button */}
        <Button
          title={saved ? 'Saved!' : 'Save Settings'}
          onPress={handleSave}
          loading={saving}
          disabled={saving || saved}
        />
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
  sectionCard: { gap: spacing.sm },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  optionGrid: {
    flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginTop: spacing.xs,
  },
  optionPill: {
    paddingVertical: spacing.sm, paddingHorizontal: spacing.md,
    borderRadius: radius.md, backgroundColor: colors.elevated,
    borderWidth: 1, borderColor: colors.border,
    minWidth: 56, alignItems: 'center',
  },
  optionPillActive: { backgroundColor: colors.accent, borderColor: colors.accent },
  toggleRow: {
    flexDirection: 'row', alignItems: 'center', gap: spacing.md,
  },
  divider: { height: 1, backgroundColor: colors.border, marginVertical: spacing.xs },
});
