/**
 * @title Split Pie
 * @category Controls
 * @description One bill, four people. Drag the edges between them until it feels fair.
 * @tags skia, gesture, money
 * @keep each edge stopping before its neighbour, so nobody disappears
 */
import { useState } from 'react';
import { StyleSheet, View as RNView } from 'react-native';
import { Skia } from '@shopify/react-native-skia';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import { useAnimatedReaction, useDerivedValue, useSharedValue, withSpring } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { Avatar } from '../components/avatar';
import { Button } from '../components/button';
import { Half } from '../components/panes';
import { spring, Text, useSeriesColors, useTheme, View, XStack, YStack } from '../design';
import { paintPicture, PictureFill, useStage } from './kit';

export interface SplitPieProps {
  /** @default 126 */
  total?: number;
  people?: string[];
  onChange?: (amounts: number[]) => void;
}

const PEOPLE = ['Ana', 'Theo', 'Mira', 'Jun'];
const LEAST = 0.05;

export function SplitPie({ total = 126, people = PEOPLE, onChange }: SplitPieProps) {
  const theme = useTheme();
  const series = useSeriesColors();
  const [size, onLayout] = useStage();
  const n = people.length;
  const even = people.map((_, i) => (i + 1) / n);
  // Where each slice ends, as a part of the circle. The first slice starts where the last one ends.
  const ends = useSharedValue<number[]>([0.32, 0.5, 0.78, 1].length === n ? [0.32, 0.5, 0.78, 1] : even);
  const mixed = useSharedValue({ from: even, to: even });
  const k = useSharedValue(1);
  const held = useSharedValue(-1);
  const [parts, setParts] = useState(() => ends.value.map((e, i, all) => (i ? e - all[i - 1] : e - all[n - 1] + 1)));
  const box = Math.min(size.width - 40, size.height * 0.46, 360);
  const R = box / 2 - 18;
  const tell = (list: number[]) => {
    setParts(list);
    onChange?.(list.map((p) => Math.round(p * total * 100) / 100));
  };
  useAnimatedReaction(
    () => k.value,
    (now) => {
      if (now === 1 || held.value >= 0) return;
      ends.value = mixed.value.from.map((f, i) => f + (mixed.value.to[i] - f) * now);
    },
  );
  useAnimatedReaction(
    () => ends.value,
    (now, was) => {
      if (was) scheduleOnRN(tell, now.map((e, i) => (i ? e - now[i - 1] : e - now[n - 1] + 1)));
    },
  );
  const where = (x: number, y: number) => {
    'worklet';
    return (Math.atan2(y - box / 2, x - box / 2) / (Math.PI * 2) + 1.25) % 1;
  };
  const apart = (a: number, b: number) => {
    'worklet';
    return ((((a - b) % 1) + 1.5) % 1) - 0.5;
  };
  const pan = usePanGesture({
    minDistance: 0,
    onBegin: (e) => {
      'worklet';
      const at = where(e.x, e.y);
      let near = 1;
      ends.value.forEach((end, i) => {
        const d = Math.abs(apart(at, end));
        if (d < near) {
          near = d;
          held.value = i;
        }
      });
    },
    onUpdate: (e) => {
      'worklet';
      const [i, list] = [held.value, ends.value];
      if (i < 0) return;
      const low = (i ? list[i - 1] : list[n - 1] - 1) + LEAST;
      const high = (i < n - 1 ? list[i + 1] : list[0] + 1) - LEAST;
      const goal = Math.max(low, Math.min(high, list[i] + apart(where(e.x, e.y), list[i])));
      ends.value = list.map((v, j) => (j === i ? goal : v));
    },
    onFinalize: () => {
      'worklet';
      held.value = -1;
    },
  });
  const share = () => {
    const turn = Math.round(ends.value[n - 1] - 1);
    mixed.value = { from: ends.value, to: even.map((e) => e + turn) };
    k.value = 0;
    k.value = withSpring(1, spring('medium'));
  };
  const [paper, knob] = [Skia.Color(theme.background), Skia.Color(theme['color-12'])];
  const inks = people.map((_, i) => Skia.Color(series[i % series.length]));
  const picture = useDerivedValue(() => {
    const [list, h] = [ends.value, held.value];
    return paintPicture((canvas, paint) => {
      'worklet';
      const c = box / 2;
      const at = (part: number, r: number): [number, number] => {
        'worklet';
        const a = (part - 0.25) * Math.PI * 2;
        return [c + Math.cos(a) * r, c + Math.sin(a) * r];
      };
      list.forEach((end, i) => {
        const start = i ? list[i - 1] : list[n - 1] - 1;
        const path = Skia.PathBuilder.Make().moveTo(c, c);
        const steps = Math.max(2, Math.ceil((end - start) * 90));
        for (let s = 0; s <= steps; s++) path.lineTo(...at(start + ((end - start) * s) / steps, R));
        paint.setColor(inks[i]);
        canvas.drawPath(path.close().build(), paint);
      });
      paint.setStrokeCap(1);
      paint.setStrokeWidth(5);
      paint.setColor(paper);
      list.forEach((end) => canvas.drawLine(c, c, ...at(end, R + 3), paint));
      canvas.drawCircle(c, c, R * 0.5, paint);
      list.forEach((end, i) => {
        paint.setColor(paper);
        canvas.drawCircle(...at(end, R - 3), h === i ? 20 : 16, paint);
        paint.setColor(knob);
        canvas.drawCircle(...at(end, R - 3), h === i ? 15 : 11, paint);
      });
    });
  });
  return (
    <Half>
      <YStack flex={1} bg="background" items="center" justify="center" gap="6" onLayout={onLayout}>
        <GestureDetector gesture={pan}>
          <RNView accessible accessibilityLabel={`Bill of $${total}. ${people.map((p, i) => `${p} ${Math.round((parts[i] ?? 0) * 100)} percent`).join(', ')}`} style={{ width: box, height: box, alignItems: 'center', justifyContent: 'center' }}>
            <RNView pointerEvents="none" style={StyleSheet.absoluteFill}>{size.width > 0 ? <PictureFill picture={picture} /> : null}</RNView>
            <Text fontFamily="heading" fontWeight="700" fontSize="8">{`$${total}`}</Text>
          </RNView>
        </GestureDetector>
        <YStack w={Math.min(size.width - 48, 360)} gap="3">
          {people.map((name, i) => (
            <XStack key={name} items="center" gap="3">
              <Avatar name={name} size={34} /><View w={10} h={10} rounded="full" bg={series[i % series.length]} />
              <Text flex={1} fontWeight="500">{name}</Text>
              <Text color="muted" fontVariant={['tabular-nums']}>{`${Math.round((parts[i] ?? 0) * 100)}%`}</Text>
              <Text w={72} text="right" fontWeight="600" fontVariant={['tabular-nums']}>{`$${((parts[i] ?? 0) * total).toFixed(2)}`}</Text>
            </XStack>
          ))}
        </YStack>
        <Button look="soft" onPress={share}>Split evenly</Button>
      </YStack>
    </Half>
  );
}
