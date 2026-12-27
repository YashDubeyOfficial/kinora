/**
 * @title Clock Picker
 * @category Interface
 * @description Drag the hands around the dial. The hour hand knows about the minutes.
 * @tags gesture, time, skia
 * @keep counting full turns, so passing twelve rolls into the next hour
 */
import { useState } from 'react';
import { Circle, Group, Line, vec } from '@shopify/react-native-skia';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { useAnimatedReaction, useDerivedValue, useSharedValue, withSpring } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { spring, Text, useTheme, YStack } from '../design';
import { Canvas } from '../design/skia';

const SIZE = 290;
const C = SIZE / 2;

export interface ClockPickerProps {
  /** Minutes since midnight. @default 610 */
  initial?: number;
  /** Snap in minutes. @default 5 */
  step?: number;
  onChange?: (minutes: number) => void;
}

const wrap = (m: number) => ((Math.round(m) % 1440) + 1440) % 1440;
const show = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;

export function ClockPicker({ initial = 610, step = 5, onChange }: ClockPickerProps) {
  const theme = useTheme();
  const [shown, setShown] = useState(initial);
  const minutes = useSharedValue(initial);
  const last = useSharedValue(0);
  const hour = useSharedValue(false);
  const publish = (m: number) => {
    const next = wrap(m);
    setShown(next);
    onChange?.(next);
  };
  useAnimatedReaction(
    () => Math.round(minutes.value / step) * step,
    (now, before) => {
      if (before !== null && now !== before) scheduleOnRN(publish, now);
    },
  );
  const pan = usePanGesture({
    minDistance: 0,
    onBegin: (e) => {
      'worklet';
      last.value = Math.atan2(e.y - C, e.x - C);
      hour.value = Math.hypot(e.x - C, e.y - C) < 74;
    },
    onUpdate: (e) => {
      'worklet';
      const now = Math.atan2(e.y - C, e.x - C);
      const d = Math.atan2(Math.sin(now - last.value), Math.cos(now - last.value));
      last.value = now;
      minutes.value += (d / (Math.PI * 2)) * (hour.value ? 720 : 60);
    },
    onFinalize: () => {
      'worklet';
      minutes.value = withSpring(Math.round(minutes.value / step) * step, spring('bouncy'));
    },
  });
  const minuteTurn = useDerivedValue(() => [{ rotate: (minutes.value / 60) * Math.PI * 2 }]);
  const hourTurn = useDerivedValue(() => [{ rotate: (minutes.value / 720) * Math.PI * 2 }]);
  const move = (by: number) => {
    minutes.value = withSpring(Math.round(minutes.value / step) * step + by, spring('snappy'));
  };
  return (
    <YStack flex={1} items="center" justify="center" gap="6" bg="background">
      <Text fontFamily="heading" fontSize="11" fontWeight="700" fontVariant={['tabular-nums']}>{show(shown)}</Text>
      <GestureDetector gesture={pan}>
        <Animated.View accessible accessibilityRole="adjustable" accessibilityLabel="Time" accessibilityValue={{ text: show(shown) }} accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]} onAccessibilityAction={(e) => move(e.nativeEvent.actionName === 'increment' ? step : -step)} style={{ width: SIZE, height: SIZE }}>
          <Canvas style={{ width: SIZE, height: SIZE }}>
            <Circle cx={C} cy={C} r={C - 2} color={theme['color-3']} />
            {Array.from({ length: 60 }, (_, i) => {
              const a = (i / 60) * Math.PI * 2;
              const big = i % 5 === 0;
              const [from, to] = [C - 16, C - (big ? 30 : 21)];
              return <Line key={i} p1={vec(C + Math.sin(a) * from, C - Math.cos(a) * from)} p2={vec(C + Math.sin(a) * to, C - Math.cos(a) * to)} color={theme[big ? 'color' : 'color-8']} strokeWidth={big ? 3 : 1.5} strokeCap="round" />;
            })}
            <Group transform={hourTurn} origin={vec(C, C)}>
              <Line p1={vec(C, C)} p2={vec(C, C - 62)} color={theme.color} strokeWidth={11} strokeCap="round" />
            </Group>
            <Group transform={minuteTurn} origin={vec(C, C)}>
              <Line p1={vec(C, C + 18)} p2={vec(C, C - 96)} color={theme['accent-9']} strokeWidth={7} strokeCap="round" />
              <Circle cx={C} cy={C - 96} r={14} color={theme['accent-9']} />
            </Group>
            <Circle cx={C} cy={C} r={9} color={theme['accent-9']} />
            <Circle cx={C} cy={C} r={3.5} color={theme['background-strong']} />
          </Canvas>
        </Animated.View>
      </GestureDetector>
      <Text color="muted">Turn either hand</Text>
    </YStack>
  );
}
