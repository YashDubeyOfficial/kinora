/**
 * @title Fractal Glass
 * @category Light
 * @description Soft color behind ribbed glass. Move your finger and the color follows it through the ribs.
 * @tags shader, touch, glass
 * @keep each rib bending the picture on its own, with the seam between them
 */
import { usePanGesture } from 'react-native-gesture-handler';
import { useDerivedValue, useSharedValue, withSpring } from 'react-native-reanimated';
import { spring, useTheme } from '../design';
import { NOISE, rgb, ShaderFill, sksl, Stage, useSeconds, useStage } from './kit';

const effect = sksl(`
uniform float2 size; uniform float time; uniform float2 touch; uniform float ribs; uniform float bend; uniform float3 a; uniform float3 b; uniform float3 c; uniform float3 paper;
${NOISE}
float3 scene(float2 uv) {
  float ratio = size.y / size.x; float2 p = float2(uv.x, uv.y * ratio);
  float3 col = paper;
  float2 t = float2(touch.x, touch.y * ratio);
  col = mix(col, a, smoothstep(0.62, 0.0, length(p - t)));
  col = mix(col, b, smoothstep(0.7, 0.05, length(p - float2(0.2 + 0.2 * sin(time * 0.4), ratio * (0.3 + 0.12 * cos(time * 0.33))))) * 0.9);
  col = mix(col, c, smoothstep(0.75, 0.0, length(p - float2(0.85 + 0.12 * cos(time * 0.3), ratio * (0.76 + 0.1 * sin(time * 0.37))))) * 0.85);
  return col;
}
half4 main(float2 xy) {
  float2 uv = xy / size; float s = uv.x * ribs; float f = fract(s) - 0.5;
  float lens = f * abs(f) * 4.0;
  float2 q = float2(uv.x + lens * bend, uv.y + sin(f * 3.14159) * bend * 0.12);
  float3 col = scene(q);
  col += (0.5 - abs(f)) * 0.06;
  col -= smoothstep(0.42, 0.5, abs(f)) * 0.08;
  col += (hash(xy) - 0.5) * 0.045;
  return half4(half3(col), 1.0);
}`);

export interface FractalGlassProps {
  /** Number of ribs. @default 14 */
  ribs?: number;
  /** How strongly each rib bends the light. @default 0.24 */
  bend?: number;
}

export function FractalGlass({ ribs = 14, bend = 0.24 }: FractalGlassProps) {
  const theme = useTheme();
  const [size, onLayout] = useStage();
  const time = useSeconds();
  const x = useSharedValue(0.55);
  const y = useSharedValue(0.5);
  const colors = { a: rgb(theme['accent-9']), b: rgb(theme['chart-3']), c: rgb(theme['chart-4']), paper: rgb(theme.background) };
  const pan = usePanGesture({
    minDistance: 0,
    onUpdate: (e) => {
      'worklet';
      x.value = withSpring(e.x / size.width, spring('medium'));
      y.value = withSpring(e.y / size.height, spring('medium'));
    },
  });
  const uniforms = useDerivedValue(() => ({ size: [size.width, size.height], time: time.value, touch: [x.value, y.value], ribs, bend, a: colors.a, b: colors.b, c: colors.c, paper: colors.paper }));
  return (
    <Stage onLayout={onLayout} gesture={pan} label="Ribbed glass. Drag to move the color." background={theme.background}>
      {size.width > 0 ? <ShaderFill effect={effect} uniforms={uniforms} /> : null}
    </Stage>
  );
}
