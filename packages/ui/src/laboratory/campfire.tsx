/**
 * @title Campfire
 * @category Light
 * @description A fire that leans away from your finger as you wave it past.
 * @tags shader, fire, touch
 * @keep the wind building with height, so the logs stay put and the tips fly
 */
import { usePanGesture } from 'react-native-gesture-handler';
import { useDerivedValue, useSharedValue, withSpring } from 'react-native-reanimated';
import { mix, spring, useTheme } from '../design';
import { NOISE, rgb, ShaderFill, sksl, Stage, useSeconds, useStage } from './kit';

const effect = sksl(`
uniform float2 size; uniform float time; uniform float wind; uniform float heat; uniform float3 ink;
${NOISE}
half4 main(float2 xy) {
  float2 p = float2((xy.x - size.x * 0.5) / size.x, (size.y * 0.74 - xy.y) / size.x);
  float3 col = mix(float3(0.035, 0.03, 0.06), float3(0.02, 0.018, 0.03), clamp(p.y + 0.3, 0.0, 1.0));
  col += ink * 0.3 * exp(-length(p - float2(0.0, 0.18)) * 3.6) * (0.85 + 0.15 * noise(float2(time * 5.0, 1.0))) * heat;
  if (p.y < 0.0) col += ink * 0.22 * exp(-length(p * float2(1.5, 6.0)) * 2.4) * heat;
  float up = max(0.0, p.y);
  float x = p.x - wind * up * (0.25 + up) * 1.5;
  x += (noise(float2(p.x * 3.0 + 5.0, p.y * 4.5 - time * 2.1)) - 0.5) * up * 0.55;
  float2 q = float2(x * 4.2, p.y * 2.6 - time * 1.5);
  float n = fbm(q + fbm(q * 1.7 + time * 0.4) * 0.9);
  float w = 0.2 * sqrt(max(0.0, 1.0 - up / (0.8 * heat))) * (0.72 + 0.6 * exp(-up * 7.0)) + 0.001;
  float body = 1.0 - smoothstep(0.0, 1.0, abs(x) / w);
  float f = clamp(body * 1.25 + n * 1.9 - 0.95 - up * 1.25 / heat, 0.0, 1.0) * smoothstep(-0.03, 0.05, p.y);
  float3 fire = mix(ink * 0.75, float3(1.0, 0.62, 0.16), smoothstep(0.15, 0.5, f));
  fire = mix(fire, float3(1.0, 0.95, 0.72), smoothstep(0.5, 0.95, f));
  col = mix(col, fire, smoothstep(0.02, 0.24, f));
  for (int i = 0; i < 14; i++) {
    float k = float(i); float life = fract(time * (0.16 + 0.1 * hash(float2(k, 2.0))) + hash(float2(k, 4.0)));
    float y = life * 1.15;
    float2 s = float2((hash(float2(k, 6.0)) - 0.5) * 0.22 + sin(time * 2.0 + k * 3.0) * 0.03 * y + wind * y * y * 1.1, y);
    col += float3(1.0, 0.6, 0.2) * (1.0 - smoothstep(0.001, 0.006, length(p - s))) * (1.0 - life) * heat;
  }
  for (int i = 0; i < 3; i++) {
    float k = float(i) - 1.0; float t = k * 0.24;
    float2 d = p - float2(k * 0.05, -0.02 + abs(k) * 0.012);
    d = float2(d.x * cos(t) + d.y * sin(t), -d.x * sin(t) + d.y * cos(t));
    float log = length(max(abs(d) - float2(0.2, 0.008), 0.0)) - 0.021;
    float3 bark = mix(float3(0.13, 0.075, 0.05), ink, smoothstep(-0.012, 0.03, d.y) * 0.5 * heat * (0.6 + 0.6 * noise(d * float2(40.0, 90.0) + time)));
    col = mix(bark, col, smoothstep(-0.002, 0.002, log));
  }
  return half4(half3(col), 1.0);
}`);

export interface CampfireProps {
  /** Height of the fire, 0.4 to 1.4. @default 1 */
  heat?: number;
}

export function Campfire({ heat = 1 }: CampfireProps) {
  const theme = useTheme();
  const [size, onLayout] = useStage();
  const time = useSeconds();
  const wind = useSharedValue(0);
  const pan = usePanGesture({
    minDistance: 0,
    onUpdate: (e) => {
      'worklet';
      wind.value = withSpring(Math.max(-1, Math.min(1, e.velocityX / 1100)), spring('slow'));
    },
    onFinalize: () => {
      'worklet';
      wind.value = withSpring(0, { mass: 1, stiffness: 14, damping: 2.4 });
    },
  });
  const ink = rgb(mix(theme['accent-9'], '#ff4a10', 0.6));
  const uniforms = useDerivedValue(() => ({ size: [size.width, size.height], time: time.value, wind: wind.value, heat, ink }));
  return (
    <Stage onLayout={onLayout} gesture={pan} label="Campfire. Wave to make wind." hint="Wave to make wind" hintColor="#ffffffaa" background="#08070f">
      {size.width > 0 ? <ShaderFill effect={effect} uniforms={uniforms} /> : null}
    </Stage>
  );
}
