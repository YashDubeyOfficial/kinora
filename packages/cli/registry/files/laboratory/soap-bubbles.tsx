/**
 * @title Soap Bubbles
 * @category Liquid
 * @description Bubbles with oil-slick skins drift upward. Touch one to pop it, hold empty air to blow another.
 * @tags shader, touch, light
 * @keep the color following the thickness of the skin, thin at the top and thick at the bottom
 */
import { usePanGesture } from 'react-native-gesture-handler';
import { useDerivedValue, useFrameCallback, useSharedValue } from 'react-native-reanimated';
import { mix, useTheme } from '../design';
import { NOISE, rgb, ShaderFill, sksl, Stage, useSeconds, useStage } from './kit';

const MAX = 9;
const effect = sksl(`
uniform float2 size; uniform float time; uniform float4 b[${MAX}]; uniform float3 low; uniform float3 high;
${NOISE}
half4 main(float2 xy) {
  float2 uv = xy / size;
  float3 col = mix(high, low, smoothstep(0.0, 1.0, uv.y + (noise(uv * 2.2 + time * 0.04) - 0.5) * 0.3));
  for (int i = 0; i < ${MAX}; i++) {
    float4 k = b[i]; if (k.z < 1.0) { continue; }
    float2 p = xy - k.xy; float id = float(i);
    float an = atan(p.y, p.x);
    float r = k.z * (1.0 + 0.016 * sin(an * 2.0 + time * 2.1 + id * 2.0) + 0.01 * sin(an * 3.0 - time * 2.9 + id));
    float d = length(p) / r;
    if (k.w > 0.0) {
      // A popped skin breaks into a ring of drops.
      float ring = length(p) / (r * (1.0 + k.w * 0.5));
      float beads = smoothstep(0.35, 0.8, sin(an * 26.0 + id));
      col += (1.0 - smoothstep(0.0, 0.05 * (1.0 - k.w) + 0.004, abs(ring - 1.0))) * beads * (1.0 - k.w) * 0.8;
      continue;
    }
    if (d > 1.0) { continue; }
    float z = sqrt(1.0 - d * d); float3 n = float3(p / r, z);
    float rim = pow(1.0 - z, 2.2);
    float flow = fbm(n.xy * 1.6 + float2(id * 3.1, time * 0.14));
    float thick = 0.55 + n.y * 0.35 + flow * 0.9;
    float3 film = 0.5 + 0.5 * cos(6.28318 * (thick * (1.6 + rim * 1.8) * float3(1.0, 1.22, 1.48)));
    float win = smoothstep(0.17, 0.12, length((n.xy - float2(-0.46, -0.5)) * float2(1.0, 1.5)));
    float low2 = smoothstep(0.12, 0.05, length((n.xy - float2(0.5, 0.54)) * float2(1.0, 1.5)));
    float edge = 1.0 - smoothstep(1.0 - 2.0 / r, 1.0, d);
    float3 skin = mix(col, col * 0.8 + film * 0.85, clamp(rim * 1.05 + 0.2, 0.0, 1.0));
    skin += win * 0.8 + low2 * 0.45 + rim * rim * 0.25;
    col = mix(col, skin, edge);
  }
  return half4(half3(col), 1.0);
}`);

interface Bubble {
  x: number;
  y: number;
  r: number;
  goal: number;
  /** 0 while whole, then runs to 1. */
  pop: number;
  seed: number;
}

export interface SoapBubblesProps {
  /** Speed upward. @default 1 */
  lift?: number;
}

export function SoapBubbles({ lift = 1 }: SoapBubblesProps) {
  const theme = useTheme();
  const [size, onLayout] = useStage();
  const time = useSeconds();
  const list = useSharedValue<Bubble[]>([]);
  const blow = useSharedValue(-1);
  const [low, high] = [rgb(mix(theme['accent-9'], '#2a1d4a', 0.72)), rgb(mix(theme['accent-9'], '#0c1430', 0.88))];
  useFrameCallback(({ timeSincePreviousFrame }) => {
    const { width: w, height: h } = size;
    if (w === 0) return;
    const dt = Math.min(40, timeSincePreviousFrame ?? 16) / 1000;
    const all = list.value.length ? list.value : Array.from({ length: MAX }, (_, i) => ({ x: w * (0.16 + 0.68 * ((i * 0.618) % 1)), y: h * (0.12 + i * 0.1), r: 0, goal: 24 + ((i * 37) % 48), pop: 0, seed: i * 1.7 }));
    list.value = all.map((b, i) => {
      if (b.pop > 0) {
        const pop = b.pop + dt * 3.2;
        // It comes back from below as a new bubble.
        return pop < 1 ? { ...b, pop } : { ...b, pop: 0, r: 0, x: w * (0.12 + Math.random() * 0.76), y: h + 60, goal: 22 + Math.random() * 52 };
      }
      const growing = blow.value === i;
      const goal = growing ? Math.min(96, b.goal + dt * 60) : b.goal;
      const r = b.r + (goal - b.r) * Math.min(1, dt * 5);
      if (growing) return { ...b, goal, r };
      const y = b.y - (900 / (r + 18)) * lift * dt * 2;
      const x = b.x + Math.sin(time.value * 0.8 + b.seed * 4) * 13 * dt;
      return y < -b.goal - 10 ? { ...b, x: w * (0.12 + Math.random() * 0.76), y: h + b.goal + 20 } : { ...b, x, y, r };
    });
  });
  const pan = usePanGesture({
    minDistance: 0,
    onBegin: (e) => {
      'worklet';
      const hit = list.value.findIndex((b) => b.pop === 0 && Math.hypot(b.x - e.x, b.y - e.y) < Math.max(26, b.r));
      if (hit >= 0) {
        list.value = list.value.map((b, i) => (i === hit ? { ...b, pop: 0.001 } : b));
        return;
      }
      // Blow into the one that is nearest to leaving.
      let top = 0;
      list.value.forEach((b, i) => {
        if (b.y < list.value[top].y) top = i;
      });
      blow.value = top;
      list.value = list.value.map((b, i) => (i === top ? { ...b, x: e.x, y: e.y, r: 2, goal: 20, pop: 0 } : b));
    },
    onUpdate: (e) => {
      'worklet';
      if (blow.value >= 0) list.value = list.value.map((b, i) => (i === blow.value ? { ...b, x: e.x, y: e.y } : b));
      else list.value = list.value.map((b) => (b.pop === 0 && Math.hypot(b.x - e.x, b.y - e.y) < b.r ? { ...b, pop: 0.001 } : b));
    },
    onFinalize: () => {
      'worklet';
      blow.value = -1;
    },
  });
  const uniforms = useDerivedValue(() => {
    const all = list.value;
    const b: number[] = [];
    for (let i = 0; i < MAX; i++) b.push(...(all[i] ? [all[i].x, all[i].y, all[i].r, all[i].pop] : [0, 0, 0, 0]));
    return { size: [size.width, size.height], time: time.value, b, low, high };
  });
  return (
    <Stage onLayout={onLayout} gesture={pan} label="Soap bubbles. Touch one to pop it." hint="Touch to pop, hold to blow" hintColor="#ffffff99" background="#141330">
      {size.width > 0 ? <ShaderFill effect={effect} uniforms={uniforms} /> : null}
    </Stage>
  );
}
