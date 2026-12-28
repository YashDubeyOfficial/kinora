/**
 * @title Bubble Wrap
 * @category Physics
 * @description Exactly what it sounds like. Press one, or drag a thumb across a whole row.
 * @tags skia, touch, toy
 * @keep the popped ones staying wrinkled until the sheet is finished
 */
import { useState } from 'react';
import { Skia } from '@shopify/react-native-skia';
import { usePanGesture } from 'react-native-gesture-handler';
import { useDerivedValue, useSharedValue, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { mix, spring, Text, useTheme, View } from '../design';
import { paintPicture, PictureFill, Stage, useSeconds, useStage } from './kit';

export interface BubbleWrapProps {
  /** Bubbles across. @default 6 */
  across?: number;
  onFinish?: () => void;
}

export function BubbleWrap({ across = 6, onFinish }: BubbleWrapProps) {
  const theme = useTheme();
  const [size, onLayout] = useStage();
  const time = useSeconds();
  // The moment each one was pressed, by its number.
  const popped = useSharedValue<Record<number, number>>({});
  const sheet = useSharedValue(0);
  const [count, setCount] = useState(0);
  const cell = size.width / (across + 0.5);
  const rows = Math.max(1, Math.floor((size.height - 130) / (cell * 0.88)));
  const top = (size.height - 60 - (rows - 1) * cell * 0.88) / 2;
  const total = across * rows;
  const place = (i: number): [number, number] => {
    'worklet';
    const row = Math.floor(i / across);
    return [((i % across) + 0.5 + (row % 2 ? 0.5 : 0)) * cell, top + row * cell * 0.88];
  };
  const press = (x: number, y: number) => {
    'worklet';
    if (sheet.value !== 0) return;
    for (let i = 0; i < total; i++) {
      const [px, py] = place(i);
      if (popped.value[i] !== undefined || Math.hypot(px - x, py - y) > cell * 0.44) continue;
      popped.value = { ...popped.value, [i]: time.value };
      const n = Object.keys(popped.value).length;
      scheduleOnRN(setCount, n);
      if (n < total) return;
      if (onFinish) scheduleOnRN(onFinish);
      // The finished sheet slides off and a new one takes its place.
      sheet.value = withSequence(withTiming(1, { duration: 480 }, () => {
        'worklet';
        popped.value = {};
        scheduleOnRN(setCount, 0);
      }), withTiming(-1, { duration: 0 }), withSpring(0, spring('medium')));
      return;
    }
  };
  const pan = usePanGesture({
    minDistance: 0,
    onBegin: (e) => {
      'worklet';
      press(e.x, e.y);
    },
    onUpdate: (e) => {
      'worklet';
      press(e.x, e.y);
    },
  });
  const [body, rim, light, flat, crease] = [mix(theme['accent-9'], '#ffffff', 0.45), mix(theme['accent-9'], '#ffffff', 0.12), '#ffffff', mix(theme['accent-9'], '#ffffff', 0.66), mix(theme['accent-9'], '#ffffff', 0.3)].map((c) => Skia.Color(c));
  const picture = useDerivedValue(() => {
    const [gone, t, slide] = [popped.value, time.value, sheet.value];
    return paintPicture((canvas, paint) => {
      'worklet';
      canvas.translate(0, slide * size.height);
      paint.setStrokeCap(1);
      for (let i = 0; i < total; i++) {
        const [x, y] = place(i);
        const r = cell * 0.41;
        const at = gone[i];
        if (at === undefined) {
          paint.setColor(rim);
          canvas.drawCircle(x, y, r, paint);
          paint.setColor(body);
          canvas.drawCircle(x - r * 0.06, y - r * 0.08, r * 0.86, paint);
          paint.setColor(light);
          paint.setAlphaf(0.85);
          canvas.drawCircle(x - r * 0.36, y - r * 0.4, r * 0.17, paint);
          paint.setAlphaf(1);
          continue;
        }
        const age = Math.min(1, (t - at) * 5);
        paint.setColor(flat);
        canvas.drawCircle(x, y, r * (0.96 - Math.sin(age * Math.PI) * 0.14), paint);
        paint.setColor(crease);
        paint.setStrokeWidth(2);
        for (let k = 0; k < 4; k++) {
          const a = i * 2.4 + k * 1.7;
          const from = r * (0.12 + ((i * 7 + k * 3) % 5) * 0.05);
          canvas.drawLine(x + Math.cos(a) * from, y + Math.sin(a) * from, x + Math.cos(a + 0.35) * r * 0.72 * age, y + Math.sin(a + 0.35) * r * 0.72 * age, paint);
        }
        if (age < 1) {
          paint.setColor(rim);
          paint.setStyle(1);
          paint.setAlphaf(1 - age);
          canvas.drawCircle(x, y, r * (1 + age * 0.35), paint);
          paint.setAlphaf(1);
          paint.setStyle(0);
        }
      }
    });
  });
  return (
    <View flex={1}>
      <Stage onLayout={onLayout} gesture={pan} label={`Bubble wrap, ${count} of ${total} popped.`} background={mix(theme['accent-9'], '#ffffff', 0.8)}>
        {size.width > 0 ? <PictureFill picture={picture} /> : null}
      </Stage>
      <View pointerEvents="none" position="absolute" left={0} right={0} bottom={28} items="center"><View px="4" py="2" rounded="full" bg="background"><Text fontWeight="600" fontVariant={['tabular-nums']}>{`${count} of ${size.width > 0 ? total : 0}`}</Text></View></View>
    </View>
  );
}
