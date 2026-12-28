/**
 * @title Rating
 * @category Inputs
 * @description Slide across the stars to rate. Each one fills to the exact point under your finger and hops as it completes.
 * @tags gesture, spring, svg
 * @keep the partial fill while dragging, and the hop
 */
import { useEffect } from 'react';
import { View } from 'react-native';
import { GestureDetector, usePanGesture, useSimultaneousGestures, useTapGesture } from 'react-native-gesture-handler';
import Animated, { useAnimatedReaction, useAnimatedStyle, useSharedValue, withSequence, withSpring, withTiming, type SharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { spring, useTheme } from '../design';
import { Icon } from './icon';

export interface RatingProps {
  value: number;
  onValueChange?: (value: number) => void;
  /** Number of stars. @default 5 */
  count?: number;
  /** Star size in points. @default 36 */
  size?: number;
  /** Smallest step, for example 0.5. @default 1 */
  step?: number;
}

export function Rating({ value, onValueChange, count = 5, size = 36, step = 1 }: RatingProps) {
  const cell = size + 6;
  const at = useSharedValue(value);
  const held = useSharedValue(0);
  useEffect(() => {
    if (held.value === 0) at.value = withSpring(value, spring('quick'));
  }, [value]);
  const commit = (v: number) => onValueChange?.(v);
  const pan = usePanGesture({
    activeOffsetX: [-4, 4],
    onActivate: () => {
      'worklet';
      held.value = 1;
    },
    onUpdate: (e) => {
      'worklet';
      at.value = Math.min(count, Math.max(0, e.x / cell));
    },
    onDeactivate: () => {
      'worklet';
      const next = Math.min(count, Math.ceil(at.value / step) * step);
      held.value = 0;
      at.value = withSpring(next, spring('quick'));
      scheduleOnRN(commit, next);
    },
  });
  const tap = useTapGesture({
    onDeactivate: (e) => {
      'worklet';
      if (e.canceled) return;
      scheduleOnRN(commit, Math.min(count, Math.max(step, Math.ceil(e.x / cell / step) * step)));
    },
  });
  const gesture = useSimultaneousGestures(pan, tap);
  return (
    <View style={{ alignItems: 'flex-start' }}>
    <GestureDetector gesture={gesture}>
      <Animated.View
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel="Rating"
        aria-valuemin={0} aria-valuemax={count} aria-valuenow={value} aria-valuetext={`${value} of ${count}`}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        onAccessibilityAction={(e) => commit(Math.min(count, Math.max(0, value + (e.nativeEvent.actionName === 'increment' ? step : -step))))}
        style={{ flexDirection: 'row', height: size + 10, alignItems: 'center' }}
      >
        {Array.from({ length: count }, (_, i) => <Star key={i} index={i} at={at} size={size} cell={cell} />)}
      </Animated.View>
    </GestureDetector>
    </View>
  );
}

function Star({ index, at, size, cell }: { index: number; at: SharedValue<number>; size: number; cell: number }) {
  const theme = useTheme();
  const hop = useSharedValue(0);
  useAnimatedReaction(
    () => at.value >= index + 0.98,
    (full, before) => {
      if (full && before === false) hop.value = withSequence(withTiming(1, { duration: 90 }), withSpring(0, spring('superBouncy')));
    },
  );
  const move = useAnimatedStyle(() => ({ transform: [{ translateY: -7 * hop.value }, { scale: 1 + 0.12 * hop.value }] }));
  const clip = useAnimatedStyle(() => ({ width: Math.min(1, Math.max(0, at.value - index)) * size }));
  return (
    <Animated.View style={[{ width: cell, alignItems: 'center' }, move]}>
      <Animated.View style={{ width: size, height: size }}>
        <Icon name="star" size={size} color={theme['color-6']} filled />
        <Animated.View style={[{ position: 'absolute', left: 0, top: 0, height: size, overflow: 'hidden' }, clip]}>
          <Icon name="star" size={size} color={theme['accent-9']} filled />
        </Animated.View>
      </Animated.View>
    </Animated.View>
  );
}
