/**
 * @title Splash Word
 * @category Onboarding
 * @description A name spells itself out, then a dot grows until it becomes the first screen.
 * @tags text, intro, stagger
 * @keep the dot being part of the word before it takes over
 */
import { useEffect, useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, useAnimatedStyle, useSharedValue, withDelay, withSpring, withTiming, type SharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { ease, Heading, spring, Text, useTheme, YStack } from '../design';

export interface SplashWordProps {
  /** @default 'harbor' */
  word?: string;
  /** What the dot opens onto. */
  children?: ReactNode;
  onDone?: () => void;
}

export function SplashWord({ word = 'harbor', children, onDone }: SplashWordProps) {
  const theme = useTheme();
  const [run, setRun] = useState(0);
  const [done, setDone] = useState(false);
  const letters = [...word];
  const t = useSharedValue(0);
  const dot = useSharedValue(0);
  const open = useSharedValue(0);
  useEffect(() => {
    const finish = () => {
      setDone(true);
      onDone?.();
    };
    setDone(false);
    t.value = 0;
    dot.value = 0;
    open.value = 0;
    t.value = withDelay(250, withTiming(1, { duration: 700 + letters.length * 60, easing: ease.out }));
    dot.value = withDelay(1050, withSpring(1, spring('superBouncy')));
    open.value = withDelay(1900, withTiming(1, { duration: 720, easing: ease.inOut }, (ended) => {
      'worklet';
      if (ended) scheduleOnRN(finish);
    }));
  }, [dot, letters.length, onDone, open, run, t]);
  const ball = useAnimatedStyle(() => ({ transform: [{ translateY: (1 - dot.value) * -160 }, { scale: Math.min(1, dot.value * 2) * (1 + open.value * 130) }] }));
  return (
    <Pressable accessibilityLabel="Play again" onPress={() => setRun((n) => n + 1)} style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center', overflow: 'hidden', backgroundColor: theme.background }]}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end' }}>
        {letters.map((l, i) => <Letter key={i} letter={l} t={t} at={i / letters.length} />)}
        <Animated.View style={[{ width: 14, height: 14, borderRadius: 7, marginBottom: 14, marginLeft: 5, backgroundColor: theme['accent-9'] }, ball]} />
      </View>
      {done ? <Animated.View entering={FadeIn.duration(260)} style={[StyleSheet.absoluteFill, { justifyContent: 'center', padding: 32 }]}>{children ?? <YStack gap="2"><Heading level={1} color="on-accent">Welcome aboard</Heading><Text color="on-accent">Tap to watch it again</Text></YStack>}</Animated.View> : null}
    </Pressable>
  );
}

function Letter({ letter, t, at }: { letter: string; t: SharedValue<number>; at: number }) {
  const style = useAnimatedStyle(() => {
    const p = Math.max(0, Math.min(1, (t.value - at * 0.6) / 0.4));
    return { opacity: p, transform: [{ translateY: (1 - p) * 50 }] };
  });
  return <Animated.View style={style}><Text fontFamily="heading" fontWeight="700" style={{ fontSize: 58, lineHeight: 70 }}>{letter}</Text></Animated.View>;
}
