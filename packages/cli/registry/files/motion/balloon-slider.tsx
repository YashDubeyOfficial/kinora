/**
 * @title Balloon Slider
 * @category Pickers
 * @description A balloon on a string shows the value. Pull the slider and it leans back, then swings to a stop.
 * @tags gesture, slider, physics
 * @keep the balloon lagging behind the thumb
 */
import { useState } from 'react';
import { View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { useAnimatedReaction, useAnimatedStyle, useDerivedValue, useSharedValue, withSpring } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { spring, Text, useTheme } from '../design';

export interface BalloonSliderProps {
  /** @default 40 */
  initial?: number;
  /** @default 100 */
  max?: number;
  /** Greatest lean in degrees. @default 38 */
  lean?: number;
  onValueChange?: (value: number) => void;
}

export function BalloonSlider({ initial = 40, max = 100, lean = 38, onValueChange }: BalloonSliderProps) {
  const theme = useTheme();
  const [width, setWidth] = useState(0);
  const [shown, setShown] = useState(initial);
  const p = useSharedValue(initial / max);
  const from = useSharedValue(0);
  const held = useSharedValue(0);
  const lag = useDerivedValue(() => withSpring(p.value, { mass: 1, stiffness: 90, damping: 9 }));
  useAnimatedReaction(() => Math.round(p.value * max), (now, before) => {
    if (now === before || before === null) return;
    scheduleOnRN(setShown, now);
    if (onValueChange) scheduleOnRN(onValueChange, now);
  });
  const pan = usePanGesture({
    minDistance: 0,
    onBegin: (e) => {
      'worklet';
      const at = Math.max(0, Math.min(1, e.x / width));
      if (Math.abs(at - p.value) * width > 34) p.value = withSpring(at, spring('snappy'));
      from.value = Math.abs(at - p.value) * width > 34 ? at : p.value;
      held.value = withSpring(1, spring('bouncy'));
    },
    onUpdate: (e) => {
      'worklet';
      p.value = Math.max(0, Math.min(1, from.value + e.translationX / width));
    },
    onFinalize: () => {
      'worklet';
      held.value = withSpring(0, spring('bouncy'));
    },
  });
  const thumb = useAnimatedStyle(() => ({ transform: [{ translateX: p.value * width - 17 }, { scale: 1 - held.value * 0.22 }] }));
  const fill = useAnimatedStyle(() => ({ width: p.value * width }));
  const balloon = useAnimatedStyle(() => {
    const tip = Math.max(-1, Math.min(1, (lag.value - p.value) * 5));
    return { transform: [{ translateX: p.value * width - 34 }, { translateY: 20 * (1 - held.value) }, { rotate: `${tip * lean}deg` }, { scale: 0.55 + held.value * 0.45 }] };
  });
  return (
    <GestureDetector gesture={pan}>
      <View accessible accessibilityRole="adjustable" accessibilityLabel="Amount" aria-valuenow={shown} style={{ height: 170, justifyContent: 'flex-end', marginHorizontal: 18 }} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
        <Animated.View style={[{ position: 'absolute', left: 0, bottom: 46, width: 68, alignItems: 'center', transformOrigin: 'bottom' }, balloon]}>
          <View style={{ width: 68, height: 78, borderRadius: 34, borderBottomLeftRadius: 38, borderBottomRightRadius: 38, alignItems: 'center', justifyContent: 'center', backgroundColor: theme['accent-9'] }}><Text fontFamily="heading" fontWeight="700" fontSize="7" color="on-accent" fontVariant={['tabular-nums']}>{shown}</Text></View>
          <View style={{ width: 0, height: 0, borderLeftWidth: 7, borderRightWidth: 7, borderBottomWidth: 9, borderLeftColor: 'transparent', borderRightColor: 'transparent', borderBottomColor: theme['accent-9'], marginTop: -3 }} />
          <View style={{ width: 2, height: 18, backgroundColor: theme['accent-8'] }} />
        </Animated.View>
        <View style={{ height: 40, justifyContent: 'center' }}>
          <View style={{ height: 8, borderRadius: 4, backgroundColor: theme['accent-5'] }} />
          <Animated.View style={[{ position: 'absolute', height: 8, borderRadius: 4, backgroundColor: theme['accent-9'] }, fill]} />
          <Animated.View style={[{ position: 'absolute', width: 34, height: 34, borderRadius: 17, borderWidth: 8, borderColor: theme['accent-9'], backgroundColor: theme['background-strong'] }, thumb]} />
        </View>
      </View>
    </GestureDetector>
  );
}
