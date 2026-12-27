/**
 * @title Balance Slider
 * @category Interface
 * @description Split an amount between two people. Each side grows, and its number with it.
 * @tags gesture, slider
 * @keep the bigger side getting the bigger type
 */
import { useState } from 'react';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { useAnimatedReaction, useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { readableOn, spring, Text, useSeriesColors, useTheme, View, YStack } from '../design';
import { useStage } from './kit';

export interface BalanceSliderProps {
  /** @default 120 */
  total?: number;
  names?: readonly [string, string];
  onChange?: (first: number, second: number) => void;
}

const HEIGHT = 210;
const GAP = 14;

export function BalanceSlider({ total = 120, names = ['You', 'Teo'], onChange }: BalanceSliderProps) {
  const theme = useTheme();
  const colors = useSeriesColors();
  const [size, onLayout] = useStage();
  const [share, setShare] = useState(0.5);
  const t = useSharedValue(0.5);
  const start = useSharedValue(0.5);
  const grip = useSharedValue(0);
  const publish = (s: number) => {
    setShare(s);
    onChange?.(Math.round(total * s), total - Math.round(total * s));
  };
  useAnimatedReaction(() => Math.round(t.value * total) / total, (now, before) => {
    if (before !== null && now !== before) scheduleOnRN(publish, Math.min(1, Math.max(0, now)));
  });
  const pan = usePanGesture({
    minDistance: 0,
    onBegin: () => {
      'worklet';
      start.value = t.value;
      grip.value = withSpring(1, spring('bouncy'));
    },
    onUpdate: (e) => {
      'worklet';
      t.value = Math.min(0.88, Math.max(0.12, start.value + e.translationX / size.width));
    },
    onFinalize: () => {
      'worklet';
      grip.value = withSpring(0, spring('bouncy'));
      if (Math.abs(t.value - 0.5) < 0.035) t.value = withSpring(0.5, spring('bouncy'));
    },
  });
  const first = useAnimatedStyle(() => ({ width: Math.max(0, size.width * t.value - GAP / 2), borderTopRightRadius: 14 + grip.value * 16, borderBottomRightRadius: 14 + grip.value * 16 }));
  const second = useAnimatedStyle(() => ({ width: Math.max(0, size.width * (1 - t.value) - GAP / 2), borderTopLeftRadius: 14 + grip.value * 16, borderBottomLeftRadius: 14 + grip.value * 16 }));
  const one = useAnimatedStyle(() => ({ transform: [{ scale: 0.55 + t.value * 0.9 }] }));
  const two = useAnimatedStyle(() => ({ transform: [{ scale: 0.55 + (1 - t.value) * 0.9 }] }));
  const bar = useAnimatedStyle(() => ({ left: size.width * t.value - 2.5, height: 54 + grip.value * 40 }));
  const amounts = [Math.round(total * share), total - Math.round(total * share)];
  const move = (by: number) => {
    t.value = withSpring(Math.min(0.88, Math.max(0.12, t.value + by)), spring('snappy'));
  };
  const face = (i: 0 | 1) => {
    const ink = readableOn(colors[i]);
    return (
      <Animated.View style={[{ alignItems: 'center' }, i === 0 ? one : two]}>
        <Text fontFamily="heading" fontSize="9" fontWeight="700" color={ink} fontVariant={['tabular-nums']}>{`$${amounts[i]}`}</Text>
        <Text color={ink}>{names[i]}</Text>
      </Animated.View>
    );
  };
  return (
    <YStack flex={1} justify="center" px="4" gap="5" bg="background">
      <Text text="center" color="muted" fontSize="5">{`Dinner, $${total}`}</Text>
      <GestureDetector gesture={pan}>
        <Animated.View accessible accessibilityRole="adjustable" accessibilityLabel={`${names[0]} ${amounts[0]}, ${names[1]} ${amounts[1]}`} accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]} onAccessibilityAction={(e) => move(e.nativeEvent.actionName === 'increment' ? 0.05 : -0.05)} onLayout={onLayout} style={{ height: HEIGHT, flexDirection: 'row', justifyContent: 'space-between' }}>
          <Animated.View style={[{ backgroundColor: colors[0], borderRadius: 34, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }, first]}>{face(0)}</Animated.View>
          <Animated.View style={[{ backgroundColor: colors[1], borderRadius: 34, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }, second]}>{face(1)}</Animated.View>
          <View pointerEvents="none" position="absolute" top={0} bottom={0} left={0} right={0} justify="center">
            <Animated.View style={[{ position: 'absolute', width: 5, borderRadius: 3, backgroundColor: theme.color }, bar]} />
          </View>
        </Animated.View>
      </GestureDetector>
      <Text text="center" color="muted">Drag the middle</Text>
    </YStack>
  );
}
