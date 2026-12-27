/**
 * @title Sky Switch
 * @category Controls
 * @description A switch with weather. The sun rolls over into a cratered moon and the stars come out.
 * @tags switch, theme, gesture
 * @keep the moon sliding across the sun inside one clipped circle
 */
import { useState } from 'react';
import { View as RNView } from 'react-native';
import { GestureDetector, usePanGesture, useSimultaneousGestures, useTapGesture } from 'react-native-gesture-handler';
import Animated, { interpolate, interpolateColor, useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { Heading, spring, Theme, YStack } from '../design';

export interface SkySwitchProps {
  /** @default 230 */
  width?: number;
  onChange?: (night: boolean) => void;
}

const STARS = [[0.14, 0.26, 4], [0.24, 0.62, 3], [0.33, 0.3, 5], [0.43, 0.7, 3], [0.5, 0.22, 3], [0.18, 0.8, 3], [0.52, 0.5, 4]];

export function SkySwitch({ width = 230, onChange }: SkySwitchProps) {
  const [night, setNight] = useState(false);
  const h = width * 0.42;
  const pad = h * 0.09;
  const ball = h - pad * 2;
  const travel = width - ball - pad * 2;
  const t = useSharedValue(0);
  const start = useSharedValue(0);
  const settle = (next: boolean) => {
    setNight(next);
    onChange?.(next);
  };
  const go = (next: boolean) => {
    'worklet';
    t.value = withSpring(next ? 1 : 0, spring('bouncy'));
    scheduleOnRN(settle, next);
  };
  const pan = usePanGesture({
    onActivate: () => {
      'worklet';
      start.value = t.value;
    },
    onUpdate: (e) => {
      'worklet';
      t.value = Math.min(1, Math.max(0, start.value + e.translationX / travel));
    },
    onDeactivate: (e) => {
      'worklet';
      go(t.value + e.velocityX / 2000 > 0.5);
    },
  });
  const tap = useTapGesture({
    onDeactivate: (e) => {
      'worklet';
      if (!e.canceled) go(t.value < 0.5);
    },
  });
  const gesture = useSimultaneousGestures(pan, tap);
  const sky = useAnimatedStyle(() => ({ backgroundColor: interpolateColor(t.value, [0, 1], ['#63b3f0', '#151a3d']) }));
  const knob = useAnimatedStyle(() => ({ transform: [{ translateX: t.value * travel }, { rotate: `${t.value * 180 - 180}deg` }] }));
  const moon = useAnimatedStyle(() => ({ transform: [{ translateX: interpolate(t.value, [0, 1], [-ball * 1.1, 0]) }] }));
  const stars = useAnimatedStyle(() => ({ opacity: interpolate(t.value, [0.4, 1], [0, 1], 'clamp'), transform: [{ translateY: interpolate(t.value, [0, 1], [-h * 0.6, 0]) }] }));
  const clouds = useAnimatedStyle(() => ({ transform: [{ translateY: interpolate(t.value, [0, 1], [0, h * 1.1]) }] }));
  const halo = useAnimatedStyle(() => ({ transform: [{ translateX: t.value * travel }] }));
  return (
    <Theme name={night ? 'dark' : 'light'}>
      <YStack flex={1} items="center" justify="center" gap="7" bg="background">
        <GestureDetector gesture={gesture}>
          <Animated.View accessible accessibilityRole="switch" accessibilityLabel="Night" accessibilityState={{ checked: night }} style={[{ width, height: h, borderRadius: h, overflow: 'hidden', boxShadow: 'inset 0 6px 14px rgba(0, 0, 0, 0.35)' }, sky]}>
            <Animated.View style={[{ position: 'absolute', left: pad, top: pad, width: ball, height: ball }, halo]}>
              {[2.7, 2.1, 1.5].map((k) => <RNView key={k} style={{ position: 'absolute', width: ball * k, height: ball * k, left: (ball * (1 - k)) / 2, top: (ball * (1 - k)) / 2, borderRadius: ball * k, backgroundColor: 'rgba(255, 255, 255, 0.11)' }} />)}
            </Animated.View>
            <Animated.View style={[{ position: 'absolute', inset: 0 }, stars]}>
              {STARS.map(([x, y, s], i) => <RNView key={i} style={{ position: 'absolute', left: x * width, top: y * h, width: s, height: s, borderRadius: s, backgroundColor: '#ffffff' }} />)}
            </Animated.View>
            <Animated.View style={[{ position: 'absolute', inset: 0 }, clouds]}>
              {[[0.4, 0.78, 0.5], [0.56, 0.66, 0.5], [0.72, 0.52, 0.56], [0.87, 0.26, 0.7], [0.25, 0.9, 0.4]].map(([x, y, s], i) => <RNView key={i} style={{ position: 'absolute', left: x * width, top: y * h, width: s * h, height: s * h, borderRadius: h, backgroundColor: '#ffffff' }} />)}
            </Animated.View>
            <Animated.View style={[{ position: 'absolute', left: pad, top: pad, width: ball, height: ball, borderRadius: ball, overflow: 'hidden', backgroundColor: '#ffc83d' }, knob]}>
              <Animated.View style={[{ width: ball, height: ball, borderRadius: ball, backgroundColor: '#d3d6e0' }, moon]}>
                {[[0.2, 0.42, 0.3], [0.58, 0.18, 0.2], [0.6, 0.6, 0.24]].map(([x, y, s], i) => <RNView key={i} style={{ position: 'absolute', left: x * ball, top: y * ball, width: s * ball, height: s * ball, borderRadius: ball, backgroundColor: '#a5abbd' }} />)}
              </Animated.View>
            </Animated.View>
          </Animated.View>
        </GestureDetector>
        <Heading level={2}>{night ? 'Good night' : 'Good morning'}</Heading>
      </YStack>
    </Theme>
  );
}
