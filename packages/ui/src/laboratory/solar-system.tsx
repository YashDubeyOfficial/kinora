/**
 * @title Solar System
 * @category Space
 * @description A little brass-model sky. Drag to tilt it, tap to send the planets round faster.
 * @tags skia, 3d, gesture
 * @keep drawing whatever is behind the sun before it, and the rest after
 */
import { Skia } from '@shopify/react-native-skia';
import { useSimultaneousGestures, useTapGesture } from 'react-native-gesture-handler';
import { useDerivedValue, useFrameCallback, useSharedValue, withSequence, withSpring, withTiming } from 'react-native-reanimated';
import { mix, spring, useSeriesColors, useTheme } from '../design';
import { orbit, paintPicture, PictureFill, Stage, useOrbit, useStage } from './kit';

export interface SolarSystemProps {
  /** @default 1 */
  speed?: number;
}

// Distance from the sun, size, turns per second, color and moons.
const PLANETS = [
  { d: 0.24, r: 7, v: 0.9, c: 4, moons: 0 },
  { d: 0.34, r: 10, v: 0.62, c: 1, moons: 0 },
  { d: 0.46, r: 12, v: 0.45, c: 2, moons: 1 },
  { d: 0.57, r: 9, v: 0.34, c: 0, moons: 2 },
  { d: 0.74, r: 23, v: 0.18, c: 5, moons: 3 },
  { d: 0.93, r: 17, v: 0.12, c: 3, moons: 0 },
];

export function SolarSystem({ speed = 1 }: SolarSystemProps) {
  const theme = useTheme();
  const series = useSeriesColors();
  const [size, onLayout] = useStage();
  const { yaw, pitch, pan } = useOrbit(0, -1.05, 1.5);
  const boost = useSharedValue(1);
  const time = useSharedValue(20);
  useFrameCallback(({ timeSincePreviousFrame }) => {
    time.value += (Math.min(40, timeSincePreviousFrame ?? 16) / 1000) * boost.value * speed;
  });
  const tap = useTapGesture({
    onDeactivate: (e) => {
      'worklet';
      if (!e.canceled) boost.value = withSequence(withTiming(14, { duration: 260 }), withSpring(1, spring({ duration: 2200, bounce: 0 })));
    },
  });
  const both = useSimultaneousGestures(pan, tap);
  const inks = series.map((c) => [Skia.Color(c), Skia.Color(mix(c, '#000000', 0.32)), Skia.Color(mix(c, '#ffffff', 0.4))]);
  const [track, sun, halo, moon] = [Skia.Color(theme['color-6']), Skia.Color(theme['accent-9']), Skia.Color(theme['accent-4']), Skia.Color(theme['color-9'])];
  const picture = useDerivedValue(() => {
    const [t, a, b] = [time.value, yaw.value, pitch.value];
    return paintPicture((canvas, paint) => {
      'worklet';
      const [cx, cy, R] = [size.width / 2, size.height / 2, size.width * 0.5];
      const put = (x: number, y: number, z: number) => {
        'worklet';
        const [px, py, pz] = orbit(x, y, z, a, b);
        const k = 1 / (1 + pz * 0.22);
        return [cx + px * R * k, cy + py * R * k, pz, k];
      };
      const drawTracks = (behind: boolean) => {
        'worklet';
        paint.setStyle(1);
        paint.setStrokeWidth(1);
        paint.setColor(track);
        for (const p of PLANETS) {
          const path = Skia.PathBuilder.Make();
          let open = false;
          let [lx, ly] = [0, 0];
          for (let i = 0; i <= 72; i++) {
            const k = (i / 72) * Math.PI * 2;
            const [x, y, z] = put(Math.cos(k) * p.d, 0, Math.sin(k) * p.d);
            if (z > 0 !== behind) open = false;
            else if (open) path.lineTo(x, y);
            else {
              if (i === 0) path.moveTo(x, y);
              else path.moveTo(lx, ly).lineTo(x, y);
              open = true;
            }
            [lx, ly] = [x, y];
          }
          canvas.drawPath(path.build(), paint);
        }
        paint.setStyle(0);
      };
      const things = PLANETS.map((p, i) => {
        const k = t * p.v + i * 2.1;
        const [px, pz] = [Math.cos(k) * p.d, Math.sin(k) * p.d];
        return { p, px, pz, at: put(px, 0, pz) };
      }).sort((m, n) => n.at[2] - m.at[2]);
      const drawPlanet = ({ p, px, pz, at }: (typeof things)[number]) => {
        'worklet';
        const [x, y, , k] = at;
        const r = p.r * k * (size.width / 390);
        const [body, dark, light] = inks[p.c % inks.length];
        // Light comes from the sun, so the bright side faces the middle.
        const to = Math.atan2(cy - y, cx - x);
        paint.setColor(dark);
        canvas.drawCircle(x, y, r, paint);
        paint.setColor(body);
        canvas.drawCircle(x + Math.cos(to) * r * 0.13, y + Math.sin(to) * r * 0.13, r * 0.87, paint);
        paint.setColor(light);
        canvas.drawCircle(x + Math.cos(to) * r * 0.42, y + Math.sin(to) * r * 0.42, r * 0.32, paint);
        if (p.d > 0.9) {
          paint.setStyle(1);
          paint.setStrokeWidth(3);
          paint.setColor(light);
          const ring = Skia.PathBuilder.Make();
          for (let i = 0; i <= 40; i++) {
            const j = (i / 40) * Math.PI * 2;
            const [rx, ry] = put(px + Math.cos(j) * 0.14, Math.sin(j) * 0.05, pz + Math.sin(j) * 0.14);
            if (i === 0) ring.moveTo(rx, ry);
            else ring.lineTo(rx, ry);
          }
          canvas.drawPath(ring.build(), paint);
          paint.setStyle(0);
        }
        paint.setColor(moon);
        for (let m = 0; m < p.moons; m++) {
          const j = t * (1.6 - m * 0.4) + m * 2.4;
          const far = p.r / 195 + 0.026 + m * 0.022;
          const [mx, my, , mk] = put(px + Math.cos(j) * far, 0, pz + Math.sin(j) * far);
          canvas.drawCircle(mx, my, 2.2 * mk, paint);
        }
      };
      drawTracks(true);
      for (const it of things) if (it.at[2] > 0) drawPlanet(it);
      paint.setColor(halo);
      canvas.drawCircle(cx, cy, R * 0.17 + Math.sin(t * 2) * 1.5, paint);
      paint.setColor(sun);
      canvas.drawCircle(cx, cy, R * 0.12, paint);
      drawTracks(false);
      for (const it of things) if (it.at[2] <= 0) drawPlanet(it);
    });
  });
  return (
    <Stage onLayout={onLayout} gesture={both} label="Solar system. Drag to tilt it, tap to speed it up." hint="Drag to tilt, tap to speed up" background={theme.background}>
      {size.width > 0 ? <PictureFill picture={picture} /> : null}
    </Stage>
  );
}
