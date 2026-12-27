/**
 * @title Metaballs
 * @category Liquid
 * @description Drops that melt together when they get close. One of them is yours to drag.
 * @tags shader, touch, liquid
 * @keep the summed fields, since blurring circles gives a much softer edge
 */
import { usePanGesture } from 'react-native-gesture-handler';
import { useDerivedValue, useSharedValue, withSpring } from 'react-native-reanimated';
import { spring, useTheme } from '../design';
import { rgb, ShaderFill, sksl, Stage, useSeconds, useStage } from './kit';

const effect = sksl(`
uniform float2 size; uniform float time; uniform float2 touch; uniform float radius; uniform float3 a; uniform float3 b; uniform float3 paper;
half4 main(float2 xy) {
  float field = 0.0; float3 tint = float3(0.0); float2 slope = float2(0.0);
  for (int i = 0; i < 7; i++) {
    float k = float(i);
    float2 c = size * 0.5 + float2(sin(time * (0.5 + k * 0.07) + k * 2.1) * size.x * 0.34, cos(time * (0.42 + k * 0.05) + k * 1.3) * size.y * 0.27);
    float r = radius * (0.55 + 0.35 * fract(k * 0.618));
    if (i == 0) { c = touch; r = radius * 1.05; }
    float2 d = xy - c; float f = r * r / max(dot(d, d), 1.0);
    field += f; tint += f * mix(a, b, fract(k * 0.41)); slope += -d * f / max(dot(d, d), 1.0);
  }
  tint /= max(field, 0.001);
  float edge = smoothstep(0.96, 1.04, field);
  float2 n = normalize(slope + 0.0001);
  float rim = exp(-max(field - 1.0, 0.0) * 1.1);
  float light = clamp(dot(n, normalize(float2(-0.6, -0.8))), -1.0, 1.0);
  float3 body = tint + rim * light * 0.2 + smoothstep(0.4, 1.0, light) * rim * 0.34;
  float shadow = smoothstep(0.35, 1.0, field) * 0.1;
  return half4(half3(mix(paper * (1.0 - shadow), body, edge)), 1.0);
}`);

export interface MetaballsProps {
  /** Size of the drops. @default 62 */
  radius?: number;
  /** @default 1 */
  speed?: number;
}

export function Metaballs({ radius = 62, speed = 1 }: MetaballsProps) {
  const theme = useTheme();
  const [size, onLayout] = useStage();
  const time = useSeconds(speed);
  const x = useSharedValue(-1);
  const y = useSharedValue(-1);
  const colors = { a: rgb(theme['accent-9']), b: rgb(theme['chart-3']), paper: rgb(theme.background) };
  const pan = usePanGesture({
    minDistance: 0,
    onUpdate: (e) => {
      'worklet';
      x.value = withSpring(e.x, spring('snappy'));
      y.value = withSpring(e.y, spring('snappy'));
    },
  });
  const uniforms = useDerivedValue(() => ({
    size: [size.width, size.height],
    time: time.value,
    touch: [x.value < 0 ? size.width / 2 : x.value, y.value < 0 ? size.height / 2 : y.value],
    radius,
    a: colors.a,
    b: colors.b,
    paper: colors.paper,
  }));
  return (
    <Stage onLayout={onLayout} gesture={pan} label="Metaballs. Drag a drop through the others." background={theme.background} hint="Drag a drop through the others">
      {size.width > 0 ? <ShaderFill effect={effect} uniforms={uniforms} /> : null}
    </Stage>
  );
}
