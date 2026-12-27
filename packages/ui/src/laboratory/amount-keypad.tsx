/**
 * @title Amount Keypad
 * @category Interface
 * @description Digits that drop in as you type, slide over for the next one and shake when it is too much.
 * @tags input, money, layout
 * @keep every digit keyed by its place, so only the new one moves
 */
import { useState } from 'react';
import Animated, { FadeOut, LinearTransition, useAnimatedStyle, useSharedValue, withSequence, withSpring, withTiming, ZoomIn } from 'react-native-reanimated';
import { Icon } from '../components/icon';
import { PressScale } from '../components/shared';
import { spring, Text, useTheme, View, XStack, YStack } from '../design';

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', 'back'];

export interface AmountKeypadProps {
  /** The most you can enter. @default 9999 */
  limit?: number;
  /** @default '$' */
  currency?: string;
  onChange?: (amount: number) => void;
}

export function AmountKeypad({ limit = 9999, currency = '$', onChange }: AmountKeypadProps) {
  const theme = useTheme();
  const [text, setText] = useState('24');
  const shake = useSharedValue(0);
  const press = (key: string) => {
    let next = text;
    if (key === 'back') next = text.slice(0, -1) || '0';
    else if (key === '.') next = text.includes('.') ? '' : `${text}.`;
    else next = text === '0' ? key : text + key;
    if (!next || Number(next) > limit || /\.\d{3}/.test(next)) {
      shake.value = withSequence(withTiming(-9, { duration: 45 }), withTiming(9, { duration: 90 }), withTiming(-6, { duration: 80 }), withSpring(0, spring('superBouncy')));
      return;
    }
    setText(next);
    onChange?.(Number(next));
  };
  const row = useAnimatedStyle(() => ({ transform: [{ translateX: shake.value }] }));
  const whole = text.split('.')[0].length;
  return (
    <YStack flex={1} bg="background" px="5" pb="9" justify="flex-end" gap="8">
      <Animated.View accessible accessibilityLabel={`${currency}${text}`} accessibilityLiveRegion="polite" style={[{ flexDirection: 'row', justifyContent: 'center', alignItems: 'center', height: 90 }, row]}>
        <Animated.View layout={LinearTransition.springify()}><Text fontFamily="heading" fontWeight="700" fontSize="9" color="muted">{currency}</Text></Animated.View>
        {[...text].map((digit, i) => (
          <Animated.View key={i} layout={LinearTransition.springify()} entering={ZoomIn.springify()} exiting={FadeOut.duration(90)} style={{ flexDirection: 'row' }}>
            {i > 0 && i < whole && (whole - i) % 3 === 0 ? <Text fontFamily="heading" fontWeight="700" fontSize="11">,</Text> : null}
            <Text fontFamily="heading" fontWeight="700" fontSize="11">{digit}</Text>
          </Animated.View>
        ))}
      </Animated.View>
      <XStack flexWrap="wrap">
        {KEYS.map((key) => (
          <View key={key} w="33.33%" p="1">
            <PressScale to={0.9} onPress={() => press(key)} accessibilityRole="button" accessibilityLabel={key === 'back' ? 'Delete' : key === '.' ? 'Point' : key} style={{ height: 66, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: theme['color-3'] }}>
              {key === 'back' ? <Icon name="arrow-left" size={24} /> : <Text fontSize="8" fontWeight="500">{key}</Text>}
            </PressScale>
          </View>
        ))}
      </XStack>
    </YStack>
  );
}
