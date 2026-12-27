/**
 * @title Aurora
 * @category Light
 * @description Curtains of light over a dark horizon. Your finger pulls the glow along.
 * @tags shader, touch
 * @keep the noise sampled twice, which is what folds the curtains
 */
import { usePanGesture } from 'react-native-gesture-handler';
import { useDerivedValue, useSharedValue, withSpring } from 'react-native-reanimated';
import { spring, useTheme } from '../design';
import { NOISE, rgb, ShaderFill, sksl, Stage, useSeconds, useStage } from './kit';

const effect = sksl(`
uniform float2 size; uniform float time; uniform float2 touch; uniform float held; uniform float3 a; uniform float3 b;
${NOISE}
half4 main(float2 xy) {
  float2 uv = xy / size; float2 p = float2(uv.x * size.x / size.y, uv.y);
  float pull = held * exp(-3.5 * abs(uv.x - touch.x));
  float3 col = mix(float3(0.012, 0.02, 0.05), float3(0.04, 0.06, 0.13), uv.y);
  float star = step(0.9975, hash(floor(xy / 2.0))); col += star * (0.35 + 0.65 * noise(xy + time * 2.0)) * (1.0 - uv.y);
  for (int i = 0; i < 3; i++) {
    float k = float(i);
    float warp = fbm(float2(p.x * 2.2 + k * 3.7, time * 0.12 + k)) - 0.5;
    float line = 0.34 + k * 0.1 + warp * 0.42 - pull * 0.12;
    float rays = 0.55 + 0.45 * noise(float2(p.x * 26.0 + warp * 18.0, time * 0.5 + k * 9.0));
    float d = uv.y - line;
    float glow = d > 0.0 ? exp(-d * 26.0) : exp(d * (6.5 - pull * 2.0));
    col += mix(a, b, clamp(-d * 3.4 + k * 0.22, 0.0, 1.0)) * glow * rays * (0.5 + pull * 0.7);
  }
  float hill = 0.86 + 0.05 * noise(float2(p.x * 4.0, 2.0)) + 0.012 * noise(float2(p.x * 40.0, 7.0));
  col = mix(col, float3(0.008, 0.012, 0.025), smoothstep(hill, hill + 0.004, uv.y));
  return half4(half3(col), 1.0);
}`);

export interface AuroraProps {
  /** How fast the curtains drift. @default 1 */
  speed?: number;
}

export function Aurora({ speed = 1 }: AuroraProps) {
  const theme = useTheme();
  const [size, onLayout] = useStage();
  const time = useSeconds(speed);
  const x = useSharedValue(0.5);
  const held = useSharedValue(0);
  const [a, b] = [rgb(theme['chart-2']), rgb(theme['accent-9'])];
  const pan = usePanGesture({
    minDistance: 0,
    onBegin: (e) => {
      'worklet';
      x.value = e.x / size.width;
      held.value = withSpring(1, spring('slow'));
    },
    onUpdate: (e) => {
      'worklet';
      x.value = withSpring(e.x / size.width, spring('quick'));
    },
    onFinalize: () => {
      'worklet';
      held.value = withSpring(0, spring('lazy'));
    },
  });
  const uniforms = useDerivedValue(() => ({ size: [size.width, size.height], time: time.value, touch: [x.value, 0.5], held: held.value, a, b }));
  return (
    <Stage onLayout={onLayout} gesture={pan} label="Aurora. Drag to pull the light." background="#050914" hint="Drag across the sky" hintColor="rgba(255, 255, 255, 0.55)">
      {size.width > 0 ? <ShaderFill effect={effect} uniforms={uniforms} /> : null}
    </Stage>
  );
}
