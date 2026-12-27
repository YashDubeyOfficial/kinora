/**
 * @title Liquid Lens
 * @category Liquid
 * @description A drop of glass over a page. It magnifies, splits color at the rim and stretches with the speed of your finger.
 * @tags shader, touch, glass
 * @keep the three samples at slightly different depths, which make the colored rim
 */
import { usePanGesture } from 'react-native-gesture-handler';
import { useDerivedValue, useSharedValue, withSpring } from 'react-native-reanimated';
import { spring, useSeriesColors, useTheme } from '../design';
import { rgb, ShaderFill, sksl, Stage, useStage } from './kit';

const effect = sksl(`
uniform float2 size; uniform float2 center; uniform float radius; uniform float2 speed; uniform float power; uniform float3 inks[8]; uniform float3 paper; uniform float3 soft;
float3 ink(float i) { int n = int(mod(i, 8.0)); for (int k = 0; k < 8; k++) if (k == n) return inks[k]; return inks[0]; }
float pill(float2 p, float2 half_, float r) { float2 q = abs(p) - half_ + r; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r; }
float3 scene(float2 p) {
  float2 cell = float2(size.x / 3.0, 74.0); float2 id = floor(p / cell); float2 f = p - (id + 0.5) * cell;
  float n = id.x + id.y * 3.0; float3 c = ink(n * 5.0 + id.y);
  float kind = mod(n, 4.0);
  float d = kind == 1.0 ? length(f) - 28.0 : pill(f, cell * 0.5 - 8.0, mod(id.x, 3.0) == 0.0 ? 29.0 : 10.0);
  float3 col = kind == 1.0 ? c : mix(c, soft, clamp(f.x / cell.x + 0.4, 0.0, 1.0));
  if (kind == 3.0) col = mix(col, paper, step(0.5, fract((f.x + f.y) / 14.0)) * 0.55);
  return mix(col, paper, smoothstep(-0.7, 0.7, d));
}
half4 main(float2 xy) {
  float2 d = xy - center;
  float len = length(speed); float2 dir = len > 0.001 ? speed / len : float2(1.0, 0.0);
  float s = min(len, 0.5); float along = dot(d, dir); float across = dot(d, float2(-dir.y, dir.x));
  float2 q = float2(along / (1.0 + s * 0.5), across / (1.0 - s * 0.32));
  float r = length(q) / radius;
  if (r > 1.0) return half4(half3(scene(xy) * (1.0 - exp(-(r - 1.0) * 8.0) * 0.24)), 1.0);
  float bend = 1.0 - power * (1.0 - r * r) + pow(r, 7.0) * 0.55;
  float3 col = float3(scene(center + d * bend * (1.0 - 0.03 * r)).r, scene(center + d * bend).g, scene(center + d * bend * (1.0 + 0.045 * r)).b);
  float2 n = normalize(d + 0.001);
  float glint = smoothstep(0.84, 0.99, r) * (smoothstep(0.3, 1.0, dot(n, float2(-0.707, -0.707))) * 0.8 + smoothstep(0.55, 1.0, dot(n, float2(0.707, 0.707))) * 0.45);
  return half4(half3(col * (1.0 - smoothstep(0.7, 1.0, r) * 0.1) + glint), 1.0);
}`);

export interface LiquidLensProps {
  /** @default 78 */
  radius?: number;
  /** How much it magnifies, 0 to 0.8. @default 0.45 */
  power?: number;
}

export function LiquidLens({ radius = 78, power = 0.45 }: LiquidLensProps) {
  const theme = useTheme();
  const inks = useSeriesColors().flatMap(rgb);
  const [size, onLayout] = useStage();
  const x = useSharedValue(190);
  const y = useSharedValue(320);
  const vx = useSharedValue(0);
  const vy = useSharedValue(0);
  const colors = { paper: rgb(theme.background), soft: rgb(theme['color-4']) };
  const pan = usePanGesture({
    minDistance: 0,
    onUpdate: (e) => {
      'worklet';
      x.value = withSpring(e.x, spring('quick'));
      y.value = withSpring(e.y, spring('quick'));
      vx.value = withSpring(e.velocityX / 2600, spring('quick'));
      vy.value = withSpring(e.velocityY / 2600, spring('quick'));
    },
    onFinalize: () => {
      'worklet';
      vx.value = withSpring(0, spring('superBouncy'));
      vy.value = withSpring(0, spring('superBouncy'));
    },
  });
  const uniforms = useDerivedValue(() => ({ size: [size.width, size.height], center: [x.value, y.value], radius, speed: [vx.value, vy.value], power, inks, paper: colors.paper, soft: colors.soft }));
  return (
    <Stage onLayout={onLayout} gesture={pan} label="Liquid lens. Drag the glass." background={theme.background}>
      {size.width > 0 ? <ShaderFill effect={effect} uniforms={uniforms} /> : null}
    </Stage>
  );
}
