/**
 * @title Skeleton
 * @category Feedback
 * @description Holds the place of content while it loads. One sheen crosses each block, then the content fades in.
 * @tags svg, loop
 * @keep the same size as the real content, so nothing jumps when it arrives
 */
import { useEffect, useId, useState, type ReactNode } from 'react';
import { View as RNView, type DimensionValue } from 'react-native';
import Animated, { cancelAnimation, Easing, FadeIn, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withTiming } from 'react-native-reanimated';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { useTheme } from '../design';

export interface SkeletonProps {
  /** Shows the placeholder while true. @default true */
  loading?: boolean;
  /** @default '100%' */
  width?: DimensionValue;
  /** @default 16 */
  height?: number;
  /** Corner radius. @default 8 */
  radius?: number;
  /** What to show once loading is done. */
  children?: ReactNode;
}

export function Skeleton({ loading = true, width = '100%', height = 16, radius = 8, children }: SkeletonProps) {
  const theme = useTheme();
  const id = useId().replace(/[^a-zA-Z0-9]/g, '');
  const [box, setBox] = useState(0);
  const x = useSharedValue(0);
  useEffect(() => {
    if (!loading) return;
    x.value = 0;
    x.value = withRepeat(withDelay(260, withTiming(1, { duration: 1150, easing: Easing.inOut(Easing.quad) })), -1);
    return () => cancelAnimation(x);
  }, [loading]);
  const sheen = useAnimatedStyle(() => ({ transform: [{ translateX: -box + x.value * box * 2 }] }));
  if (!loading) return children ? <Animated.View entering={FadeIn.duration(260)}>{children}</Animated.View> : null;
  return (
    <RNView accessible accessibilityLabel="Loading" onLayout={(e) => setBox(e.nativeEvent.layout.width)} style={{ width, height, borderRadius: radius, backgroundColor: theme['color-4'], overflow: 'hidden' }}>
      {box > 0 ? (
        <Animated.View style={[{ width: box, height }, sheen]}>
          <Svg width={box} height={height}>
            <Defs>
              <LinearGradient id={id} x1="0" y1="0" x2="1" y2="0">
                <Stop offset="0" stopColor={theme['color-1']} stopOpacity={0} />
                <Stop offset="0.5" stopColor={theme['color-1']} stopOpacity={0.75} />
                <Stop offset="1" stopColor={theme['color-1']} stopOpacity={0} />
              </LinearGradient>
            </Defs>
            <Rect width={box} height={height} fill={`url(#${id})`} />
          </Svg>
        </Animated.View>
      ) : null}
    </RNView>
  );
}
