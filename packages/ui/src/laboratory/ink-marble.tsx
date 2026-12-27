/**
 * @title Ink Marble
 * @category Liquid
 * @description Ink drifting through water, folded by its own noise. Drag to stir it.
 * @tags shader, touch
 * @keep noise fed into noise, which makes the folds
 */
import { usePanGesture } from 'react-native-gesture-handler';
import { useDerivedValue, useSharedValue, withDecay } from 'react-native-reanimated';
import { useTheme } from '../design';
import { NOISE, rgb, ShaderFill, sksl, Stage, useSeconds, useStage } from './kit';

const effect = sksl(`
uniform float2 size; uniform float time; uniform float2 stir; uniform float scale; uniform float3 a; uniform float3 b; uniform float3 ink; uniform float3 paper;
${NOISE}
half4 main(float2 xy) {
  float2 p = (xy - size * 0.5) / size.x * scale - stir;
  float2 q = float2(fbm(p + time * 0.06), fbm(p + float2(5.2, 1.3) - time * 0.05));
  float2 r = float2(fbm(p + 3.6 * q + float2(1.7, 9.2) + time * 0.09), fbm(p + 3.6 * q + float2(8.3, 2.8) - time * 0.07));
  float f = fbm(p + 3.4 * r);
  float3 col = mix(paper, a, smoothstep(0.28, 0.72, f));
  col = mix(col, b, smoothstep(0.35, 0.85, length(q)) * 0.8);
  col = mix(col, ink, smoothstep(0.52, 0.86, r.x) * 0.85);
  float vein = 1.0 - smoothstep(0.0, 0.035, abs(f - 0.52)); col = mix(col, paper, vein * 0.35);
  return half4(half3(col), 1.0);
}`);

export interface InkMarbleProps {
  /** Lower zooms in. @default 2.6 */
  scale?: number;
  /** @default 1 */
  speed?: number;
}

export function InkMarble({ scale = 2.6, speed = 1 }: InkMarbleProps) {
  const theme = useTheme();
  const [size, onLayout] = useStage();
  const time = useSeconds(speed);
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const colors = { a: rgb(theme['accent-9']), b: rgb(theme['chart-4']), ink: rgb(theme['accent-12']), paper: rgb(theme['accent-2']) };
  const unit = scale / Math.max(1, size.width);
  const pan = usePanGesture({
    onUpdate: (e) => {
      'worklet';
      x.value += e.changeX * unit;
      y.value += e.changeY * unit;
    },
    onDeactivate: (e) => {
      'worklet';
      x.value = withDecay({ velocity: e.velocityX * unit, deceleration: 0.996 });
      y.value = withDecay({ velocity: e.velocityY * unit, deceleration: 0.996 });
    },
  });
  const uniforms = useDerivedValue(() => ({ size: [size.width, size.height], time: time.value, stir: [x.value, y.value], scale, a: colors.a, b: colors.b, ink: colors.ink, paper: colors.paper }));
  return (
    <Stage onLayout={onLayout} gesture={pan} label="Ink in water. Drag to stir." background={theme['accent-2']}>
      {size.width > 0 ? <ShaderFill effect={effect} uniforms={uniforms} /> : null}
    </Stage>
  );
}
