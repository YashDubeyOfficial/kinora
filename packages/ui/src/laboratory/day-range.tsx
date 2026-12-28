/**
 * @title Day Range
 * @category Controls
 * @description Drag across a month to choose a stay. The band stretches after your finger and wraps from week to week.
 * @tags gesture, calendar, picker
 * @keep one band for each week, so the ends stay round when it wraps
 */
import { useState } from 'react';
import { View as RNView } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { useAnimatedReaction, useAnimatedStyle, useDerivedValue, useSharedValue, withSpring, type SharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { Icon } from '../components/icon';
import { PressScale } from '../components/shared';
import { Half } from '../components/panes';
import { Heading, spring, Text, useTheme, View, XStack, YStack } from '../design';
import { useStage } from './kit';

export interface DayRangeProps {
  /** Any day in the month to show first. @default today */
  month?: Date;
  onChange?: (from: Date, to: Date) => void;
}

const ROW = 50;

export function DayRange({ month, onChange }: DayRangeProps) {
  const theme = useTheme();
  const [size, onLayout] = useStage();
  const [first, setFirst] = useState(() => {
    const d = month ?? new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });
  const [range, setRange] = useState([9, 13]);
  const a = useSharedValue(9);
  const b = useSharedValue(13);
  // Weeks start on Monday.
  const lead = (first.getDay() + 6) % 7;
  const days = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
  const weeks = Math.ceil((lead + days) / 7);
  const cell = Math.min(52, (size.width - 32) / 7);
  const [from, to] = [Math.min(...range), Math.min(days, Math.max(...range))];
  const report = (x: number, y: number) => {
    setRange([x, y]);
    const day = (n: number) => new Date(first.getFullYear(), first.getMonth(), n);
    onChange?.(day(Math.min(x, y)), day(Math.max(x, y)));
  };
  const dayAt = (x: number, y: number) => {
    'worklet';
    const col = Math.max(0, Math.min(6, Math.floor(x / cell)));
    const row = Math.max(0, Math.min(weeks - 1, Math.floor(y / ROW)));
    return Math.max(1, Math.min(days, row * 7 + col - lead + 1));
  };
  const pan = usePanGesture({
    minDistance: 0,
    onBegin: (e) => {
      'worklet';
      const d = dayAt(e.x, e.y);
      // Near one end you move that end. Anywhere else starts afresh.
      if (d === Math.min(a.value, b.value)) a.value = Math.max(a.value, b.value);
      else if (d === Math.max(a.value, b.value)) a.value = Math.min(a.value, b.value);
      else a.value = d;
      b.value = d;
    },
    onUpdate: (e) => {
      'worklet';
      b.value = dayAt(e.x, e.y);
    },
  });
  useAnimatedReaction(
    () => [a.value, b.value],
    (now, was) => {
      if (was && (now[0] !== was[0] || now[1] !== was[1])) scheduleOnRN(report, now[0], now[1]);
    },
  );
  const turn = (by: number) => {
    const next = new Date(first.getFullYear(), first.getMonth() + by, 1);
    const last = new Date(next.getFullYear(), next.getMonth() + 1, 0).getDate();
    a.value = Math.min(a.value, last);
    b.value = Math.min(b.value, last);
    setFirst(next);
  };
  const nights = to - from;
  return (
    <Half>
      <YStack flex={1} items="center" justify="center" gap="5" bg="background" onLayout={onLayout}>
        <XStack w={cell * 7} items="center" justify="space-between">
          <YStack>
            <Heading fontSize="7">{first.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}</Heading>
            <Text color="muted">{nights === 0 ? 'One day' : `${nights} ${nights === 1 ? 'night' : 'nights'}`}</Text>
          </YStack>
          <XStack gap="2">
            {([['chevron-left', 'Month before', -1], ['chevron-right', 'Month after', 1]] as const).map(([icon, label, by]) => (
              <PressScale key={icon} accessibilityRole="button" accessibilityLabel={label} onPress={() => turn(by)}>
                <View w={44} h={44} rounded="full" items="center" justify="center" bg="color-3"><Icon name={icon} /></View>
              </PressScale>
            ))}
          </XStack>
        </XStack>
        <XStack>{['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => <Text key={i} color="muted" fontSize="3" text="center" w={cell}>{d}</Text>)}</XStack>
        <GestureDetector gesture={pan}>
          <RNView accessible accessibilityLabel={`From day ${from} to day ${to}`} style={{ width: cell * 7, height: 6 * ROW }}>
            {size.width > 0 ? Array.from({ length: weeks }, (_, row) => <Band key={row} {...{ row, lead, cell, a, b }} color={theme['accent-4']} />) : null}
            {Array.from({ length: days }, (_, i) => {
              const day = i + 1;
              const end = day === from || day === to;
              return (
                <RNView key={day} style={{ position: 'absolute', left: ((lead + i) % 7) * cell, top: Math.floor((lead + i) / 7) * ROW, width: cell, height: ROW, alignItems: 'center', justifyContent: 'center' }}>
                  <Disc on={end} color={theme['accent-9']} />
                  <Text fontWeight={end ? '700' : '500'} color={end ? 'on-accent' : 'color'} style={{ fontVariant: ['tabular-nums'] }}>{day}</Text>
                </RNView>
              );
            })}
          </RNView>
        </GestureDetector>
      </YStack>
    </Half>
  );
}

function Disc({ on, color }: { on: boolean; color: string }) {
  const k = useDerivedValue(() => withSpring(on ? 1 : 0, spring('bouncy')));
  const style = useAnimatedStyle(() => ({ opacity: Math.min(1, Math.max(0, k.value * 2)), transform: [{ scale: Math.max(0, k.value) }] }));
  return <Animated.View style={[{ position: 'absolute', width: 42, height: 42, borderRadius: 21, backgroundColor: color }, style]} />;
}

function Band({ row, lead, cell, a, b, color }: { row: number; lead: number; cell: number; a: SharedValue<number>; b: SharedValue<number>; color: string }) {
  const ends = useDerivedValue(() => {
    const start = Math.min(a.value, b.value) + lead - 1 - row * 7;
    const stop = Math.max(a.value, b.value) + lead - 1 - row * 7;
    if (stop < 0) return [0, 0, 0];
    if (start > 6) return [7, 7, 0];
    return [Math.max(0, start), Math.min(6, stop) + 1, 1];
  });
  const left = useDerivedValue(() => withSpring(ends.value[0] * cell, spring('snappy')));
  const right = useDerivedValue(() => withSpring(ends.value[1] * cell, spring('snappy')));
  const style = useAnimatedStyle(() => {
    const width = Math.max(0, right.value - left.value - cell + 42);
    return { opacity: ends.value[2] || width > 46 ? 1 : 0, left: left.value + cell / 2 - 21, width };
  });
  return <Animated.View style={[{ position: 'absolute', top: row * ROW + ROW / 2 - 21, height: 42, borderRadius: 21, backgroundColor: color }, style]} />;
}
