import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Pressable, ScrollView, Switch, Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import Colors from '@/constants/colors';
import { useTimer } from '@/lib/timer-context';
import { TimerSettings } from '@/lib/storage';

function DurationPicker({ label, value, onChange, min, max, step }: {
  label: string; value: number; onChange: (v: number) => void; min: number; max: number; step: number;
}) {
  const minutes = Math.floor(value / 60);

  const decrement = () => {
    if (value - step >= min) {
      Haptics.selectionAsync();
      onChange(value - step);
    }
  };
  const increment = () => {
    if (value + step <= max) {
      Haptics.selectionAsync();
      onChange(value + step);
    }
  };

  return (
    <View style={styles.durationRow}>
      <Text style={styles.durationLabel}>{label}</Text>
      <View style={styles.durationControls}>
        <Pressable onPress={decrement} style={[styles.durationBtn, value <= min && styles.durationBtnDisabled]}>
          <Ionicons name="remove" size={18} color={value <= min ? Colors.textTertiary : Colors.text} />
        </Pressable>
        <Text style={styles.durationValue}>{minutes} min</Text>
        <Pressable onPress={increment} style={[styles.durationBtn, value >= max && styles.durationBtnDisabled]}>
          <Ionicons name="add" size={18} color={value >= max ? Colors.textTertiary : Colors.text} />
        </Pressable>
      </View>
    </View>
  );
}

function ToggleRow({ label, value, onChange }: { label: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <View style={styles.toggleRow}>
      <Text style={styles.toggleLabel}>{label}</Text>
      <Switch
        value={value}
        onValueChange={(v) => {
          Haptics.selectionAsync();
          onChange(v);
        }}
        trackColor={{ false: Colors.surfaceHighlight, true: Colors.accent }}
        thumbColor="#fff"
      />
    </View>
  );
}

export default function SettingsScreen() {
  const insets = useSafeAreaInsets();
  const { settings, updateSettings } = useTimer();
  const [localSettings, setLocalSettings] = useState<TimerSettings>(settings);

  useEffect(() => {
    setLocalSettings(settings);
  }, [settings]);

  const handleSave = async () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    await updateSettings(localSettings);
    router.back();
  };

  const update = (key: keyof TimerSettings, value: number | boolean) => {
    setLocalSettings(prev => ({ ...prev, [key]: value }));
  };

  const topPadding = Platform.OS === 'web' ? 67 : insets.top;

  return (
    <View style={[styles.container, { paddingTop: topPadding }]}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} hitSlop={12}>
          <Ionicons name="close" size={24} color={Colors.textSecondary} />
        </Pressable>
        <Text style={styles.headerTitle}>Settings</Text>
        <Pressable onPress={handleSave} hitSlop={12}>
          <Ionicons name="checkmark" size={24} color={Colors.accent} />
        </Pressable>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={{ paddingBottom: Platform.OS === 'web' ? 34 : insets.bottom + 20 }}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.sectionLabel}>Duration</Text>
        <View style={styles.section}>
          <DurationPicker
            label="Focus"
            value={localSettings.focusDuration}
            onChange={v => update('focusDuration', v)}
            min={300}
            max={7200}
            step={300}
          />
          <View style={styles.divider} />
          <DurationPicker
            label="Short Break"
            value={localSettings.shortBreakDuration}
            onChange={v => update('shortBreakDuration', v)}
            min={60}
            max={1800}
            step={60}
          />
          <View style={styles.divider} />
          <DurationPicker
            label="Long Break"
            value={localSettings.longBreakDuration}
            onChange={v => update('longBreakDuration', v)}
            min={300}
            max={3600}
            step={300}
          />
        </View>

        <Text style={styles.sectionLabel}>Sessions</Text>
        <View style={styles.section}>
          <DurationPicker
            label="Before Long Break"
            value={localSettings.sessionsBeforeLongBreak * 60}
            onChange={v => update('sessionsBeforeLongBreak', Math.round(v / 60))}
            min={120}
            max={480}
            step={60}
          />
        </View>

        <Text style={styles.sectionLabel}>Automation</Text>
        <View style={styles.section}>
          <ToggleRow
            label="Auto-start Breaks"
            value={localSettings.autoStartBreaks}
            onChange={v => update('autoStartBreaks', v)}
          />
          <View style={styles.divider} />
          <ToggleRow
            label="Auto-start Focus"
            value={localSettings.autoStartFocus}
            onChange={v => update('autoStartFocus', v)}
          />
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 14,
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '600' as const,
    color: Colors.text,
  },
  scroll: {
    flex: 1,
    paddingHorizontal: 20,
  },
  sectionLabel: {
    fontSize: 13,
    fontWeight: '600' as const,
    color: Colors.textTertiary,
    textTransform: 'uppercase' as const,
    letterSpacing: 0.5,
    marginBottom: 8,
    marginTop: 24,
    marginLeft: 4,
  },
  section: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    overflow: 'hidden',
  },
  divider: {
    height: 1,
    backgroundColor: Colors.border,
    marginLeft: 16,
  },
  durationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
  },
  durationLabel: {
    fontSize: 15,
    color: Colors.text,
    fontWeight: '500' as const,
  },
  durationControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  durationBtn: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: Colors.surfaceLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  durationBtnDisabled: {
    opacity: 0.5,
  },
  durationValue: {
    fontSize: 15,
    fontWeight: '600' as const,
    color: Colors.text,
    minWidth: 60,
    textAlign: 'center',
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
  },
  toggleLabel: {
    fontSize: 15,
    color: Colors.text,
    fontWeight: '500' as const,
  },
});
