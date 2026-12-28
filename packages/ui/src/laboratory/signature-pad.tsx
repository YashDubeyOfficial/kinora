/**
 * @title Signature Pad
 * @category Controls
 * @description Ink that thins out when you write fast. Clear it and the pen runs backwards.
 * @tags skia, drawing, gesture
 * @keep the width following the speed, eased so it never jumps
 */
import { useState } from 'react';
import { StyleSheet, View as RNView } from 'react-native';
import { Skia } from '@shopify/react-native-skia';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import { Easing, useDerivedValue, useSharedValue, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { Button } from '../components/button';
import { Heading, Text, useTheme, View, XStack, YStack } from '../design';
import { paintPicture, PictureFill } from './kit';

export interface SignaturePadProps {
  /** Widest the ink gets. @default 6 */
  ink?: number;
  /** Every point as x, y and width, one list for each stroke. */
  onSign?: (strokes: number[][][]) => void;
}

export function SignaturePad({ ink = 6, onSign }: SignaturePadProps) {
  const theme = useTheme();
  const [signed, setSigned] = useState(false);
  const [done, setDone] = useState(false);
  const strokes = useSharedValue<number[][][]>([]);
  // The part of the ink that shows, from 1 down to 0 while it clears.
  const shown = useSharedValue(1);
  const pan = usePanGesture({
    minDistance: 0,
    onBegin: (e) => {
      'worklet';
      if (shown.value < 1) strokes.value = [];
      shown.value = 1;
      strokes.value = [...strokes.value, [[e.x, e.y, ink * 0.7]]];
      scheduleOnRN(setSigned, true);
      scheduleOnRN(setDone, false);
    },
    onUpdate: (e) => {
      'worklet';
      const line = strokes.value[strokes.value.length - 1];
      if (!line) return;
      const [x, y, w] = line[line.length - 1];
      const d = Math.hypot(e.x - x, e.y - y);
      if (d < 1.5) return;
      const want = Math.max(ink * 0.28, ink * (1.1 - Math.hypot(e.velocityX, e.velocityY) / 1500));
      const width = w + (want - w) * 0.25;
      // Meeting halfway rounds the corners off.
      const last = [x + (e.x - x) * 0.6, y + (e.y - y) * 0.6, width];
      strokes.value = [...strokes.value.slice(0, -1), [...line, last]];
    },
  });
  const clear = () => {
    setSigned(false);
    setDone(false);
    shown.value = withTiming(0, { duration: 650, easing: Easing.inOut(Easing.cubic) }, (finished) => {
      'worklet';
      if (!finished) return;
      strokes.value = [];
      shown.value = 1;
    });
  };
  const color = Skia.Color(theme.color);
  const picture = useDerivedValue(() => {
    const all = strokes.value;
    let left = all.reduce((n, s) => n + s.length, 0) * shown.value;
    return paintPicture((canvas, paint) => {
      'worklet';
      paint.setColor(color);
      paint.setStrokeCap(1);
      for (const line of all) {
        if (left <= 0) return;
        canvas.drawCircle(line[0][0], line[0][1], line[0][2] / 2, paint);
        for (let i = 1; i < Math.min(line.length, left); i++) {
          const [a, b] = [line[i - 1], line[i]];
          paint.setStrokeWidth((a[2] + b[2]) / 2);
          canvas.drawLine(a[0], a[1], b[0], b[1], paint);
        }
        left -= line.length;
      }
    });
  });
  return (
    <YStack flex={1} justify="center" px="5" gap="5" bg="background">
      <YStack gap="1">
        <Heading fontSize="8">{done ? 'Thank you' : 'Sign here'}</Heading>
        <Text color="muted">{done ? 'Your signature is saved' : 'Use a finger or a pen'}</Text>
      </YStack>
      <GestureDetector gesture={pan}>
        <RNView accessible accessibilityLabel="Signature pad" style={{ height: 260, borderRadius: 24, backgroundColor: theme['color-2'], borderWidth: 1, borderColor: theme['color-5'], overflow: 'hidden' }}>
          <View position="absolute" left={24} right={24} bottom={58} h={1} bg="color-6" />
          <RNView pointerEvents="none" style={StyleSheet.absoluteFill}><PictureFill picture={picture} /></RNView>
        </RNView>
      </GestureDetector>
      <XStack gap="3">
        <Button look="soft" disabled={!signed} onPress={clear}>Clear</Button>
        <Button
          disabled={!signed || done}
          onPress={() => {
            setDone(true);
            onSign?.(strokes.value);
          }}
        >
          Done
        </Button>
      </XStack>
    </YStack>
  );
}
