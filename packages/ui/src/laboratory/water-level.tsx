/**
 * @title Water Level
 * @category Controls
 * @description A slider you fill. The surface sloshes when you stop, and the number turns pale where the water covers it.
 * @tags skia, slider, physics
 * @keep the surface as a row of little springs that pull on each other
 */
import { useState } from 'react';
import { StyleSheet, View as RNView } from 'react-native';
import { Skia } from '@shopify/react-native-skia';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { useAnimatedReaction, useAnimatedStyle, useDerivedValue, useFrameCallback, useSharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { Text, useTheme, YStack } from '../design';
import { paintPicture, PictureFill } from './kit';

export interface WaterLevelProps {
  /** From 0 to 100. @default 55 */
  value?: number;
  onChange?: (value: number) => void;
}

const W = 230;
const H = 420;
const N = 32;

export function WaterLevel({ value = 55, onChange }: WaterLevelProps) {
  const theme = useTheme();
  const [shown, setShown] = useState(value);
  const goal = useSharedValue(value / 100);
  const level = useSharedValue(value / 100);
  const wave = useSharedValue<{ y: number[]; v: number[] }>({ y: Array(N).fill(0), v: Array(N).fill(0) });
  const touch = useSharedValue(-1);
  const report = (n: number) => {
    setShown(n);
    onChange?.(n);
  };
  useFrameCallback(({ timeSincePreviousFrame }) => {
    const dt = Math.min(32, timeSincePreviousFrame ?? 16) / 1000;
    const was = level.value;
    level.value += (goal.value - was) * Math.min(1, dt * 9);
    const lift = (level.value - was) * H;
    const y = [...wave.value.y];
    const v = [...wave.value.v];
    if (touch.value >= 0) for (let i = 0; i < N; i++) v[i] -= lift * 16 * Math.exp(-((i / (N - 1) - touch.value) ** 2) * 18);
    for (let pass = 0; pass < 3; pass++) {
      const h = dt / 3;
      for (let i = 0; i < N; i++) {
        const pull = (y[Math.max(0, i - 1)] + y[Math.min(N - 1, i + 1)] - 2 * y[i]) * 900;
        v[i] = (v[i] + (pull - y[i] * 22) * h) * (1 - 1.5 * h);
      }
      for (let i = 0; i < N; i++) y[i] = Math.max(-46, Math.min(46, y[i] + v[i] * h));
    }
    wave.value = { y, v };
  });
  useAnimatedReaction(
    () => Math.round(goal.value * 100),
    (now, was) => {
      if (was !== null && now !== was) scheduleOnRN(report, now);
    },
  );
  const pan = usePanGesture({
    minDistance: 0,
    onBegin: (e) => {
      'worklet';
      touch.value = Math.max(0, Math.min(1, e.x / W));
    },
    onUpdate: (e) => {
      'worklet';
      touch.value = Math.max(0, Math.min(1, e.x / W));
      goal.value = Math.max(0, Math.min(1, goal.value - e.changeY / H));
    },
  });
  const [deep, pale] = [Skia.Color(theme['accent-9']), Skia.Color(theme['accent-6'])];
  const picture = useDerivedValue(() => {
    const { y } = wave.value;
    const top = H * (1 - level.value);
    return paintPicture((canvas, paint) => {
      'worklet';
      for (const [color, k, up] of [[pale, -0.7, 7], [deep, 1, 0]] as const) {
        const b = Skia.PathBuilder.Make().moveTo(0, H).lineTo(0, top - up + y[0] * k);
        for (let i = 1; i < N; i++) {
          const [x0, x1] = [((i - 1) / (N - 1)) * W, (i / (N - 1)) * W];
          const [y0, y1] = [top - up + y[i - 1] * k, top - up + y[i] * k];
          b.quadTo(x0, y0, (x0 + x1) / 2, (y0 + y1) / 2);
        }
        paint.setColor(color);
        canvas.drawPath(b.lineTo(W, top - up + y[N - 1] * k).lineTo(W, H).close().build(), paint);
      }
    });
  });
  // The same number twice: the pale one is only seen below the surface.
  const under = useAnimatedStyle(() => ({ height: H * level.value + 7 }));
  const number = (color: string) => (
    <RNView style={{ position: 'absolute', bottom: 0, width: W, height: H, alignItems: 'center', justifyContent: 'center' }}>
      <Text fontFamily="heading" fontWeight="700" fontSize="11" color={color} style={{ fontVariant: ['tabular-nums'] }}>{shown}</Text>
    </RNView>
  );
  return (
    <YStack flex={1} items="center" justify="center" gap="6" bg="background">
      <GestureDetector gesture={pan}>
        <RNView
          accessible
          accessibilityRole="adjustable"
          accessibilityLabel="Water level"
          aria-valuemin={0} aria-valuemax={100} aria-valuenow={shown}
          accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
          onAccessibilityAction={(e) => {
            goal.value = Math.max(0, Math.min(1, goal.value + (e.nativeEvent.actionName === 'increment' ? 0.05 : -0.05)));
          }}
          style={{ width: W, height: H, borderRadius: 56, overflow: 'hidden', backgroundColor: theme['color-3'] }}
        >
          {number(theme.color)}
          <RNView pointerEvents="none" style={StyleSheet.absoluteFill}><PictureFill picture={picture} /></RNView>
          <Animated.View pointerEvents="none" style={[{ position: 'absolute', bottom: 0, width: W, overflow: 'hidden' }, under]}>{number(theme['on-accent'])}</Animated.View>
        </RNView>
      </GestureDetector>
      <Text color="muted">Drag up to fill it</Text>
    </YStack>
  );
}
