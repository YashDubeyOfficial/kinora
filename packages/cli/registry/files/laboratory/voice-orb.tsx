/**
 * @title Voice Orb
 * @category Light
 * @description A calm glass ball that wakes up while you hold it, as if it were listening.
 * @tags shader, voice, touch
 * @keep the level feeding both the size and the churn, so sound and shape agree
 */
import { usePanGesture } from 'react-native-gesture-handler';
import { useDerivedValue, useFrameCallback, useSharedValue, withSpring, type SharedValue } from 'react-native-reanimated';
import { mix, spring, useSeriesColors, useTheme } from '../design';
import { NOISE, rgb, ShaderFill, sksl, Stage, useSeconds, useStage } from './kit';

const effect = sksl(`
uniform float2 size; uniform float flow; uniform float level; uniform float3 inks[3]; uniform float3 paper;
${NOISE}
half4 main(float2 xy) {
  float2 p = (xy - size * 0.5) / size.x;
  float a = atan(p.y, p.x);
  float wobble = (noise(float2(cos(a), sin(a)) * 1.6 + flow * 0.5) - 0.5) * (0.02 + level * 0.09);
  float R = 0.27 + level * 0.05 + wobble;
  float d = length(p) / R;
  float glow = exp(-max(0.0, d - 1.0) * 5.5) * (0.25 + level * 0.4);
  float3 col = mix(paper, inks[0], glow * step(1.0, d));
  if (d < 1.03) {
    float z = sqrt(max(0.0, 1.0 - d * d));
    float2 q = p / R * (1.0 - z * 0.35);
    float2 warp = float2(noise(q * 1.3 + flow * 0.3), noise(q * 1.3 + 7.0 - flow * 0.24)) - 0.5;
    float n = noise(q * 1.2 + warp * (2.2 + level * 1.4) + flow * 0.2);
    float m = noise(q * 1.1 - warp * 2.6 - flow * 0.25 + 3.0);
    float3 ball = mix(inks[0], inks[1], smoothstep(0.25, 0.8, n));
    ball = mix(ball, inks[2], smoothstep(0.45, 0.95, m) * 0.85);
    ball += pow(1.0 - z, 3.0) * 0.45;
    ball += pow(max(0.0, dot(normalize(float3(p / R, z)), normalize(float3(-0.5, -0.7, 0.75)))), 24.0) * 0.65;
    col = mix(ball, col, smoothstep(0.985, 1.015, d));
  }
  return half4(half3(col), 1.0);
}`);

export interface VoiceOrbProps {
  /** Loudness from 0 to 1, from your own microphone. Leave it out to make up a voice while held. */
  level?: SharedValue<number>;
}

export function VoiceOrb({ level }: VoiceOrbProps) {
  const theme = useTheme();
  const series = useSeriesColors();
  const [size, onLayout] = useStage();
  const time = useSeconds();
  const held = useSharedValue(0);
  const loud = useSharedValue(0);
  const flow = useSharedValue(0);
  useFrameCallback(({ timeSincePreviousFrame }) => {
    const dt = Math.min(40, timeSincePreviousFrame ?? 16) / 1000;
    const t = time.value;
    const made = held.value * (0.45 + 0.3 * Math.sin(t * 9.1) * Math.sin(t * 3.3) + 0.25 * Math.sin(t * 15.7 + Math.sin(t * 2.1) * 3));
    const target = level ? level.value : made;
    loud.value += (target - loud.value) * Math.min(1, dt * 12);
    // Adding up time this way means a louder voice speeds it up without a jump.
    flow.value += dt * (0.5 + loud.value * 4);
  });
  const pan = usePanGesture({
    minDistance: 0,
    onBegin: () => {
      'worklet';
      held.value = withSpring(1, spring('medium'));
    },
    onFinalize: () => {
      'worklet';
      held.value = withSpring(0, spring('lazy'));
    },
  });
  const inks = [series[0], mix(series[0], '#ffffff', 0.72), series[2]].flatMap(rgb);
  const paper = rgb(theme.background);
  const uniforms = useDerivedValue(() => ({ size: [size.width, size.height], flow: flow.value, level: Math.max(0, loud.value), inks, paper }));
  return (
    <Stage onLayout={onLayout} gesture={pan} label="Voice orb. Hold to talk." hint="Hold to talk" background={theme.background}>
      {size.width > 0 ? <ShaderFill effect={effect} uniforms={uniforms} /> : null}
    </Stage>
  );
}
