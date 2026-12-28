/**
 * @title Hanging Lights
 * @category Physics
 * @description Strings of bulbs that sway when you pull them. Tap one to turn it off and on.
 * @tags skia, physics, gesture
 * @keep moving points and then fixing the lengths, which is all a rope needs
 */
import { Skia } from '@shopify/react-native-skia';
import { usePanGesture } from 'react-native-gesture-handler';
import { useDerivedValue, useFrameCallback, useSharedValue } from 'react-native-reanimated';
import { mix, useSeriesColors } from '../design';
import { paintPicture, PictureFill, Stage, useSeconds, useStage } from './kit';

export interface HangingLightsProps {
  /** Bulbs on each string. @default 7 */
  bulbs?: number;
  /** @default 3 */
  strings?: number;
}

interface Point {
  x: number;
  y: number;
  px: number;
  py: number;
}

const PER = 3;

export function HangingLights({ bulbs = 7, strings = 3 }: HangingLightsProps) {
  const series = useSeriesColors();
  const [size, onLayout] = useStage();
  const time = useSeconds();
  const ropes = useSharedValue<Point[][]>([]);
  const off = useSharedValue<Record<string, boolean>>({});
  const held = useSharedValue<{ rope: number; i: number; x: number; y: number; moved: number } | null>(null);
  const count = (bulbs + 1) * PER;
  useFrameCallback(({ timeSincePreviousFrame }) => {
    const { width: w, height: h } = size;
    if (w === 0) return;
    const dt = Math.min(24, timeSincePreviousFrame ?? 16) / 1000;
    let all = ropes.value;
    if (all.length !== strings || all[0].length !== count + 1) {
      all = Array.from({ length: strings }, (_, r) => Array.from({ length: count + 1 }, (_, i) => {
        const x = -10 + ((w + 20) * i) / count;
        const y = h * (0.14 + (r / strings) * 0.6) + (r % 2 ? 40 : 0) * (1 - i / count) + (r % 2 ? 0 : 40) * (i / count);
        return { x, y, px: x, py: y };
      }));
    }
    const rest = ((w + 20) / count) * 1.09;
    const f = held.value;
    ropes.value = all.map((rope, r) => {
      const next = rope.map((p, i) => {
        if (i === 0 || i === count) return p;
        const breeze = Math.sin(time.value * 0.9 + r * 2 + i * 0.3) * 26;
        const heavy = i % PER === 0 ? 1 : 0.8;
        return { x: p.x + (p.x - p.px) * 0.988 + breeze * dt * dt, y: p.y + (p.y - p.py) * 0.988 + 1500 * heavy * dt * dt, px: p.x, py: p.y };
      });
      for (let pass = 0; pass < 14; pass++) {
        if (f && f.rope === r) {
          next[f.i].x += (f.x - next[f.i].x) * 0.5;
          next[f.i].y += (f.y - next[f.i].y) * 0.5;
        }
        for (let i = 0; i < count; i++) {
          const [a, b] = [next[i], next[i + 1]];
          const [dx, dy] = [b.x - a.x, b.y - a.y];
          const d = Math.hypot(dx, dy) || 1;
          const k = ((d - rest) / d) * (i === 0 || i === count - 1 ? 1 : 0.5);
          if (i > 0) next[i] = { ...a, x: a.x + dx * k, y: a.y + dy * k };
          if (i + 1 < count) next[i + 1] = { ...b, x: b.x - dx * k, y: b.y - dy * k };
        }
      }
      return next;
    });
  });
  const pan = usePanGesture({
    minDistance: 0,
    onBegin: (e) => {
      'worklet';
      let best = { rope: -1, i: 0, x: e.x, y: e.y, moved: 0 };
      let near = 70;
      ropes.value.forEach((rope, r) => {
        for (let i = PER; i < rope.length - 1; i += PER) {
          const d = Math.hypot(rope[i].x - e.x, rope[i].y + 16 - e.y);
          if (d < near) {
            near = d;
            best = { ...best, rope: r, i };
          }
        }
      });
      held.value = best.rope < 0 ? null : best;
    },
    onUpdate: (e) => {
      'worklet';
      if (held.value) held.value = { ...held.value, x: e.x, y: e.y - 16, moved: held.value.moved + Math.abs(e.changeX) + Math.abs(e.changeY) };
    },
    onFinalize: () => {
      'worklet';
      const f = held.value;
      held.value = null;
      if (!f || f.moved > 8) return;
      const key = `${f.rope}-${f.i}`;
      off.value = { ...off.value, [key]: !off.value[key] };
    },
  });
  const inks = series.map((c) => [mix(c, '#ffffff', 0.35), mix(c, '#ffffff', 0.82), mix(c, '#101426', 0.72)].map((k) => Skia.Color(k)));
  const wire = Skia.Color('#3b4263');
  const picture = useDerivedValue(() => {
    const [all, dark, t] = [ropes.value, off.value, time.value];
    return paintPicture((canvas, paint) => {
      'worklet';
      paint.setStrokeCap(1);
      all.forEach((rope, r) => {
        paint.setStyle(1);
        paint.setStrokeWidth(2.4);
        paint.setColor(wire);
        const path = Skia.PathBuilder.Make().moveTo(rope[0].x, rope[0].y);
        for (let i = 1; i < rope.length; i++) path.lineTo(rope[i].x, rope[i].y);
        canvas.drawPath(path.build(), paint);
        paint.setStyle(0);
        for (let i = PER; i < rope.length - 1; i += PER) {
          const [a, p, b] = [rope[i - 1], rope[i], rope[i + 1]];
          const lean = Math.atan2(b.y - a.y, b.x - a.x) * 0.6 - (p.x - p.px) * 0.05;
          const [x, y] = [p.x - Math.sin(lean) * 18, p.y + Math.cos(lean) * 18];
          const [glow, core, dead] = inks[(i / PER + r * 2) % inks.length];
          const on = !dark[`${r}-${i}`];
          if (on) {
            const flicker = 1 + 0.04 * Math.sin(t * 5 + i * 3 + r);
            paint.setColor(glow);
            for (const [radius, alpha] of [[58, 0.05], [42, 0.07], [28, 0.12]]) {
              paint.setAlphaf(alpha);
              canvas.drawCircle(x, y, radius * flicker, paint);
            }
          }
          paint.setColor(wire);
          paint.setAlphaf(1);
          canvas.drawCircle(p.x - Math.sin(lean) * 4, p.y + Math.cos(lean) * 4, 5.5, paint);
          paint.setColor(on ? glow : dead);
          canvas.drawCircle(x, y, 11.5, paint);
          if (on) {
            paint.setColor(core);
            canvas.drawCircle(x, y, 6.5, paint);
          }
        }
      });
    });
  });
  return (
    <Stage onLayout={onLayout} gesture={pan} label="Strings of lights. Pull one, or tap a bulb." hint="Pull a string, tap a bulb" hintColor="#ffffff99" background="#101426">
      {size.width > 0 ? <PictureFill picture={picture} /> : null}
    </Stage>
  );
}
