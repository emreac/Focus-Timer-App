import React from 'react';
import { View, StyleSheet } from 'react-native';
import Colors from '@/constants/colors';

interface SessionDotsProps {
  total: number;
  completed: number;
  isBreak: boolean;
}

export default function SessionDots({ total, completed, isBreak }: SessionDotsProps) {
  const dots = Array.from({ length: total }, (_, i) => i);
  const color = isBreak ? Colors.breakAccent : Colors.accent;

  return (
    <View style={styles.container}>
      {dots.map(i => (
        <View
          key={i}
          style={[
            styles.dot,
            i < completed
              ? { backgroundColor: color }
              : { backgroundColor: Colors.surfaceLight },
          ]}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
});
