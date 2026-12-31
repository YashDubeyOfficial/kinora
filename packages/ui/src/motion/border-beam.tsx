/**
 * @title Border Beam
 * @category Cards
 * @description A short beam of light runs round the edge of a card, for the one thing on a screen that should catch the eye.
 * @tags loop, glow, svg
 * @keep the beam fading out behind its bright head
 */
import { useId, type ReactNode } from 'react';
import { View } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';
import Svg, { Defs, LinearGradient, Path, Stop } from 'react-native-svg';
import { useTheme } from '../design';
import { useLoop } from './loop';

export interface BorderBeamProps {
  children?: ReactNode;
  /** @default 300 */
  width?: number;
  /** @default 180 */
  height?: number;
  /** @default 20 */
  radius?: number;
  /** Width of the edge the beam runs along. @default 2 */
  thickness?: number;
  /** How much of a turn the beam covers, in degrees. @default 80 */
  length?: number;
  /** Milliseconds for one lap. @default 4000 */
  duration?: number;
  /** Color of the beam. Defaults to the accent. */
  color?: string;
}

export function BorderBeam({ children, width = 300, height = 180, radius = 20, thickness = 2, length = 80, duration = 4000, color }: BorderBeamProps) {
  const theme = useTheme();
  const id = `kinora-beam-${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const beam = color ?? theme['accent-9'];
  const t = useLoop(duration, { rest: 0.12 });
  const spin = useAnimatedStyle(() => ({ transform: [{ rotate: `${t.value * 360}deg` }] }));
  // A wedge from the middle, wide enough to reach every corner while it turns.
  const d = Math.ceil(Math.hypot(width, height));
  const c = d / 2;
  const at = (deg: number) => {
    const r = (deg * Math.PI) / 180;
    return { x: c + c * Math.cos(r), y: c + c * Math.sin(r) };
  };
  const head = at(-90);
  const tail = at(-90 - Math.min(170, Math.max(10, length)));
  const wedge = `M ${c} ${c} L ${tail.x} ${tail.y} A ${c} ${c} 0 0 1 ${head.x} ${head.y} Z`;
  return (
    <View style={{ width, height, borderRadius: radius, overflow: 'hidden', backgroundColor: theme['border-color'] }}>
      <Animated.View pointerEvents="none" style={[{ position: 'absolute', width: d, height: d, left: (width - d) / 2, top: (height - d) / 2 }, spin]}>
        <Svg width={d} height={d}>
          <Defs>
            <LinearGradient id={id} gradientUnits="userSpaceOnUse" x1={tail.x} y1={tail.y} x2={head.x} y2={head.y}>
              <Stop offset="0" stopColor={beam} stopOpacity={0} />
              <Stop offset="0.75" stopColor={beam} stopOpacity={0.55} />
              <Stop offset="1" stopColor={beam} stopOpacity={1} />
            </LinearGradient>
          </Defs>
          <Path d={wedge} fill={`url(#${id})`} />
        </Svg>
      </Animated.View>
      <View style={{ position: 'absolute', left: thickness, top: thickness, right: thickness, bottom: thickness, borderRadius: Math.max(0, radius - thickness), overflow: 'hidden', backgroundColor: theme['background-strong'] }}>{children}</View>
    </View>
  );
}
