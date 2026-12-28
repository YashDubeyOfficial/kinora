/**
 * @title Rolling Words
 * @category Type
 * @description One word in a sentence keeps changing. The pill around it stretches to fit the next one.
 * @tags layout, text, loop
 * @keep the width moving at the same time as the words
 */
import { useEffect, useState } from 'react';
import Animated, { FadeOutUp, LinearTransition, SlideInDown } from 'react-native-reanimated';
import { Text, useTheme, View, XStack } from '../design';

export interface RollingWordsProps {
  /** @default 'Made for' */
  lead?: string;
  /** @default ['makers', 'night owls', 'teams of one', 'you'] */
  words?: string[];
  /** Milliseconds each word stays. @default 1900 */
  hold?: number;
}

const WORDS = ['makers', 'night owls', 'teams of one', 'you'];

export function RollingWords({ lead = 'Made for', words = WORDS, hold = 1900 }: RollingWordsProps) {
  const theme = useTheme();
  const [at, setAt] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => setAt((n) => (n + 1) % words.length), hold);
    return () => clearInterval(timer);
  }, [hold, words.length]);
  return (
    <XStack items="center" justify="center" gap="2" flexWrap="wrap" accessible accessibilityLabel={`${lead} ${words.join(', ')}`}>
      <Text fontFamily="heading" fontWeight="700" fontSize="8">{lead}</Text>
      <Animated.View layout={LinearTransition.springify().damping(18).stiffness(180)} style={{ overflow: 'hidden', borderRadius: 14, backgroundColor: theme['accent-9'] }}>
        <Animated.View key={at} entering={SlideInDown.springify().damping(17).stiffness(170)} exiting={FadeOutUp.duration(160)}>
          <View px="3" py="1"><Text fontFamily="heading" fontWeight="700" fontSize="8" color="on-accent" numberOfLines={1}>{words[at]}</Text></View>
        </Animated.View>
      </Animated.View>
    </XStack>
  );
}
