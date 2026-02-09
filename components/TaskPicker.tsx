import React, { useState } from 'react';
import { View, Text, StyleSheet, Pressable, TextInput, FlatList, Alert } from 'react-native';
import { Ionicons, Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import Colors from '@/constants/colors';
import { TaskItem } from '@/lib/storage';

interface TaskPickerProps {
  tasks: TaskItem[];
  currentTask: TaskItem | null;
  onSelect: (task: TaskItem | null) => void;
  onAdd: (name: string) => Promise<TaskItem>;
  onDelete: (id: string) => Promise<void>;
  visible: boolean;
  onClose: () => void;
}

export default function TaskPicker({ tasks, currentTask, onSelect, onAdd, onDelete, visible, onClose }: TaskPickerProps) {
  const [newTaskName, setNewTaskName] = useState('');
  const [isAdding, setIsAdding] = useState(false);

  if (!visible) return null;

  const handleAdd = async () => {
    const trimmed = newTaskName.trim();
    if (!trimmed) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const task = await onAdd(trimmed);
    setNewTaskName('');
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

  return (
    <View style={styles.overlay}>
      <Pressable style={styles.backdrop} onPress={onClose} />
      <View style={styles.sheet}>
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
          <View style={styles.addRow}>
            <TextInput
              style={styles.input}
              placeholder="Task name..."
              placeholderTextColor={Colors.textTertiary}
              value={newTaskName}
              onChangeText={setNewTaskName}
              onSubmitEditing={handleAdd}
              autoFocus
              returnKeyType="done"
            />
            <Pressable onPress={handleAdd} style={styles.confirmBtn}>
              <Ionicons name="checkmark" size={22} color={Colors.accent} />
            </Pressable>
            <Pressable onPress={() => { setIsAdding(false); setNewTaskName(''); }}>
              <Ionicons name="close" size={22} color={Colors.textSecondary} />
            </Pressable>
          </View>
        )}

        <Pressable
          style={[styles.taskItem, !currentTask && styles.taskItemActive]}
          onPress={() => {
            Haptics.selectionAsync();
            onSelect(null);
            onClose();
          }}
        >
          <View style={[styles.taskDot, { backgroundColor: Colors.textTertiary }]} />
          <Text style={[styles.taskName, !currentTask && styles.taskNameActive]}>No task</Text>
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
                onClose();
              }}
              onLongPress={() => handleDelete(item)}
            >
              <View style={[styles.taskDot, { backgroundColor: item.color }]} />
              <Text style={[styles.taskName, currentTask?.id === item.id && styles.taskNameActive]} numberOfLines={1}>
                {item.name}
              </Text>
              {currentTask?.id === item.id && <Ionicons name="checkmark" size={20} color={Colors.accent} />}
            </Pressable>
          )}
        />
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
    paddingBottom: 40,
    maxHeight: '60%',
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
  list: {
    maxHeight: 240,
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
  taskName: {
    fontSize: 15,
    color: Colors.textSecondary,
    flex: 1,
  },
  taskNameActive: {
    color: Colors.text,
    fontWeight: '600' as const,
  },
  addRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 8,
  },
  input: {
    flex: 1,
    backgroundColor: Colors.surfaceLight,
    borderRadius: 10,
    padding: 12,
    fontSize: 15,
    color: Colors.text,
  },
  confirmBtn: {
    padding: 4,
  },
});
