/**
 * @title Moon Phase
 * @category Space
 * @description Drag through the month and the shadow crosses a cratered moon, with the right name for each night.
 * @tags shader, gesture, date
 * @keep the faint light on the dark side, which makes a thin moon look real
 */
import { useState } from 'react';
import { usePanGesture } from 'react-native-gesture-handler';
import { useAnimatedReaction, useDerivedValue, useSharedValue, withDecay } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { Text, View, YStack } from '../design';
import { NOISE, ShaderFill, sksl, Stage, useStage } from './kit';

const effect = sksl(`
uniform float2 size; uniform float phase;
${NOISE}
float crater(float2 p, float s, float seed) {
  float2 g = p * s; float2 id = floor(g); float h = 0.0;
  for (int y = -1; y <= 1; y++) { for (int x = -1; x <= 1; x++) {
    float2 c = id + float2(float(x), float(y));
    float n = hash(c + seed); if (n < 0.45) { continue; }
    float2 at = c + 0.2 + 0.6 * float2(hash(c + seed + 3.1), hash(c + seed + 7.7));
    float r = 0.12 + 0.3 * hash(c + seed + 1.3);
    float d = length(g - at) / r;
    h += (smoothstep(1.35, 1.0, d) * smoothstep(0.75, 1.0, d) * 0.55 - smoothstep(1.0, 0.2, d) * 0.5) * r;
  } }
  return h;
}
float land(float2 q) { return crater(q, 3.0, 1.0) + crater(q, 6.5, 9.0) * 0.6 + crater(q, 13.0, 23.0) * 0.35 + fbm(q * 9.0) * 0.07; }
half4 main(float2 xy) {
  float2 p = (xy - size * float2(0.5, 0.4)) / size.x; float R = 0.33; float d = length(p) / R;
  float2 cell = xy / 24.0; float s = hash(floor(cell));
  float3 col = float3(0.02, 0.025, 0.055) + step(0.9, s) * (1.0 - smoothstep(0.03, 0.1, length(fract(cell) - 0.5))) * (0.25 + s * 0.4);
  float a = phase * 6.28318;
  float3 light = normalize(float3(sin(a), -0.12, -cos(a)));
  float full = 0.5 - 0.5 * cos(a);
  col += float3(0.75, 0.8, 1.0) * exp(-max(0.0, d - 1.0) * 5.5) * step(1.0, d) * 0.3 * full * full;
  if (d < 1.0) {
    float3 n = float3(p / R, sqrt(1.0 - d * d));
    float2 q = n.xy / (0.55 + 0.45 * n.z) + 4.0; float e = 0.012;
    float h = land(q);
    float3 b = normalize(n + float3(h - land(q + float2(e, 0.0)), h - land(q + float2(0.0, e)), 0.0) * 3.4);
    float seas = smoothstep(0.47, 0.62, fbm(q * 1.7 + 3.0));
    float3 rock = mix(float3(0.93, 0.91, 0.87), float3(0.56, 0.56, 0.6), seas * 0.8) * (0.86 + 0.24 * fbm(q * 5.0));
    float lit = smoothstep(-0.03, 0.4, dot(b, light)) * smoothstep(-0.1, 0.12, dot(n, light));
    float3 face = rock * (lit * 1.08 + float3(0.022, 0.028, 0.045));
    col = mix(face, col, smoothstep(1.0 - 2.5 / (R * size.x), 1.0, d));
  }
  return half4(half3(col), 1.0);
}`);

const NAMES = ['New moon', 'Waxing crescent', 'First quarter', 'Waxing gibbous', 'Full moon', 'Waning gibbous', 'Last quarter', 'Waning crescent'];

export interface MoonPhaseProps {
  /** Night of the month to open on, 0 to 29. @default 10 */
  night?: number;
  onChange?: (night: number, name: string) => void;
}

export function MoonPhase({ night = 10, onChange }: MoonPhaseProps) {
  const [size, onLayout] = useStage();
  const day = useSharedValue(night);
  const [shown, setShown] = useState(night);
  const name = NAMES[Math.round((shown / 29.5) * 8) % 8];
  const show = (n: number) => {
    setShown(n);
    onChange?.(n, NAMES[Math.round((n / 29.5) * 8) % 8]);
  };
  useAnimatedReaction(
    () => Math.floor((((day.value % 29.5) + 29.5) % 29.5) + 0.0001),
    (now, was) => {
      if (was !== null && now !== was) scheduleOnRN(show, now);
    },
  );
  const pan = usePanGesture({
    onUpdate: (e) => {
      'worklet';
      day.value -= e.changeX * 0.045;
    },
    onDeactivate: (e) => {
      'worklet';
      day.value = withDecay({ velocity: -e.velocityX * 0.045, deceleration: 0.995 });
    },
  });
  const uniforms = useDerivedValue(() => ({ size: [size.width, size.height], phase: ((day.value % 29.5) + 29.5) / 29.5 }));
  return (
    <View flex={1}>
      <Stage onLayout={onLayout} gesture={pan} label={`${name}, night ${shown + 1}. Drag to change the night.`} hint="Drag through the month" hintColor="#ffffff99" background="#05060e">
        {size.width > 0 ? <ShaderFill effect={effect} uniforms={uniforms} /> : null}
      </Stage>
      <YStack pointerEvents="none" position="absolute" left={0} right={0} bottom="20%" items="center" gap="1">
        <Text fontFamily="heading" fontWeight="700" fontSize="8" color="#ffffff">{name}</Text>
        <Text color="#ffffffa0" fontVariant={['tabular-nums']}>{`Night ${shown + 1} of 30`}</Text>
      </YStack>
    </View>
  );
}
