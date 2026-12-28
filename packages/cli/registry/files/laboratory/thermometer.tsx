/**
 * @title Thermometer
 * @category Controls
 * @description Pull the level up and the liquid sloshes after it, warming from sea blue to red.
 * @tags skia, gesture, slider
 * @keep the surface tilting with the speed of the change
 */
import { useState } from 'react';
import { StyleSheet, View as RNView } from 'react-native';
import { Skia } from '@shopify/react-native-skia';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import { useAnimatedReaction, useDerivedValue, useFrameCallback, useSharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { Half } from '../components/panes';
import { mix, Text, useSeriesColors, useTheme, View, YStack } from '../design';
import { paintPicture, PictureFill, useSeconds, useStage } from './kit';

export interface ThermometerProps {
  /** @default 19 */
  value?: number;
  /** @default -10 */
  min?: number;
  /** @default 40 */
  max?: number;
  onChange?: (value: number) => void;
}

export function Thermometer({ value = 19, min = -10, max = 40, onChange }: ThermometerProps) {
  const theme = useTheme();
  const series = useSeriesColors();
  const [size, onLayout] = useStage();
  const time = useSeconds();
  const [shown, setShown] = useState(value);
  const goal = useSharedValue((value - min) / (max - min));
  const level = useSharedValue((value - min) / (max - min));
  const speed = useSharedValue(0);
  const slosh = useSharedValue(0);
  const tall = Math.min(size.height * 0.62, 480);
  const [tube, bulb] = [34, 58];
  useFrameCallback(({ timeSincePreviousFrame }) => {
    const dt = Math.min(32, timeSincePreviousFrame ?? 16) / 1000;
    speed.value = (speed.value + (goal.value - level.value) * 150 * dt) * (1 - 13 * dt);
    level.value += speed.value * dt;
    slosh.value += (Math.min(1, Math.abs(speed.value) * 1.4) - slosh.value) * Math.min(1, dt * (Math.abs(speed.value) > slosh.value ? 10 : 1.6));
  });
  const tell = (part: number) => {
    const n = Math.round(min + part * (max - min));
    setShown(n);
    onChange?.(n);
  };
  useAnimatedReaction(() => Math.round(goal.value * (max - min)), (now, was) => {
    if (was !== null && now !== was) scheduleOnRN(tell, now / (max - min));
  });
  const pan = usePanGesture({
    minDistance: 0,
    onUpdate: (e) => {
      'worklet';
      goal.value = Math.max(0, Math.min(1, goal.value - e.changeY / (tall - bulb * 2)));
    },
  });
  const steps = 24;
  const heat = Array.from({ length: steps + 1 }, (_, i) => {
    const k = i / steps;
    return Skia.Color(k < 0.5 ? mix(mix(series[5], '#2f9be0', 0.6), series[1], k * 2) : mix(series[1], theme['accent-9'], Math.min(1, (k - 0.5) * 2.4)));
  });
  const [glass, tickInk, shine] = [theme['color-4'], theme['color-9'], '#ffffff'].map((c) => Skia.Color(c));
  const picture = useDerivedValue(() => {
    const [k, wild, t, v] = [level.value, slosh.value, time.value, speed.value];
    return paintPicture((canvas, paint) => {
      'worklet';
      const cx = 100;
      const base = tall - bulb;
      const [low, high] = [base - bulb - 6, tube + 12];
      const outline = Skia.PathBuilder.Make().addRRect(Skia.RRectXY(Skia.XYWHRect(cx - tube, 0, tube * 2, base), tube, tube)).addCircle(cx, base, bulb).build();
      paint.setColor(glass);
      canvas.drawPath(outline, paint);
      const y = low + (high - low) * k;
      paint.setColor(heat[Math.max(0, Math.min(steps, Math.round(k * steps)))]);
      canvas.save();
      canvas.clipRRect(Skia.RRectXY(Skia.XYWHRect(cx - tube + 9, 9, tube * 2 - 18, base), tube - 9, tube - 9), 1, true);
      const wave = Skia.PathBuilder.Make().moveTo(cx - tube, base);
      for (let i = 0; i <= 16; i++) {
        const u = i / 16 - 0.5;
        wave.lineTo(cx + u * tube * 2, y + Math.sin(u * 7 + t * 9) * (1.5 + wild * 9) + u * v * 26);
      }
      canvas.drawPath(wave.lineTo(cx + tube, base).close().build(), paint);
      canvas.restore();
      canvas.drawCircle(cx, base, bulb - 9, paint);
      paint.setColor(shine);
      paint.setAlphaf(0.4);
      canvas.drawCircle(cx - 20, base - 20, 10, paint);
      paint.setAlphaf(1);
      paint.setColor(tickInk);
      paint.setStrokeCap(1);
      paint.setStrokeWidth(3);
      for (let i = 0; i <= 10; i++) {
        const ty = low + ((high - low) * i) / 10;
        canvas.drawLine(cx + tube + 14, ty, cx + tube + (i % 2 ? 24 : 34), ty, paint);
      }
    });
  });
  return (
    <Half>
      <GestureDetector gesture={pan}>
        <RNView accessible accessibilityRole="adjustable" accessibilityLabel="Temperature" aria-valuetext={`${shown} degrees`} accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]} onAccessibilityAction={(e) => { goal.value = Math.max(0, Math.min(1, goal.value + (e.nativeEvent.actionName === 'increment' ? 1 : -1) / (max - min))); }} onLayout={onLayout} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: theme.background }}>
          <RNView style={{ width: 200, height: tall }}><RNView pointerEvents="none" style={StyleSheet.absoluteFill}>{size.width > 0 ? <PictureFill picture={picture} /> : null}</RNView></RNView>
          <YStack w={130}>
            <Text fontFamily="heading" fontWeight="700" fontSize="11" fontVariant={['tabular-nums']}>{`${shown}°`}</Text>
            <Text color="muted">{shown < 1 ? 'Ice on the windows' : shown < 14 ? 'Take a coat' : shown < 25 ? 'Just about right' : shown < 33 ? 'Find some shade' : 'Too hot to think'}</Text>
          </YStack>
          <View pointerEvents="none" position="absolute" left={0} right={0} bottom={44} items="center"><Text fontSize="3" color="muted">Drag up or down</Text></View>
        </RNView>
      </GestureDetector>
    </Half>
  );
}
