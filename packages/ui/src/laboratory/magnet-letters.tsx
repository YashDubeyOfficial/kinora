/**
 * @title Magnet Letters
 * @category Interface
 * @description Big type that shies away from your finger, letter by letter, then falls back into line.
 * @tags text, spring, touch
 * @keep a slightly different spring for every letter
 */
import { usePanGesture } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useDerivedValue, useSharedValue, withSpring, type SharedValue } from 'react-native-reanimated';
import { Text, useSeriesColors, useTheme } from '../design';
import { Stage, useStage } from './kit';

export interface MagnetLettersProps {
  /** One word on each line. @default ['please', 'do not', 'touch', 'the type'] */
  lines?: string[];
  /** How far a letter runs, in points. @default 90 */
  force?: number;
}

export function MagnetLetters({ lines = ['please', 'do not', 'touch', 'the type'], force = 90 }: MagnetLettersProps) {
  const theme = useTheme();
  const series = useSeriesColors();
  const [size, onLayout] = useStage();
  const x = useSharedValue(-999);
  const y = useSharedValue(-999);
  const pan = usePanGesture({
    minDistance: 0,
    onBegin: (e) => {
      'worklet';
      x.value = e.x;
      y.value = e.y;
    },
    onUpdate: (e) => {
      'worklet';
      x.value = e.x;
      y.value = e.y;
    },
    onFinalize: () => {
      'worklet';
      x.value = -999;
      y.value = -999;
    },
  });
  const longest = Math.max(...lines.map((l) => l.length));
  const cell = Math.min((size.width - 40) / longest, (size.height - 160) / (lines.length * 1.75));
  const left = (size.width - longest * cell) / 2;
  const tall = cell * 1.75;
  const top = (size.height - lines.length * tall) / 2;
  return (
    <Stage onLayout={onLayout} gesture={pan} label={`${lines.join(' ')}. Drag over the letters.`} background={theme.background}>
      {size.width > 0
        ? lines.flatMap((line, row) =>
            [...line].map((letter, i) =>
              letter === ' ' ? null : (
                <Letter key={`${row}-${i}`} {...{ letter, x, y, force, cell, tall }} cx={left + (i + 0.5) * cell + ((longest - line.length) * cell) / 2} cy={top + (row + 0.5) * tall} seed={row * 7 + i} color={row === 2 ? series[0] : theme.color} />
              ),
            ),
          )
        : null}
    </Stage>
  );
}

interface LetterProps {
  letter: string;
  x: SharedValue<number>;
  y: SharedValue<number>;
  force: number;
  cell: number;
  tall: number;
  cx: number;
  cy: number;
  seed: number;
  color: string;
}

function Letter({ letter, x, y, force, cell, tall, cx, cy, seed, color }: LetterProps) {
  const push = useDerivedValue(() => {
    const [dx, dy] = [cx - x.value, cy - y.value];
    const d = Math.hypot(dx, dy) || 1;
    const k = Math.exp(-(d * d) / 11000) * force;
    return [(dx / d) * k, (dy / d) * k, k / force];
  });
  const config = { mass: 1, stiffness: 150 + ((seed * 37) % 90), damping: 9 + ((seed * 13) % 6) };
  const tx = useDerivedValue(() => withSpring(push.value[0], config));
  const ty = useDerivedValue(() => withSpring(push.value[1], config));
  const near = useDerivedValue(() => withSpring(push.value[2], config));
  const side = seed % 2 ? 1 : -1;
  const style = useAnimatedStyle(() => ({ transform: [{ translateX: tx.value }, { translateY: ty.value }, { rotate: `${tx.value * 0.7 + near.value * 24 * side}deg` }, { scale: Math.max(0.3, 1 - near.value * 0.35) }] }));
  return (
    <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: cx - cell, top: cy - tall / 2, width: cell * 2, height: tall, alignItems: 'center', justifyContent: 'center' }, style]}>
      <Text fontFamily="heading" fontWeight="700" color={color} style={{ fontSize: cell * 1.5, lineHeight: tall }}>{letter}</Text>
    </Animated.View>
  );
}
