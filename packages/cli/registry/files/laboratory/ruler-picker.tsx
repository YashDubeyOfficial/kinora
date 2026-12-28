/**
 * @title Ruler Picker
 * @category Controls
 * @description A tape measure under a fixed needle. Flick it and it always comes to rest on a mark.
 * @tags skia, gesture, picker
 * @keep drawing only the marks on screen, so the range can be as long as you like
 */
import { useState } from 'react';
import { StyleSheet, View as RNView } from 'react-native';
import { Skia } from '@shopify/react-native-skia';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import { useAnimatedReaction, useDerivedValue, useSharedValue, withDecay, withSpring } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { spring, Text, useTheme, View, XStack, YStack } from '../design';
import { paintPicture, PictureFill, useStage } from './kit';

export interface RulerPickerProps {
  /** @default 68.4 */
  value?: number;
  /** @default 30 */
  min?: number;
  /** @default 200 */
  max?: number;
  /** @default 'kg' */
  unit?: string;
  onChange?: (value: number) => void;
}

const GAP = 11;
const PER = 10;

export function RulerPicker({ value = 68.4, min = 30, max = 200, unit = 'kg', onChange }: RulerPickerProps) {
  const theme = useTheme();
  const [size, onLayout] = useStage();
  const [shown, setShown] = useState(value);
  // The place on the tape, counted in marks from the start.
  const at = useSharedValue((value - min) * PER);
  const marks = (max - min) * PER;
  const report = (n: number) => {
    const v = min + n / PER;
    setShown(v);
    onChange?.(v);
  };
  const speed = useSharedValue(0);
  const pan = usePanGesture({
    minDistance: 0,
    onBegin: () => {
      'worklet';
      at.value = at.value + 0;
      speed.value = 0;
    },
    onUpdate: (e) => {
      'worklet';
      speed.value = e.velocityX;
      const next = at.value - e.changeX / GAP;
      // Past either end the tape gets heavy.
      at.value = next < 0 || next > marks ? at.value - e.changeX / GAP / 4 : next;
    },
    onFinalize: () => {
      'worklet';
      const settle = () => {
        'worklet';
        at.value = withSpring(Math.max(0, Math.min(marks, Math.round(at.value))), spring('snappy'));
      };
      if (at.value < 0 || at.value > marks || Math.abs(speed.value) < 60) settle();
      else
        at.value = withDecay({ velocity: -speed.value / GAP, deceleration: 0.997, clamp: [0, marks] }, (done) => {
          'worklet';
          if (done) settle();
        });
    },
  });
  useAnimatedReaction(
    () => Math.max(0, Math.min(marks, Math.round(at.value))),
    (now, was) => {
      if (was !== null && now !== was) scheduleOnRN(report, now);
    },
  );
  const [line, strong] = [Skia.Color(theme['color-8']), Skia.Color(theme['color-12'])];
  const picture = useDerivedValue(() => {
    const p = at.value;
    return paintPicture((canvas, paint) => {
      'worklet';
      const mid = size.width / 2;
      const reach = Math.ceil(mid / GAP) + 1;
      paint.setStrokeCap(1);
      for (let i = Math.max(0, Math.floor(p) - reach); i <= Math.min(marks, Math.ceil(p) + reach); i++) {
        const off = (i - p) * GAP;
        const near = Math.max(0, 1 - Math.abs(off) / 44);
        const tall = (i % PER === 0 ? 46 : i % 5 === 0 ? 32 : 20) + near * near * 14;
        paint.setColor(i % PER === 0 ? strong : line);
        paint.setAlphaf(Math.max(0, 1 - Math.abs(off / mid) ** 2.4));
        paint.setStrokeWidth(i % PER === 0 ? 3 : 2);
        canvas.drawLine(mid + off, 14, mid + off, 14 + tall, paint);
      }
    });
  });
  const first = Math.round(shown);
  return (
    <YStack flex={1} justify="center" gap="7" bg="background" onLayout={onLayout}>
      <XStack justify="center" items="baseline" gap="2">
        <Text fontFamily="heading" fontWeight="700" fontSize="11" style={{ fontVariant: ['tabular-nums'] }}>{shown.toFixed(1)}</Text>
        <Text color="muted" fontSize="6">{unit}</Text>
      </XStack>
      <GestureDetector gesture={pan}>
        <RNView
          accessible
          accessibilityRole="adjustable"
          aria-valuemin={min} aria-valuemax={max} aria-valuenow={shown} aria-valuetext={`${shown.toFixed(1)} ${unit}`}
          accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
          onAccessibilityAction={(e) => {
            at.value = Math.max(0, Math.min(marks, at.value + (e.nativeEvent.actionName === 'increment' ? 1 : -1)));
          }}
          style={{ height: 120 }}
        >
          <RNView pointerEvents="none" style={StyleSheet.absoluteFill}>{size.width > 0 ? <PictureFill picture={picture} /> : null}</RNView>
          <View pointerEvents="none" position="absolute" left={size.width / 2 - 2.5} top={0} w={5} h={86} rounded="full" bg="accent-9" />
        </RNView>
      </GestureDetector>
      <XStack justify="center" gap="9">
        {[first - 1, first, first + 1].map((n) => <Text key={n} color={n === first ? 'color' : 'muted'} fontWeight={n === first ? '600' : '400'} style={{ fontVariant: ['tabular-nums'] }}>{n}</Text>)}
      </XStack>
    </YStack>
  );
}
