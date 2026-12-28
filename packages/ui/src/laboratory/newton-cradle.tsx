/**
 * @title Newton Cradle
 * @category Physics
 * @description Lift one ball, or three, and let go. The same number swings out on the other side.
 * @tags skia, physics, gesture
 * @keep swapping speeds on contact, the way equal weights do
 */
import { Skia } from '@shopify/react-native-skia';
import { usePanGesture } from 'react-native-gesture-handler';
import { useDerivedValue, useFrameCallback, useSharedValue } from 'react-native-reanimated';
import { mix, useTheme } from '../design';
import { paintPicture, PictureFill, Stage, useStage } from './kit';

export interface NewtonCradleProps {
  /** @default 5 */
  balls?: number;
  /** Swing kept after a second, 0.8 to 1. @default 0.96 */
  keep?: number;
}

export function NewtonCradle({ balls = 5, keep = 0.96 }: NewtonCradleProps) {
  const theme = useTheme();
  const [size, onLayout] = useStage();
  const angles = useSharedValue<number[]>([]);
  const speeds = useSharedValue<number[]>([]);
  const held = useSharedValue({ i: -1, angle: 0 });
  const r = Math.min(24, (size.width * 0.48) / balls / 2);
  const long = Math.min(size.height * 0.42, size.width * 0.46);
  const top = size.height * 0.3;
  const left = size.width / 2 - (balls - 1) * r;
  useFrameCallback(({ timeSincePreviousFrame }) => {
    if (size.width === 0) return;
    if (angles.value.length !== balls) {
      // One ball starts up, so it is already moving when you arrive.
      angles.value = Array.from({ length: balls }, (_, i) => (i === 0 ? -0.58 : 0));
      speeds.value = Array(balls).fill(0);
    }
    const a = [...angles.value];
    const v = [...speeds.value];
    const steps = 8;
    const h = Math.min(32, timeSincePreviousFrame ?? 16) / 1000 / steps;
    const f = held.value;
    for (let s = 0; s < steps; s++) {
      for (let i = 0; i < balls; i++) {
        v[i] = (v[i] - 15 * Math.sin(a[i]) * h) * keep ** h;
        a[i] += v[i] * h;
      }
      if (f.i >= 0) {
        // Lifting one lifts every ball between it and the outside.
        for (let i = 0; i < balls; i++) {
          if (i !== f.i && !(f.angle < 0 ? i < f.i : i > f.i)) continue;
          a[i] = f.angle;
          v[i] = 0;
        }
      }
      for (let pass = 0; pass < balls; pass++) {
        for (let i = 0; i < balls - 1; i++) {
          if (a[i] <= a[i + 1]) continue;
          const mid = (a[i] + a[i + 1]) / 2;
          a[i] = mid;
          a[i + 1] = mid;
          if (v[i] > v[i + 1]) [v[i], v[i + 1]] = [v[i + 1], v[i]];
        }
      }
    }
    angles.value = a;
    speeds.value = v;
  });
  const pan = usePanGesture({
    minDistance: 0,
    onBegin: (e) => {
      'worklet';
      const i = Math.max(0, Math.min(balls - 1, Math.round((e.x - left) / (r * 2))));
      held.value = { i, angle: 0 };
    },
    onUpdate: (e) => {
      'worklet';
      const { i } = held.value;
      held.value = { i, angle: Math.max(-0.62, Math.min(0.62, Math.atan2(e.x - (left + i * r * 2), Math.max(30, e.y - top)))) };
    },
    onFinalize: () => {
      'worklet';
      held.value = { i: -1, angle: 0 };
    },
  });
  const [ink, dark, light, wire, bar, shade] = [theme['accent-9'], mix(theme['accent-9'], '#000000', 0.3), mix(theme['accent-9'], '#ffffff', 0.6), theme['color-8'], theme['color-12'], theme['color-3']].map((c) => Skia.Color(c));
  const picture = useDerivedValue(() => {
    const list = angles.value;
    return paintPicture((canvas, paint) => {
      'worklet';
      const floor = top + long + r + 46;
      list.forEach((a, i) => {
        const x = left + i * r * 2 + Math.sin(a) * long;
        const lift = 1 - Math.cos(a);
        paint.setColor(shade);
        canvas.drawOval(Skia.XYWHRect(x - r * (0.95 - lift * 0.5), floor - 5, r * (1.9 - lift), 10), paint);
      });
      list.forEach((a, i) => {
        const pin = left + i * r * 2;
        const [x, y] = [pin + Math.sin(a) * long, top + Math.cos(a) * long];
        paint.setColor(wire);
        paint.setStrokeWidth(1.5);
        canvas.drawLine(pin - 12, top, x, y, paint);
        canvas.drawLine(pin + 12, top, x, y, paint);
        paint.setColor(dark);
        canvas.drawCircle(x, y, r, paint);
        paint.setColor(ink);
        canvas.drawCircle(x - r * 0.07, y - r * 0.09, r * 0.88, paint);
        paint.setColor(light);
        canvas.drawCircle(x - r * 0.34, y - r * 0.38, r * 0.2, paint);
      });
      paint.setColor(bar);
      canvas.drawRRect(Skia.RRectXY(Skia.XYWHRect(left - r - 26, top - 5, (balls - 1) * r * 2 + r * 2 + 52, 10), 5, 5), paint);
    });
  });
  return (
    <Stage onLayout={onLayout} gesture={pan} label="Newton cradle. Lift a ball and let go." hint="Lift one, or a few" background={theme.background}>
      {size.width > 0 ? <PictureFill picture={picture} /> : null}
    </Stage>
  );
}
