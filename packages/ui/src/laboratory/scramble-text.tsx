/**
 * @title Scramble Text
 * @category Drawing
 * @description Letters flicker through nonsense and settle into the message from left to right. Tap for the next one.
 * @tags text, type, touch
 * @keep a fixed width letter, so nothing jumps while it settles
 */
import { useEffect, useState } from 'react';
import { Pressable } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { Text, useTheme, View, XStack, YStack } from '../design';
import { useStage } from './kit';

const LINES = ['MEET ME WHERE THE RIVER BENDS', 'BRING NOTHING BUT A LANTERN', 'THE PASSWORD IS MARZIPAN', 'BURN THIS AFTER READING IT'];
const NOISE = '#%&/\\<>[]{}=+*?0123456789';

export interface ScrambleTextProps {
  messages?: string[];
  /** Letters settled each second. @default 22 */
  speed?: number;
}

export function ScrambleText({ messages = LINES, speed = 22 }: ScrambleTextProps) {
  const theme = useTheme();
  const reduced = useReducedMotion();
  const [size, onLayout] = useStage();
  const [at, setAt] = useState(0);
  const [tick, setTick] = useState(0);
  const text = messages[at % messages.length];
  const settled = reduced ? text.length : tick * 0.045 * speed - 4;
  const done = settled >= text.length;
  useEffect(() => {
    if (done) return;
    const timer = setTimeout(() => setTick((t) => t + 1), 45);
    return () => clearTimeout(timer);
  }, [done, tick]);
  const next = () => {
    setAt((n) => n + 1);
    setTick(0);
  };
  const cell = Math.min(30, (size.width - 48) / 11);
  let index = 0;
  return (
    <Pressable onPress={next} accessibilityRole="button" accessibilityLabel={`${text}. Tap for the next message.`} onLayout={onLayout} style={{ flex: 1, justifyContent: 'center', paddingHorizontal: 24, backgroundColor: theme.background }}>
      <YStack gap="1" minH={cell * 1.7 * 4}>
        <XStack flexWrap="wrap">
          {size.width > 0 ? text.split(' ').map((word, w) => {
            const start = index;
            index += word.length + 1;
            return (
              <XStack key={`${at}-${w}`} mr={cell}>
                {[...word].map((letter, i) => {
                  const k = start + i;
                  const fixed = k < settled;
                  // Letters far ahead have not started yet.
                  const seen = fixed || k < settled + 14;
                  return (
                    <View key={i} w={cell} h={cell * 1.7} items="center" justify="center">
                      <Text fontFamily="mono" fontWeight="600" style={{ fontSize: cell * 1.35, lineHeight: cell * 1.7, color: fixed ? theme.color : theme['accent-9'], opacity: seen ? 1 : 0 }}>{fixed ? letter : NOISE[(k * 7 + tick * 11 + ((k * tick) % 5)) % NOISE.length]}</Text>
                    </View>
                  );
                })}
              </XStack>
            );
          }) : null}
        </XStack>
      </YStack>
      <View position="absolute" left={0} right={0} bottom={44} items="center"><Text fontSize="3" color="muted">Tap for the next message</Text></View>
    </Pressable>
  );
}
