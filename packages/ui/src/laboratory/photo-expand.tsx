/**
 * @title Photo Expand
 * @category Interface
 * @description A grid tile that grows into the whole screen. Pull it down and it shrinks back into its place.
 * @tags gesture, layout, gallery
 * @keep the tile hidden in the grid while its copy is flying
 */
import { useState } from 'react';
import { Pressable } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { interpolate, useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';
import { Heading, spring, Text, useTheme, View } from '../design';
import { useStage } from './kit';
import { Scenery } from './scenery';

const NAMES = ['Low tide', 'Orchard', 'Night bus', 'Salt road', 'Greenhouse', 'First snow', 'Harbour', 'Kite hill'];
const GAP = 10;

export interface PhotoExpandProps {
  /** @default 8 */
  count?: number;
}

export function PhotoExpand({ count = 8 }: PhotoExpandProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const [size, onLayout] = useStage();
  const [active, setActive] = useState<number | null>(null);
  const t = useSharedValue(0);
  const dx = useSharedValue(0);
  const dy = useSharedValue(0);
  const top = insets.top + 90;
  const w = (size.width - 40 - GAP) / 2;
  const h = w * 1.12;
  const place = (i: number) => ({ x: 20 + (i % 2) * (w + GAP), y: top + Math.floor(i / 2) * (h + GAP) });
  const from = place(active ?? 0);
  const open = (i: number) => {
    dx.value = 0;
    dy.value = 0;
    setActive(i);
    t.value = withSpring(1, spring('snappy'));
  };
  const close = () => {
    'worklet';
    dx.value = withSpring(0, spring('medium'));
    dy.value = withSpring(0, spring('medium'));
    t.value = withSpring(0, spring('medium'), (done) => {
      'worklet';
      if (done) scheduleOnRN(setActive, null);
    });
  };
  const pan = usePanGesture({
    onUpdate: (e) => {
      'worklet';
      dx.value = e.translationX;
      dy.value = e.translationY;
    },
    onDeactivate: (e) => {
      'worklet';
      if (Math.abs(e.translationY) > 90 || Math.abs(e.velocityY) > 700) return close();
      dx.value = withSpring(0, spring('bouncy'));
      dy.value = withSpring(0, spring('bouncy'));
    },
  });
  const photo = useAnimatedStyle(() => {
    const pull = Math.min(1, Math.hypot(dx.value, dy.value) / 500);
    return {
      left: interpolate(t.value, [0, 1], [from.x, 0]) + dx.value,
      top: interpolate(t.value, [0, 1], [from.y, 0]) + dy.value,
      width: interpolate(t.value, [0, 1], [w, size.width]),
      height: interpolate(t.value, [0, 1], [h, size.height]),
      borderRadius: interpolate(t.value, [0, 1], [22, 0], 'clamp') + pull * 60,
      transform: [{ scale: 1 - pull * 0.35 }],
    };
  });
  const veil = useAnimatedStyle(() => ({ opacity: Math.max(0, Math.min(1, t.value)) * (1 - Math.min(0.7, Math.abs(dy.value) / 500)) }));
  const words = useAnimatedStyle(() => ({ opacity: interpolate(t.value, [0.6, 1], [0, 1], 'clamp') * (1 - Math.min(1, Math.abs(dy.value) / 160)) }));
  return (
    <View flex={1} bg="background" onLayout={onLayout} overflow="hidden">
      <Heading level={2} style={{ position: 'absolute', left: 20, top: insets.top + 34 }}>Photos</Heading>
      {size.width > 0
        ? Array.from({ length: count }, (_, i) => (
            <Pressable key={i} onPress={() => active === null && open(i)} accessibilityRole="button" accessibilityLabel={`Open ${NAMES[i % NAMES.length]}`} style={{ position: 'absolute', left: place(i).x, top: place(i).y, width: w, height: h, borderRadius: 22, overflow: 'hidden', opacity: active === i ? 0 : 1 }}>
              <Scenery index={i} />
            </Pressable>
          ))
        : null}
      {active === null ? null : (
        <>
          <Animated.View pointerEvents="none" style={[{ position: 'absolute', inset: 0, backgroundColor: theme.background }, veil]} />
          <GestureDetector gesture={pan}>
            <Animated.View accessibilityViewIsModal onAccessibilityEscape={() => close()} style={[{ position: 'absolute', overflow: 'hidden' }, photo]}>
              <Scenery index={active} />
              <Animated.View style={[{ position: 'absolute', left: 24, right: 24, bottom: 60 }, words]}>
                <Text fontFamily="heading" fontWeight="700" fontSize="9" color="#ffffff">{NAMES[active % NAMES.length]}</Text>
                <Text color="rgba(255, 255, 255, 0.9)">Pull down to put it back</Text>
              </Animated.View>
            </Animated.View>
          </GestureDetector>
        </>
      )}
    </View>
  );
}
