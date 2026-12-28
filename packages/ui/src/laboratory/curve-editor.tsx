/**
 * @title Curve Editor
 * @category Controls
 * @description Shape an easing curve by its two handles and watch it drive something. The numbers are ready to paste.
 * @tags skia, easing, tool
 * @keep the line of ghosts, which shows the speed even when nothing moves
 */
import { useState } from 'react';
import { StyleSheet, View as RNView } from 'react-native';
import { Skia } from '@shopify/react-native-skia';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import { useDerivedValue, useSharedValue, withSpring } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { Button } from '../components/button';
import { Half } from '../components/panes';
import { mix, spring, Text, useTheme, View, XStack, YStack } from '../design';
import { paintPicture, PictureFill, useSeconds, useStage } from './kit';

type Curve = [x1: number, y1: number, x2: number, y2: number];

const PRESETS: [string, Curve][] = [['Ease', [0.25, 0.1, 0.25, 1]], ['Swift', [0.6, 0, 0.1, 1]], ['Back', [0.5, -0.35, 0.3, 1.35]]];

export interface CurveEditorProps {
  /** @default [0.6, 0, 0.1, 1] */
  curve?: Curve;
  /** Length of one run in seconds. @default 1.4 */
  seconds?: number;
  onChange?: (curve: Curve) => void;
}

const bez = (t: number, a: number, b: number) => {
  'worklet';
  const u = 1 - t;
  return 3 * u * u * t * a + 3 * u * t * t * b + t * t * t;
};
const ease = (x: number, c: number[]) => {
  'worklet';
  let [lo, hi] = [0, 1];
  for (let i = 0; i < 18; i++) {
    const mid = (lo + hi) / 2;
    if (bez(mid, c[0], c[2]) < x) lo = mid;
    else hi = mid;
  }
  return bez((lo + hi) / 2, c[1], c[3]);
};

export function CurveEditor({ curve = [0.6, 0, 0.1, 1], seconds = 1.4, onChange }: CurveEditorProps) {
  const theme = useTheme();
  const [size, onLayout] = useStage();
  const time = useSeconds();
  const [shown, setShown] = useState<Curve>(curve);
  const [x1, y1, x2, y2] = [useSharedValue(curve[0]), useSharedValue(curve[1]), useSharedValue(curve[2]), useSharedValue(curve[3])];
  const held = useSharedValue(0);
  const side = Math.min(size.width - 96, 270, size.height * 0.4);
  const [left, top] = [(size.width - side) / 2, side * 0.42];
  const tell = (a: number, b: number, c: number, d: number) => {
    const next = [a, b, c, d].map((n) => Math.round(n * 100) / 100) as Curve;
    setShown(next);
    onChange?.(next);
  };
  const choose = (c: Curve) => {
    [x1, y1, x2, y2].forEach((v, i) => {
      v.value = withSpring(c[i], spring('bouncy'));
    });
    tell(...c);
  };
  const pan = usePanGesture({
    minDistance: 0,
    onBegin: (e) => {
      'worklet';
      const [px, py] = [(e.x - left) / side, 1 - (e.y - top) / side];
      held.value = Math.hypot(px - x1.value, py - y1.value) < Math.hypot(px - x2.value, py - y2.value) ? 1 : 2;
    },
    onUpdate: (e) => {
      'worklet';
      const px = Math.max(0, Math.min(1, (e.x - left) / side));
      const py = Math.max(-0.35, Math.min(1.35, 1 - (e.y - top) / side));
      if (held.value === 1) [x1.value, y1.value] = [px, py];
      else [x2.value, y2.value] = [px, py];
      scheduleOnRN(tell, x1.value, y1.value, x2.value, y2.value);
    },
    onFinalize: () => {
      'worklet';
      held.value = 0;
    },
  });
  const [grid, line, soft, ink, knob] = [theme['color-5'], theme['accent-9'], mix(theme.background, theme['accent-9'], 0.35), theme['color-12'], theme.background].map((c) => Skia.Color(c));
  const trackY = top + side * 1.42 + 44;
  const picture = useDerivedValue(() => {
    const c = [x1.value, y1.value, x2.value, y2.value];
    const [t, h] = [time.value, held.value];
    return paintPicture((canvas, paint) => {
      'worklet';
      const at = (x: number, y: number): [number, number] => {
        'worklet';
        return [left + x * side, top + (1 - y) * side];
      };
      paint.setStrokeCap(1);
      paint.setColor(grid);
      paint.setStrokeWidth(1);
      for (let i = 0; i <= 4; i++) {
        canvas.drawLine(...at(i / 4, 0), ...at(i / 4, 1), paint);
        canvas.drawLine(...at(0, i / 4), ...at(1, i / 4), paint);
      }
      paint.setColor(ink);
      paint.setStrokeWidth(2);
      canvas.drawLine(...at(0, 0), ...at(c[0], c[1]), paint);
      canvas.drawLine(...at(1, 1), ...at(c[2], c[3]), paint);
      paint.setStyle(1);
      paint.setStrokeWidth(6);
      paint.setColor(line);
      canvas.drawPath(Skia.PathBuilder.Make().moveTo(...at(0, 0)).cubicTo(...at(c[0], c[1]), ...at(c[2], c[3]), ...at(1, 1)).build(), paint);
      paint.setStyle(0);
      [[c[0], c[1]], [c[2], c[3]]].forEach(([x, y], i) => {
        const r = h === i + 1 ? 17 : 13;
        paint.setColor(ink);
        canvas.drawCircle(...at(x, y), r, paint);
        paint.setColor(knob);
        canvas.drawCircle(...at(x, y), r - 5, paint);
      });
      // Runs forward, waits, then runs again.
      const run = Math.min(1, (t % (seconds + 0.7)) / seconds);
      const now = ease(run, c);
      paint.setColor(line);
      canvas.drawCircle(...at(run, now), 7, paint);
      paint.setColor(soft);
      for (let i = 0; i <= 14; i++) canvas.drawCircle(left + ease(i / 14, c) * side, trackY, 4, paint);
      paint.setColor(line);
      canvas.drawCircle(left + now * side, trackY, 17, paint);
    });
  });
  const text = `bezier(${shown.join(', ')})`;
  return (
    <Half>
      <YStack flex={1} bg="background" justify="center" gap="5" pb="8">
        <GestureDetector gesture={pan}>
          <RNView accessible accessibilityLabel={`Easing curve, ${text}. Drag a handle to change it.`} onLayout={onLayout} style={{ height: '66%' }}>
            <RNView pointerEvents="none" style={StyleSheet.absoluteFill}>{size.width > 0 ? <PictureFill picture={picture} /> : null}</RNView>
          </RNView>
        </GestureDetector>
        <YStack items="center" gap="4">
          <View px="4" py="2" rounded="full" bg="color-3"><Text fontFamily="mono" fontSize="3" selectable>{text}</Text></View>
          <XStack gap="2">{PRESETS.map(([name, c]) => <Button key={name} size="sm" look="soft" onPress={() => choose(c)}>{name}</Button>)}</XStack>
        </YStack>
      </YStack>
    </Half>
  );
}
