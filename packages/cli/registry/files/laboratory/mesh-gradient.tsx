/**
 * @title Mesh Gradient
 * @category Light
 * @description Six colors that wander and melt together. Hold a finger down and they gather round it.
 * @tags shader, gradient, touch
 * @keep blending by inverse distance, so no color ever shows an edge
 */
import { usePanGesture } from 'react-native-gesture-handler';
import { useDerivedValue, useSharedValue, withSpring } from 'react-native-reanimated';
import { mix, spring, useSeriesColors, useTheme } from '../design';
import { NOISE, rgb, ShaderFill, sksl, Stage, useSeconds, useStage } from './kit';

const effect = sksl(`
uniform float2 size; uniform float time; uniform float2 touch; uniform float held; uniform float grain; uniform float3 inks[6];
${NOISE}
half4 main(float2 xy) {
  float2 uv = xy / size.x; float r = size.y / size.x; float2 t = touch / size.x;
  uv += (float2(noise(uv * 1.7 + time * 0.12), noise(uv * 1.7 + 9.0 - time * 0.1)) - 0.5) * 0.38;
  float3 sum = float3(0.0); float total = 0.0;
  for (int i = 0; i < 6; i++) {
    float k = float(i);
    float2 p = float2(0.5 + 0.52 * sin(time * (0.17 + k * 0.031) + k * 2.1), r * (0.5 + 0.5 * cos(time * (0.13 + k * 0.027) + k * 1.3)));
    p = mix(p, t + (p - t) * 0.22, held);
    float w = 1.0 / pow(dot(uv - p, uv - p) + 0.02, 1.7);
    sum += inks[i] * inks[i] * w; total += w;
  }
  float3 col = sqrt(sum / total) + (hash(xy + fract(time) * 61.0) - 0.5) * grain;
  return half4(half3(col), 1.0);
}`);

export interface MeshGradientProps {
  /** @default 1 */
  speed?: number;
  /** Film grain, 0 to 0.3. @default 0.07 */
  grain?: number;
}

export function MeshGradient({ speed = 1, grain = 0.07 }: MeshGradientProps) {
  const theme = useTheme();
  const series = useSeriesColors();
  const [size, onLayout] = useStage();
  const time = useSeconds(speed * 2);
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const held = useSharedValue(0);
  const inks = [series[0], mix(series[0], '#ffffff', 0.7), series[2], series[3], mix(series[0], series[5], 0.55), mix(series[2], '#ffffff', 0.55)].flatMap(rgb);
  const pan = usePanGesture({
    minDistance: 0,
    onBegin: (e) => {
      'worklet';
      x.value = e.x;
      y.value = e.y;
      held.value = withSpring(1, spring('lazy'));
    },
    onUpdate: (e) => {
      'worklet';
      x.value = e.x;
      y.value = e.y;
    },
    onFinalize: () => {
      'worklet';
      held.value = withSpring(0, spring('lazy'));
    },
  });
  const uniforms = useDerivedValue(() => ({ size: [size.width, size.height], time: time.value, touch: [x.value, y.value], held: held.value, grain, inks }));
  return (
    <Stage onLayout={onLayout} gesture={pan} label="Moving gradient. Hold to gather the colors." background={theme['accent-5']}>
      {size.width > 0 ? <ShaderFill effect={effect} uniforms={uniforms} /> : null}
    </Stage>
  );
}
