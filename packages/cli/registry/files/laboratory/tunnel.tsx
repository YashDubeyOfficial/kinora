/**
 * @title Tunnel
 * @category Space
 * @description Flying down a tube of glowing tiles that bends as it goes. Drag to steer.
 * @tags shader, 3d, touch
 * @keep the depth coming from one over the distance to the middle
 */
import { usePanGesture } from 'react-native-gesture-handler';
import { useDerivedValue, useSharedValue, withSpring } from 'react-native-reanimated';
import { spring, useSeriesColors } from '../design';
import { NOISE, rgb, ShaderFill, sksl, Stage, useSeconds, useStage } from './kit';

const effect = sksl(`
uniform float2 size; uniform float time; uniform float2 steer; uniform float sides; uniform float3 a; uniform float3 b;
${NOISE}
half4 main(float2 xy) {
  float2 uv = (xy - size * 0.5) / size.x;
  float2 sway = float2(sin(time * 0.31), cos(time * 0.23)) * 0.07 + steer * 0.24;
  float2 p = uv - sway * exp(-length(uv) * 1.6);
  float d = length(p) + 0.0001;
  float depth = 0.42 / d; float z = depth + time * 2.1;
  float turn = atan(p.y, p.x) / 6.28318 + z * 0.018 + 0.5;
  float2 cell = float2(turn * sides, z * 1.6); float2 id = floor(cell); id.x = mod(id.x, sides);
  float2 g = abs(fract(cell) - 0.5);
  float px = 1.6 / size.x * (1.0 + depth * 2.0);
  float tile = smoothstep(0.45, 0.45 - 0.03 - px * 2.0, max(g.x, g.y));
  float lit = hash(id); float beat = 0.5 + 0.5 * sin(time * 1.4 + lit * 40.0);
  float3 col = mix(a, b, smoothstep(0.25, 0.75, hash(id + 5.0)));
  float glow = step(0.62, lit) * (0.45 + 0.75 * beat) + 0.1;
  float3 o = col * tile * glow + col * exp(-g.x * g.x * 9.0) * step(0.62, lit) * 0.1;
  o *= exp(-depth * 0.17) * smoothstep(0.0, 0.11, d);
  o += mix(a, float3(1.0), 0.55) * exp(-d * 17.0) * 0.5;
  return half4(half3(1.0 - exp(-o * 1.7)), 1.0);
}`);

export interface TunnelProps {
  /** @default 1 */
  speed?: number;
  /** Tiles around the tube. @default 18 */
  sides?: number;
}

export function Tunnel({ speed = 1, sides = 18 }: TunnelProps) {
  const series = useSeriesColors();
  const [size, onLayout] = useStage();
  const time = useSeconds(speed);
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const [a, b] = [rgb(series[0]), rgb(series[5])];
  const pan = usePanGesture({
    onUpdate: (e) => {
      'worklet';
      x.value = withSpring((e.x / size.width) * 2 - 1, spring('medium'));
      y.value = withSpring((e.y / size.height) * 2 - 1, spring('medium'));
    },
    onFinalize: () => {
      'worklet';
      x.value = withSpring(0, spring('lazy'));
      y.value = withSpring(0, spring('lazy'));
    },
  });
  const uniforms = useDerivedValue(() => ({ size: [size.width, size.height], time: time.value, steer: [x.value, y.value], sides, a, b }));
  return (
    <Stage onLayout={onLayout} gesture={pan} label="Tunnel. Drag to steer." hint="Drag to steer" hintColor="rgba(255, 255, 255, 0.75)" background="#050407">
      {size.width > 0 ? <ShaderFill effect={effect} uniforms={uniforms} /> : null}
    </Stage>
  );
}
