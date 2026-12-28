/**
 * @title Terrain Flight
 * @category Space
 * @description Endless hills drawn in lines, flown over at dusk. Drag to steer and climb.
 * @tags skia, 3d, loop
 * @keep filling each ridge before its line, so near hills hide far ones
 */
import { Skia } from '@shopify/react-native-skia';
import { usePanGesture } from 'react-native-gesture-handler';
import { useDerivedValue, useFrameCallback, useSharedValue, withSpring } from 'react-native-reanimated';
import { mix, spring, useTheme } from '../design';
import { paintPicture, PictureFill, Stage, useStage } from './kit';

export interface TerrainFlightProps {
  /** @default 1 */
  speed?: number;
  /** Height of the hills. @default 1 */
  height?: number;
}

const ROWS = 30;
const COLS = 34;

const land = (x: number, z: number) => {
  'worklet';
  const hills = Math.sin(x * 0.55 + z * 0.21) + Math.sin(x * 0.23 - z * 0.37 + 2) + 0.5 * Math.sin(x * 1.3 + z * 0.9) + 0.25 * Math.sin(x * 2.9 - z * 1.7);
  // A flat valley down the middle to fly through.
  return Math.max(0, hills + 0.5) * Math.min(1, 0.12 + (x * x) / 26);
};

export function TerrainFlight({ speed = 1, height = 1 }: TerrainFlightProps) {
  const theme = useTheme();
  const [size, onLayout] = useStage();
  const z = useSharedValue(0);
  const x = useSharedValue(0);
  const steer = useSharedValue(0);
  const climb = useSharedValue(0);
  useFrameCallback(({ timeSincePreviousFrame }) => {
    const dt = Math.min(40, timeSincePreviousFrame ?? 16) / 1000;
    z.value += dt * 3.2 * speed;
    x.value += dt * steer.value * 4;
    // The valley pulls you back once you let go.
    x.value *= 1 - dt * 0.35;
  });
  const pan = usePanGesture({
    minDistance: 0,
    onUpdate: (e) => {
      'worklet';
      steer.value = withSpring(Math.max(-1, Math.min(1, e.translationX / 130)), spring('medium'));
      climb.value = withSpring(Math.max(-0.6, Math.min(1.6, -e.translationY / 130)), spring('medium'));
    },
    onFinalize: () => {
      'worklet';
      steer.value = withSpring(0, spring('lazy'));
      climb.value = withSpring(0, spring('lazy'));
    },
  });
  const sky = theme.background;
  const paper = Skia.Color(sky);
  const sun = Skia.Color(theme['accent-9']);
  const inks = Array.from({ length: ROWS }, (_, i) => Skia.Color(mix(sky, theme['accent-10'], Math.min(1, (i / ROWS) * 1.15))));
  const picture = useDerivedValue(() => {
    const [fly, at, lean, up] = [z.value, x.value, steer.value, climb.value];
    return paintPicture((canvas, paint) => {
      'worklet';
      const { width: w, height: h } = size;
      const [cx, horizon] = [w / 2, h * 0.42];
      canvas.save();
      canvas.rotate(lean * -9, cx, horizon);
      paint.setColor(sun);
      canvas.drawCircle(cx - at * 6, horizon - 34, w * 0.21, paint);
      const eye = 2 + up;
      const part = fly - Math.floor(fly);
      paint.setStrokeWidth(1.6);
      paint.setStrokeJoin(1);
      for (let i = 0; i < ROWS; i++) {
        const far = ROWS - i - part + 0.6;
        const zoom = (w * 0.95) / far;
        const row = Math.floor(fly) + ROWS - i;
        const ridge = Skia.PathBuilder.Make();
        const half = far * 0.85 + 1;
        for (let c = 0; c <= COLS; c++) {
          const wx = at + (c / COLS - 0.5) * 2 * half;
          const px = cx + (wx - at) * zoom;
          const py = horizon + (eye - land(wx, row) * 0.62 * height) * zoom;
          if (c === 0) ridge.moveTo(px, py);
          else ridge.lineTo(px, py);
        }
        ridge.lineTo(w * 1.4, h * 1.6).lineTo(-w * 0.4, h * 1.6).close();
        const path = ridge.build();
        paint.setStyle(0);
        paint.setColor(paper);
        canvas.drawPath(path, paint);
        paint.setStyle(1);
        paint.setColor(inks[i]);
        canvas.drawPath(path, paint);
      }
      canvas.restore();
    });
  });
  return (
    <Stage onLayout={onLayout} gesture={pan} label="Flight over hills. Drag to steer." background={theme.background}>
      {size.width > 0 ? <PictureFill picture={picture} /> : null}
    </Stage>
  );
}
