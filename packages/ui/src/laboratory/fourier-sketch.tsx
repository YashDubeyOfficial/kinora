/**
 * @title Fourier Sketch
 * @category Drawing
 * @description Draw one line. A chain of spinning circles works out how to draw it back.
 * @tags skia, drawing, maths
 * @keep circles sorted from largest to smallest, and the drawing resampled to even steps first
 */
import { Skia } from '@shopify/react-native-skia';
import { usePanGesture } from 'react-native-gesture-handler';
import { useDerivedValue, useSharedValue, withRepeat, withTiming, Easing } from 'react-native-reanimated';
import { useTheme } from '../design';
import { paintPicture, PictureFill, Stage, useStage } from './kit';

interface Wheel {
  f: number;
  r: number;
  a: number;
}
const SAMPLES = 128;

/** Splits a closed line into spinning circles. */
function wheels(points: number[]): Wheel[] {
  'worklet';
  const n = points.length / 2;
  const lengths = [0];
  for (let i = 1; i <= n; i++) {
    const j = i % n;
    lengths.push(lengths[i - 1] + Math.hypot(points[j * 2] - points[(i - 1) * 2], points[j * 2 + 1] - points[(i - 1) * 2 + 1]));
  }
  const even: [number, number][] = [];
  let at = 0;
  for (let s = 0; s < SAMPLES; s++) {
    const d = (s / SAMPLES) * lengths[n];
    while (at < n - 1 && lengths[at + 1] < d) at++;
    const t = (d - lengths[at]) / Math.max(0.001, lengths[at + 1] - lengths[at]);
    const j = (at + 1) % n;
    even.push([points[at * 2] + (points[j * 2] - points[at * 2]) * t, points[at * 2 + 1] + (points[j * 2 + 1] - points[at * 2 + 1]) * t]);
  }
  const out: Wheel[] = [];
  for (let k = 0; k < SAMPLES; k++) {
    const f = k < SAMPLES / 2 ? k : k - SAMPLES;
    let re = 0;
    let im = 0;
    for (let s = 0; s < SAMPLES; s++) {
      const a = (-2 * Math.PI * f * s) / SAMPLES;
      re += even[s][0] * Math.cos(a) - even[s][1] * Math.sin(a);
      im += even[s][0] * Math.sin(a) + even[s][1] * Math.cos(a);
    }
    out.push({ f, r: Math.hypot(re, im) / SAMPLES, a: Math.atan2(im, re) });
  }
  return out.sort((a, b) => (a.f === 0 ? -1 : b.f === 0 ? 1 : b.r - a.r));
}

/** A heart to start with, as x and y pairs. */
const heart = (w: number, h: number) => {
  const s = Math.min(w, h) * 0.021;
  return Array.from({ length: 90 }, (_, i) => {
    const t = (i / 90) * Math.PI * 2;
    return [w / 2 + 16 * Math.sin(t) ** 3 * s, h * 0.46 - (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * s];
  }).flat();
};

export interface FourierSketchProps {
  /** How many circles draw. Fewer is rounder. @default 48 */
  circles?: number;
}

export function FourierSketch({ circles = 48 }: FourierSketchProps) {
  const theme = useTheme();
  const [size, onLayout] = useStage();
  const line = useSharedValue<number[]>([]);
  const set = useSharedValue<Wheel[]>([]);
  const drawing = useSharedValue(false);
  const t = useSharedValue(0);
  const run = () => {
    'worklet';
    t.value = 0;
    t.value = withRepeat(withTiming(1, { duration: 7000, easing: Easing.linear }), -1);
  };
  const begin = (w: number, h: number) => {
    set.value = wheels(heart(w, h));
    run();
  };
  const pan = usePanGesture({
    minDistance: 0,
    onBegin: (e) => {
      'worklet';
      drawing.value = true;
      line.value = [e.x, e.y];
    },
    onUpdate: (e) => {
      'worklet';
      const p = line.value;
      if (Math.hypot(e.x - p[p.length - 2], e.y - p[p.length - 1]) > 3) line.value = [...p, e.x, e.y];
    },
    onFinalize: () => {
      'worklet';
      if (line.value.length > 16) {
        set.value = wheels(line.value);
        run();
      }
      drawing.value = false;
    },
  });
  const [ink, ring, arm] = [Skia.Color(theme['accent-9']), Skia.Color(theme['color-6']), Skia.Color(theme['color-9'])];
  const picture = useDerivedValue(() => {
    const busy = drawing.value;
    const raw = line.value;
    const chain = set.value.slice(0, circles + 1);
    const now = t.value;
    return paintPicture((canvas, paint) => {
      'worklet';
      paint.setStyle(1);
      paint.setStrokeCap(1);
      paint.setStrokeJoin(1);
      const path = Skia.PathBuilder.Make();
      if (busy) {
        for (let i = 0; i < raw.length; i += 2) i === 0 ? path.moveTo(raw[0], raw[1]) : path.lineTo(raw[i], raw[i + 1]);
        paint.setColor(ink);
        paint.setStrokeWidth(5);
        canvas.drawPath(path.build(), paint);
        return;
      }
      const steps = 180;
      for (let s = 0; s <= steps; s++) {
        const u = now - (s / steps) * 0.92;
        if (u < 0) break;
        let x = 0;
        let y = 0;
        for (const c of chain) {
          x += c.r * Math.cos(c.a + c.f * u * Math.PI * 2);
          y += c.r * Math.sin(c.a + c.f * u * Math.PI * 2);
        }
        s === 0 ? path.moveTo(x, y) : path.lineTo(x, y);
      }
      let x = 0;
      let y = 0;
      chain.forEach((c, i) => {
        const nx = x + c.r * Math.cos(c.a + c.f * now * Math.PI * 2);
        const ny = y + c.r * Math.sin(c.a + c.f * now * Math.PI * 2);
        if (i > 0 && c.r > 0.8) {
          paint.setStrokeWidth(1);
          paint.setColor(ring);
          canvas.drawCircle(x, y, c.r, paint);
          paint.setStrokeWidth(1.4);
          paint.setColor(arm);
          canvas.drawLine(x, y, nx, ny, paint);
        }
        x = nx;
        y = ny;
      });
      paint.setColor(ink);
      paint.setStrokeWidth(5);
      canvas.drawPath(path.build(), paint);
    });
  });
  return (
    <Stage
      onLayout={(e) => {
        onLayout(e);
        const { width, height } = e.nativeEvent.layout;
        if (set.value.length === 0) begin(width, height);
      }}
      gesture={pan}
      label="Drawing pad. Draw a line and circles will redraw it."
      background={theme.background}
      hint="Draw something without lifting your finger"
    >
      {size.width > 0 ? <PictureFill picture={picture} /> : null}
    </Stage>
  );
}
