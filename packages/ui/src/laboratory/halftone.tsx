/**
 * @title Halftone
 * @category Light
 * @description A print screen made of living dots. Press to push a bulge through it.
 * @tags shader, touch, print
 * @keep the two screens at different angles, as on a real press
 */
import { usePanGesture } from 'react-native-gesture-handler';
import { useDerivedValue, useSharedValue, withSpring } from 'react-native-reanimated';
import { spring, useTheme } from '../design';
import { NOISE, rgb, ShaderFill, sksl, Stage, useSeconds, useStage } from './kit';

const effect = sksl(`
uniform float2 size; uniform float time; uniform float2 touch; uniform float held; uniform float cell; uniform float3 a; uniform float3 b; uniform float3 paper;
${NOISE}
float tone(float2 p, float k) {
  float2 q = p / size.x;
  float wave = 0.5 + 0.5 * sin(q.x * 4.0 + q.y * 3.0 + time * 0.8 + k * 2.4 + fbm(q * 3.0 + time * 0.15 + k) * 5.0);
  float bump = held * exp(-pow(length(p - touch) / 90.0, 2.0));
  return clamp(wave * 0.72 + bump * 0.75, 0.0, 1.0);
}
float screen(float2 xy, float angle, float k) {
  float c = cos(angle); float s = sin(angle); float2 r = float2(c * xy.x - s * xy.y, s * xy.x + c * xy.y);
  float2 id = floor(r / cell) + 0.5; float2 mid = id * cell; float2 back = float2(c * mid.x + s * mid.y, -s * mid.x + c * mid.y);
  float rad = sqrt(tone(back, k)) * cell * 0.62;
  return 1.0 - smoothstep(rad - 0.8, rad + 0.8, length(r - mid));
}
half4 main(float2 xy) {
  float3 col = paper;
  col = mix(col, b, screen(xy, 0.26, 1.0) * 0.9);
  col = mix(col, col * a * 1.12, screen(xy, 1.1, 0.0));
  return half4(half3(col), 1.0);
}`);

export interface HalftoneProps {
  /** Distance between dots. @default 12 */
  cell?: number;
}

export function Halftone({ cell = 12 }: HalftoneProps) {
  const theme = useTheme();
  const [size, onLayout] = useStage();
  const time = useSeconds();
  const x = useSharedValue(180);
  const y = useSharedValue(330);
  const held = useSharedValue(0);
  const colors = { a: rgb(theme['accent-9']), b: rgb(theme['chart-3']), paper: rgb('#fbf5ea') };
  const pan = usePanGesture({
    minDistance: 0,
    onBegin: (e) => {
      'worklet';
      x.value = e.x;
      y.value = e.y;
      held.value = withSpring(1, spring('bouncy'));
    },
    onUpdate: (e) => {
      'worklet';
      x.value = withSpring(e.x, spring('quick'));
      y.value = withSpring(e.y, spring('quick'));
    },
    onFinalize: () => {
      'worklet';
      held.value = withSpring(0, spring('slow'));
    },
  });
  const uniforms = useDerivedValue(() => ({ size: [size.width, size.height], time: time.value, touch: [x.value, y.value], held: held.value, cell, a: colors.a, b: colors.b, paper: colors.paper }));
  return (
    <Stage onLayout={onLayout} gesture={pan} label="Halftone dots. Press to push them." background="#fbf5ea">
      {size.width > 0 ? <ShaderFill effect={effect} uniforms={uniforms} /> : null}
    </Stage>
  );
}
