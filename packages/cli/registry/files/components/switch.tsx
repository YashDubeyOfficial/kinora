/**
 * @title Switch
 * @category Inputs
 * @description The thumb stretches as you hold it and can be dragged across.
 * @tags gesture, spring
 * @keep the thumb widening under the finger
 */
import { useEffect } from 'react';
import { GestureDetector, usePanGesture, useSimultaneousGestures, useTapGesture } from 'react-native-gesture-handler';
import Animated, { interpolateColor, useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { spring, useTheme } from '../design';

export interface SwitchProps {
  value: boolean;
  onValueChange?: (value: boolean) => void;
  /** @default false */
  disabled?: boolean;
  /** Height in points. The width follows. @default 30 */
  size?: number;
  /** Spoken name for screen readers. */
  label?: string;
}

export function Switch({ value, onValueChange, disabled = false, size = 30, label }: SwitchProps) {
  const theme = useTheme();
  const width = size * 1.7;
  const thumb = size - 6;
  const travel = width - thumb - 6;
  const at = useSharedValue(value ? 1 : 0);
  const held = useSharedValue(0);
  const start = useSharedValue(0);

  useEffect(() => {
    at.value = withSpring(value ? 1 : 0, spring('snappy'));
  }, [value]);

  const commit = (next: boolean) => onValueChange?.(next);
  const pan = usePanGesture({
    enabled: !disabled,
    activeOffsetX: [-4, 4],
    onActivate: () => {
      'worklet';
      start.value = at.value;
    },
    onUpdate: (e) => {
      'worklet';
      at.value = Math.min(1, Math.max(0, start.value + e.translationX / travel));
    },
    onDeactivate: () => {
      'worklet';
      const next = at.value > 0.5;
      at.value = withSpring(next ? 1 : 0, spring('snappy'));
      if (next !== value) scheduleOnRN(commit, next);
    },
  });
  const tap = useTapGesture({
    enabled: !disabled,
    maxDuration: 600,
    onBegin: () => {
      'worklet';
      held.value = withSpring(1, spring('quick'));
    },
    onDeactivate: (e) => {
      'worklet';
      if (!e.canceled) scheduleOnRN(commit, !value);
    },
    onFinalize: () => {
      'worklet';
      held.value = withSpring(0, spring('bouncy'));
    },
  });
  const [off, on, white] = [theme['color-5'], theme['accent-9'], '#ffffff'];
  const track = useAnimatedStyle(() => ({ backgroundColor: interpolateColor(at.value, [0, 1], [off, on]) }));
  const dot = useAnimatedStyle(() => {
    const extra = held.value * thumb * 0.28;
    return { width: thumb + extra, transform: [{ translateX: at.value * (travel - extra) }] };
  });
  return (
    <GestureDetector gesture={useSimultaneousGestures(pan, tap)}>
      <Animated.View
        accessible
        accessibilityRole="switch"
        accessibilityLabel={label}
        accessibilityState={{ checked: value, disabled }}
        accessibilityActions={[{ name: 'activate' }]}
        onAccessibilityAction={() => commit(!value)}
        style={[{ width, height: size, borderRadius: size / 2, padding: 3, opacity: disabled ? 0.45 : 1 }, track]}
      >
        <Animated.View style={[{ height: thumb, borderRadius: thumb / 2, backgroundColor: white, boxShadow: '0 1px 4px rgba(0, 0, 0, 0.22)' }, dot]} />
      </Animated.View>
    </GestureDetector>
  );
}
