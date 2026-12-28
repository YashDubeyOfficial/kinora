/**
 * @title Equalizer
 * @category Controls
 * @description Draw the sound you want across the bands. The bars dance inside the shape you leave.
 * @tags skia, music, gesture
 * @keep one sweep of the finger setting every band it crosses
 */
import { Skia } from '@shopify/react-native-skia';
import { usePanGesture } from 'react-native-gesture-handler';
import { useDerivedValue, useSharedValue, withSpring } from 'react-native-reanimated';
import { Button } from '../components/button';
import { Half } from '../components/panes';
import { mix, spring, useSeriesColors, useTheme, View, XStack } from '../design';
import { paintPicture, PictureFill, Stage, useSeconds, useStage } from './kit';

export interface EqualizerProps {
  /** @default 14 */
  bands?: number;
  onChange?: (levels: number[]) => void;
}

const SHAPES: [string, (k: number) => number][] = [['Flat', () => 0.55], ['Bass', (k) => 0.92 - k * 0.6], ['Vocal', (k) => 0.35 + 0.55 * Math.exp(-(((k - 0.5) / 0.22) ** 2))]];

export function Equalizer({ bands = 14, onChange }: EqualizerProps) {
  const theme = useTheme();
  const series = useSeriesColors();
  const [size, onLayout] = useStage();
  const time = useSeconds();
  const smile = (i: number) => 0.45 + 0.42 * Math.abs(((i / (bands - 1)) * 2 - 1)) ** 1.6;
  const levels = useSharedValue(Array.from({ length: bands }, (_, i) => smile(i)));
  const was = useSharedValue<number[]>([]);
  const goal = useSharedValue<number[]>([]);
  const k = useSharedValue(1);
  const last = useSharedValue(-1);
  // A preset blends from the old shape. A finger writes straight into the levels.
  const now = useDerivedValue(() => (goal.value.length === levels.value.length && k.value !== 1 ? levels.value.map((_, i) => was.value[i] + (goal.value[i] - was.value[i]) * k.value) : levels.value));
  const [top, tall] = [size.height * 0.16, size.height * 0.54];
  const pan = usePanGesture({
    minDistance: 0,
    onBegin: () => {
      'worklet';
      levels.value = now.value;
      k.value = 1;
      last.value = -1;
    },
    onUpdate: (e) => {
      'worklet';
      const at = Math.max(0, Math.min(bands - 1, Math.floor(((e.x - 20) / (size.width - 40)) * bands)));
      const v = Math.max(0.05, Math.min(1, 1 - (e.y - top) / tall));
      const from = last.value < 0 ? at : last.value;
      const start = levels.value[from];
      levels.value = levels.value.map((l, i) => {
        if (i === at) return v;
        // A fast sweep still fills the bands it jumped over.
        if ((i > from && i < at) || (i < from && i > at)) return start + ((v - start) * (i - from)) / (at - from);
        return l;
      });
      last.value = at;
    },
  });
  const choose = (f: (k: number) => number) => {
    const next = levels.value.map((_, i) => f(i / (bands - 1)));
    was.value = now.value;
    goal.value = next;
    levels.value = next;
    k.value = 0;
    k.value = withSpring(1, spring('bouncy'));
    onChange?.(next);
  };
  const blocks = 18;
  const inks = Array.from({ length: blocks }, (_, i) => Skia.Color(i < blocks * 0.55 ? mix(series[1], series[2], i / (blocks * 0.55)) : mix(series[2], theme['accent-9'], (i - blocks * 0.55) / (blocks * 0.45))));
  const [off, cap] = [Skia.Color(theme['color-3']), Skia.Color(theme['color-12'])];
  const picture = useDerivedValue(() => {
    const [list, t] = [now.value, time.value];
    return paintPicture((canvas, paint) => {
      'worklet';
      const wide = (size.width - 40) / bands;
      const step = tall / blocks;
      list.forEach((level, i) => {
        const dance = 0.62 + 0.38 * Math.abs(Math.sin(t * (2.1 + (i % 5) * 0.55) + i * 1.7) * Math.sin(t * 1.3 + i * 0.6));
        const [x, high] = [20 + i * wide, level * dance * blocks];
        for (let b = 0; b < blocks; b++) {
          paint.setColor(b < high ? inks[b] : off);
          canvas.drawRRect(Skia.RRectXY(Skia.XYWHRect(x + wide * 0.12, top + tall - (b + 1) * step + 2, wide * 0.76, step - 4), 3.5, 3.5), paint);
        }
        paint.setColor(cap);
        canvas.drawRRect(Skia.RRectXY(Skia.XYWHRect(x + wide * 0.06, top + tall * (1 - level) - 3.5, wide * 0.88, 7), 3.5, 3.5), paint);
      });
    });
  });
  return (
    <Half>
      <View flex={1}>
        <Stage onLayout={onLayout} gesture={pan} label="Equalizer. Draw across the bands." background={theme.background}>
          {size.width > 0 ? <PictureFill picture={picture} /> : null}
        </Stage>
        <XStack pointerEvents="box-none" position="absolute" left={0} right={0} bottom="14%" justify="center" gap="2">{SHAPES.map(([name, f]) => <Button key={name} look="soft" onPress={() => choose(f)}>{name}</Button>)}</XStack>
      </View>
    </Half>
  );
}
