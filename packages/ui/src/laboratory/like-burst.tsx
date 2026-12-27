/**
 * @title Like Burst
 * @category Controls
 * @description A heart that swells, throws off a ring and a shower of dots, and counts itself.
 * @tags button, particles, spring
 * @keep the ring leaving just before the dots
 */
import { useState } from 'react';
import { Pressable } from 'react-native';
import Animated, { interpolate, useAnimatedStyle, useReducedMotion, useSharedValue, withSequence, withSpring, withTiming, type SharedValue } from 'react-native-reanimated';
import { Icon } from '../components/icon';
import { ease, spring, useSeriesColors, useTheme, YStack } from '../design';
import { Odometer } from '../motion/odometer';

export interface LikeBurstProps {
  /** Likes before yours. @default 1283 */
  count?: number;
  /** @default 92 */
  size?: number;
  onChange?: (liked: boolean) => void;
}

const DOTS = 14;

export function LikeBurst({ count = 1283, size = 92, onChange }: LikeBurstProps) {
  const theme = useTheme();
  const series = useSeriesColors();
  const reduced = useReducedMotion();
  const [liked, setLiked] = useState(false);
  const scale = useSharedValue(1);
  const fill = useSharedValue(0);
  const burst = useSharedValue(1);
  const toggle = () => {
    const next = !liked;
    setLiked(next);
    onChange?.(next);
    fill.value = next ? withSpring(1, spring('bouncy')) : withTiming(0, { duration: 160 });
    if (reduced) return;
    scale.value = next ? withSequence(withTiming(0.6, { duration: 90 }), withSpring(1, spring('superBouncy'))) : withSequence(withTiming(0.86, { duration: 80 }), withSpring(1, spring('snappy')));
    if (next) {
      burst.value = 0;
      burst.value = withTiming(1, { duration: 850, easing: ease.out });
    }
  };
  const heart = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  const inner = useAnimatedStyle(() => ({ opacity: Math.min(1, fill.value * 3), transform: [{ scale: fill.value }] }));
  const ring = useAnimatedStyle(() => {
    const t = Math.min(1, burst.value * 1.5);
    return { opacity: burst.value < 1 ? 1 : 0, borderWidth: interpolate(t, [0, 1], [size * 0.5, 0]), transform: [{ scale: interpolate(t, [0, 1], [0.3, 1.5]) }] };
  });
  const color = theme['accent-9'];
  return (
    <YStack flex={1} items="center" justify="center" gap="4" bg="background">
      <Pressable onPress={toggle} accessibilityRole="button" accessibilityLabel="Like" accessibilityState={{ selected: liked }} style={{ width: size * 1.8, height: size * 1.8, alignItems: 'center', justifyContent: 'center' }}>
        <Animated.View pointerEvents="none" style={[{ position: 'absolute', width: size, height: size, borderRadius: size, borderColor: color }, ring]} />
        {Array.from({ length: DOTS }, (_, i) => <Dot key={i} index={i} size={size} color={series[i % 4]} burst={burst} />)}
        <Animated.View style={heart}>
          <Icon name="heart" size={size} color={liked ? color : 'color-8'} strokeWidth={1.6} />
          <Animated.View style={[{ position: 'absolute' }, inner]}><Icon name="heart" size={size} color={color} filled strokeWidth={1.6} /></Animated.View>
        </Animated.View>
      </Pressable>
      <Odometer value={count + (liked ? 1 : 0)} />
    </YStack>
  );
}

function Dot({ index, size, color, burst }: { index: number; size: number; color: string; burst: SharedValue<number> }) {
  const angle = (index / DOTS) * Math.PI * 2;
  const far = index % 2 ? 1 : 0.78;
  const style = useAnimatedStyle(() => {
    const t = burst.value;
    const d = interpolate(t, [0, 1], [size * 0.3, size * far]);
    return { opacity: t < 1 ? 1 : 0, transform: [{ translateX: Math.cos(angle) * d }, { translateY: Math.sin(angle) * d }, { scale: interpolate(t, [0, 0.25, 1], [0, 1, 0]) }] };
  });
  return <Animated.View pointerEvents="none" style={[{ position: 'absolute', width: size * 0.12, height: size * 0.12, borderRadius: size, backgroundColor: color }, style]} />;
}
