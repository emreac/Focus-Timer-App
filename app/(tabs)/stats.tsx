import React, { useMemo } from 'react';
import { View, Text, StyleSheet, ScrollView, Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import Colors from '@/constants/colors';
import { useTimer } from '@/lib/timer-context';
import { getTodaySessions, getWeekSessions, formatDuration } from '@/lib/storage';

function StatCard({ icon, iconColor, label, value }: { icon: string; iconColor: string; label: string; value: string }) {
  return (
    <View style={styles.statCard}>
      <View style={[styles.statIconBg, { backgroundColor: iconColor + '20' }]}>
        <Ionicons name={icon as any} size={20} color={iconColor} />
      </View>
      <Text style={styles.statCardValue}>{value}</Text>
      <Text style={styles.statCardLabel}>{label}</Text>
    </View>
  );
}

function DayBar({ label, value, maxValue, isToday }: { label: string; value: number; maxValue: number; isToday: boolean }) {
  const height = maxValue > 0 ? Math.max(4, (value / maxValue) * 120) : 4;
  return (
    <View style={styles.dayBarCol}>
      <View style={styles.dayBarContainer}>
        <View
          style={[
            styles.dayBar,
            {
              height,
              backgroundColor: isToday ? Colors.accent : Colors.surfaceHighlight,
            },
          ]}
        />
      </View>
      <Text style={[styles.dayBarLabel, isToday && { color: Colors.accent }]}>{label}</Text>
    </View>
  );
}

export default function StatsScreen() {
  const insets = useSafeAreaInsets();
  const { sessions, completedSessions } = useTimer();

  const todaySessions = useMemo(() => getTodaySessions(sessions), [sessions]);
  const weekSessions = useMemo(() => getWeekSessions(sessions), [sessions]);

  const todayTime = todaySessions.reduce((s, sess) => s + sess.duration, 0);
  const weekTime = weekSessions.reduce((s, sess) => s + sess.duration, 0);

  const dayLabels = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const today = new Date().getDay();

  const weekData = useMemo(() => {
    const now = new Date();
    const startOfWeek = new Date(now);
    startOfWeek.setDate(now.getDate() - now.getDay());
    startOfWeek.setHours(0, 0, 0, 0);

    const days = Array.from({ length: 7 }, (_, i) => {
      const dayStart = new Date(startOfWeek);
      dayStart.setDate(startOfWeek.getDate() + i);
      const dayEnd = new Date(dayStart);
      dayEnd.setDate(dayStart.getDate() + 1);

      const daySessions = sessions.filter(
        s => s.type === 'focus' && s.completedAt >= dayStart.getTime() && s.completedAt < dayEnd.getTime()
      );
      return daySessions.reduce((sum, s) => sum + s.duration, 0);
    });
    return days;
  }, [sessions]);

  const maxDayTime = Math.max(...weekData, 1);

  const recentSessions = useMemo(() => {
    return sessions
      .filter(s => s.type === 'focus')
      .slice(0, 20);
  }, [sessions]);

  const topPadding = Platform.OS === 'web' ? 67 : insets.top;

  return (
    <ScrollView
      style={[styles.container, { paddingTop: topPadding }]}
      contentContainerStyle={{ paddingBottom: Platform.OS === 'web' ? 34 : insets.bottom + 100 }}
      showsVerticalScrollIndicator={false}
    >
      <Text style={styles.screenTitle}>Statistics</Text>

      <View style={styles.statsGrid}>
        <StatCard icon="flame" iconColor={Colors.accent} label="Today" value={formatDuration(todayTime)} />
        <StatCard icon="calendar" iconColor={Colors.breakAccent} label="This Week" value={formatDuration(weekTime)} />
        <StatCard icon="checkmark-circle" iconColor={Colors.success} label="Sessions Today" value={todaySessions.length.toString()} />
        <StatCard icon="trophy" iconColor={Colors.warning} label="Total Sessions" value={completedSessions.toString()} />
      </View>

      <View style={styles.chartSection}>
        <Text style={styles.sectionTitle}>Weekly Overview</Text>
        <View style={styles.chartContainer}>
          {weekData.map((val, i) => (
            <DayBar
              key={i}
              label={dayLabels[i]}
              value={val}
              maxValue={maxDayTime}
              isToday={i === today}
            />
          ))}
        </View>
      </View>

      {recentSessions.length > 0 && (
        <View style={styles.historySection}>
          <Text style={styles.sectionTitle}>Recent Sessions</Text>
          {recentSessions.map(session => {
            const date = new Date(session.completedAt);
            const timeStr = date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
            const dateStr = date.toLocaleDateString([], { month: 'short', day: 'numeric' });
            return (
              <View key={session.id} style={styles.historyItem}>
                <View style={styles.historyLeft}>
                  <View style={[styles.historyDot, { backgroundColor: Colors.accent }]} />
                  <View>
                    <Text style={styles.historyTask}>{session.taskName}</Text>
                    <Text style={styles.historyDate}>{dateStr} at {timeStr}</Text>
                  </View>
                </View>
                <Text style={styles.historyDuration}>{formatDuration(session.duration)}</Text>
              </View>
            );
          })}
        </View>
      )}

      {recentSessions.length === 0 && (
        <View style={styles.emptyState}>
          <Ionicons name="timer-outline" size={48} color={Colors.textTertiary} />
          <Text style={styles.emptyTitle}>No sessions yet</Text>
          <Text style={styles.emptyText}>Complete your first focus session to see stats here</Text>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
    paddingHorizontal: 20,
  },
  screenTitle: {
    fontSize: 28,
    fontWeight: '700' as const,
    color: Colors.text,
    marginTop: 8,
    marginBottom: 24,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 28,
  },
  statCard: {
    flex: 1,
    minWidth: '45%',
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 16,
    gap: 8,
  },
  statIconBg: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statCardValue: {
    fontSize: 22,
    fontWeight: '700' as const,
    color: Colors.text,
  },
  statCardLabel: {
    fontSize: 12,
    color: Colors.textTertiary,
    textTransform: 'uppercase' as const,
    letterSpacing: 0.5,
  },
  chartSection: {
    marginBottom: 28,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '600' as const,
    color: Colors.text,
    marginBottom: 16,
  },
  chartContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 20,
    height: 180,
  },
  dayBarCol: {
    alignItems: 'center',
    flex: 1,
    gap: 8,
  },
  dayBarContainer: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  dayBar: {
    width: 20,
    borderRadius: 6,
    minHeight: 4,
  },
  dayBarLabel: {
    fontSize: 11,
    color: Colors.textTertiary,
    fontWeight: '500' as const,
  },
  historySection: {
    gap: 4,
  },
  historyItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.surface,
    borderRadius: 12,
    padding: 14,
    marginBottom: 6,
  },
  historyLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  historyDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  historyTask: {
    fontSize: 14,
    fontWeight: '600' as const,
    color: Colors.text,
  },
  historyDate: {
    fontSize: 12,
    color: Colors.textTertiary,
    marginTop: 2,
  },
  historyDuration: {
    fontSize: 14,
    fontWeight: '600' as const,
    color: Colors.accent,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 48,
    gap: 12,
  },
  emptyTitle: {
    fontSize: 17,
    fontWeight: '600' as const,
    color: Colors.textSecondary,
  },
  emptyText: {
    fontSize: 14,
    color: Colors.textTertiary,
    textAlign: 'center',
    maxWidth: 240,
  },
});
