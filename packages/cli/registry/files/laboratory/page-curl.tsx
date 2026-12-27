/**
 * @title Page Curl
 * @category Light
 * @description A page that rolls over your finger, with the print showing through its back.
 * @tags shader, gesture, book
 * @keep the paper wrapped round a real cylinder, not a drawn shadow
 */
import { usePanGesture } from 'react-native-gesture-handler';
import { useDerivedValue, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { ease, spring, useSeriesColors, useTheme } from '../design';
import { NOISE, rgb, ShaderFill, sksl, Stage, useStage } from './kit';

const effect = sksl(`
uniform float2 size; uniform float progress; uniform float tilt; uniform float roll; uniform float index; uniform float3 inks[8];
${NOISE}
float3 ink(float i) { int n = int(mod(i, 8.0)); for (int k = 0; k < 8; k++) if (k == n) return inks[k]; return inks[0]; }
float3 page(float2 p, float i) {
  float w = size.x; float3 paper = float3(0.985, 0.972, 0.945); float3 col = paper; float3 a = ink(i); float3 b = ink(i + 2.0);
  float2 q = (p - float2(w * 0.1, size.y * 0.12)) / float2(w * 0.8, size.y * 0.36);
  if (q.x > 0.0 && q.x < 1.0 && q.y > 0.0 && q.y < 1.0) {
    float r = size.y * 0.36 / (w * 0.8);
    col = mix(mix(a, float3(1.0), 0.72), mix(b, float3(1.0), 0.45), q.y);
    float sun = length((q - float2(0.68, 0.34)) * float2(1.0, r)); col = mix(col, a, smoothstep(0.125, 0.12, sun));
    float h1 = 0.62 + 0.09 * sin(q.x * 5.0 + i * 2.0); float h2 = 0.78 + 0.07 * sin(q.x * 7.0 + i * 4.0 + 1.0);
    col = mix(col, b * 0.8, smoothstep(h1 - 0.004, h1, q.y)); col = mix(col, b * 0.42, smoothstep(h2 - 0.004, h2, q.y));
  }
  float2 t = (p - float2(w * 0.1, size.y * 0.55)) / (w * 0.8);
  if (t.x > 0.0 && t.y > 0.0) {
    float line = floor(t.y / 0.062); float inside = abs(fract(t.y / 0.062) - 0.5);
    float len = line < 1.0 ? 0.55 : (mod(line, 6.0) == 5.0 ? 0.4 + 0.2 * hash(float2(line, i)) : 0.94 + 0.06 * hash(float2(line, i)));
    float word = step(0.16, fract(t.x * (9.0 + 3.0 * hash(float2(line, i + 2.0))) + hash(float2(line, 1.0))));
    float thick = line < 1.0 ? 0.3 : 0.15;
    if (line < 13.0 && t.x < len && inside < thick) col = mix(col, float3(0.13, 0.12, 0.11), (line < 1.0 ? 0.9 : 0.42) * (line < 1.0 ? 1.0 : word));
  }
  return col;
}
half4 main(float2 xy) {
  float2 dir = normalize(float2(1.0, tilt)); float2 side = float2(-dir.y, dir.x);
  float2 mid = float2(0.0, size.y * 0.5);
  float along = dot(xy - mid, dir); float across = dot(xy - mid, side);
  float span = size.x + abs(tilt) * size.y * 0.55;
  float axis = mix(span + 2.0, -3.1416 * roll - abs(tilt) * size.y * 0.55, progress);
  float d = along - axis;
  float3 col; float3 next = page(xy, index + 1.0);
  if (d > roll) { col = next * (1.0 - 0.34 * exp(-(d - roll) / (roll * 0.75)) * smoothstep(0.0, 0.06, progress)); }
  else {
    float th = d > 0.0 ? asin(d / roll) : 0.0;
    float back = d > 0.0 ? axis + (3.1416 - th) * roll : axis + 3.1416 * roll - d;
    float front = d > 0.0 ? axis + th * roll : along;
    float2 pb = mid + dir * back + side * across; float2 pf = mid + dir * front + side * across;
    bool onBack = pb.x <= size.x && pb.x >= 0.0; bool onFront = pf.x <= size.x;
    if (onBack) {
      float3 print = page(pb, index); col = mix(float3(0.955, 0.94, 0.905), print, 0.13);
      float shade = d > 0.0 ? 0.62 + 0.38 * sqrt(max(0.0, 1.0 - pow(d / roll, 2.0))) : 1.0 - 0.1 * exp(d / roll);
      col *= shade;
    } else if (onFront) {
      col = page(pf, index); if (d > 0.0) col *= 1.0 - 0.3 * d / roll;
      float edge = pb.x - size.x; col *= 1.0 - 0.28 * exp(-max(edge, 0.0) / (roll * 0.45)) * smoothstep(0.0, 0.06, progress);
    } else { col = next * (1.0 - 0.34 * smoothstep(0.0, 0.06, progress)); }
  }
  return half4(half3(col), 1.0);
}`);

export interface PageCurlProps {
  /** Radius of the roll. @default 46 */
  roll?: number;
}

export function PageCurl({ roll = 46 }: PageCurlProps) {
  const theme = useTheme();
  const series = useSeriesColors();
  const [size, onLayout] = useStage();
  const progress = useSharedValue(0);
  const tilt = useSharedValue(0.18);
  const index = useSharedValue(0);
  const back = useSharedValue(false);
  const inks = series.flatMap(rgb);
  const pan = usePanGesture({
    activeOffsetX: [-6, 6],
    onActivate: (e) => {
      'worklet';
      // A drag to the right brings the last page back.
      back.value = e.velocityX > 0 && index.value > 0 && progress.value < 0.02;
      if (back.value) {
        index.value -= 1;
        progress.value = 1;
      }
    },
    onUpdate: (e) => {
      'worklet';
      const moved = e.translationX / size.width;
      progress.value = Math.min(1, Math.max(0, back.value ? 1 - moved : -moved));
      tilt.value = withSpring(Math.min(0.4, Math.max(-0.4, ((e.y / size.height) * 2 - 1) * 0.4)), spring('medium'));
    },
    onDeactivate: (e) => {
      'worklet';
      const go = e.velocityX < -350 || (progress.value > 0.42 && e.velocityX < 350);
      progress.value = withTiming(go ? 1 : 0, { duration: 420, easing: ease.out }, (done) => {
        'worklet';
        if (!done || !go) return;
        index.value += 1;
        progress.value = 0;
      });
    },
  });
  const uniforms = useDerivedValue(() => ({ size: [size.width, size.height], progress: progress.value, tilt: tilt.value, roll, index: index.value, inks }));
  return (
    <Stage onLayout={onLayout} gesture={pan} label="Book page. Drag left to turn it." hint="Drag left to turn the page" hintColor="#6b655c" background={theme.background}>
      {size.width > 0 ? <ShaderFill effect={effect} uniforms={uniforms} /> : null}
    </Stage>
  );
}
