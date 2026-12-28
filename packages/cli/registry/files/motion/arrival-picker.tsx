/**
 * @title Arrival Picker
 * @category Pickers
 * @description Scroll through leaving times. Bars show how long each trip takes and the busy ones run red.
 * @tags scroll, chart, time
 * @keep the bar in the middle growing thicker as it is chosen
 */
import { useState } from 'react';
import { View } from 'react-native';
import Animated, { interpolate, interpolateColor, useAnimatedReaction, useAnimatedScrollHandler, useAnimatedStyle, useSharedValue, type SharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { Text, useTheme, XStack, YStack } from '../design';
import { Odometer } from './odometer';
import { snapList, snapStop } from './snap';

export interface ArrivalPickerProps {
  /** Minutes on the road for each quarter hour from 07:00. */
  minutes?: number[];
  /** @default 58 */
  rowHeight?: number;
  /** Rows on screen. Use an odd number. @default 7 */
  visible?: number;
  onValueChange?: (index: number) => void;
}

const MINUTES = Array.from({ length: 28 }, (_, i) => Math.round(24 + 30 * Math.exp(-(((i - 6) / 3.4) ** 2)) + 18 * Math.exp(-(((i - 20) / 4) ** 2)) + Math.sin(i * 2.1) * 2));
const clock = (i: number) => `${String(7 + Math.floor(i / 4)).padStart(2, '0')}:${String((i % 4) * 15).padStart(2, '0')}`;

export function ArrivalPicker({ minutes = MINUTES, rowHeight = 58, visible = 7, onValueChange }: ArrivalPickerProps) {
  const theme = useTheme();
  const [at, setAt] = useState(0);
  const y = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((e) => {
    y.value = e.contentOffset.y / rowHeight;
  });
  const choose = (i: number) => {
    setAt(i);
    onValueChange?.(i);
  };
  useAnimatedReaction(() => Math.max(0, Math.min(minutes.length - 1, Math.round(y.value))), (now, before) => {
    if (now !== before) scheduleOnRN(choose, now);
  });
  const most = Math.max(...minutes);
  const least = Math.min(...minutes);
  return (
    <YStack gap="4">
      <XStack justify="space-between" items="flex-end"><YStack><Text color="muted">Leave at</Text><Text fontFamily="heading" fontWeight="700" fontSize="9" fontVariant={['tabular-nums']}>{clock(at)}</Text></YStack><YStack items="flex-end"><Text color="muted">On the road</Text><Odometer value={minutes[at]} size={36} format={(v) => `${v} min`} /></YStack></XStack>
      <View style={{ height: rowHeight * visible }}>
        <View pointerEvents="none" style={{ position: 'absolute', left: -10, right: -10, top: rowHeight * ((visible - 1) / 2), height: rowHeight, borderRadius: 18, backgroundColor: theme['accent-3'] }} />
        <Animated.ScrollView onScroll={onScroll} scrollEventThrottle={16} style={snapList('y')} snapToInterval={rowHeight} decelerationRate="fast" showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingVertical: rowHeight * ((visible - 1) / 2) }}>
          {minutes.map((m, i) => <Row key={i} {...{ i, y }} height={rowHeight} share={m / most} busy={(m - least) / Math.max(1, most - least)} label={clock(i)} />)}
        </Animated.ScrollView>
      </View>
    </YStack>
  );
}

function Row({ i, y, height, share, busy, label }: { i: number; y: SharedValue<number>; height: number; share: number; busy: number; label: string }) {
  const theme = useTheme();
  const color = interpolateColor(busy, [0.25, 1], [theme['accent-9'], theme.critical]);
  const row = useAnimatedStyle(() => ({ opacity: interpolate(Math.abs(y.value - i), [0, 1, 4], [1, 0.55, 0.2], 'clamp') }));
  const bar = useAnimatedStyle(() => ({ height: interpolate(Math.abs(y.value - i), [0, 1], [26, 10], 'clamp') }));
  return (
    <Animated.View style={[{ height, flexDirection: 'row', alignItems: 'center', gap: 14 }, snapStop('center'), row]}>
      <View style={{ width: 52 }}><Text fontWeight="600" fontVariant={['tabular-nums']}>{label}</Text></View>
      <View style={{ flex: 1 }}><Animated.View style={[{ width: `${share * 100}%`, borderRadius: 13, backgroundColor: color }, bar]} /></View>
    </Animated.View>
  );
}
