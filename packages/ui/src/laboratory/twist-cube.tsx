/**
 * @title Twist Cube
 * @category Space
 * @description The puzzle cube, playable. Tap a face to turn it, drag to look round the back, or let it solve itself.
 * @tags skia, 3d, game
 * @keep drawing one layer at a time, back to front, so a turning layer never cuts through the rest
 */
import { Skia } from '@shopify/react-native-skia';
import { useSimultaneousGestures, useTapGesture } from 'react-native-gesture-handler';
import { useDerivedValue, useFrameCallback, useSharedValue } from 'react-native-reanimated';
import { Button } from '../components/button';
import { Half } from '../components/panes';
import { mix, useSeriesColors, useTheme, View, XStack } from '../design';
import { orbit, paintPicture, PictureFill, Stage, useOrbit, useStage } from './kit';

type V3 = [number, number, number];

interface Cubie {
  at: V3;
  /** Which way each painted side points now, and its color. */
  sides: { way: V3; ink: number }[];
}

interface Move {
  axis: number;
  layer: number;
  dir: number;
}

export interface TwistCubeProps {
  /** Quarter turns each second. @default 4 */
  speed?: number;
  /** Turns made by Mix. @default 14 */
  turns?: number;
}

const WAYS: V3[] = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
const CUBE: Cubie[] = [];
for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) for (let z = -1; z <= 1; z++) CUBE.push({ at: [x, y, z], sides: WAYS.map((way, ink) => ({ way, ink })).filter(({ way }) => way[0] * x + way[1] * y + way[2] * z === 1) });

function turn([x, y, z]: V3, axis: number, a: number): V3 {
  'worklet';
  const [c, s] = [Math.cos(a), Math.sin(a)];
  if (axis === 0) return [x, y * c - z * s, y * s + z * c];
  if (axis === 1) return [x * c + z * s, y, z * c - x * s];
  return [x * c - y * s, x * s + y * c, z];
}
const whole = (v: V3): V3 => {
  'worklet';
  return [Math.round(v[0]), Math.round(v[1]), Math.round(v[2])];
};

export function TwistCube({ speed = 4, turns = 14 }: TwistCubeProps) {
  const theme = useTheme();
  const series = useSeriesColors();
  const [size, onLayout] = useStage();
  const { yaw, pitch, pan } = useOrbit(0.65, 0.55);
  const cube = useSharedValue<Cubie[]>(CUBE);
  const queue = useSharedValue<Move[]>([]);
  const made = useSharedValue<Move[]>([]);
  const part = useSharedValue(0);
  const undoing = useSharedValue(false);
  const unit = Math.min(size.width, size.height * 0.8) * 0.165;
  useFrameCallback(({ timeSincePreviousFrame }) => {
    const move = queue.value[0];
    if (!move) {
      if (undoing.value) undoing.value = false;
      return;
    }
    const busy = queue.value.length > 1 ? 1.9 : 1;
    part.value = Math.min(1, part.value + (Math.min(40, timeSincePreviousFrame ?? 16) / 1000) * speed * busy);
    if (part.value < 1) return;
    const a = (move.dir * Math.PI) / 2;
    cube.value = cube.value.map((c) => (c.at[move.axis] !== move.layer ? c : { at: whole(turn(c.at, move.axis, a)), sides: c.sides.map((s) => ({ ...s, way: whole(turn(s.way, move.axis, a)) })) }));
    made.value = undoing.value ? made.value.slice(0, -1) : [...made.value, move];
    queue.value = queue.value.slice(1);
    part.value = 0;
  });
  const tap = useTapGesture({
    onDeactivate: (e) => {
      'worklet';
      if (e.canceled || undoing.value || queue.value.length > 2) return;
      let [near, best] = [unit * 0.7, null as Move | null];
      for (const { at } of cube.value) {
        for (const way of WAYS) {
          const axis = way[0] ? 0 : way[1] ? 1 : 2;
          if (at[axis] !== way[axis]) continue;
          if (orbit(...way, yaw.value, pitch.value)[2] > -0.12) continue;
          const [x, y] = orbit(at[0] + way[0] / 2, at[1] + way[1] / 2, at[2] + way[2] / 2, yaw.value, pitch.value);
          const d = Math.hypot(size.width / 2 + x * unit - e.x, size.height * 0.45 + y * unit - e.y);
          if (d < near) [near, best] = [d, { axis, layer: way[axis], dir: way[axis] }];
        }
      }
      if (best) queue.value = [...queue.value, best];
    },
  });
  const both = useSimultaneousGestures(pan, tap);
  const mixUp = () => {
    if (undoing.value || queue.value.length > 2) return;
    const moves: Move[] = [];
    while (moves.length < turns) {
      const next = { axis: Math.floor(Math.random() * 3), layer: Math.floor(Math.random() * 3) - 1, dir: Math.random() > 0.5 ? 1 : -1 };
      const last = moves[moves.length - 1];
      if (!last || last.axis !== next.axis) moves.push(next);
    }
    queue.value = [...queue.value, ...moves];
  };
  const solve = () => {
    if (queue.value.length > 0 || made.value.length === 0) return;
    undoing.value = true;
    queue.value = [...made.value].reverse().map((m) => ({ ...m, dir: -m.dir }));
  };
  const inks = [series[0], series[2], '#fbf7f0', series[1], series[5], series[4]].map((c) => [0, 0.12, 0.24].map((k) => Skia.Color(mix(c, '#000000', k))));
  const [plastic, inside] = ['#1d1a1c', '#2b2729'].map((c) => Skia.Color(c));
  const shade = Skia.Color(theme['color-3']);
  const picture = useDerivedValue(() => {
    const [cubies, move, a, b] = [cube.value, queue.value[0], yaw.value, pitch.value];
    const p = part.value;
    const angle = move ? ((move.dir * Math.PI) / 2) * p * p * (3 - 2 * p) : 0;
    return paintPicture((canvas, paint) => {
      'worklet';
      const [cx, cy] = [size.width / 2, size.height * 0.45];
      paint.setColor(shade);
      canvas.drawOval(Skia.XYWHRect(cx - unit * 2.1, cy + unit * 2.75, unit * 4.2, unit * 0.6), paint);
      const see = (v: V3) => {
        'worklet';
        const [x, y, z] = orbit(...v, a, b);
        const f = unit / (1 + z * 0.045);
        return [cx + x * f, cy + y * f, z];
      };
      const axis = move ? move.axis : 0;
      const ahead = orbit(axis === 0 ? 1 : 0, axis === 1 ? 1 : 0, axis === 2 ? 1 : 0, a, b)[2];
      const spin = (v: V3, on: boolean): V3 => {
        'worklet';
        return on && move ? turn(v, move.axis, angle) : v;
      };
      const quad = (at: V3, way: V3, half: number, on: boolean) => {
        'worklet';
        const k = way[0] ? 0 : way[1] ? 1 : 2;
        const out = half < 0.47 ? 0.502 : 0.5;
        return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => {
          const q: V3 = [at[0] + way[0] * out, at[1] + way[1] * out, at[2] + way[2] * out];
          q[(k + 1) % 3] += u * half;
          q[(k + 2) % 3] += v * half * (way[k] > 0 ? 1 : -1);
          return see(spin(q, on));
        });
      };
      for (const layer of ahead > 0 ? [1, 0, -1] : [-1, 0, 1]) {
        const on = !!move && layer === move.layer;
        const list = cubies.filter((c) => c.at[axis] === layer).map((c) => ({ c, z: see(spin(c.at, on))[2] })).sort((m, n) => n.z - m.z);
        for (const { c } of list) {
          for (const way of WAYS) {
            const face = quad(c.at, way, 0.5, on);
            const area = (face[1][0] - face[0][0]) * (face[2][1] - face[0][1]) - (face[2][0] - face[0][0]) * (face[1][1] - face[0][1]);
            // Sides that point away are never seen.
            if (area >= 0) continue;
            const side = c.sides.find((s) => s.way[0] === way[0] && s.way[1] === way[1] && s.way[2] === way[2]);
            const body = Skia.PathBuilder.Make().moveTo(face[0][0], face[0][1]);
            for (let i = 1; i < 4; i++) body.lineTo(face[i][0], face[i][1]);
            paint.setColor(side ? plastic : inside);
            canvas.drawPath(body.close().build(), paint);
            if (!side) continue;
            const s = quad(c.at, way, 0.42, on);
            const lit = orbit(...spin(way, on), a, b);
            const tone = lit[1] < -0.5 ? 0 : lit[0] < 0 ? 1 : 2;
            const path = Skia.PathBuilder.Make();
            // Corners are rounded by stopping short and curving through them.
            for (let i = 0; i < 4; i++) {
              const [from, to, next] = [s[i], s[(i + 1) % 4], s[(i + 2) % 4]];
              const [r, l] = [0.2, 0.8];
              if (i === 0) path.moveTo(from[0] + (to[0] - from[0]) * r, from[1] + (to[1] - from[1]) * r);
              path.lineTo(from[0] + (to[0] - from[0]) * l, from[1] + (to[1] - from[1]) * l);
              path.quadTo(to[0], to[1], to[0] + (next[0] - to[0]) * r, to[1] + (next[1] - to[1]) * r);
            }
            paint.setColor(inks[side.ink][tone]);
            canvas.drawPath(path.close().build(), paint);
          }
        }
      }
    });
  });
  return (
    <Half>
      <View flex={1}>
        <Stage onLayout={onLayout} gesture={both} label="Puzzle cube. Tap a face to turn it, drag to look round." background={theme.background}>
          {size.width > 0 ? <PictureFill picture={picture} /> : null}
        </Stage>
        <XStack pointerEvents="box-none" position="absolute" left={0} right={0} bottom={56} justify="center" gap="3">
          <Button look="soft" onPress={mixUp}>Mix</Button>
          <Button onPress={solve}>Solve</Button>
        </XStack>
      </View>
    </Half>
  );
}
