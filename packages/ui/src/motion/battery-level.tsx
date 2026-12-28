/**
 * @title Battery Level
 * @category Loaders
 * @description A tall stack of cells that lights up to a level. Slide a finger along it to set your own.
 * @tags progress, gesture, meter
 * @keep the cells lighting from the bottom, one just after another
 */
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { interpolateColor, useAnimatedReaction, useAnimatedStyle, useSharedValue, withSpring, withTiming, type SharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { spring, Text, useTheme, YStack } from '../design';

export interface BatteryLevelProps {
  /** From 0 to 1. @default 0.68 */
  value?: number;
  /** @default 20 */
  cells?: number;
  onValueChange?: (value: number) => void;
}

export function BatteryLevel({ value = 0.68, cells = 20, onValueChange }: BatteryLevelProps) {
  const theme = useTheme();
  const level = useSharedValue(0);
  const [shown, setShown] = useState(0);
  const tall = cells * 14;
  useEffect(() => {
    level.value = withTiming(value, { duration: 1100 });
  }, [level, value]);
  useAnimatedReaction(() => Math.round(level.value * 100), (now, before) => {
    if (now !== before) scheduleOnRN(setShown, now);
  });
  const move = (y: number) => {
    'worklet';
    level.value = Math.max(0, Math.min(1, 1 - y / tall));
  };
  const pan = usePanGesture({
    minDistance: 0,
    onBegin: (e) => {
      'worklet';
      move(e.y);
    },
    onUpdate: (e) => {
      'worklet';
      move(e.y);
    },
    onFinalize: () => {
      'worklet';
      if (onValueChange) scheduleOnRN(onValueChange, level.value);
    },
  });
  return (
    <YStack items="center" gap="4">
      <Text fontFamily="heading" fontWeight="700" fontSize="10" fontVariant={['tabular-nums']}>{`${shown}%`}</Text>
      <GestureDetector gesture={pan}>
        <View accessible accessibilityRole="adjustable" accessibilityLabel="Battery" aria-valuenow={shown} style={{ width: 120, height: tall, alignItems: 'center', justifyContent: 'space-between' }}>
          {Array.from({ length: cells }, (_, i) => <Cell key={i} at={1 - (i + 0.5) / cells} level={level} off={theme['color-4']} low={theme.critical} high={theme['accent-9']} />)}
        </View>
      </GestureDetector>
    </YStack>
  );
}

function Cell({ at, level, off, low, high }: { at: number; level: SharedValue<number>; off: string; low: string; high: string }) {
  const style = useAnimatedStyle(() => {
    const on = level.value >= at;
    const tone = interpolateColor(level.value, [0.1, 0.35], [low, high]);
    return { backgroundColor: on ? tone : off, transform: [{ scaleX: withSpring(on ? 1 : 0.62, spring('bouncy')) }] };
  });
  return <Animated.View style={[{ width: 100, height: 9, borderRadius: 5 }, style]} />;
}
