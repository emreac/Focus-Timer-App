import React, { createContext, useContext, useState, useCallback, useRef, useEffect, useMemo, ReactNode } from 'react';
import * as Haptics from 'expo-haptics';
import { playAlarm, stopAlarm } from './alarm';
import {
  TimerSettings,
  FocusSession,
  TaskItem,
  DEFAULT_SETTINGS,
  getSettings,
  saveSettings,
  getSessions,
  addSession,
  getTasks,
  addTask as storageAddTask,
  deleteTask as storageDeleteTask,
  updateTask,
  formatTime,
} from './storage';

type TimerMode = 'focus' | 'shortBreak' | 'longBreak';

interface TimerContextValue {
  timeRemaining: number;
  totalTime: number;
  isRunning: boolean;
  mode: TimerMode;
  completedSessions: number;
  currentTask: TaskItem | null;
  tasks: TaskItem[];
  sessions: FocusSession[];
  settings: TimerSettings;
  formattedTime: string;
  progress: number;
  customDuration: number | null;
  start: () => void;
  pause: () => void;
  reset: () => void;
  skip: () => void;
  selectTask: (task: TaskItem | null) => void;
  startQuickTask: (task: TaskItem) => void;
  addNewTask: (name: string, duration: number) => Promise<TaskItem>;
  removeTask: (id: string) => Promise<void>;
  updateSettings: (settings: TimerSettings) => Promise<void>;
  refreshData: () => Promise<void>;
  setCustomDuration: (duration: number | null) => void;
}

const TimerContext = createContext<TimerContextValue | null>(null);

export function TimerProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<TimerSettings>(DEFAULT_SETTINGS);
  const [timeRemaining, setTimeRemaining] = useState(DEFAULT_SETTINGS.focusDuration);
  const [isRunning, setIsRunning] = useState(false);
  const [mode, setMode] = useState<TimerMode>('focus');
  const [completedSessions, setCompletedSessions] = useState(0);
  const [currentTask, setCurrentTask] = useState<TaskItem | null>(null);
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [sessions, setSessions] = useState<FocusSession[]>([]);
  const [customDuration, setCustomDuration] = useState<number | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const settingsRef = useRef(settings);
  const modeRef = useRef(mode);
  const completedRef = useRef(completedSessions);
  const currentTaskRef = useRef(currentTask);
  const customDurationRef = useRef(customDuration);

  useEffect(() => { settingsRef.current = settings; }, [settings]);
  useEffect(() => { modeRef.current = mode; }, [mode]);
  useEffect(() => { completedRef.current = completedSessions; }, [completedSessions]);
  useEffect(() => { currentTaskRef.current = currentTask; }, [currentTask]);
  useEffect(() => { customDurationRef.current = customDuration; }, [customDuration]);

  const getFocusDuration = useCallback(() => {
    if (customDuration) return customDuration;
    return settings.focusDuration;
  }, [customDuration, settings.focusDuration]);

  const totalTime = useMemo(() => {
    switch (mode) {
      case 'focus': return customDuration || settings.focusDuration;
      case 'shortBreak': return settings.shortBreakDuration;
      case 'longBreak': return settings.longBreakDuration;
    }
  }, [mode, settings, customDuration]);

  const progress = totalTime > 0 ? 1 - (timeRemaining / totalTime) : 0;
  const formattedTime = formatTime(timeRemaining);

  useEffect(() => {
    (async () => {
      const [s, t, sess] = await Promise.all([getSettings(), getTasks(), getSessions()]);
      setSettings(s);
      setTasks(t);
      setSessions(sess);
      setTimeRemaining(s.focusDuration);
    })();
  }, []);

  const refreshData = useCallback(async () => {
    const [t, sess] = await Promise.all([getTasks(), getSessions()]);
    setTasks(t);
    setSessions(sess);
  }, []);

  const handleSessionComplete = useCallback(async () => {
    const currentMode = modeRef.current;
    const currentSettings = settingsRef.current;
    const task = currentTaskRef.current;
    const custDur = customDurationRef.current;

    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    playAlarm();

    if (currentMode === 'focus') {
      const sessionDuration = custDur || currentSettings.focusDuration;
      const session: FocusSession = {
        id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
        taskName: task?.name || 'Focus',
        duration: sessionDuration,
        completedAt: Date.now(),
        type: 'focus',
      };
      await addSession(session);

      if (task) {
        await updateTask(task.id, {
          totalFocusTime: task.totalFocusTime + sessionDuration,
          sessionsCompleted: task.sessionsCompleted + 1,
        });
      }

      const newCompleted = completedRef.current + 1;
      setCompletedSessions(newCompleted);

      const isLongBreak = newCompleted % currentSettings.sessionsBeforeLongBreak === 0;
      const nextMode = isLongBreak ? 'longBreak' : 'shortBreak';
      const nextDuration = isLongBreak ? currentSettings.longBreakDuration : currentSettings.shortBreakDuration;

      setMode(nextMode);
      setTimeRemaining(nextDuration);
      setIsRunning(currentSettings.autoStartBreaks);

      await refreshData();
    } else {
      setMode('focus');
      const focusDur = custDur || currentSettings.focusDuration;
      setTimeRemaining(focusDur);
      setIsRunning(currentSettings.autoStartFocus);
    }
  }, [refreshData]);

  useEffect(() => {
    if (isRunning) {
      intervalRef.current = setInterval(() => {
        setTimeRemaining(prev => {
          if (prev <= 1) {
            clearInterval(intervalRef.current!);
            intervalRef.current = null;
            setIsRunning(false);
            handleSessionComplete();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } else if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [isRunning, handleSessionComplete]);

  const start = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    stopAlarm();
    setIsRunning(true);
  }, []);

  const pause = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setIsRunning(false);
  }, []);

  const reset = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    stopAlarm();
    setIsRunning(false);
    setTimeRemaining(totalTime);
  }, [totalTime]);

  const skip = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    stopAlarm();
    setIsRunning(false);
    if (mode === 'focus') {
      const isLongBreak = (completedSessions + 1) % settings.sessionsBeforeLongBreak === 0;
      setMode(isLongBreak ? 'longBreak' : 'shortBreak');
      setTimeRemaining(isLongBreak ? settings.longBreakDuration : settings.shortBreakDuration);
    } else {
      setMode('focus');
      setTimeRemaining(customDuration || settings.focusDuration);
    }
  }, [mode, completedSessions, settings, customDuration]);

  const selectTask = useCallback((task: TaskItem | null) => {
    stopAlarm();
    setCurrentTask(task);
    if (task) {
      setCustomDuration(task.duration);
      if (!isRunning && mode === 'focus') {
        setTimeRemaining(task.duration);
      }
    } else {
      setCustomDuration(null);
      if (!isRunning && mode === 'focus') {
        setTimeRemaining(settings.focusDuration);
      }
    }
  }, [isRunning, mode, settings.focusDuration]);

  const startQuickTask = useCallback((task: TaskItem) => {
    stopAlarm();
    setCurrentTask(task);
    setCustomDuration(task.duration);
    setMode('focus');
    setTimeRemaining(task.duration);
    setIsRunning(false);
    setTimeout(() => {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      setIsRunning(true);
    }, 100);
  }, []);

  const addNewTask = useCallback(async (name: string, duration: number) => {
    const task = await storageAddTask(name, duration);
    setTasks(prev => [...prev, task]);
    return task;
  }, []);

  const removeTask = useCallback(async (id: string) => {
    await storageDeleteTask(id);
    setTasks(prev => prev.filter(t => t.id !== id));
    if (currentTask?.id === id) {
      setCurrentTask(null);
      setCustomDuration(null);
    }
  }, [currentTask]);

  const updateSettingsHandler = useCallback(async (newSettings: TimerSettings) => {
    await saveSettings(newSettings);
    setSettings(newSettings);
    if (!isRunning && !customDuration) {
      if (mode === 'focus') setTimeRemaining(newSettings.focusDuration);
      else if (mode === 'shortBreak') setTimeRemaining(newSettings.shortBreakDuration);
      else setTimeRemaining(newSettings.longBreakDuration);
    }
  }, [isRunning, mode, customDuration]);

  const value = useMemo(() => ({
    timeRemaining,
    totalTime,
    isRunning,
    mode,
    completedSessions,
    currentTask,
    tasks,
    sessions,
    settings,
    formattedTime,
    progress,
    customDuration,
    start,
    pause,
    reset,
    skip,
    selectTask,
    startQuickTask,
    addNewTask,
    removeTask,
    updateSettings: updateSettingsHandler,
    refreshData,
    setCustomDuration,
  }), [timeRemaining, totalTime, isRunning, mode, completedSessions, currentTask, tasks, sessions, settings, formattedTime, progress, customDuration, start, pause, reset, skip, selectTask, startQuickTask, addNewTask, removeTask, updateSettingsHandler, refreshData]);

  return (
    <TimerContext.Provider value={value}>
      {children}
    </TimerContext.Provider>
  );
}

export function useTimer() {
  const ctx = useContext(TimerContext);
  if (!ctx) throw new Error('useTimer must be used within TimerProvider');
  return ctx;
}
