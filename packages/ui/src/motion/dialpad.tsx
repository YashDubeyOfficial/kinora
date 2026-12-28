/**
 * @title Dialpad
 * @category Pickers
 * @description Type a number and the contacts that match float up, one digit at a time.
 * @tags layout, filter, keys
 * @keep the digits already typed sliding over for the new one
 */
import { useState } from 'react';
import Animated, { FadeIn, FadeOut, LinearTransition, ZoomIn, ZoomOut } from 'react-native-reanimated';
import { Avatar } from '../components/avatar';
import { Icon } from '../components/icon';
import { PressScale } from '../components/shared';
import { Text, View, XStack, YStack } from '../design';

export interface DialpadProps {
  /** @default six contacts */
  contacts?: { name: string; number: string }[];
  onCall?: (number: string) => void;
}

const CONTACTS = [{ name: 'Noor Aziz', number: '5552041' }, { name: 'Leo Marsh', number: '5557730' }, { name: 'Ines Ford', number: '2045518' }, { name: 'Omar Bell', number: '7315562' }, { name: 'Tess Lund', number: '2089004' }, { name: 'Ravi Stone', number: '9047731' }];
const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'call', '0', 'back'];
const move = LinearTransition.springify().damping(18).stiffness(220);

export function Dialpad({ contacts = CONTACTS, onCall }: DialpadProps) {
  const [typed, setTyped] = useState('');
  const found = contacts.filter((c) => c.number.includes(typed)).slice(0, 3);
  const press = (key: string) => {
    if (key === 'call') onCall?.(typed);
    else setTyped((t) => (key === 'back' ? t.slice(0, -1) : (t + key).slice(0, 10)));
  };
  return (
    <YStack gap="5" items="center">
      <View h={174} w="100%" justify="flex-end">
        {found.map((c) => (
          <Animated.View key={c.name} layout={move} entering={FadeIn} exiting={FadeOut.duration(120)}>
            <XStack items="center" gap="3" py="2"><Avatar name={c.name} /><Text flex={1} fontWeight="600">{c.name}</Text><Text color="muted" fontVariant={['tabular-nums']}>{c.number}</Text></XStack>
          </Animated.View>
        ))}
      </View>
      <XStack h={48} accessible accessibilityLabel={typed || 'No number yet'}>
        {[...typed].map((d, i) => <Animated.View key={i} layout={move} entering={ZoomIn.springify().damping(13)} exiting={ZoomOut.duration(110)}><Text fontFamily="heading" fontWeight="700" fontSize="9">{d}</Text></Animated.View>)}
      </XStack>
      <XStack flexWrap="wrap" w={270} gap={15}>
        {KEYS.map((key) => (
          <PressScale key={key} to={0.84} accessibilityRole="button" accessibilityLabel={key} onPress={() => press(key)}>
            <View w={80} h={64} rounded="full" items="center" justify="center" bg={key === 'call' ? 'accent-9' : key === 'back' ? undefined : 'color-3'}>
              {key === 'call' ? <Icon name="arrow-up" color="#ffffff" /> : key === 'back' ? <Icon name="arrow-left" /> : <Text fontFamily="heading" fontWeight="600" fontSize="7">{key}</Text>}
            </View>
          </PressScale>
        ))}
      </XStack>
    </YStack>
  );
}
