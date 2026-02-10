import React, { useState } from 'react';
import { View, Text, StyleSheet, Pressable, TextInput, FlatList, Alert, ScrollView, Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons, Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import Colors from '@/constants/colors';
import { TaskItem, DURATION_PRESETS } from '@/lib/storage';

interface TaskPickerProps {
  tasks: TaskItem[];
  currentTask: TaskItem | null;
  onSelect: (task: TaskItem | null) => void;
  onAdd: (name: string, duration: number) => Promise<TaskItem>;
  onDelete: (id: string) => Promise<void>;
  visible: boolean;
  onClose: () => void;
}

export default function TaskPicker({ tasks, currentTask, onSelect, onAdd, onDelete, visible, onClose }: TaskPickerProps) {
  const insets = useSafeAreaInsets();
  const [newTaskName, setNewTaskName] = useState('');
  const [newTaskDuration, setNewTaskDuration] = useState(25 * 60);
  const [isAdding, setIsAdding] = useState(false);

  const bottomPadding = Platform.OS === 'web' ? 84 : insets.bottom + 60;

  if (!visible) return null;

  const handleAdd = async () => {
    const trimmed = newTaskName.trim();
    if (!trimmed) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const task = await onAdd(trimmed, newTaskDuration);
    setNewTaskName('');
    setNewTaskDuration(25 * 60);
    setIsAdding(false);
    onSelect(task);
  };

  const handleDelete = (task: TaskItem) => {
    Alert.alert('Delete Task', `Remove "${task.name}"?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
          onDelete(task.id);
        },
      },
    ]);
  };

  const resetAndClose = () => {
    setIsAdding(false);
    setNewTaskName('');
    setNewTaskDuration(25 * 60);
    onClose();
  };

  return (
    <View style={styles.overlay}>
      <Pressable style={styles.backdrop} onPress={resetAndClose} />
      <View style={[styles.sheet, { paddingBottom: bottomPadding }]}>
        <View style={styles.handle} />
        <View style={styles.titleRow}>
          <Text style={styles.title}>Select Task</Text>
          {!isAdding && (
            <Pressable
              style={styles.addTopButton}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                setIsAdding(true);
              }}
            >
              <Feather name="plus" size={16} color="#fff" />
              <Text style={styles.addTopText}>New Task</Text>
            </Pressable>
          )}
        </View>

        {isAdding && (
          <View style={styles.addSection}>
            <View style={styles.addRow}>
              <TextInput
                style={styles.input}
                placeholder="Task name..."
                placeholderTextColor={Colors.textTertiary}
                value={newTaskName}
                onChangeText={setNewTaskName}
                autoFocus
                returnKeyType="done"
                onSubmitEditing={handleAdd}
              />
            </View>
            <Text style={styles.durationLabel}>Duration</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.durationScroll} contentContainerStyle={styles.durationScrollContent}>
              {DURATION_PRESETS.map(p => (
                <Pressable
                  key={p.value}
                  style={[styles.durationChip, newTaskDuration === p.value && styles.durationChipActive]}
                  onPress={() => {
                    Haptics.selectionAsync();
                    setNewTaskDuration(p.value);
                  }}
                >
                  <Text style={[styles.durationChipText, newTaskDuration === p.value && styles.durationChipTextActive]}>
                    {p.label}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>
            <View style={styles.addActions}>
              <Pressable style={styles.cancelBtn} onPress={() => { setIsAdding(false); setNewTaskName(''); }}>
                <Text style={styles.cancelText}>Cancel</Text>
              </Pressable>
              <Pressable
                style={[styles.createBtn, !newTaskName.trim() && styles.createBtnDisabled]}
                onPress={handleAdd}
              >
                <Text style={styles.createText}>Create</Text>
              </Pressable>
            </View>
          </View>
        )}

        {!isAdding && (
          <>
            <Pressable
              style={[styles.taskItem, !currentTask && styles.taskItemActive]}
              onPress={() => {
                Haptics.selectionAsync();
                onSelect(null);
                resetAndClose();
              }}
            >
              <View style={[styles.taskDot, { backgroundColor: Colors.textTertiary }]} />
              <View style={styles.taskInfo}>
                <Text style={[styles.taskName, !currentTask && styles.taskNameActive]}>No task</Text>
              </View>
              {!currentTask && <Ionicons name="checkmark" size={20} color={Colors.accent} />}
            </Pressable>

            <FlatList
              data={tasks}
              keyExtractor={item => item.id}
              scrollEnabled={tasks.length > 5}
              style={styles.list}
              renderItem={({ item }) => (
                <Pressable
                  style={[styles.taskItem, currentTask?.id === item.id && styles.taskItemActive]}
                  onPress={() => {
                    Haptics.selectionAsync();
                    onSelect(item);
                    resetAndClose();
                  }}
                  onLongPress={() => handleDelete(item)}
                >
                  <View style={[styles.taskDot, { backgroundColor: item.color }]} />
                  <View style={styles.taskInfo}>
                    <Text style={[styles.taskName, currentTask?.id === item.id && styles.taskNameActive]} numberOfLines={1}>
                      {item.name}
                    </Text>
                    <Text style={styles.taskDuration}>{Math.floor(item.duration / 60)} min</Text>
                  </View>
                  {currentTask?.id === item.id && <Ionicons name="checkmark" size={20} color={Colors.accent} />}
                </Pressable>
              )}
            />
          </>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'flex-end',
    zIndex: 100,
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  sheet: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    maxHeight: '70%',
  },
  handle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.surfaceHighlight,
    alignSelf: 'center',
    marginBottom: 16,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  title: {
    fontSize: 18,
    fontWeight: '700' as const,
    color: Colors.text,
  },
  addTopButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.accent,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
  },
  addTopText: {
    fontSize: 13,
    fontWeight: '600' as const,
    color: '#fff',
  },
  addSection: {
    gap: 12,
    marginBottom: 8,
  },
  addRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  input: {
    flex: 1,
    backgroundColor: Colors.surfaceLight,
    borderRadius: 12,
    padding: 14,
    fontSize: 15,
    color: Colors.text,
  },
  durationLabel: {
    fontSize: 13,
    fontWeight: '600' as const,
    color: Colors.textTertiary,
    textTransform: 'uppercase' as const,
    letterSpacing: 0.5,
  },
  durationScroll: {
    marginHorizontal: -20,
  },
  durationScrollContent: {
    paddingHorizontal: 20,
    gap: 8,
  },
  durationChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 16,
    backgroundColor: Colors.surfaceLight,
  },
  durationChipActive: {
    backgroundColor: Colors.accent,
  },
  durationChipText: {
    fontSize: 13,
    fontWeight: '600' as const,
    color: Colors.textSecondary,
  },
  durationChipTextActive: {
    color: '#fff',
  },
  addActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 4,
  },
  cancelBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: Colors.surfaceLight,
    alignItems: 'center',
  },
  cancelText: {
    fontSize: 15,
    fontWeight: '600' as const,
    color: Colors.textSecondary,
  },
  createBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: Colors.accent,
    alignItems: 'center',
  },
  createBtnDisabled: {
    opacity: 0.5,
  },
  createText: {
    fontSize: 15,
    fontWeight: '600' as const,
    color: '#fff',
  },
  list: {
    maxHeight: 300,
  },
  taskItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderRadius: 12,
    marginBottom: 4,
    gap: 12,
  },
  taskItemActive: {
    backgroundColor: Colors.accentSoft,
  },
  taskDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  taskInfo: {
    flex: 1,
    gap: 2,
  },
  taskName: {
    fontSize: 15,
    color: Colors.textSecondary,
  },
  taskNameActive: {
    color: Colors.text,
    fontWeight: '600' as const,
  },
  taskDuration: {
    fontSize: 12,
    color: Colors.textTertiary,
  },
  confirmBtn: {
    padding: 4,
  },
});
