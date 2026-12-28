/**
 * @title Flight Globe
 * @category Space
 * @description A dotted world with flights arcing over it. Spin it and the far side shows faintly through.
 * @tags skia, 3d, data
 * @keep lifting each arc by the distance it covers
 */
import { Skia } from '@shopify/react-native-skia';
import { useDerivedValue } from 'react-native-reanimated';
import { useSeriesColors, useTheme } from '../design';
import { orbit, paintPicture, PictureFill, Stage, useOrbit, useSeconds, useStage } from './kit';

/** Latitude and longitude in degrees. */
export type Place = [lat: number, lon: number];

const FLIGHTS: [Place, Place][] = [
  [[38.7, -9.1], [40.7, -74]],
  [[38.7, -9.1], [-23.5, -46.6]],
  [[51.5, -0.1], [28.6, 77.2]],
  [[28.6, 77.2], [35.7, 139.7]],
  [[35.7, 139.7], [-33.9, 151.2]],
  [[40.7, -74], [37.8, -122.4]],
  [[1.3, 103.8], [51.5, -0.1]],
  [[-1.3, 36.8], [38.7, -9.1]],
  [[37.8, -122.4], [35.7, 139.7]],
];

export interface FlightGlobeProps {
  flights?: [Place, Place][];
  /** @default 1 */
  speed?: number;
}

// Rough land, as circles of latitude, longitude and radius in degrees.
const LAND = [[52, -105, 25], [38, -98, 18], [62, -150, 13], [20, -100, 9], [73, -42, 13], [-5, -62, 16], [-22, -56, 14], [-42, -68, 9], [48, 12, 13], [62, 20, 12], [41, -4, 5], [20, 0, 18], [18, 24, 16], [-4, 24, 14], [-22, 24, 11], [60, 62, 22], [62, 100, 24], [64, 140, 18], [40, 95, 22], [22, 78, 10], [30, 50, 11], [18, 102, 8], [37, 138, 5], [-2, 114, 9], [-25, 134, 16], [-19, 47, 5], [-42, 173, 5]];

const at = ([lat, lon]: Place): [number, number, number] => {
  const [a, b] = [(lat * Math.PI) / 180, (lon * Math.PI) / 180];
  return [Math.cos(a) * Math.sin(b), -Math.sin(a), Math.cos(a) * Math.cos(b)];
};
const CENTERS = LAND.map(([lat, lon, r]) => [...at([lat, lon]), Math.cos((r * Math.PI) / 180)]);
const DOTS = Array.from({ length: 2600 }, (_, i) => {
  const y = 1 - ((i + 0.5) / 2600) * 2;
  const r = Math.sqrt(1 - y * y);
  return [Math.cos(i * 2.39996) * r, y, Math.sin(i * 2.39996) * r];
}).filter(([x, y, z]) => CENTERS.some(([cx, cy, cz, k]) => x * cx + y * cy + z * cz > k));

export function FlightGlobe({ flights = FLIGHTS, speed = 1 }: FlightGlobeProps) {
  const theme = useTheme();
  const series = useSeriesColors();
  const [size, onLayout] = useStage();
  const time = useSeconds(speed);
  const { yaw, pitch, pan } = useOrbit(3.4, 0.35, 1.2);
  const arcs = flights.map(([a, b]) => {
    const [p, q] = [at(a), at(b)];
    const angle = Math.acos(Math.max(-1, Math.min(1, p[0] * q[0] + p[1] * q[1] + p[2] * q[2])));
    return Array.from({ length: 33 }, (_, i) => {
      const u = i / 32;
      const [k, l] = [Math.sin((1 - u) * angle) / Math.sin(angle), Math.sin(u * angle) / Math.sin(angle)];
      const lift = 1 + Math.sin(u * Math.PI) * angle * 0.2;
      return [(p[0] * k + q[0] * l) * lift, (p[1] * k + q[1] * l) * lift, (p[2] * k + q[2] * l) * lift];
    });
  });
  const [sea, land, ...inks] = [theme['color-2'], theme['color-9'], ...series].map((c) => Skia.Color(c));
  const picture = useDerivedValue(() => {
    const [t, a, b] = [time.value, yaw.value + time.value * 0.09, pitch.value];
    return paintPicture((canvas, paint) => {
      'worklet';
      const [cx, cy, R] = [size.width / 2, size.height / 2, Math.min(size.width, size.height * 0.92) * 0.4];
      paint.setColor(sea);
      canvas.drawCircle(cx, cy, R * 1.03, paint);
      paint.setColor(land);
      for (const back of [true, false]) {
        paint.setAlphaf(back ? 0.18 : 1);
        for (const [x, y, z] of DOTS) {
          const [px, py, pz] = orbit(x, y, z, a, b);
          if (pz > 0 !== back) continue;
          canvas.drawCircle(cx + px * R, cy + py * R, back ? 1.2 : 1 + -pz * 1.1, paint);
        }
      }
      paint.setStrokeCap(1);
      arcs.forEach((arc, i) => {
        const ink = inks[i % inks.length];
        const spots = arc.map(([x, y, z]) => {
          const [px, py, pz] = orbit(x, y, z, a, b);
          return [cx + px * R, cy + py * R, pz > 0 && Math.hypot(px, py) < 1 ? 0 : 1];
        });
        const head = ((t * 0.28 + i * 0.37) % 1.5) * 32;
        paint.setColor(ink);
        for (let s = 1; s < spots.length; s++) {
          const [from, to] = [spots[s - 1], spots[s]];
          // A bright stretch travels along a faint line.
          const near = Math.max(0, 1 - Math.abs(head - s) / 9) * (s <= head ? 1 : 0.1);
          paint.setAlphaf((0.22 + near * 0.78) * (to[2] ? 1 : 0.1));
          paint.setStrokeWidth(1.4 + near * 2);
          canvas.drawLine(from[0], from[1], to[0], to[1], paint);
        }
        for (const end of [spots[0], spots[32]]) {
          if (!end[2]) continue;
          paint.setAlphaf(1);
          canvas.drawCircle(end[0], end[1], 3.4, paint);
        }
      });
    });
  });
  return (
    <Stage onLayout={onLayout} gesture={pan} label="Globe with flights. Drag to spin it." hint="Drag to spin it" background={theme.background}>
      {size.width > 0 ? <PictureFill picture={picture} /> : null}
    </Stage>
  );
}
