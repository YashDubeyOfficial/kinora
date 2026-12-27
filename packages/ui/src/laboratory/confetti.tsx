/**
 * @title Confetti
 * @category Physics
 * @description Paper that bursts from your finger, tumbles and drifts down. Tap as often as you like.
 * @tags skia, particles, touch
 * @keep each piece worked out from its age alone, so nothing has to be stored between frames
 */
import { Skia } from '@shopify/react-native-skia';
import { useTapGesture } from 'react-native-gesture-handler';
import { useDerivedValue, useSharedValue } from 'react-native-reanimated';
import { useSeriesColors, useTheme } from '../design';
import { paintPicture, PictureFill, Stage, useSeconds, useStage } from './kit';

export interface ConfettiProps {
  /** Pieces in a burst. @default 110 */
  count?: number;
  /** How far they fly. @default 1 */
  power?: number;
}

const LIFE = 4.5;

export function Confetti({ count = 110, power = 1 }: ConfettiProps) {
  const theme = useTheme();
  const series = useSeriesColors();
  const [size, onLayout] = useStage();
  const time = useSeconds();
  const bursts = useSharedValue([{ x: -1, y: -1, at: 0.4 }]);
  const inks = series.map((c) => Skia.Color(c));
  const tap = useTapGesture({
    onDeactivate: (e) => {
      'worklet';
      if (e.canceled) return;
      bursts.value = [...bursts.value.filter((b) => time.value - b.at < LIFE).slice(-5), { x: e.x, y: e.y, at: time.value }];
    },
  });
  const picture = useDerivedValue(() => {
    const now = time.value;
    const list = bursts.value;
    return paintPicture((canvas, paint) => {
      'worklet';
      for (const burst of list) {
        const age = now - burst.at;
        if (age < 0 || age > LIFE) continue;
        const ox = burst.x < 0 ? size.width / 2 : burst.x;
        const oy = burst.y < 0 ? size.height * 0.62 : burst.y;
        // Air stops the burst quickly. After that only gravity and drift are left.
        const push = (1 - Math.exp(-age * 3.2)) / 3.2;
        for (let i = 0; i < count; i++) {
          const a = Math.abs(Math.sin(i * 12.9898 + burst.at) * 43758.5453) % 1;
          const b = Math.abs(Math.sin(i * 78.233 + burst.at) * 12543.123) % 1;
          const angle = -Math.PI / 2 + (a - 0.5) * 2.5;
          const speed = (500 + b * 1300) * power;
          const x = ox + Math.cos(angle) * speed * push + Math.sin(age * (2 + b * 2) + i) * 14 * Math.min(1, age);
          const y = oy + Math.sin(angle) * speed * push + 105 * age * age * (0.55 + a * 0.45);
          if (y > size.height + 20) continue;
          const w = 6 + a * 6;
          const flip = Math.cos(age * (5 + b * 7) + i);
          canvas.save();
          canvas.translate(x, y);
          canvas.rotate((a * 360 + age * (b - 0.5) * 500) % 360, 0, 0);
          canvas.scale(1, Math.abs(flip) < 0.08 ? 0.08 : flip);
          paint.setColor(inks[i % inks.length]);
          paint.setAlphaf(Math.min(1, (LIFE - age) * 1.5));
          if (i % 4 === 0) canvas.drawCircle(0, 0, w * 0.5, paint);
          else canvas.drawRect(Skia.XYWHRect(-w / 2, -w * 0.8, w, w * 1.6), paint);
          canvas.restore();
        }
      }
    });
  });
  return (
    <Stage onLayout={onLayout} gesture={tap} label="Confetti. Tap to throw some." hint="Tap anywhere" background={theme.background}>
      {size.width > 0 ? <PictureFill picture={picture} /> : null}
    </Stage>
  );
}
