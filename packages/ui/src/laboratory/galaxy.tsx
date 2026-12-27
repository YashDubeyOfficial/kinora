/**
 * @title Galaxy
 * @category Space
 * @description A spiral of gas and stars, drawn by one shader. Drag to fly around it.
 * @tags shader, 3d, touch
 * @keep the arms winding with the logarithm of the distance, as real ones do
 */
import { useDerivedValue } from 'react-native-reanimated';
import { useTheme } from '../design';
import { NOISE, rgb, ShaderFill, sksl, Stage, useOrbit, useSeconds, useStage } from './kit';

const effect = sksl(`
uniform float2 size; uniform float time; uniform float yaw; uniform float pitch; uniform float arms; uniform float3 ink;
${NOISE}
half4 main(float2 xy) {
  float2 uv = (xy - size * 0.5) / size.x;
  float cp = cos(pitch); float sp = sin(pitch);
  float3 eye = float3(0.0, sp * 2.3, -cp * 2.3);
  float3 f = normalize(-eye); float3 r = float3(1.0, 0.0, 0.0); float3 u = cross(f, r);
  float3 ray = normalize(f * 1.5 + r * uv.x * 1.6 - u * uv.y * 1.6);
  float3 col = float3(0.015, 0.018, 0.045);
  float2 g = ray.xy * 90.0 + ray.z * 40.0; float2 cell = floor(g); float s = hash(cell);
  col += step(0.965, s) * smoothstep(0.35, 0.0, length(fract(g) - 0.5)) * (0.4 + 0.6 * hash(cell + 3.0));
  for (int i = 0; i < 5; i++) {
    float h = (float(i) - 2.0) * 0.035;
    float t = (h - eye.y) / ray.y;
    if (t < 0.0) continue;
    float2 p = (eye + ray * t).xz; float d = length(p);
    if (d > 1.5) continue;
    float a = atan(p.y, p.x) + yaw - time * 0.05;
    float wind = a + log(d + 0.05) * 2.6;
    float2 q = float2(cos(a), sin(a)) * d;
    float dust = fbm(q * 5.0 + 3.0);
    float arm = pow(0.5 + 0.5 * cos(wind * arms), 2.2);
    float fade = exp(-d * 2.4) * smoothstep(1.5, 0.7, d);
    float gas = (arm * 1.25 + 0.12) * fade * (0.35 + dust * 1.3) * exp(-abs(h) * 14.0);
    float3 tone = mix(float3(1.0, 0.86, 0.66), mix(ink, float3(0.42, 0.55, 1.0), 0.45), smoothstep(0.05, 0.75, d));
    col += tone * gas * 0.62;
    float2 k = q * 46.0; float2 kc = floor(k); float star = hash(kc + float(i) * 7.0);
    col += tone * step(0.86, star) * smoothstep(0.32, 0.0, length(fract(k) - 0.5)) * (arm + 0.2) * fade * 2.2;
  }
  float core = length(uv * float2(1.0, 1.0 + 0.9 * cp));
  col += float3(1.0, 0.87, 0.68) * exp(-core * 15.0) * 0.95;
  return half4(half3(1.0 - exp(-col * 1.5)), 1.0);
}`);

export interface GalaxyProps {
  /** Spiral arms. @default 2 */
  arms?: number;
  /** @default 1 */
  speed?: number;
}

export function Galaxy({ arms = 2, speed = 1 }: GalaxyProps) {
  const theme = useTheme();
  const [size, onLayout] = useStage();
  const time = useSeconds(speed);
  const { yaw, pitch, pan } = useOrbit(0, 0.62, 1.5);
  const ink = rgb(theme['accent-9']);
  const uniforms = useDerivedValue(() => ({ size: [size.width, size.height], time: time.value, yaw: yaw.value, pitch: Math.max(0.14, Math.abs(pitch.value)), arms, ink }));
  return (
    <Stage onLayout={onLayout} gesture={pan} label="Spiral galaxy. Drag to fly around it." hint="Drag to fly around it" hintColor="rgba(255, 255, 255, 0.7)" background="#04050c">
      {size.width > 0 ? <ShaderFill effect={effect} uniforms={uniforms} /> : null}
    </Stage>
  );
}
