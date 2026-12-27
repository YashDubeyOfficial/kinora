/**
 * @title Scratch Card
 * @category Drawing
 * @description Rub the foil off with your finger. Once most of it is gone, the rest gives up.
 * @tags skia, mask, touch
 * @keep the foil on a layer of its own, so scratching only clears the foil
 */
import { useState } from 'react';
import { StyleSheet, View as RNView } from 'react-native';
import { BlendMode, Skia } from '@shopify/react-native-skia';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import { useDerivedValue, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { Button } from '../components/button';
import { mix, Text, useTheme, YStack } from '../design';
import { paintPicture, PictureFill } from './kit';

export interface ScratchCardProps {
  /** @default 'Free coffee' */
  prize?: string;
  /** Width of a scratch. @default 46 */
  brush?: number;
  onReveal?: () => void;
}

const [W, H] = [300, 190];
const COLS = 15;
const ROWS = 10;

export function ScratchCard({ prize = 'Free coffee', brush = 46, onReveal }: ScratchCardProps) {
  const theme = useTheme();
  const [won, setWon] = useState(false);
  const lines = useSharedValue<number[][]>([]);
  const cleared = useSharedValue<number[]>([]);
  const foil = useSharedValue(1);
  const [base, dark, light] = [Skia.Color(mix(theme['color-8'], theme['accent-7'], 0.25)), Skia.Color(theme['color-9']), Skia.Color(theme['color-6'])];
  const finish = () => {
    setWon(true);
    onReveal?.();
  };
  const pan = usePanGesture({
    minDistance: 0,
    onBegin: (e) => {
      'worklet';
      lines.value = [...lines.value, [e.x, e.y]];
    },
    onUpdate: (e) => {
      'worklet';
      const all = lines.value;
      if (all.length === 0 || foil.value < 1) return;
      lines.value = [...all.slice(0, -1), [...all[all.length - 1], e.x, e.y]];
      const seen = [...cleared.value];
      for (let i = 0; i < COLS * ROWS; i++) {
        const x = ((i % COLS) + 0.5) * (W / COLS);
        const y = (Math.floor(i / COLS) + 0.5) * (H / ROWS);
        if (!seen.includes(i) && Math.hypot(x - e.x, y - e.y) < brush / 2) seen.push(i);
      }
      cleared.value = seen;
      if (seen.length > COLS * ROWS * 0.55) {
        foil.value = withTiming(0, { duration: 500 }, (ok) => {
          'worklet';
          if (ok) scheduleOnRN(finish);
        });
      }
    },
  });
  const picture = useDerivedValue(() => {
    const [all, shown] = [lines.value, foil.value];
    return paintPicture((canvas, paint) => {
      'worklet';
      if (shown <= 0) return;
      const layer = Skia.Paint();
      layer.setAlphaf(shown);
      canvas.saveLayer(layer);
      paint.setColor(base);
      canvas.drawRect(Skia.XYWHRect(0, 0, W, H), paint);
      paint.setStyle(1);
      paint.setStrokeWidth(2);
      for (let i = -12; i < 26; i++) {
        paint.setColor(i % 2 ? light : dark);
        paint.setAlphaf(0.4);
        canvas.drawLine(i * 13, H, i * 13 + H, 0, paint);
      }
      paint.setAlphaf(1);
      paint.setBlendMode(BlendMode.Clear);
      paint.setStrokeCap(1);
      paint.setStrokeWidth(brush);
      for (const line of all) {
        if (line.length === 2) canvas.drawLine(line[0], line[1], line[0] + 0.1, line[1], paint);
        for (let i = 2; i < line.length; i += 2) canvas.drawLine(line[i - 2], line[i - 1], line[i], line[i + 1], paint);
      }
      canvas.restore();
    });
  });
  const again = () => {
    setWon(false);
    lines.value = [];
    cleared.value = [];
    foil.value = withDelay(60, withTiming(1, { duration: 300 }));
  };
  return (
    <YStack flex={1} items="center" justify="center" gap="5" bg="background">
      <GestureDetector gesture={pan}>
        <RNView accessible accessibilityLabel={won ? prize : 'Scratch card. Rub to reveal the prize.'} style={{ width: W, height: H, borderRadius: 24, overflow: 'hidden', backgroundColor: theme['accent-3'], alignItems: 'center', justifyContent: 'center', gap: 4 }}>
          <Text color="accent-11" fontWeight="500">You won</Text>
          <Text fontFamily="heading" fontWeight="700" fontSize="9" color="accent-11">{prize}</Text>
          <RNView pointerEvents="none" style={StyleSheet.absoluteFill}><PictureFill picture={picture} /></RNView>
        </RNView>
      </GestureDetector>
      <YStack h={48} items="center" justify="center">{won ? <Button look="soft" onPress={again}>New card</Button> : <Text color="muted">Rub the foil off</Text>}</YStack>
    </YStack>
  );
}
