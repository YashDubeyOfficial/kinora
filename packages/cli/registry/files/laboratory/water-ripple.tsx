/**
 * @title Water Ripple
 * @category Liquid
 * @description Tap the pool. Rings spread, cross each other and catch the light.
 * @tags shader, touch, liquid
 * @keep the rings adding up before the light is worked out, so crossings look right
 */
import { usePanGesture } from 'react-native-gesture-handler';
import { useDerivedValue, useSharedValue } from 'react-native-reanimated';
import { useTheme } from '../design';
import { NOISE, rgb, ShaderFill, sksl, Stage, useSeconds, useStage } from './kit';

const effect = sksl(`
uniform float2 size; uniform float time; uniform float3 drops[8]; uniform float3 deep; uniform float3 shallow;
${NOISE}
float height(float2 p) {
  float h = (fbm(p * 0.011 + time * 0.12) - 0.5) * 3.0;
  for (int i = 0; i < 8; i++) {
    float age = time - drops[i].z; if (age < 0.0 || age > 4.0) continue;
    float d = length(p - drops[i].xy); float front = age * 190.0;
    float ring = exp(-pow((d - front) / 34.0, 2.0));
    h += sin((d - front) * 0.16) * ring * exp(-age * 1.1) * 7.0;
  }
  return h;
}
half4 main(float2 xy) {
  float e = 1.5; float h = height(xy);
  float3 n = normalize(float3(h - height(xy + float2(e, 0)), h - height(xy + float2(0, e)), e * 1.4));
  float2 q = xy + n.xy * 40.0;
  float2 tile = abs(fract(q / 46.0) - 0.5); float line = smoothstep(0.455, 0.49, max(tile.x, tile.y));
  float3 col = mix(shallow, deep, clamp(q.y / size.y * 0.8 + 0.1 + noise(floor(q / 46.0 + 0.0) * 3.1) * 0.16, 0.0, 1.0));
  col = mix(col, col * 0.72 + 0.12, line * 0.55);
  float caustic = pow(1.0 - abs(noise(q * 0.03 + time * 0.3) - noise(q * 0.027 - time * 0.25)), 9.0); col += caustic * 0.13;
  float spec = pow(max(dot(n, normalize(float3(-0.5, -0.7, 0.75))), 0.0), 60.0); col += spec * 0.7;
  return half4(half3(col), 1.0);
}`);

export function WaterRipple() {
  const theme = useTheme();
  const [size, onLayout] = useStage();
  const time = useSeconds();
  const drops = useSharedValue<number[]>([150, 260, 0.4, ...Array.from({ length: 21 }, () => -10)]);
  const next = useSharedValue(1);
  const last = useSharedValue({ x: 0, y: 0 });
  const colors = { deep: rgb(theme['accent-9']), shallow: rgb(theme['accent-6']) };
  const drop = (x: number, y: number) => {
    'worklet';
    const copy = drops.value.slice();
    const at = next.value * 3;
    copy[at] = x;
    copy[at + 1] = y;
    copy[at + 2] = time.value;
    drops.value = copy;
    next.value = (next.value + 1) % 8;
    last.value = { x, y };
  };
  const pan = usePanGesture({
    minDistance: 0,
    onBegin: (e) => {
      'worklet';
      drop(e.x, e.y);
    },
    onUpdate: (e) => {
      'worklet';
      if (Math.hypot(e.x - last.value.x, e.y - last.value.y) > 70) drop(e.x, e.y);
    },
  });
  const uniforms = useDerivedValue(() => ({ size: [size.width, size.height], time: time.value, drops: drops.value, deep: colors.deep, shallow: colors.shallow }));
  return (
    <Stage onLayout={onLayout} gesture={pan} label="Pool. Tap to make ripples." background={theme['accent-9']}>
      {size.width > 0 ? <ShaderFill effect={effect} uniforms={uniforms} /> : null}
    </Stage>
  );
}
