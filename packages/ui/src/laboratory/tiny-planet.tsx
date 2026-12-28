/**
 * @title Tiny Planet
 * @category Space
 * @description Seas, deserts, ice and weather, all made up on the spot. Drag to turn it, tap for another world.
 * @tags shader, 3d, gesture
 * @keep the clouds moving a little faster than the ground
 */
import { useSimultaneousGestures, useTapGesture } from 'react-native-gesture-handler';
import { useDerivedValue, useSharedValue, withSpring } from 'react-native-reanimated';
import { mix, spring, useSeriesColors } from '../design';
import { rgb, ShaderFill, sksl, Stage, useOrbit, useSeconds, useStage } from './kit';

const effect = sksl(`
uniform float2 size; uniform float time; uniform float yaw; uniform float pitch; uniform float seed; uniform float grow; uniform float sea; uniform float3 inks[4];
float hash3(float3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float noise3(float3 x) {
  float3 i = floor(x); float3 f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(hash3(i), hash3(i + float3(1, 0, 0)), f.x), mix(hash3(i + float3(0, 1, 0)), hash3(i + float3(1, 1, 0)), f.x), f.y),
    mix(mix(hash3(i + float3(0, 0, 1)), hash3(i + float3(1, 0, 1)), f.x), mix(hash3(i + float3(0, 1, 1)), hash3(i + float3(1, 1, 1)), f.x), f.y), f.z);
}
float fbm3(float3 p) { float v = 0.0; float a = 0.5; for (int i = 0; i < 5; i++) { v += a * noise3(p); p = p * 2.07 + 5.3; a *= 0.5; } return v; }
float3 spin(float3 v, float y, float x) {
  v = float3(v.x, v.y * cos(x) - v.z * sin(x), v.y * sin(x) + v.z * cos(x));
  return float3(v.x * cos(y) - v.z * sin(y), v.y, v.x * sin(y) + v.z * cos(y));
}
half4 main(float2 xy) {
  float2 p = (xy - size * 0.5) / size.x;
  float R = 0.34 * grow; float d = length(p) / R;
  float3 light = normalize(float3(-0.6, -0.45, 0.65));
  float2 cell = xy / 26.0; float s = hash3(float3(floor(cell), 2.0));
  float3 col = float3(0.018, 0.022, 0.05) + step(0.9, s) * (1.0 - smoothstep(0.03, 0.1, length(fract(cell) - 0.5))) * (0.3 + s * 0.4);
  col += inks[3] * exp(-max(0.0, d - 1.0) * 9.0) * step(1.0, d) * 0.55 * clamp(0.5 + dot(normalize(p + 0.0001), light.xy) * 0.9, 0.05, 1.0);
  if (d < 1.0) {
    float3 n = float3(p / R, sqrt(1.0 - d * d));
    float3 q = spin(n, yaw, pitch);
    float h = fbm3(q * 2.1 + seed * 7.3);
    float level = 0.34 + sea * 0.3;
    float land = smoothstep(level, level + 0.012, h);
    float3 water = mix(inks[0] * 0.35, inks[0], smoothstep(level - 0.16, level, h));
    float3 earth = mix(inks[1], inks[2], smoothstep(level + 0.02, level + 0.2, h + (noise3(q * 9.0) - 0.5) * 0.1));
    float3 ground = mix(water, earth, land);
    float ice = smoothstep(0.76, 0.83, abs(q.y) + (h - 0.5) * 0.5);
    ground = mix(ground, float3(0.95, 0.97, 1.0), ice);
    float lit = clamp(dot(n, light) * 1.25 + 0.08, 0.0, 1.0);
    float gleam = pow(max(0.0, dot(reflect(-light, n), float3(0.0, 0.0, 1.0))), 26.0) * (1.0 - land) * (1.0 - ice);
    float3 c = spin(n, yaw + time * 0.035, pitch);
    float cloud = smoothstep(0.5, 0.72, fbm3(c * float3(2.6, 4.2, 2.6) + seed * 3.1 + time * 0.02));
    float3 face = mix(ground, float3(1.0), cloud * 0.85) * (0.03 + lit) + gleam * 0.55 * (1.0 - cloud);
    // City lights on the dark side.
    face += float3(1.0, 0.75, 0.4) * step(0.72, noise3(q * 38.0)) * land * (1.0 - ice) * (1.0 - cloud) * (1.0 - smoothstep(0.0, 0.16, lit)) * 0.6;
    face += inks[3] * pow(1.0 - n.z, 3.0) * (0.15 + lit) * 0.8;
    col = mix(face, col, smoothstep(1.0 - 2.5 / (R * size.x), 1.0, d));
  }
  return half4(half3(col), 1.0);
}`);

export interface TinyPlanetProps {
  /** How much of it is water, 0 to 1. @default 0.5 */
  sea?: number;
}

export function TinyPlanet({ sea = 0.5 }: TinyPlanetProps) {
  const series = useSeriesColors();
  const [size, onLayout] = useStage();
  const time = useSeconds();
  const { yaw, pitch, pan } = useOrbit(0.4, 0.25);
  const seed = useSharedValue(1);
  const grow = useSharedValue(1);
  const tap = useTapGesture({
    onDeactivate: (e) => {
      'worklet';
      if (e.canceled) return;
      grow.value = withSpring(0, spring('quick'), () => {
        'worklet';
        seed.value += 1.37;
        grow.value = withSpring(1, spring('superBouncy'));
      });
    },
  });
  const both = useSimultaneousGestures(pan, tap);
  const inks = [mix(series[5], series[1], 0.45), mix(series[2], '#e8d8a8', 0.55), mix(series[0], '#5a2a18', 0.45), mix(series[5], '#ffffff', 0.45)].flatMap(rgb);
  const uniforms = useDerivedValue(() => ({ size: [size.width, size.height], time: time.value, yaw: yaw.value + time.value * 0.06, pitch: pitch.value, seed: seed.value, grow: Math.max(0.001, grow.value), sea, inks }));
  return (
    <Stage onLayout={onLayout} gesture={both} label="Small planet. Drag to turn it, tap for another." hint="Tap for another world" hintColor="#ffffff99" background="#05060d">
      {size.width > 0 ? <ShaderFill effect={effect} uniforms={uniforms} /> : null}
    </Stage>
  );
}
