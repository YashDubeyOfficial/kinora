/**
 * @title Open Sea
 * @category Light
 * @description Waves out to the horizon. Drag the sun down and the whole sky goes with it.
 * @tags shader, water, gesture
 * @keep the sky colors coming from the height of the sun
 */
import { usePanGesture } from 'react-native-gesture-handler';
import { useDerivedValue, useSharedValue, withSpring } from 'react-native-reanimated';
import { mix, spring, useSeriesColors } from '../design';
import { NOISE, rgb, ShaderFill, sksl, Stage, useSeconds, useStage } from './kit';

const effect = sksl(`
uniform float2 size; uniform float time; uniform float2 sun; uniform float swell; uniform float3 warm; uniform float3 cool;
${NOISE}
float wave(float2 p) {
  float h = 0.0; float a = 0.5;
  for (int i = 0; i < 4; i++) {
    float k = float(i);
    float2 d = float2(cos(k * 1.9 + 0.6), sin(k * 1.9 + 0.6));
    float w = sin(dot(p, d) + time * (1.1 + k * 0.35) + noise(p * 0.7 + k) * 2.4);
    h += a * (1.0 - abs(w)); a *= 0.52; p *= 1.9;
  }
  return h;
}
float3 sky(float3 d, float3 s) {
  float up = clamp(d.y, 0.0, 1.0);
  float day = smoothstep(-0.12, 0.42, s.y); float dusk = exp(-s.y * s.y * 26.0);
  float3 top = mix(float3(0.015, 0.02, 0.06), cool * 0.75, day);
  float3 low = mix(float3(0.05, 0.06, 0.13), mix(cool, float3(1.0), 0.6), day);
  low = mix(low, warm, dusk * 0.85); top = mix(top, mix(warm, cool, 0.65) * 0.45, dusk * 0.5);
  float3 col = mix(low, top, pow(up, 0.5));
  float a = max(0.0, dot(d, s));
  col += mix(warm, float3(1.0, 0.95, 0.85), day) * (pow(a, 24.0) * 0.28 + pow(a, 260.0) * 0.5);
  return col;
}
half4 main(float2 xy) {
  float2 p = (xy - size * float2(0.5, 0.46)) / size.x;
  float3 d = normalize(float3(p.x, -p.y, 1.0));
  float3 s = normalize(float3(sun.x, sun.y, 1.0));
  float3 col;
  if (d.y > 0.0) {
    col = sky(d, s);
    col = mix(col, mix(warm, float3(1.0, 0.98, 0.9), smoothstep(0.0, 0.4, s.y)), smoothstep(0.99845, 0.9988, dot(d, s)));
    float2 cell = d.xy * 60.0;
    col += step(0.955, hash(floor(cell))) * (1.0 - smoothstep(0.03, 0.14, length(fract(cell) - 0.5))) * (1.0 - smoothstep(-0.2, 0.05, s.y));
  } else {
    float far = 1.0 / max(0.004, -d.y);
    float2 q = float2(d.x * far, d.z * far) * 1.5;
    float e = 0.02 + far * 0.004; float calm = swell * 0.55 / (1.0 + far * 0.07);
    float h = wave(q);
    float3 n = normalize(float3((h - wave(q + float2(e, 0.0))) / e * calm * 0.35, 1.0, (h - wave(q + float2(0.0, e))) / e * calm * 0.35));
    float3 r = reflect(d, n); r.y = abs(r.y);
    float f = 0.04 + 0.96 * pow(1.0 - max(0.0, dot(-d, n)), 5.0);
    float day = smoothstep(-0.12, 0.42, s.y);
    float3 deep = mix(float3(0.01, 0.02, 0.05), cool * 0.28, 0.15 + day * 0.85);
    col = mix(deep + cool * h * 0.09 * (0.2 + day), sky(r, s), clamp(f * 1.1, 0.0, 1.0));
    col += mix(warm, float3(1.0, 0.95, 0.85), day) * pow(max(0.0, dot(r, s)), 190.0) * 1.3 * smoothstep(-0.12, 0.02, s.y);
    col = mix(col, sky(float3(d.x, 0.0, d.z), s), smoothstep(26.0, 160.0, far));
  }
  return half4(half3(col), 1.0);
}`);

export interface OpenSeaProps {
  /** Height of the waves. @default 1 */
  swell?: number;
}

export function OpenSea({ swell = 1 }: OpenSeaProps) {
  const series = useSeriesColors();
  const [size, onLayout] = useStage();
  const time = useSeconds();
  const x = useSharedValue(0.08);
  const y = useSharedValue(0.1);
  const goal = useSharedValue([0.08, 0.1]);
  const [warm, cool] = [rgb(mix(series[0], '#ffb060', 0.4)), rgb(mix(series[5], '#4aa8e0', 0.7))];
  const pan = usePanGesture({
    minDistance: 0,
    onUpdate: (e) => {
      'worklet';
      const [a, b] = goal.value;
      goal.value = [Math.max(-0.45, Math.min(0.45, a + e.changeX / size.width)), Math.max(-0.3, Math.min(0.75, b - e.changeY / size.width))];
      x.value = withSpring(goal.value[0], spring('medium'));
      y.value = withSpring(goal.value[1], spring('medium'));
    },
  });
  const uniforms = useDerivedValue(() => ({ size: [size.width, size.height], time: time.value, sun: [x.value, y.value], swell, warm, cool }));
  return (
    <Stage onLayout={onLayout} gesture={pan} label="Sea and sun. Drag the sun to change the time." hint="Drag the sun" hintColor="#ffffffcc" background="#1b2440">
      {size.width > 0 ? <ShaderFill effect={effect} uniforms={uniforms} /> : null}
    </Stage>
  );
}
