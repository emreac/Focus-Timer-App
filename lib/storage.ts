import AsyncStorage from '@react-native-async-storage/async-storage';

export interface FocusSession {
  id: string;
  taskName: string;
  duration: number;
  completedAt: number;
  type: 'focus' | 'break';
}

export interface TaskItem {
  id: string;
  name: string;
  color: string;
  duration: number;
  totalFocusTime: number;
  sessionsCompleted: number;
}

export interface TimerSettings {
  focusDuration: number;
  shortBreakDuration: number;
  longBreakDuration: number;
  sessionsBeforeLongBreak: number;
  autoStartBreaks: boolean;
  autoStartFocus: boolean;
}

const KEYS = {
  SESSIONS: 'focus_sessions',
  TASKS: 'focus_tasks',
  SETTINGS: 'timer_settings',
};

export const DEFAULT_SETTINGS: TimerSettings = {
  focusDuration: 25 * 60,
  shortBreakDuration: 5 * 60,
  longBreakDuration: 15 * 60,
  sessionsBeforeLongBreak: 4,
  autoStartBreaks: false,
  autoStartFocus: false,
};

export const DURATION_PRESETS = [
  { label: '5 min', value: 5 * 60 },
  { label: '10 min', value: 10 * 60 },
  { label: '15 min', value: 15 * 60 },
  { label: '20 min', value: 20 * 60 },
  { label: '25 min', value: 25 * 60 },
  { label: '30 min', value: 30 * 60 },
  { label: '45 min', value: 45 * 60 },
  { label: '60 min', value: 60 * 60 },
  { label: '90 min', value: 90 * 60 },
  { label: '120 min', value: 120 * 60 },
];

const TASK_COLORS = [
  '#FF6B4A', '#4ECDC4', '#A78BFA', '#F59E0B',
  '#EC4899', '#10B981', '#3B82F6', '#EF4444',
];

export async function getSessions(): Promise<FocusSession[]> {
  const raw = await AsyncStorage.getItem(KEYS.SESSIONS);
  return raw ? JSON.parse(raw) : [];
}

export async function addSession(session: FocusSession): Promise<void> {
  const sessions = await getSessions();
  sessions.unshift(session);
  if (sessions.length > 500) sessions.length = 500;
  await AsyncStorage.setItem(KEYS.SESSIONS, JSON.stringify(sessions));
}

export async function getTasks(): Promise<TaskItem[]> {
  const raw = await AsyncStorage.getItem(KEYS.TASKS);
  if (!raw) return [];
  const tasks: TaskItem[] = JSON.parse(raw);
  return tasks.map(t => ({ ...t, duration: t.duration || 25 * 60 }));
}

export async function addTask(name: string, duration: number): Promise<TaskItem> {
  const tasks = await getTasks();
  const colorIndex = tasks.length % TASK_COLORS.length;
  const task: TaskItem = {
    id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
    name,
    color: TASK_COLORS[colorIndex],
    duration,
    totalFocusTime: 0,
    sessionsCompleted: 0,
  };
  tasks.push(task);
  await AsyncStorage.setItem(KEYS.TASKS, JSON.stringify(tasks));
  return task;
}

export async function updateTask(id: string, updates: Partial<TaskItem>): Promise<void> {
  const tasks = await getTasks();
  const idx = tasks.findIndex(t => t.id === id);
  if (idx >= 0) {
    tasks[idx] = { ...tasks[idx], ...updates };
    await AsyncStorage.setItem(KEYS.TASKS, JSON.stringify(tasks));
  }
}

export async function deleteTask(id: string): Promise<void> {
  const tasks = await getTasks();
  await AsyncStorage.setItem(KEYS.TASKS, JSON.stringify(tasks.filter(t => t.id !== id)));
}

export async function getSettings(): Promise<TimerSettings> {
  const raw = await AsyncStorage.getItem(KEYS.SETTINGS);
  return raw ? { ...DEFAULT_SETTINGS, ...JSON.parse(raw) } : DEFAULT_SETTINGS;
}

export async function saveSettings(settings: TimerSettings): Promise<void> {
  await AsyncStorage.setItem(KEYS.SETTINGS, JSON.stringify(settings));
}

export function getTodaySessions(sessions: FocusSession[]): FocusSession[] {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const start = today.getTime();
  return sessions.filter(s => s.completedAt >= start && s.type === 'focus');
}

export function getWeekSessions(sessions: FocusSession[]): FocusSession[] {
  const now = new Date();
  const dayOfWeek = now.getDay();
  const start = new Date(now);
  start.setDate(now.getDate() - dayOfWeek);
  start.setHours(0, 0, 0, 0);
  return sessions.filter(s => s.completedAt >= start.getTime() && s.type === 'focus');
}

export function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
}

export function formatDuration(seconds: number): string {
  const hours = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  if (hours > 0) return `${hours}h ${mins}m`;
  return `${mins}m`;
}
