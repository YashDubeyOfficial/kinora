/**
 * @title Grid Background
 * @category Light
 * @description A quiet grid of lines or dots that fades toward the edges. Squares light up here and there, and wherever you tap.
 * @tags loop, grid, background, gesture
 * @keep the grid and the lit squares fading out together toward the edges
 */
import { useEffect, useId, useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { GestureDetector, useTapGesture } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withSequence, withTiming, type SharedValue } from 'react-native-reanimated';
import Svg, { Defs, Path, RadialGradient, Stop } from 'react-native-svg';
import { useTheme } from '../design';

export interface GridBackgroundProps {
  /** Shown in the middle, above the grid. */
  children?: ReactNode;
  /** @default 'lines' */
  pattern?: 'lines' | 'dots';
  /** Space between lines or dots. @default 32 */
  gap?: number;
  /** How strongly the grid fades toward the edges, 0 to 1. @default 0.8 */
  fade?: number;
  /** Milliseconds between squares lighting up on their own. 0 turns it off. @default 700 */
  every?: number;
}

interface Spot { x: number; y: number }
const SPARKS = 6;

export function GridBackground({ children, pattern = 'lines', gap = 32, fade = 0.8, every = 700 }: GridBackgroundProps) {
  const theme = useTheme();
  const reduced = useReducedMotion();
  const id = `kinora-grid-${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const [size, setSize] = useState({ width: 0, height: 0 });
  const { width, height } = size;
  const cols = Math.ceil(width / gap);
  const rows = Math.ceil(height / gap);
  const turn = useSharedValue(0);
  const spots = [useSharedValue<Spot>({ x: 0, y: 0 }), useSharedValue<Spot>({ x: 0, y: 0 }), useSharedValue<Spot>({ x: 0, y: 0 }), useSharedValue<Spot>({ x: 0, y: 0 }), useSharedValue<Spot>({ x: 0, y: 0 }), useSharedValue<Spot>({ x: 0, y: 0 })];
  const glows = [useSharedValue(0), useSharedValue(0), useSharedValue(0), useSharedValue(0), useSharedValue(0), useSharedValue(0)];

  const light = (col: number, row: number, strength: number) => {
    'worklet';
    const i = turn.value % SPARKS;
    turn.value += 1;
    spots[i].value = { x: col * gap, y: row * gap };
    glows[i].value = withSequence(withTiming(strength, { duration: 280 }), withDelay(500, withTiming(0, { duration: 1100 })));
  };

  useEffect(() => {
    if (reduced || !every || !cols || !rows) return;
    const timer = setInterval(() => light(Math.floor(Math.random() * cols), Math.floor(Math.random() * rows), 0.35 + Math.random() * 0.35), every);
    return () => clearInterval(timer);
    // `light` only touches shared values, so a new copy of it needs no new timer.
  }, [cols, every, gap, reduced, rows]);

  const tap = useTapGesture({
    onBegin: (e) => {
      'worklet';
      light(Math.floor(e.x / gap), Math.floor(e.y / gap), 0.9);
    },
  });

  const lines: string[] = [];
  if (pattern === 'lines') {
    for (let x = 0; x <= width; x += gap) lines.push(`M ${x + 0.5} 0 V ${height}`);
    for (let y = 0; y <= height; y += gap) lines.push(`M 0 ${y + 0.5} H ${width}`);
  } else {
    const r = Math.max(1, gap * 0.05);
    for (let x = 0; x <= width; x += gap) for (let y = 0; y <= height; y += gap) lines.push(`M ${x - r} ${y} a ${r} ${r} 0 1 0 ${r * 2} 0 a ${r} ${r} 0 1 0 ${-r * 2} 0`);
  }
  const reach = Math.hypot(width, height) / 2 || 1;
  const edge = Math.min(1, Math.max(0, fade));
  const ink = theme['color-7'];
  return (
    <GestureDetector gesture={tap}>
      <View accessible accessibilityLabel="A grid that fades toward the edges. Tap to light a square." onLayout={(e) => setSize(e.nativeEvent.layout)} style={[StyleSheet.absoluteFill, { backgroundColor: theme.background, overflow: 'hidden' }]}>
        {width ? (
          <Svg width={width} height={height} style={StyleSheet.absoluteFill} pointerEvents="none">
            <Defs>
              <RadialGradient id={id} gradientUnits="userSpaceOnUse" cx={width / 2} cy={height / 2} r={reach}>
                <Stop offset="0" stopColor={ink} stopOpacity={0.9} />
                <Stop offset="1" stopColor={ink} stopOpacity={0.9 * (1 - edge)} />
              </RadialGradient>
            </Defs>
            <Path d={lines.join(' ')} {...(pattern === 'lines' ? { stroke: `url(#${id})`, strokeWidth: 1, fill: 'none' } : { fill: `url(#${id})` })} />
          </Svg>
        ) : null}
        {spots.map((spot, i) => <Spark key={i} spot={spot} glow={glows[i]} {...{ gap, pattern, width, height, reach, edge }} />)}
        {children ? <View pointerEvents="box-none" style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center', padding: 24 }]}>{children}</View> : null}
      </View>
    </GestureDetector>
  );
}

function Spark({ spot, glow, gap, pattern, width, height, reach, edge }: { spot: SharedValue<Spot>; glow: SharedValue<number>; gap: number; pattern: 'lines' | 'dots'; width: number; height: number; reach: number; edge: number }) {
  const theme = useTheme();
  const dot = pattern === 'dots';
  const s = dot ? gap * 0.36 : gap - 1;
  const style = useAnimatedStyle(() => {
    // Squares near the edge stay as faint as the grid around them.
    const mx = spot.value.x + (dot ? 0 : gap / 2);
    const my = spot.value.y + (dot ? 0 : gap / 2);
    const away = Math.min(1, Math.hypot(mx - width / 2, my - height / 2) / reach);
    return {
      opacity: glow.value * (1 - edge * away),
      transform: [{ translateX: dot ? spot.value.x - s / 2 : spot.value.x + 1 }, { translateY: dot ? spot.value.y - s / 2 : spot.value.y + 1 }, { scale: dot ? 0.6 + glow.value : 1 }],
    };
  });
  return <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: 0, top: 0, width: s, height: s, borderRadius: dot ? s : 3, backgroundColor: theme['accent-9'] }, style]} />;
}
