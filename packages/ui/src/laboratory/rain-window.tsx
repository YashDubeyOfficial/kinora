/**
 * @title Rain Window
 * @category Light
 * @description Rain runs down a fogged window with the city behind it. Wipe the glass and the lights turn sharp.
 * @tags shader, rain, touch
 * @keep every drop bending the lights behind it, which is what makes it look wet
 */
import { usePanGesture } from 'react-native-gesture-handler';
import { useDerivedValue, useSharedValue } from 'react-native-reanimated';
import { mix, useSeriesColors } from '../design';
import { NOISE, rgb, ShaderFill, sksl, Stage, useSeconds, useStage } from './kit';

const WIPES = 24;

const effect = sksl(`
uniform float2 size; uniform float time; uniform float rain; uniform float3 inks[4]; uniform float3 wipes[${WIPES}];
${NOISE}
float3 city(float2 uv, float soft) {
  float r = size.y / size.x;
  float3 col = mix(float3(0.02, 0.03, 0.08), float3(0.13, 0.08, 0.16), smoothstep(0.1, 1.0, uv.y / r));
  // Towers with lit windows, which only show once the glass is clear.
  for (int j = 0; j < 2; j++) {
    float n = 6.0 + float(j) * 3.0;
    float id = floor(uv.x * n + float(j) * 0.4);
    float top = r * (0.3 + 0.32 * hash(float2(id, 11.0 + float(j))) + float(j) * 0.12);
    float inside = smoothstep(top - 0.002 - soft * 0.12, top + 0.002 + soft * 0.12, uv.y);
    col = mix(col, float3(0.03, 0.035, 0.075) * (1.0 + float(j) * 0.5), inside * 0.9);
    float2 g = float2(uv.x * n * 5.0 + float(j) * 2.0, uv.y * 30.0);
    float2 f = fract(g);
    float on = step(0.62, hash(floor(g) + 3.0)) * step(0.2, f.x) * step(f.x, 0.75) * step(0.25, f.y) * step(f.y, 0.75);
    col += float3(1.0, 0.8, 0.5) * on * inside * pow(1.0 - soft, 3.0) * 0.55;
  }
  for (int i = 0; i < 30; i++) {
    float k = float(i);
    float2 p = float2(hash(float2(k, 1.7)) * 1.1 - 0.05, r * (0.34 + 0.6 * hash(float2(k, 5.1))));
    float w = 0.014 + 0.034 * hash(float2(k, 9.3));
    float light = 1.0 - smoothstep(w * (0.96 - soft * 0.5), w * (1.0 + soft * 2.6), length(uv - p));
    int n = int(mod(k, 4.0));
    float3 ink = n == 0 ? inks[0] : n == 1 ? inks[1] : n == 2 ? inks[2] : inks[3];
    col += ink * light * (0.5 + 0.4 * hash(float2(k, 3.3))) * (1.0 - soft * 0.45);
  }
  return col;
}
float3 drops(float2 uv, float count, float speed) {
  float2 g = uv * float2(count, count * 0.45);
  float column = floor(g.x);
  g.y -= time * speed * (0.5 + hash(float2(column, 2.0))) + hash(float2(column, 7.0)) * 9.0;
  float2 id = floor(g); float2 f = fract(g) - 0.5;
  float n = hash(id + 3.7);
  if (n > rain) return float3(0.0);
  float2 p = float2((hash(id) - 0.5) * 0.5, 0.22 + 0.14 * sin(time * 1.3 + n * 40.0));
  float2 d = (f - p) * float2(1.0, 2.2);
  float body = 1.0 - smoothstep(0.12, 0.2, length(d));
  float tail = (1.0 - smoothstep(0.02, 0.09 * (f.y + 0.6), abs(f.x - p.x))) * step(f.y, p.y) * smoothstep(-0.5, 0.2, f.y);
  return float3(d * body * 1.6 + float2((f.x - p.x) * tail, 0.0), max(body, tail * 0.7));
}
half4 main(float2 xy) {
  float2 uv = xy / size.x;
  float3 a = drops(uv, 7.0, 0.34); float3 b = drops(uv * 1.3 + 4.1, 11.0, 0.22);
  float2 bend = a.xy + b.xy * 0.7;
  float clear = max(a.z, b.z);
  for (int i = 0; i < ${WIPES}; i++) {
    float3 w = wipes[i];
    clear = max(clear, w.z * (1.0 - smoothstep(0.05, 0.1, length(uv - w.xy))));
  }
  float2 still = fract(uv * 34.0) - 0.5; float s = hash(floor(uv * 34.0));
  float2 seat = (float2(hash(floor(uv * 34.0) + 8.0), hash(floor(uv * 34.0) + 21.0)) - 0.5) * 0.6;
  float grow = 0.06 + 0.16 * hash(floor(uv * 34.0) + 33.0);
  still -= seat;
  float bead = (1.0 - smoothstep(grow * 0.5, grow, length(still))) * step(0.66, s);
  bend += still * bead * 0.3;
  float3 col = city(uv - bend * 1.1, 1.0 - max(clear, bead * 0.8));
  col = mix(col + float3(0.07, 0.08, 0.11), col, clear);
  // A pale rim at the top of each drop and light caught at its foot.
  float wet = max(max(a.z, b.z), bead);
  col += wet * (0.05 + clamp(-bend.y, 0.0, 1.0) * 0.9 + clamp(bend.y, 0.0, 1.0) * 0.5);
  return half4(half3(col), 1.0);
}`);

export interface RainWindowProps {
  /** How hard it rains, 0 to 1. @default 0.6 */
  rain?: number;
}

export function RainWindow({ rain = 0.6 }: RainWindowProps) {
  const series = useSeriesColors();
  const [size, onLayout] = useStage();
  const time = useSeconds();
  // The last places the finger touched, each with the moment it did.
  const wipes = useSharedValue<number[][]>([]);
  const inks = [mix(series[0], '#ffffff', 0.15), mix(series[2], '#ffffff', 0.35), '#ffd9a0', series[5]].flatMap(rgb);
  const wipe = (x: number, y: number) => {
    'worklet';
    const last = wipes.value[wipes.value.length - 1];
    const [u, v] = [x / size.width, y / size.width];
    if (last && time.value - last[2] < 0.5 && Math.hypot(last[0] - u, last[1] - v) < 0.035) return;
    wipes.value = [...wipes.value.slice(1 - WIPES), [u, v, time.value]];
  };
  const pan = usePanGesture({
    minDistance: 0,
    onBegin: (e) => {
      'worklet';
      wipe(e.x, e.y);
    },
    onUpdate: (e) => {
      'worklet';
      wipe(e.x, e.y);
    },
  });
  const uniforms = useDerivedValue(() => {
    const flat: number[] = [];
    for (let i = 0; i < WIPES; i++) {
      const w = wipes.value[i];
      // Fog creeps back over seven seconds.
      if (w) flat.push(w[0], w[1], Math.max(0, 1 - (time.value - w[2]) / 7));
      else flat.push(-9, -9, 0);
    }
    return { size: [size.width, size.height], time: time.value, rain, inks, wipes: flat };
  });
  return (
    <Stage onLayout={onLayout} gesture={pan} label="Rainy window. Drag to wipe the glass." hint="Wipe the glass" hintColor="#ffffffcc" background="#0a0c18">
      {size.width > 0 ? <ShaderFill effect={effect} uniforms={uniforms} /> : null}
    </Stage>
  );
}
