/**
 * @title Soft Solids
 * @category Space
 * @description Real 3D from one shader. A ring, a box and a ball take turns, and you can spin them.
 * @tags shader, 3d, gesture
 * @keep the ray march with its small step count, which keeps it fast on a phone
 */
import { usePanGesture, useSimultaneousGestures, useTapGesture } from 'react-native-gesture-handler';
import { useDerivedValue, useSharedValue, withDecay, withSpring } from 'react-native-reanimated';
import { spring, useTheme } from '../design';
import { rgb, ShaderFill, sksl, Stage, useSeconds, useStage } from './kit';

const effect = sksl(`
uniform float2 size; uniform float time; uniform float2 spin; uniform float shape; uniform float3 a; uniform float3 b; uniform float3 paper;
float2x2 rot(float t) { float c = cos(t); float s = sin(t); return float2x2(c, s, -s, c); }
float ring(float3 p) { float2 q = float2(length(p.xz) - 0.78, p.y); return length(q) - 0.33; }
float box(float3 p) { float3 q = abs(p) - 0.52; return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0) - 0.2; }
float knot(float3 p) { return length(p) - 0.86 + 0.12 * sin(5.0 * p.x + time) * sin(5.0 * p.y) * sin(5.0 * p.z - time); }
float map(float3 p) {
  p.xz = rot(spin.x) * p.xz; p.yz = rot(spin.y) * p.yz;
  float s = mod(shape, 3.0); float f = fract(s);
  if (s < 1.0) return mix(ring(p), box(p), f);
  if (s < 2.0) return mix(box(p), knot(p), f);
  return mix(knot(p), ring(p), f);
}
half4 main(float2 xy) {
  float2 uv = (xy - size * 0.5) / size.x * 2.0;
  float3 ro = float3(0, 0, -4.2); float3 rd = normalize(float3(uv, 2.6));
  float t = 2.4; float near = 9.0; bool hit = false;
  for (int i = 0; i < 52; i++) { float d = map(ro + rd * t); near = min(near, d); if (d < 0.002) { hit = true; break; } t += d * 0.85; if (t > 7.0) break; }
  float floorShade = exp(-pow(length((uv - float2(0.0, 1.32)) * float2(1.0, 4.2)), 2.0) * 1.8) * 0.2;
  float3 col = paper * (1.0 - floorShade);
  if (hit) {
    float3 p = ro + rd * t; float2 e = float2(0.003, 0.0);
    float3 n = normalize(float3(map(p + e.xyy) - map(p - e.xyy), map(p + e.yxy) - map(p - e.yxy), map(p + e.yyx) - map(p - e.yyx)));
    float3 l = normalize(float3(-0.5, -0.8, -0.65)); float dif = 0.5 + 0.5 * dot(n, l);
    float spec = pow(max(dot(reflect(-l, n), -rd), 0.0), 42.0); float rim = pow(1.0 - max(dot(n, -rd), 0.0), 3.0);
    col = mix(a * 0.32, a, dif); col = mix(col, b, smoothstep(0.1, 0.9, 0.5 + 0.5 * n.y) * 0.5); col += spec * 0.55 + rim * b * 0.45;
  } else col = mix(col, a, exp(-near * 9.0) * 0.12);
  return half4(half3(col), 1.0);
}`);

export function SoftSolids() {
  const theme = useTheme();
  const [size, onLayout] = useStage();
  const time = useSeconds();
  const yaw = useSharedValue(0.6);
  const pitch = useSharedValue(0.7);
  const shape = useSharedValue(0);
  const colors = { a: rgb(theme['accent-9']), b: rgb(theme['chart-3']), paper: rgb(theme.background) };
  const pan = usePanGesture({
    onUpdate: (e) => {
      'worklet';
      yaw.value += e.changeX * 0.011;
      pitch.value += e.changeY * 0.011;
    },
    onDeactivate: (e) => {
      'worklet';
      yaw.value = withDecay({ velocity: e.velocityX * 0.011, deceleration: 0.997 });
      pitch.value = withDecay({ velocity: e.velocityY * 0.011, deceleration: 0.997 });
    },
  });
  const tap = useTapGesture({
    onDeactivate: (e) => {
      'worklet';
      if (!e.canceled) shape.value = withSpring(Math.round(shape.value) + 1, spring({ duration: 1100, bounce: 0.1 }));
    },
  });
  const gesture = useSimultaneousGestures(pan, tap);
  const uniforms = useDerivedValue(() => ({ size: [size.width, size.height], time: time.value, spin: [yaw.value + time.value * 0.25, pitch.value + time.value * 0.14], shape: Math.max(0, shape.value), a: colors.a, b: colors.b, paper: colors.paper }));
  return (
    <Stage onLayout={onLayout} gesture={gesture} label="A 3D solid. Drag to spin, tap to change it." background={theme.background} hint="Drag to spin, tap to change shape">
      {size.width > 0 ? <ShaderFill effect={effect} uniforms={uniforms} /> : null}
    </Stage>
  );
}
