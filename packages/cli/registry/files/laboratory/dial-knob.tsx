/**
 * @title Dial Knob
 * @category Interface
 * @description A volume knob with weight. Lights around it follow, and it clicks into each step.
 * @tags gesture, input, skia
 * @keep reading the change in angle, so it never jumps to your finger
 */
import { useState } from 'react';
import { BlurMask, Circle, Group, Line, LinearGradient, vec } from '@shopify/react-native-skia';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { useAnimatedReaction, useDerivedValue, useSharedValue, withSpring, type SharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { spring, Text, useTheme, YStack } from '../design';
import { Canvas } from '../design/skia';

const SIZE = 300;
const C = SIZE / 2;
const FROM = -2.36;
const SWEEP = 4.72;
const TICKS = 41;

export interface DialKnobProps {
  /** 0 to 100. @default 42 */
  initial?: number;
  onChange?: (value: number) => void;
}

export function DialKnob({ initial = 42, onChange }: DialKnobProps) {
  const theme = useTheme();
  const [shown, setShown] = useState(initial);
  const value = useSharedValue(initial / 100);
  const last = useSharedValue(0);
  const publish = (v: number) => {
    setShown(v);
    onChange?.(v);
  };
  useAnimatedReaction(() => Math.round(Math.min(1, Math.max(0, value.value)) * 100), (now, before) => {
    if (before !== null && now !== before) scheduleOnRN(publish, now);
  });
  const pan = usePanGesture({
    minDistance: 0,
    onBegin: (e) => {
      'worklet';
      last.value = Math.atan2(e.y - C, e.x - C);
    },
    onUpdate: (e) => {
      'worklet';
      const now = Math.atan2(e.y - C, e.x - C);
      value.value = Math.min(1.02, Math.max(-0.02, value.value + Math.atan2(Math.sin(now - last.value), Math.cos(now - last.value)) / SWEEP));
      last.value = now;
    },
    onFinalize: () => {
      'worklet';
      value.value = withSpring(Math.min(1, Math.max(0, Math.round(value.value * 40) / 40)), spring('superBouncy'));
    },
  });
  const turn = useDerivedValue(() => [{ rotate: FROM + value.value * SWEEP }]);
  const move = (by: number) => {
    value.value = withSpring(Math.min(1, Math.max(0, value.value + by)), spring('snappy'));
  };
  return (
    <YStack flex={1} items="center" justify="center" gap="4" bg="background">
      <GestureDetector gesture={pan}>
        <Animated.View accessible accessibilityRole="adjustable" accessibilityLabel="Volume" aria-valuemin={0} aria-valuemax={100} aria-valuenow={shown} accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]} onAccessibilityAction={(e) => move(e.nativeEvent.actionName === 'increment' ? 0.05 : -0.05)} style={{ width: SIZE, height: SIZE }}>
          <Canvas style={{ width: SIZE, height: SIZE }}>
            {Array.from({ length: TICKS }, (_, i) => <Tick key={i} at={i / (TICKS - 1)} value={value} on={theme['accent-9']} off={theme['color-6']} />)}
            <Circle cx={C} cy={C + 14} r={92} color={theme['shadow-color']}><BlurMask blur={18} style="normal" /></Circle>
            <Circle cx={C} cy={C} r={96}><LinearGradient start={vec(C, C - 96)} end={vec(C, C + 96)} colors={[theme['background-strong'], theme['color-5']]} /></Circle>
            <Circle cx={C} cy={C} r={84}><LinearGradient start={vec(C, C - 84)} end={vec(C, C + 84)} colors={[theme['color-4'], theme['background-strong']]} /></Circle>
            <Group transform={turn} origin={vec(C, C)}>
              <Line p1={vec(C, C - 72)} p2={vec(C, C - 48)} color={theme['accent-9']} strokeWidth={7} strokeCap="round" />
            </Group>
          </Canvas>
        </Animated.View>
      </GestureDetector>
      <Text fontFamily="heading" fontSize="11" fontWeight="700" fontVariant={['tabular-nums']}>{shown}</Text>
      <Text color="muted">Turn the knob</Text>
    </YStack>
  );
}

function Tick({ at, value, on, off }: { at: number; value: SharedValue<number>; on: string; off: string }) {
  const a = FROM + at * SWEEP;
  const lit = useDerivedValue<number>(() => Math.min(1, Math.max(0, (value.value - at) * 40 + 0.5)));
  const [p1, p2] = [118, 134].map((r) => vec(C + Math.sin(a) * r, C - Math.cos(a) * r));
  return (
    <>
      <Line p1={p1} p2={p2} color={off} strokeWidth={4} strokeCap="round" />
      <Line p1={p1} p2={p2} color={on} strokeWidth={4} strokeCap="round" opacity={lit} />
    </>
  );
}
