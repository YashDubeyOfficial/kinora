/**
 * @title Black Hole
 * @category Space
 * @description Light from the glowing disc bends over the top of a dark sphere. Drag to fly round it.
 * @tags shader, 3d, gesture
 * @keep stepping each ray and bending it a little every step
 */
import { useDerivedValue } from 'react-native-reanimated';
import { mix, useSeriesColors } from '../design';
import { NOISE, rgb, ShaderFill, sksl, Stage, useOrbit, useSeconds, useStage } from './kit';

const effect = sksl(`
uniform float2 size; uniform float time; uniform float yaw; uniform float pitch; uniform float3 hot; uniform float3 warm; uniform float3 cool;
${NOISE}
float3 turn(float3 v) {
  v = float3(v.x, v.y * cos(pitch) - v.z * sin(pitch), v.y * sin(pitch) + v.z * cos(pitch));
  return float3(v.x * cos(yaw) - v.z * sin(yaw), v.y, v.x * sin(yaw) + v.z * cos(yaw));
}
half4 main(float2 xy) {
  float2 uv = (xy - size * 0.5) / size.x;
  float3 pos = turn(float3(0.0, 0.0, -13.0));
  float3 dir = normalize(turn(normalize(float3(uv.x, uv.y, 0.85))));
  float3 side = cross(pos, dir);
  float h2 = dot(side, side);
  float3 col = float3(0.0); float open = 1.0; float dark = 0.0;
  for (int i = 0; i < 96; i++) {
    float r = length(pos);
    if (r < 1.0) { dark = 1.0; break; }
    if (r > 22.0) break;
    float s = clamp(r * 0.11, 0.05, 1.2);
    float3 next = pos + dir * s;
    dir += -1.5 * h2 * pos / pow(r, 5.0) * s;
    if (pos.y * next.y < 0.0) {
      float3 hit = mix(pos, next, pos.y / (pos.y - next.y));
      float d = length(hit);
      if (d > 2.4 && d < 7.5) {
        float a = atan(hit.z, hit.x) + time * 2.2 / sqrt(d) ;
        float grain = 0.45 + 0.75 * noise(float2(d * 5.0, sin(a) * 2.0 + 3.0)) * (0.6 + 0.4 * noise(float2(d * 13.0, cos(a) * 3.0 + 7.0)));
        float fade = smoothstep(2.4, 2.9, d) * (1.0 - smoothstep(4.2, 7.5, d));
        // The side turning toward you is brighter.
        float3 way = normalize(float3(-hit.z, 0.0, hit.x));
        float beam = pow(1.0 + 0.45 * dot(way, normalize(dir)), 2.6);
        float3 ink = mix(hot, mix(warm, cool, smoothstep(4.0, 7.0, d)), smoothstep(2.6, 4.4, d));
        float lit = fade * grain * beam;
        col += ink * lit * open * 1.25;
        open *= 1.0 - clamp(lit, 0.0, 0.8);
      }
    }
    pos = next;
  }
  if (dark < 0.5) {
    float3 v = normalize(dir);
    float2 sky = float2(atan(v.z, v.x) * 26.0, asin(clamp(v.y, -1.0, 1.0)) * 26.0);
    float n = hash(floor(sky));
    float star = step(0.965, n) * (1.0 - smoothstep(0.03, 0.2, length(fract(sky) - 0.5)));
    col += star * open * (0.4 + 0.6 * hash(floor(sky) + 5.0));
  }
  return half4(half3(col), 1.0);
}`);

export interface BlackHoleProps {
  /** @default 1 */
  speed?: number;
}

export function BlackHole({ speed = 1 }: BlackHoleProps) {
  const series = useSeriesColors();
  const [size, onLayout] = useStage();
  const time = useSeconds(speed);
  const { yaw, pitch, pan } = useOrbit(0.4, 0.16, 1.45);
  const [hot, warm, cool] = [rgb(mix(series[0], '#fff6e0', 0.85)), rgb(series[0]), rgb(mix(series[0], '#200810', 0.7))];
  const uniforms = useDerivedValue(() => ({ size: [size.width, size.height], time: time.value, yaw: yaw.value, pitch: pitch.value, hot, warm, cool }));
  return (
    <Stage onLayout={onLayout} gesture={pan} label="Black hole. Drag to look round it." hint="Drag to fly round it" hintColor="#ffffffaa" background="#000000">
      {size.width > 0 ? <ShaderFill effect={effect} uniforms={uniforms} /> : null}
    </Stage>
  );
}
