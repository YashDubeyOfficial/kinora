/**
 * @title Lyric Lines
 * @category Interface
 * @description Words that keep time with a song. The line being sung comes forward, and tapping another jumps to it.
 * @tags music, text, spring
 * @keep the lines further away arriving a touch later
 */
import { useEffect, useState } from 'react';
import { Pressable, type LayoutChangeEvent } from 'react-native';
import Animated, { useAnimatedStyle, useDerivedValue, withDelay, withSpring, withTiming } from 'react-native-reanimated';
import { spring, Text, useTheme, View } from '../design';
import { useStage } from './kit';

const LINES = ['The last train hums below the street', 'You left a lamp on in the hall', 'I count the windows, one by one', 'And none of them are ours at all', 'So hold the door', 'Hold it a little while', 'The city folds its paper wings', 'We walk the long way home and smile', 'Oh, let the morning find us late', 'With coffee cold and shoes untied', 'The day can wait', 'The day can wait outside'];

export interface LyricLinesProps {
  lines?: string[];
  /** Seconds for each line. @default 2.6 */
  pace?: number;
}

export function LyricLines({ lines = LINES, pace = 2.6 }: LyricLinesProps) {
  const theme = useTheme();
  const [size, onLayout] = useStage();
  const [at, setAt] = useState(0);
  const [tops, setTops] = useState<number[]>([]);
  useEffect(() => {
    const timer = setTimeout(() => setAt((n) => (n + 1) % lines.length), pace * 1000);
    return () => clearTimeout(timer);
  }, [at, lines.length, pace]);
  const place = (i: number, e: LayoutChangeEvent) => {
    const { y } = e.nativeEvent.layout;
    setTops((t) => {
      if (t[i] === y) return t;
      const next = [...t];
      next[i] = y;
      return next;
    });
  };
  return (
    <View flex={1} overflow="hidden" onLayout={onLayout} style={{ backgroundColor: theme['accent-9'] }}>
      <View px="6" style={{ paddingTop: size.height * 0.3 }}>
        {lines.map((line, i) => <Line key={i} text={line} far={i - at} shift={-(tops[at] ?? 0) + size.height * 0.3} onLayout={(e) => place(i, e)} onPress={() => setAt(i)} />)}
      </View>
    </View>
  );
}

function Line({ text, far, shift, onLayout, onPress }: { text: string; far: number; shift: number; onLayout: (e: LayoutChangeEvent) => void; onPress: () => void }) {
  const y = useDerivedValue(() => withDelay(Math.max(0, Math.min(6, far + 1)) * 36, withSpring(shift, spring('medium'))));
  const on = useDerivedValue(() => withTiming(far === 0 ? 1 : 0, { duration: 340 }));
  const dim = useDerivedValue(() => withTiming(Math.max(0.12, 0.5 - Math.abs(far) * 0.09), { duration: 340 }));
  const style = useAnimatedStyle(() => ({ opacity: dim.value + (1 - dim.value) * on.value, transform: [{ translateY: y.value }, { scale: 0.93 + on.value * 0.07 }] }));
  return (
    <Animated.View onLayout={onLayout} style={[{ transformOrigin: 'left center' }, style]}>
      <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={text} aria-selected={far === 0} style={{ paddingVertical: 11 }}>
        <Text fontFamily="heading" fontWeight="700" fontSize="8" color="on-accent">{text}</Text>
      </Pressable>
    </Animated.View>
  );
}
