/**
 * @title Color Wheel
 * @category Controls
 * @description Pick a color with one finger and see the two that go with it.
 * @tags shader, gesture, picker
 * @keep the angle as hue and the distance as strength
 */
import { useState } from 'react';
import { StyleSheet, View as RNView } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { useAnimatedReaction, useAnimatedStyle, useDerivedValue, useSharedValue, withSpring } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { Slider } from '../components/slider';
import { Mono, readableOn, spring, Text, toHex, View, XStack, YStack } from '../design';
import { ShaderFill, sksl } from './kit';

const effect = sksl(`
uniform float size; uniform float light;
half4 main(float2 xy) {
  float2 p = (xy - size * 0.5) / (size * 0.5);
  float r = length(p);
  float3 k = clamp(abs(mod(atan(p.y, p.x) / 6.2831853 * 6.0 + float3(0.0, 4.0, 2.0), 6.0) - 3.0) - 1.0, 0.0, 1.0);
  float edge = 1.0 - smoothstep(1.0 - 3.0 / size, 1.0, r);
  return half4(half3(mix(float3(1.0), k, min(1.0, r)) * light * edge), edge);
}`);

const pick = (hue: number, strength: number, light: number) => {
  const f = (n: number) => {
    const k = Math.min(1, Math.max(0, Math.abs((((hue * 6 + n) % 6) + 6) % 6 - 3) - 1));
    return 255 * light * (1 + (k - 1) * strength);
  };
  return toHex([f(0), f(4), f(2)]);
};

export interface ColorWheelProps {
  /** @default 290 */
  size?: number;
  onChange?: (hex: string) => void;
}

export function ColorWheel({ size = 290, onChange }: ColorWheelProps) {
  const [color, setColor] = useState({ hue: 0.03, strength: 0.78 });
  const [light, setLight] = useState(95);
  const x = useSharedValue(Math.cos(0.03 * Math.PI * 2) * 0.78);
  const y = useSharedValue(Math.sin(0.03 * Math.PI * 2) * 0.78);
  const held = useSharedValue(0);
  const report = (hue: number, strength: number) => {
    setColor({ hue, strength });
    onChange?.(pick(hue, strength, light / 100));
  };
  const move = (px: number, py: number) => {
    'worklet';
    const [u, v] = [(px / size) * 2 - 1, (py / size) * 2 - 1];
    const d = Math.max(1, Math.hypot(u, v));
    x.value = u / d;
    y.value = v / d;
  };
  const pan = usePanGesture({
    minDistance: 0,
    onBegin: (e) => {
      'worklet';
      held.value = withSpring(1, spring('bouncy'));
      move(e.x, e.y);
    },
    onUpdate: (e) => {
      'worklet';
      move(e.x, e.y);
    },
    onFinalize: () => {
      'worklet';
      held.value = withSpring(0, spring('bouncy'));
    },
  });
  useAnimatedReaction(
    () => [Math.atan2(y.value, x.value) / (Math.PI * 2), Math.hypot(x.value, y.value)],
    (now, was) => {
      if (was && (now[0] !== was[0] || now[1] !== was[1])) scheduleOnRN(report, now[0], now[1]);
    },
  );
  const uniforms = useDerivedValue(() => ({ size, light: light / 100 }));
  const hexes = [0, 1 / 3, 2 / 3].map((d) => pick(color.hue + d, color.strength, light / 100));
  // The other two sit a third of a turn away on either side.
  const spot = (turn: number) => {
    'worklet';
    const [c, s] = [Math.cos(turn), Math.sin(turn)];
    return [((x.value * c - y.value * s) * size) / 2, ((x.value * s + y.value * c) * size) / 2];
  };
  const main = useAnimatedStyle(() => ({ transform: [{ translateX: spot(0)[0] }, { translateY: spot(0)[1] }, { scale: 1 + held.value * 0.35 }] }));
  const second = useAnimatedStyle(() => ({ transform: [{ translateX: spot((Math.PI * 2) / 3)[0] }, { translateY: spot((Math.PI * 2) / 3)[1] }] }));
  const third = useAnimatedStyle(() => ({ transform: [{ translateX: spot((Math.PI * 4) / 3)[0] }, { translateY: spot((Math.PI * 4) / 3)[1] }] }));
  const knob = (d: number) => ({ position: 'absolute', left: size / 2 - d / 2, top: size / 2 - d / 2, width: d, height: d, borderRadius: d / 2, borderWidth: 3, borderColor: '#ffffff', boxShadow: '0 2px 8px rgba(0,0,0,0.35)' }) as const;
  return (
    <YStack flex={1} items="center" justify="center" gap="6" bg="background">
      <GestureDetector gesture={pan}>
        <RNView accessible accessibilityLabel={`Color wheel. ${hexes[0]}`} style={{ width: size, height: size }}>
          <RNView pointerEvents="none" style={StyleSheet.absoluteFill}><ShaderFill effect={effect} uniforms={uniforms} /></RNView>
          <Animated.View pointerEvents="none" style={[knob(22), { backgroundColor: hexes[1] }, second]} />
          <Animated.View pointerEvents="none" style={[knob(22), { backgroundColor: hexes[2] }, third]} />
          <Animated.View pointerEvents="none" style={[knob(38), { backgroundColor: hexes[0] }, main]} />
        </RNView>
      </GestureDetector>
      <View w={size}><Slider value={light} min={20} max={100} onValueChange={setLight} label="Brightness" /></View>
      <XStack w={size} h={74} rounded="6" overflow="hidden">
        {hexes.map((hex, i) => (
          <View key={i} flex={i === 0 ? 2 : 1} items="center" justify="center" bg={hex}><Mono color={readableOn(hex)} fontSize={i === 0 ? '4' : '2'}>{hex}</Mono></View>
        ))}
      </XStack>
      <Text color="muted">Drag round the wheel</Text>
    </YStack>
  );
}
