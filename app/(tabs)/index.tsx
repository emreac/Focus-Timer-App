import React, { useState } from 'react';
import { View, Text, StyleSheet, Pressable, Platform, ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons, Feather } from '@expo/vector-icons';
import Animated, {
  useAnimatedStyle,
  withSpring,
  useSharedValue,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import Colors from '@/constants/colors';
import CircularProgress from '@/components/CircularProgress';
import SessionDots from '@/components/SessionDots';
import TaskPicker from '@/components/TaskPicker';
import { useTimer } from '@/lib/timer-context';
import { formatDuration, getTodaySessions } from '@/lib/storage';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

function QuickTaskCard({ task, isActive, onPress }: { task: any; isActive: boolean; onPress: () => void }) {
  return (
    <Pressable
      style={[styles.quickCard, isActive && { borderColor: task.color, borderWidth: 1.5 }]}
      onPress={onPress}
    >
      <View style={[styles.quickDot, { backgroundColor: task.color }]} />
      <Text style={styles.quickName} numberOfLines={1}>{task.name}</Text>
      <Text style={styles.quickTime}>{Math.floor(task.duration / 60)} min</Text>
    </Pressable>
  );
}

export default function TimerScreen() {
  const insets = useSafeAreaInsets();
  const {
    formattedTime,
    isRunning,
    mode,
    progress,
    completedSessions,
    currentTask,
    tasks,
    sessions,
    settings,
    start,
    pause,
    reset,
    skip,
    selectTask,
    startQuickTask,
    addNewTask,
    removeTask,
  } = useTimer();

  const [showTaskPicker, setShowTaskPicker] = useState(false);
  const buttonScale = useSharedValue(1);

  const isBreak = mode !== 'focus';
  const modeLabel = mode === 'focus' ? 'Focus' : mode === 'shortBreak' ? 'Short Break' : 'Long Break';
  const todaySessions = getTodaySessions(sessions);
  const todayFocusTime = todaySessions.reduce((sum, s) => sum + s.duration, 0);

  const buttonAnimStyle = useAnimatedStyle(() => ({
    transform: [{ scale: buttonScale.value }],
  }));

  const handleMainButton = () => {
    buttonScale.value = withSpring(0.92, { damping: 15 }, () => {
      buttonScale.value = withSpring(1, { damping: 10 });
    });
    if (isRunning) {
      pause();
    } else {
      start();
    }
  };

  const handleQuickTask = (task: any) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    startQuickTask(task);
  };

  const topPadding = Platform.OS === 'web' ? 67 : insets.top;
  const accentColor = isBreak ? Colors.breakAccent : Colors.accent;

  return (
    <View style={[styles.container, { paddingTop: topPadding }]}>
      <View style={styles.header}>
        <Pressable
          style={styles.taskButton}
          onPress={() => setShowTaskPicker(true)}
        >
          {currentTask ? (
            <>
              <View style={[styles.taskIndicator, { backgroundColor: currentTask.color }]} />
              <Text style={styles.taskButtonText} numberOfLines={1}>{currentTask.name}</Text>
              <Text style={styles.taskButtonTime}>{Math.floor(currentTask.duration / 60)}m</Text>
            </>
          ) : (
            <>
              <Feather name="target" size={14} color={Colors.textSecondary} />
              <Text style={[styles.taskButtonText, { color: Colors.textSecondary }]}>Select task</Text>
            </>
          )}
          <Feather name="chevron-down" size={14} color={Colors.textTertiary} />
        </Pressable>

        <Pressable onPress={() => router.push('/settings')} hitSlop={12}>
          <Feather name="settings" size={22} color={Colors.textSecondary} />
        </Pressable>
      </View>

      {tasks.length > 0 && !isRunning && (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.quickScroll}
          contentContainerStyle={styles.quickScrollContent}
        >
          {tasks.map(task => (
            <QuickTaskCard
              key={task.id}
              task={task}
              isActive={currentTask?.id === task.id}
              onPress={() => handleQuickTask(task)}
            />
          ))}
        </ScrollView>
      )}

      <View style={styles.modeRow}>
        <View style={[styles.modePill, { backgroundColor: isBreak ? Colors.breakAccentSoft : Colors.accentSoft }]}>
          <Text style={[styles.modeText, { color: accentColor }]}>{modeLabel}</Text>
        </View>
      </View>

      <View style={styles.timerSection}>
        <CircularProgress
          size={260}
          strokeWidth={8}
          progress={progress}
          isBreak={isBreak}
        />
        <View style={styles.timerOverlay}>
          <Text style={styles.timerText}>{formattedTime}</Text>
          <SessionDots
            total={settings.sessionsBeforeLongBreak}
            completed={completedSessions % settings.sessionsBeforeLongBreak}
            isBreak={isBreak}
          />
        </View>
      </View>

      <View style={styles.controls}>
        <Pressable style={styles.secondaryButton} onPress={reset}>
          <Ionicons name="refresh" size={24} color={Colors.textSecondary} />
        </Pressable>

        <AnimatedPressable
          style={[styles.mainButton, { backgroundColor: accentColor }, buttonAnimStyle]}
          onPress={handleMainButton}
        >
          <Ionicons
            name={isRunning ? 'pause' : 'play'}
            size={32}
            color="#fff"
            style={!isRunning ? { marginLeft: 3 } : undefined}
          />
        </AnimatedPressable>

        <Pressable style={styles.secondaryButton} onPress={skip}>
          <Ionicons name="play-skip-forward" size={24} color={Colors.textSecondary} />
        </Pressable>
      </View>

      <View style={styles.statsRow}>
        <View style={styles.statItem}>
          <Text style={styles.statValue}>{todaySessions.length}</Text>
          <Text style={styles.statLabel}>Sessions</Text>
        </View>
        <View style={[styles.statDivider, { backgroundColor: Colors.border }]} />
        <View style={styles.statItem}>
          <Text style={styles.statValue}>{formatDuration(todayFocusTime)}</Text>
          <Text style={styles.statLabel}>Focus Time</Text>
        </View>
      </View>

      <TaskPicker
        tasks={tasks}
        currentTask={currentTask}
        onSelect={selectTask}
        onAdd={addNewTask}
        onDelete={removeTask}
        visible={showTaskPicker}
        onClose={() => setShowTaskPicker(false)}
      />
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
    paddingVertical: 12,
  },
  taskButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Colors.surface,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 20,
    maxWidth: '70%',
  },
  taskIndicator: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  taskButtonText: {
    fontSize: 14,
    color: Colors.text,
    fontWeight: '500' as const,
    flexShrink: 1,
  },
  taskButtonTime: {
    fontSize: 12,
    color: Colors.textTertiary,
    fontWeight: '600' as const,
  },
  quickScroll: {
    maxHeight: 56,
    marginBottom: 4,
  },
  quickScrollContent: {
    paddingHorizontal: 20,
    gap: 10,
  },
  quickCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Colors.surfaceLight,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: 'transparent',
  },
  quickDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  quickName: {
    fontSize: 13,
    fontWeight: '600' as const,
    color: Colors.text,
    maxWidth: 100,
  },
  quickTime: {
    fontSize: 12,
    color: Colors.textTertiary,
    fontWeight: '500' as const,
  },
  modeRow: {
    alignItems: 'center',
    marginTop: 8,
  },
  modePill: {
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 14,
  },
  modeText: {
    fontSize: 13,
    fontWeight: '700' as const,
    letterSpacing: 1,
    textTransform: 'uppercase' as const,
  },
  timerSection: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  timerOverlay: {
    position: 'absolute',
    alignItems: 'center',
    gap: 12,
  },
  timerText: {
    fontSize: 56,
    fontWeight: '200' as const,
    color: Colors.text,
    fontVariant: ['tabular-nums'],
    letterSpacing: 2,
  },
  controls: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 32,
    paddingBottom: 24,
  },
  mainButton: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: Colors.surfaceLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 20,
    paddingBottom: 12,
    gap: 24,
  },
  statItem: {
    alignItems: 'center',
    gap: 4,
  },
  statValue: {
    fontSize: 18,
    fontWeight: '700' as const,
    color: Colors.text,
  },
  statLabel: {
    fontSize: 12,
    color: Colors.textTertiary,
    textTransform: 'uppercase' as const,
    letterSpacing: 0.5,
  },
  statDivider: {
    width: 1,
    height: 28,
  },
});
