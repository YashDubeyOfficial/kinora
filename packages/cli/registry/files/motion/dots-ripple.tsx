/**
 * @title Dots Ripple
 * @category Interaction
 * @description Touch a field of dots and a ring runs outward, lifting each dot as it passes.
 * @tags gesture, grid, wave
 * @keep several rings being able to cross
 */
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { GestureDetector, useTapGesture } from 'react-native-gesture-handler';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming, type SharedValue } from 'react-native-reanimated';
import { useTheme } from '../design';

export interface DotsRippleProps {
  /** Space between dots. @default 34 */
  gap?: number;
  /** Width of the ring. @default 90 */
  band?: number;
  /** Milliseconds for a ring to cross. @default 1400 */
  duration?: number;
}

interface Ring { x: number; y: number }

export function DotsRipple({ gap = 34, band = 90, duration = 1400 }: DotsRippleProps) {
  const theme = useTheme();
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [cols, rows] = [Math.floor(size.width / gap), Math.floor(size.height / gap)];
  const turn = useSharedValue(0);
  const spots = [useSharedValue<Ring>({ x: 0, y: 0 }), useSharedValue<Ring>({ x: 0, y: 0 }), useSharedValue<Ring>({ x: 0, y: 0 })];
  const times = [useSharedValue(1), useSharedValue(1), useSharedValue(1)];
  const far = Math.hypot(size.width, size.height) + band;
  const tap = useTapGesture({
    onBegin: (e) => {
      'worklet';
      const i = turn.value % 3;
      turn.value += 1;
      spots[i].value = { x: e.x, y: e.y };
      times[i].value = 0;
      times[i].value = withTiming(1, { duration, easing: Easing.out(Easing.quad) });
    },
  });
  return (
    <GestureDetector gesture={tap}>
      <View accessible accessibilityLabel="A field of dots. Tap to send a ring through it." onLayout={(e) => setSize(e.nativeEvent.layout)} style={[StyleSheet.absoluteFill, { backgroundColor: theme.background }]}>
        {Array.from({ length: cols * rows }, (_, i) => <Dot key={i} x={((i % cols) + 0.5) * (size.width / cols)} y={(Math.floor(i / cols) + 0.5) * (size.height / rows)} {...{ spots, times, band, far, gap }} />)}
      </View>
    </GestureDetector>
  );
}

function Dot({ x, y, spots, times, band, far, gap }: { x: number; y: number; spots: SharedValue<Ring>[]; times: SharedValue<number>[]; band: number; far: number; gap: number }) {
  const theme = useTheme();
  const style = useAnimatedStyle(() => {
    let lift = 0;
    for (let i = 0; i < 3; i++) {
      const t = times[i].value;
      if (t >= 1) continue;
      const d = Math.abs(Math.hypot(spots[i].value.x - x, spots[i].value.y - y) - t * far);
      lift = Math.max(lift, Math.max(0, 1 - d / band) * (1 - t * 0.7));
    }
    return { opacity: 0.3 + lift * 0.7, transform: [{ scale: 1 + lift * 2.6 }] };
  });
  const s = gap * 0.2;
  return <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: x - s / 2, top: y - s / 2, width: s, height: s, borderRadius: s, backgroundColor: theme['accent-9'] }, style]} />;
}
