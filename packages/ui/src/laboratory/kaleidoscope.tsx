/**
 * @title Kaleidoscope
 * @category Light
 * @description Folded mirrors turn drifting shapes into a rose window. Drag to turn the tube.
 * @tags shader, pattern, gesture
 * @keep folding the angle before anything is drawn, so every slice matches at the seam
 */
import { usePanGesture } from 'react-native-gesture-handler';
import { useDerivedValue, useSharedValue, withDecay } from 'react-native-reanimated';
import { mix, useSeriesColors } from '../design';
import { NOISE, rgb, ShaderFill, sksl, Stage, useSeconds, useStage } from './kit';

const effect = sksl(`
uniform float2 size; uniform float time; uniform float turn; uniform float slide; uniform float slices; uniform float3 inks[5];
${NOISE}
float3 ink(float k) {
  float n = mod(floor(k), 5.0);
  return n < 1.0 ? inks[0] : n < 2.0 ? inks[1] : n < 3.0 ? inks[2] : n < 4.0 ? inks[3] : inks[4];
}
half4 main(float2 xy) {
  float2 p = (xy - size * 0.5) / size.x * 2.0;
  float r = length(p);
  float wedge = 3.14159265 / slices;
  float a = abs(mod(atan(p.y, p.x) + turn * 0.3, wedge * 2.0) - wedge);
  float2 q = r * float2(cos(a), sin(a));
  float3 col = inks[4];
  for (int i = 0; i < 7; i++) {
    float k = float(i);
    float spin = turn * (0.35 + k * 0.07) + time * 0.12 + k * 1.7;
    float2 c = float2(0.22 + k * 0.24 + 0.14 * sin(spin + slide), 0.24 * sin(spin * 1.3) + 0.1);
    float2 d = q - c;
    d = float2(d.x * cos(spin) - d.y * sin(spin), d.x * sin(spin) + d.y * cos(spin));
    float shape = mod(k, 3.0) < 1.0 ? length(d) : mod(k, 3.0) < 2.0 ? abs(d.x) + abs(d.y) : max(abs(d.x) * 0.87 + d.y * 0.5, -d.y);
    float w = 0.17 + 0.05 * sin(k * 2.0 + slide);
    col = mix(col, ink(k), 1.0 - smoothstep(w, w + 0.006, shape));
    col = mix(col, ink(k + 2.0), 1.0 - smoothstep(w * 0.5, w * 0.5 + 0.006, shape));
    col = mix(col, float3(1.0), (1.0 - smoothstep(0.004, 0.012, abs(shape - w * 0.75))) * 0.55);
  }
  col *= 0.86 + 0.14 * cos(a / wedge * 3.14159265);
  return half4(half3(col * (1.0 - 0.12 * r * r)), 1.0);
}`);

export interface KaleidoscopeProps {
  /** Mirrored slices. @default 6 */
  slices?: number;
}

export function Kaleidoscope({ slices = 6 }: KaleidoscopeProps) {
  const series = useSeriesColors();
  const [size, onLayout] = useStage();
  const time = useSeconds();
  const turn = useSharedValue(0);
  const slide = useSharedValue(0);
  const inks = [series[0], series[2], mix(series[2], '#ffffff', 0.7), series[1], mix(series[0], '#1a0d18', 0.82)].flatMap(rgb);
  const pan = usePanGesture({
    minDistance: 2,
    onUpdate: (e) => {
      'worklet';
      turn.value += e.changeX * 0.01;
      slide.value += e.changeY * 0.01;
    },
    onDeactivate: (e) => {
      'worklet';
      turn.value = withDecay({ velocity: e.velocityX * 0.01, deceleration: 0.997 });
      slide.value = withDecay({ velocity: e.velocityY * 0.01, deceleration: 0.997 });
    },
  });
  const uniforms = useDerivedValue(() => ({ size: [size.width, size.height], time: time.value, turn: turn.value, slide: slide.value, slices, inks }));
  return (
    <Stage onLayout={onLayout} gesture={pan} label="Kaleidoscope. Drag to turn it." background="#1a0d18">
      {size.width > 0 ? <ShaderFill effect={effect} uniforms={uniforms} /> : null}
    </Stage>
  );
}
