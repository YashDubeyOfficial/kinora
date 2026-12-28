/**
 * @title Fill Slider
 * @category Pickers
 * @description The whole screen is the slider. Drag up and the color rises, and the number changes ink as it goes under.
 * @tags gesture, slider, fullscreen
 * @keep the number being drawn twice, once for each side of the line
 */
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { useAnimatedReaction, useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { spring, Text, useTheme } from '../design';

export interface FillSliderProps {
  /** @default 420 */
  initial?: number;
  /** @default 1000 */
  max?: number;
  /** @default 10 */
  step?: number;
  /** @default 'Send this much' */
  label?: string;
  onValueChange?: (value: number) => void;
}

export function FillSlider({ initial = 420, max = 1000, step = 10, label = 'Send this much', onValueChange }: FillSliderProps) {
  const theme = useTheme();
  const [room, setRoom] = useState(1);
  const [value, setValue] = useState(initial);
  const p = useSharedValue(initial / max);
  useAnimatedReaction(() => Math.round((Math.max(0, Math.min(1, p.value)) * max) / step) * step, (now, before) => {
    if (now === before || before === null) return;
    scheduleOnRN(setValue, now);
    if (onValueChange) scheduleOnRN(onValueChange, now);
  });
  const pan = usePanGesture({
    onUpdate: (e) => {
      'worklet';
      const next = p.value - e.changeY / room;
      p.value = next < 0 || next > 1 ? p.value - (e.changeY / room) * 0.2 : next;
    },
    onFinalize: () => {
      'worklet';
      p.value = withSpring(Math.max(0, Math.min(1, p.value)), spring('bouncy'));
    },
  });
  const fill = useAnimatedStyle(() => ({ height: Math.max(0, p.value * room) }));
  const words = (ink: string) => (
    <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: room, alignItems: 'center', justifyContent: 'center' }}>
      <Text color={ink} fontWeight="600">{label}</Text>
      <Text color={ink} fontFamily="heading" fontWeight="700" fontVariant={['tabular-nums']} style={{ fontSize: 84, lineHeight: 96 }}>{`$${value}`}</Text>
    </View>
  );
  return (
    <GestureDetector gesture={pan}>
      <View accessible accessibilityRole="adjustable" accessibilityLabel={label} aria-valuenow={value} style={[StyleSheet.absoluteFill, { overflow: 'hidden', backgroundColor: theme.background }]} onLayout={(e) => setRoom(e.nativeEvent.layout.height)}>
        {words(theme['accent-11'])}
        <Animated.View style={[{ position: 'absolute', left: 0, right: 0, bottom: 0, overflow: 'hidden', backgroundColor: theme['accent-9'] }, fill]}>
          <View style={{ alignSelf: 'center', marginTop: 10, width: 44, height: 5, borderRadius: 3, backgroundColor: theme['on-accent'], opacity: 0.6 }} />
          {words(theme['on-accent'])}
        </Animated.View>
      </View>
    </GestureDetector>
  );
}
