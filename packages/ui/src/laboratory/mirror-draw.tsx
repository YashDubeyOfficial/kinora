/**
 * @title Mirror Draw
 * @category Drawing
 * @description Draw one line and seven more appear around it. Nearly anything turns into a flower.
 * @tags skia, touch, pattern
 * @keep the flipped copies, which hide where one slice ends and the next begins
 */
import { Skia } from '@shopify/react-native-skia';
import { usePanGesture } from 'react-native-gesture-handler';
import { useDerivedValue, useSharedValue } from 'react-native-reanimated';
import { Button } from '../components/button';
import { Half } from '../components/panes';
import { useSeriesColors, useTheme, View, XStack } from '../design';
import { paintPicture, PictureFill, Stage, useStage } from './kit';

export interface MirrorDrawProps {
  /** Slices round the middle. @default 8 */
  slices?: number;
  /** @default 5 */
  thickness?: number;
}

interface Stroke {
  ink: number;
  points: [number, number][];
}

/** A small flower to begin with, in points from the middle. */
const FIRST: Stroke[] = [
  { ink: 0, points: Array.from({ length: 26 }, (_, i): [number, number] => [Math.sin((i / 25) * Math.PI) * 34, -26 - (i / 25) * 104]) },
  { ink: 2, points: Array.from({ length: 18 }, (_, i): [number, number] => [18 + Math.sin(i / 3) * 9, -120 - i * 2.6]) },
  { ink: 1, points: Array.from({ length: 14 }, (_, i): [number, number] => [Math.cos(i / 2) * 7 + 44, Math.sin(i / 2) * 7 - 112]) },
];

export function MirrorDraw({ slices = 8, thickness = 5 }: MirrorDrawProps) {
  const theme = useTheme();
  const series = useSeriesColors();
  const [size, onLayout] = useStage();
  const strokes = useSharedValue<Stroke[]>(FIRST);
  const [cx, cy] = [size.width / 2, size.height * 0.46];
  const pan = usePanGesture({
    minDistance: 0,
    onBegin: (e) => {
      'worklet';
      const at: [number, number] = [e.x - cx, e.y - cy];
      strokes.value = [...strokes.value.slice(-23), { ink: (strokes.value.length ? strokes.value[strokes.value.length - 1].ink : -1) + 1, points: [at, [at[0] + 0.1, at[1]]] }];
    },
    onUpdate: (e) => {
      'worklet';
      const last = strokes.value[strokes.value.length - 1];
      const [px, py] = last.points[last.points.length - 1];
      const at: [number, number] = [e.x - cx, e.y - cy];
      if (Math.hypot(at[0] - px, at[1] - py) < 3 || last.points.length > 400) return;
      strokes.value = [...strokes.value.slice(0, -1), { ...last, points: [...last.points, at] }];
    },
  });
  const inks = series.map((c) => Skia.Color(c));
  const guide = Skia.Color(theme['color-4']);
  const picture = useDerivedValue(() => {
    const list = strokes.value;
    return paintPicture((canvas, paint) => {
      'worklet';
      canvas.translate(cx, cy);
      paint.setStrokeCap(1);
      paint.setStrokeJoin(1);
      paint.setColor(guide);
      paint.setStrokeWidth(1);
      const far = Math.hypot(size.width, size.height);
      for (let i = 0; i < slices; i++) {
        const a = ((i + 0.5) / slices) * Math.PI * 2 - Math.PI / 2;
        canvas.drawLine(0, 0, Math.cos(a) * far, Math.sin(a) * far, paint);
      }
      paint.setStyle(1);
      paint.setStrokeWidth(thickness);
      for (const s of list) {
        const path = Skia.PathBuilder.Make().moveTo(...s.points[0]);
        for (let i = 1; i < s.points.length; i++) {
          const [a, b] = [s.points[i - 1], s.points[i]];
          path.quadTo(a[0], a[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
        }
        const shape = path.build();
        paint.setColor(inks[s.ink % inks.length]);
        for (let i = 0; i < slices; i++) {
          canvas.save();
          canvas.rotate((360 / slices) * i, 0, 0);
          canvas.drawPath(shape, paint);
          canvas.scale(-1, 1);
          canvas.drawPath(shape, paint);
          canvas.restore();
        }
      }
    });
  });
  return (
    <Half>
      <View flex={1}>
        <Stage onLayout={onLayout} gesture={pan} label="Mirror drawing. Drag to draw." background={theme.background}>
          {size.width > 0 ? <PictureFill picture={picture} /> : null}
        </Stage>
        <XStack pointerEvents="box-none" position="absolute" left={0} right={0} bottom={52} justify="center" gap="3">
          <Button look="soft" onPress={() => { strokes.value = strokes.value.slice(0, -1); }}>Undo</Button>
          <Button look="soft" onPress={() => { strokes.value = []; }}>Clear</Button>
        </XStack>
      </View>
    </Half>
  );
}
