/**
 * @title Scene Dissolve
 * @category Light
 * @description Four ways for one scene to become the next: burn, pixel, ripple and blinds. Tap to play them in turn.
 * @tags shader, transition
 * @keep both scenes living in one shader, so the edge can mix them per pixel
 */
import { useState } from 'react';
import { useTapGesture } from 'react-native-gesture-handler';
import { useDerivedValue, useSharedValue, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { ease, Text, useSeriesColors, useTheme, View } from '../design';
import { NOISE, rgb, ShaderFill, sksl, Stage, useSeconds, useStage } from './kit';

const effect = sksl(`
uniform float2 size; uniform float time; uniform float progress; uniform float2 touch; uniform float mode; uniform float index; uniform float3 inks[8];
${NOISE}
float3 ink(float i) { int n = int(mod(i, 8.0)); for (int k = 0; k < 8; k++) if (k == n) return inks[k]; return inks[0]; }
float3 scene(float2 uv, float i) {
  float r = size.y / size.x; float2 p = float2(uv.x, uv.y * r); float3 a = ink(i * 2.0); float3 b = ink(i * 2.0 + 3.0);
  float3 col = mix(b, a, uv.y); float k = mod(i, 3.0);
  float2 c = p - float2(0.5, r * 0.45);
  if (k < 1.0) { float d = length(c); col = mix(col, float3(1.0), smoothstep(0.005, 0.0, abs(fract(d * 5.0 - time * 0.2) - 0.5) - 0.24) * 0.22); }
  else if (k < 2.0) { float w = sin(p.x * 9.0 + time) * 0.04 + sin(p.x * 4.0 - time * 0.7) * 0.05; float s = fract((p.y + w) * 5.0); col = mix(col, a * 0.5, step(0.5, s) * 0.5); }
  else { float2 g = abs(fract(p * 5.0) - 0.5); float d = max(g.x, g.y); col = mix(col, float3(1.0), step(d, 0.22 + 0.12 * sin(time + floor(p.x * 5.0) + floor(p.y * 5.0))) * 0.24); }
  return col;
}
half4 main(float2 xy) {
  float2 uv = xy / size; float p = progress; float m = 0.0; float2 bend = float2(0.0); float glow = 0.0;
  if (mode < 1.0) { float n = fbm(uv * 6.0) * 0.75 + (1.0 - uv.y) * 0.25; float e = p * 1.15 - 0.05; m = step(n, e); glow = smoothstep(0.06, 0.0, abs(n - e)) * step(0.001, p) * step(p, 0.999); }
  else if (mode < 2.0) { float2 g = floor(xy / 26.0); m = step(hash(g) * 0.7 + (g.x + g.y) * 26.0 / (size.x + size.y) * 0.3, p); }
  else if (mode < 3.0) { float d = length(xy - touch) / length(size); float e = p * 1.2; m = step(d, e); float w = exp(-pow((d - e) * 13.0, 2.0)); bend = normalize(xy - touch + 0.001) * w * 0.07; }
  else { float s = fract(uv.y * 9.0); m = step(s, clamp(p * 1.7 - uv.x * 0.7, 0.0, 1.0)); }
  float3 col = mix(scene(uv - bend, index), scene(uv - bend, index + 1.0), m);
  col = mix(col, float3(1.0, 0.82, 0.45), glow);
  return half4(half3(col), 1.0);
}`);

const NAMES = ['Burn', 'Pixel', 'Ripple', 'Blinds'];

export interface SceneDissolveProps {
  /** Milliseconds per change. @default 1300 */
  duration?: number;
}

export function SceneDissolve({ duration = 1300 }: SceneDissolveProps) {
  const theme = useTheme();
  const series = useSeriesColors();
  const [size, onLayout] = useStage();
  const [step, setStep] = useState(0);
  const time = useSeconds();
  const progress = useSharedValue(0);
  const index = useSharedValue(0);
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const inks = series.flatMap(rgb);
  const tap = useTapGesture({
    onDeactivate: (e) => {
      'worklet';
      if (e.canceled || progress.value > 0) return;
      x.value = e.x;
      y.value = e.y;
      progress.value = withTiming(1, { duration, easing: ease.inOut }, (done) => {
        'worklet';
        if (!done) return;
        index.value += 1;
        progress.value = 0;
        scheduleOnRN(setStep, index.value);
      });
    },
  });
  const uniforms = useDerivedValue(() => ({ size: [size.width, size.height], time: time.value, progress: progress.value, touch: [x.value, y.value], mode: index.value % 4, index: index.value, inks }));
  return (
    <Stage onLayout={onLayout} gesture={tap} label="Scene changes. Tap for the next one." background={theme.background}>
      {size.width > 0 ? <ShaderFill effect={effect} uniforms={uniforms} /> : null}
      <View pointerEvents="none" position="absolute" left={0} right={0} bottom={64} items="center">
        <Text fontFamily="heading" fontWeight="700" fontSize="8" color="#ffffff">{NAMES[step % 4]}</Text>
        <Text color="rgba(255, 255, 255, 0.85)">Tap anywhere</Text>
      </View>
    </Stage>
  );
}
