/**
 * @title Typewriter
 * @category Type
 * @description Each line types itself out letter by letter, waits, then backspaces for the next. A caret blinks at the end.
 * @tags loop, text, caret
 * @keep the caret holding still while letters arrive, and blinking only while it waits
 */
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import Animated, { cancelAnimation, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withSequence, withTiming } from 'react-native-reanimated';
import { Text, useTheme } from '../design';

export interface TypewriterProps {
  /** @default ['Ship it today.', 'Make it move.', 'Keep it simple.'] */
  lines?: string[];
  /** Milliseconds for each letter typed. @default 70 */
  speed?: number;
  /** Milliseconds for each letter deleted. @default 35 */
  erase?: number;
  /** Milliseconds a finished line stays. @default 1600 */
  hold?: number;
  /** Start over after the last line. When off, the last line stays. @default true */
  loop?: boolean;
  /** @default 30 */
  size?: number;
}

const LINES = ['Ship it today.', 'Make it move.', 'Keep it simple.'];

export function Typewriter({ lines = LINES, speed = 70, erase = 35, hold = 1600, loop = true, size = 30 }: TypewriterProps) {
  const theme = useTheme();
  const reduced = useReducedMotion();
  const [at, setAt] = useState(0);
  const [count, setCount] = useState(0);
  const [back, setBack] = useState(false);
  const line = lines[at % lines.length] ?? '';
  const last = !loop && at === lines.length - 1;
  const full = count >= [...line].length;
  const waiting = (full && !back) || (back && count === 0);

  useEffect(() => {
    if (reduced) return;
    let timer: ReturnType<typeof setTimeout>;
    if (!back && !full) timer = setTimeout(() => setCount((n) => n + 1), speed);
    else if (!back && full && !last) timer = setTimeout(() => setBack(true), hold);
    else if (back && count > 0) timer = setTimeout(() => setCount((n) => n - 1), erase);
    else if (back && count === 0) timer = setTimeout(() => { setBack(false); setAt((n) => (n + 1) % lines.length); }, speed * 4);
    return () => clearTimeout(timer);
  }, [back, count, erase, full, hold, last, lines.length, reduced, speed]);

  const blink = useSharedValue(1);
  useEffect(() => {
    cancelAnimation(blink);
    blink.value = 1;
    if (waiting && !reduced) blink.value = withRepeat(withSequence(withTiming(0, { duration: 420 }), withTiming(1, { duration: 420 })), -1);
    return () => cancelAnimation(blink);
  }, [blink, reduced, waiting]);
  const caret = useAnimatedStyle(() => ({ opacity: blink.value }));

  const shown = reduced ? line : [...line].slice(0, count).join('');
  const type = { fontSize: size, lineHeight: size * 1.3 };
  return (
    <View accessible accessibilityRole="text" accessibilityLabel={lines.join(' ')} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', minHeight: size * 1.3 }}>
      <Text fontFamily="heading" fontWeight="700" style={type}>{shown || '\u200b'}</Text>
      <Animated.View style={[{ width: Math.max(2, size * 0.08), height: size * 1.05, marginLeft: size * 0.06, borderRadius: 2, backgroundColor: theme['accent-9'] }, caret]} />
    </View>
  );
}
