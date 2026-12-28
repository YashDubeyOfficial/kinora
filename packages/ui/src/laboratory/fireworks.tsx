/**
 * @title Fireworks
 * @category Physics
 * @description Tap the sky to send one up. Left alone, it puts on its own quiet show.
 * @tags skia, particles, touch
 * @keep working each spark out from its age alone, which keeps many of them cheap
 */
import { Skia } from '@shopify/react-native-skia';
import { useTapGesture } from 'react-native-gesture-handler';
import { useDerivedValue, useFrameCallback, useSharedValue } from 'react-native-reanimated';
import { mix, useSeriesColors } from '../design';
import { paintPicture, PictureFill, Stage, useSeconds, useStage } from './kit';

export interface FireworksProps {
  /** Sparks in one burst. @default 100 */
  sparks?: number;
  /** Seconds between its own launches. 0 waits for taps. @default 1.3 */
  every?: number;
}

const RISE = 0.7;
const LAST = 2.3;

export function Fireworks({ sparks = 100, every = 1.3 }: FireworksProps) {
  const series = useSeriesColors();
  const [size, onLayout] = useStage();
  const time = useSeconds();
  const shells = useSharedValue<{ x: number; y: number; at: number; kind: number }[]>([]);
  const next = useSharedValue(0.1);
  const made = useSharedValue(0);
  const launch = (x: number, y: number) => {
    'worklet';
    made.value += 1;
    shells.value = [...shells.value.filter((s) => time.value - s.at < RISE + LAST).slice(-7), { x, y, at: time.value, kind: made.value }];
  };
  useFrameCallback(() => {
    if (size.width === 0 || every <= 0 || time.value < next.value) return;
    next.value = time.value + every * (0.6 + Math.random() * 0.8);
    launch(size.width * (0.16 + Math.random() * 0.68), size.height * (0.16 + Math.random() * 0.34));
  });
  const tap = useTapGesture({
    onBegin: (e) => {
      'worklet';
      launch(e.x, e.y);
      next.value = time.value + 2.5;
    },
  });
  const inks = series.map((c) => [Skia.Color(mix(c, '#ffffff', 0.18)), Skia.Color(mix(c, '#ffffff', 0.72))]);
  const picture = useDerivedValue(() => {
    const now = time.value;
    const list = shells.value;
    return paintPicture((canvas, paint) => {
      'worklet';
      paint.setStrokeCap(1);
      for (const shell of list) {
        const [body, core] = inks[shell.kind % inks.length];
        const age = now - shell.at;
        if (age < RISE) {
          const up = (k: number) => {
            'worklet';
            const p = Math.max(0, Math.min(1, k / RISE));
            return size.height + (shell.y - size.height) * (1 - (1 - p) ** 2.2);
          };
          paint.setColor(core);
          paint.setStrokeWidth(3);
          canvas.drawLine(shell.x, up(age), shell.x, up(age - 0.07), paint);
          continue;
        }
        const t = age - RISE;
        if (t > LAST) continue;
        const ring = shell.kind % 3 === 1;
        const fade = Math.max(0, 1 - t / LAST);
        for (let i = 0; i < sparks; i++) {
          const r = Math.sin(i * 91.7 + shell.kind * 13.1) * 43758.5;
          const rand = r - Math.floor(r);
          const a = ring ? (i / sparks) * Math.PI * 2 : i * 2.39996;
          const power = size.width * (ring ? (i % 2 ? 0.92 : 0.6) : 0.25 + 0.78 * Math.sqrt((i + 0.5) / sparks)) * (0.92 + rand * 0.16);
          // Air slows each spark down while it starts to fall.
          const spot = (k: number) => {
            'worklet';
            const go = (1 - Math.exp(-2.6 * k)) / 2.6;
            return [shell.x + Math.cos(a) * power * go, shell.y + Math.sin(a) * power * go + 46 * k * k];
          };
          const [x1, y1] = spot(t);
          const [x0, y0] = spot(Math.max(0, t - 0.13 - fade * 0.08));
          const twinkle = t > 1 ? 0.45 + 0.55 * Math.sin(now * 26 + i * 1.9) : 1;
          paint.setColor(t < 0.22 || i % 6 === 0 ? core : body);
          paint.setAlphaf(Math.max(0, Math.min(1, fade * 1.7) * twinkle));
          paint.setStrokeWidth(1.2 + fade * 2.8);
          canvas.drawLine(x0, y0, x1, y1, paint);
        }
        if (t < 0.18) {
          paint.setColor(core);
          paint.setAlphaf(1 - t / 0.18);
          canvas.drawCircle(shell.x, shell.y, 10 + t * 190, paint);
        }
      }
    });
  });
  return (
    <Stage onLayout={onLayout} gesture={tap} label="Fireworks. Tap to launch one." hint="Tap the sky" hintColor="#ffffff99" background="#090a16">
      {size.width > 0 ? <PictureFill picture={picture} /> : null}
    </Stage>
  );
}
