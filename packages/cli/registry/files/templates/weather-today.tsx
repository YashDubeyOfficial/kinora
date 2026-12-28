/**
 * @title Weather Today
 * @category Life
 * @description Drag through the day. The sky, the sun and the numbers follow the hour.
 * @tags weather, gesture, skia
 * @keep the hour as the only state, with everything else worked out from it
 */
import { useState } from 'react';
import { StyleSheet } from 'react-native';
import { BlurMask, Circle, Group, LinearGradient, Path, Rect, vec } from '@shopify/react-native-skia';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { interpolate, interpolateColor, useAnimatedReaction, useDerivedValue, useSharedValue, withSpring } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';
import { areaPath, linePath } from '../charts/core';
import { useWide } from '../components/panes';
import { spring, Text, View, XStack, YStack } from '../design';
import { Canvas } from '../design/skia';
import { Odometer } from '../motion/odometer';

export interface WeatherTodayProps {
  /** @default 'Lisbon' */
  place?: string;
  /** 24 temperatures, one for each hour. */
  temperatures?: readonly number[];
}

const DAY = [12, 11, 11, 10, 10, 11, 12, 14, 16, 18, 20, 22, 23, 24, 25, 24, 23, 21, 19, 17, 16, 15, 14, 13];
const AT = [0, 5, 7, 12, 17, 19.5, 21, 24];
const HIGH = ['#0a1030', '#1c2454', '#5b7fc4', '#2f86d6', '#3f8ad0', '#5a4a8f', '#1b1f4c', '#0a1030'];
const LOW = ['#1d2657', '#6b4a78', '#ffc49a', '#a9dcf7', '#ffd9a0', '#ff8a5c', '#4b3a74', '#1d2657'];

export function WeatherToday({ place = 'Lisbon', temperatures = DAY }: WeatherTodayProps) {
  const insets = useSafeAreaInsets();
  const wide = useWide();
  const [size, setSize] = useState({ width: 0, height: 0 });
  const hour = useSharedValue(9);
  const [shown, setShown] = useState(9);
  const { width, height } = size;
  const pan = usePanGesture({
    minDistance: 0,
    onUpdate: (e) => {
      'worklet';
      hour.value = withSpring(Math.min(23, Math.max(0, (e.x / width) * 24)), spring('quick'));
    },
  });
  useAnimatedReaction(() => Math.min(23, Math.max(0, Math.round(hour.value))), (now, before) => {
    if (before !== null && now !== before) scheduleOnRN(setShown, now);
  });
  const sky = useDerivedValue(() => [interpolateColor(hour.value, AT, HIGH), interpolateColor(hour.value, AT, LOW)]);
  // Beside the words on a large screen, the sun stays below them.
  const climb = wide ? 0.22 : 0.36;
  const sunX = useDerivedValue(() => interpolate(hour.value, [6, 20], [width * 0.08, width * 0.92]));
  const sunY = useDerivedValue(() => height * 0.62 - Math.sin(Math.max(-0.4, Math.min(Math.PI + 0.4, ((hour.value - 6) / 14) * Math.PI))) * height * climb);
  const moonX = useDerivedValue(() => interpolate((hour.value + 5) % 24, [0, 12], [width * 0.1, width * 0.9]));
  const night = useDerivedValue(() => interpolate(hour.value, [4, 7, 18.5, 21], [1, 0, 0, 1], 'clamp'));
  const day = useDerivedValue(() => 1 - night.value);
  const land = useDerivedValue(() => interpolateColor(hour.value, AT, ['#060a1c', '#1a1836', '#35506b', '#2c6b5a', '#3a6a55', '#3a2c50', '#0f1230', '#060a1c']));

  const top = height - 196;
  const min = Math.min(...temperatures);
  const max = Math.max(...temperatures);
  const xs = temperatures.map((_, i) => ((i + 0.5) / 24) * width);
  const ys = temperatures.map((t) => top + 74 - ((t - min) / Math.max(1, max - min)) * 52);
  const line = width > 0 ? linePath(xs, ys) : null;
  const dotX = useDerivedValue(() => ((hour.value + 0.5) / 24) * width);
  const dotY = useDerivedValue(() => {
    const i = Math.min(22, Math.floor(hour.value));
    return width > 0 ? ys[i] + (ys[i + 1] - ys[i]) * (hour.value - i) : 0;
  });
  const word = shown < 6 || shown > 20 ? 'Clear night' : shown < 9 ? 'Soft light' : shown < 17 ? 'Sunny' : 'Golden hour';
  return (
    <View flex={1} bg="#2f86d6">
      <GestureDetector gesture={pan}>
        <Animated.View accessible accessibilityRole="adjustable" accessibilityLabel={`${place}, ${shown}:00, ${temperatures[shown]} degrees`} accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]} onAccessibilityAction={(e) => { hour.value = withSpring(Math.min(23, Math.max(0, shown + (e.nativeEvent.actionName === 'increment' ? 1 : -1))), spring('quick')); }} onLayout={(e) => setSize(e.nativeEvent.layout)} style={StyleSheet.absoluteFill}>
          {width > 0 ? (
            <Canvas style={StyleSheet.absoluteFill}>
              <Rect x={0} y={0} width={width} height={height}><LinearGradient start={vec(0, 0)} end={vec(0, height * 0.74)} colors={sky} /></Rect>
              <Group opacity={night}>
                {Array.from({ length: 46 }, (_, i) => <Circle key={i} cx={(i * 97.3) % width} cy={(i * 53.7) % (height * 0.5)} r={0.6 + (i % 3) * 0.5} color="#ffffff" opacity={0.35 + (i % 4) * 0.2} />)}
                <Circle cx={moonX} cy={height * 0.24} r={26} color="#f4f0df" />
              </Group>
              <Group opacity={day}>
                <Circle cx={sunX} cy={sunY} r={90} color="rgba(255, 224, 150, 0.45)"><BlurMask blur={46} style="normal" /></Circle>
                <Circle cx={sunX} cy={sunY} r={34} color="#fff3c9" />
              </Group>
              <Path path={hills(width, height)} color={land} />
              {line ? <Path path={line} style="stroke" strokeWidth={3} strokeCap="round" color="rgba(255, 255, 255, 0.85)" /> : null}
              <Circle cx={dotX} cy={dotY} r={11} color="rgba(255, 255, 255, 0.35)" />
              <Circle cx={dotX} cy={dotY} r={6} color="#ffffff" />
            </Canvas>
          ) : null}
        </Animated.View>
      </GestureDetector>
      <YStack pointerEvents="none" items="center" w={wide ? '50%' : '100%'} pt={insets.top + 34} gap="1">
        <Text fontSize="6" color="#ffffff">{place}</Text>
        <XStack><Odometer value={temperatures[shown]} size={92} color="#ffffff" format={(v) => `${Math.round(v)}°`} /></XStack>
        <Text fontSize="5" color="rgba(255, 255, 255, 0.88)">{`${word}, ${String(shown).padStart(2, '0')}:00`}</Text>
      </YStack>
      <XStack pointerEvents="none" position="absolute" left={0} right={0} bottom={insets.bottom + 54} justify="space-around">
        {[3, 9, 15, 21].map((h) => <Text key={h} fontSize="3" color="rgba(255, 255, 255, 0.8)">{`${String(h).padStart(2, '0')}:00`}</Text>)}
      </XStack>
      <Text pointerEvents="none" position="absolute" left={0} right={0} bottom={insets.bottom + 18} text="center" fontSize="3" color="rgba(255, 255, 255, 0.7)">Drag through the day</Text>
    </View>
  );
}

function hills(width: number, height: number) {
  const xs = [-20, width * 0.2, width * 0.5, width * 0.78, width + 20];
  const ys = [0.66, 0.6, 0.67, 0.59, 0.65].map((y) => y * height);
  return areaPath(xs, ys, height + 10);
}
