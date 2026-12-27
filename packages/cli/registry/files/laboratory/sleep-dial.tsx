/**
 * @title Sleep Dial
 * @category Controls
 * @description Drag either end of the arc, or the arc itself, to set when the night starts and stops.
 * @tags gesture, dial, time
 * @keep turning by the change in angle, so nothing jumps when you grab it off center
 */
import { useState } from 'react';
import { StyleSheet, View as RNView } from 'react-native';
import { Skia } from '@shopify/react-native-skia';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { useAnimatedReaction, useAnimatedStyle, useDerivedValue, useSharedValue, withSpring } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { Icon } from '../components/icon';
import { spring, Text, useTheme, XStack, YStack } from '../design';
import { paintPicture, PictureFill } from './kit';

export interface SleepDialProps {
  /** Start and end in minutes after midnight. @default [1380, 420] */
  value?: [number, number];
  /** Minutes per step. @default 5 */
  step?: number;
  onChange?: (value: [number, number]) => void;
}

const SIZE = 300;
const R = 118;
const BAND = 46;
const DAY = 1440;
const clock = (m: number) => `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`;

export function SleepDial({ value = [1380, 420], step = 5, onChange }: SleepDialProps) {
  const theme = useTheme();
  const [shown, setShown] = useState(value);
  const from = useSharedValue(value[0]);
  const to = useSharedValue(value[1]);
  const grab = useSharedValue<'none' | 'from' | 'to' | 'both'>('none');
  const last = useSharedValue(0);
  const report = (a: number, b: number) => {
    setShown([a, b]);
    onChange?.([a, b]);
  };
  const minute = (x: number, y: number) => {
    'worklet';
    return ((Math.atan2(y - SIZE / 2, x - SIZE / 2) / (Math.PI * 2) + 1.25) % 1) * DAY;
  };
  const gap = (a: number, b: number) => {
    'worklet';
    const d = Math.abs(a - b) % DAY;
    return Math.min(d, DAY - d);
  };
  const pan = usePanGesture({
    minDistance: 0,
    onBegin: (e) => {
      'worklet';
      const m = minute(e.x, e.y);
      last.value = m;
      const near = Math.abs(Math.hypot(e.x - SIZE / 2, e.y - SIZE / 2) - R) < 44;
      const inside = (m - from.value + DAY) % DAY < (to.value - from.value + DAY) % DAY;
      if (!near) grab.value = 'none';
      else if (Math.min(gap(m, from.value), gap(m, to.value)) < 60) grab.value = gap(m, from.value) < gap(m, to.value) ? 'from' : 'to';
      else grab.value = inside ? 'both' : 'none';
    },
    onUpdate: (e) => {
      'worklet';
      if (grab.value === 'none') return;
      const m = minute(e.x, e.y);
      let d = m - last.value;
      if (d > DAY / 2) d -= DAY;
      if (d < -DAY / 2) d += DAY;
      last.value = m;
      const a = grab.value === 'to' ? from.value : (from.value + d + DAY) % DAY;
      const b = grab.value === 'from' ? to.value : (to.value + d + DAY) % DAY;
      const long = (b - a + DAY) % DAY;
      // An hour at least, and an hour awake.
      if (long < 60 || long > DAY - 60) return;
      from.value = a;
      to.value = b;
    },
    onFinalize: () => {
      'worklet';
      const snap = (m: number) => Math.round(m / step) * step;
      from.value = withSpring(snap(from.value), spring('quick'));
      to.value = withSpring(snap(to.value), spring('quick'));
      grab.value = 'none';
    },
  });
  useAnimatedReaction(
    () => [(Math.round(from.value / step) * step) % DAY, (Math.round(to.value / step) * step) % DAY],
    (now, was) => {
      if (was && (now[0] !== was[0] || now[1] !== was[1])) scheduleOnRN(report, now[0], now[1]);
    },
  );
  const [track, fill, tick, grip] = [theme['color-3'], theme['accent-9'], theme['color-8'], theme['on-accent']].map((c) => Skia.Color(c));
  const picture = useDerivedValue(() => {
    const [a, b] = [from.value, to.value];
    return paintPicture((canvas, paint) => {
      'worklet';
      const c = SIZE / 2;
      const box = Skia.XYWHRect(c - R, c - R, R * 2, R * 2);
      paint.setStyle(1);
      paint.setStrokeCap(1);
      paint.setColor(track);
      paint.setStrokeWidth(BAND + 8);
      canvas.drawCircle(c, c, R, paint);
      paint.setColor(tick);
      for (let i = 0; i < 48; i++) {
        const k = (i / 48) * Math.PI * 2;
        const long = i % 4 === 0 ? 9 : 5;
        paint.setStrokeWidth(i % 4 === 0 ? 2 : 1);
        canvas.drawLine(c + Math.cos(k) * 82, c + Math.sin(k) * 82, c + Math.cos(k) * (82 - long), c + Math.sin(k) * (82 - long), paint);
      }
      const start = (a / DAY) * 360 - 90;
      const sweep = (((b - a + DAY) % DAY) / DAY) * 360;
      paint.setColor(fill);
      paint.setStrokeWidth(BAND);
      canvas.drawArc(box, start, sweep, false, paint);
      paint.setColor(grip);
      paint.setAlphaf(0.4);
      paint.setStrokeWidth(2.5);
      for (let d = 14; d < sweep - 12; d += 3.2) {
        const k = ((start + d) / 180) * Math.PI;
        canvas.drawLine(c + Math.cos(k) * (R - 8), c + Math.sin(k) * (R - 8), c + Math.cos(k) * (R + 8), c + Math.sin(k) * (R + 8), paint);
      }
    });
  });
  const at = (m: number) => {
    'worklet';
    const k = (m / DAY) * Math.PI * 2 - Math.PI / 2;
    return { transform: [{ translateX: Math.cos(k) * R }, { translateY: Math.sin(k) * R }] };
  };
  const bed = useAnimatedStyle(() => at(from.value));
  const wake = useAnimatedStyle(() => at(to.value));
  const long = (shown[1] - shown[0] + DAY) % DAY;
  const knob = { position: 'absolute', left: SIZE / 2 - 19, top: SIZE / 2 - 19, width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center', backgroundColor: theme['on-accent'] } as const;
  return (
    <YStack flex={1} items="center" justify="center" gap="7" bg="background">
      <XStack gap="9">
        {([['moon', 'Bedtime'], ['sun', 'Wake up']] as const).map(([icon, label], i) => (
          <YStack key={icon} items="center" gap="1">
            <XStack items="center" gap="1.5"><Icon name={icon} size={15} color="accent-9" /><Text color="muted" fontSize="3">{label}</Text></XStack>
            <Text fontFamily="heading" fontWeight="700" fontSize="8" style={{ fontVariant: ['tabular-nums'] }}>{clock(shown[i])}</Text>
          </YStack>
        ))}
      </XStack>
      <GestureDetector gesture={pan}>
        <RNView accessible accessibilityRole="adjustable" accessibilityLabel={`Sleep from ${clock(shown[0])} to ${clock(shown[1])}`} style={{ width: SIZE, height: SIZE, alignItems: 'center', justifyContent: 'center' }}>
          <RNView pointerEvents="none" style={StyleSheet.absoluteFill}><PictureFill picture={picture} /></RNView>
          <Text fontFamily="heading" fontWeight="700" fontSize="7">{`${Math.floor(long / 60)}h ${long % 60 ? `${long % 60}m` : ''}`.trim()}</Text>
          <Text color="muted" fontSize="3">asleep</Text>
          <Animated.View pointerEvents="none" style={[knob, bed]}><Icon name="moon" size={18} color={theme['accent-9']} /></Animated.View>
          <Animated.View pointerEvents="none" style={[knob, wake]}><Icon name="sun" size={18} color={theme['accent-9']} /></Animated.View>
        </RNView>
      </GestureDetector>
      <Text color="muted">Drag an end, or the whole arc</Text>
    </YStack>
  );
}
