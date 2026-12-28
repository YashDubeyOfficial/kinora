/**
 * @title Passcode Pad
 * @category Controls
 * @description Round keys and four dots. A wrong code shakes its head, the right one opens the lock.
 * @tags keypad, state
 * @keep the shake done before the dots empty, so you see what was wrong
 */
import { useState } from 'react';
import { Pressable } from 'react-native';
import Animated, { useAnimatedStyle, useDerivedValue, useSharedValue, withDelay, withSequence, withSpring, withTiming, ZoomIn } from 'react-native-reanimated';
import { Icon } from '../components/icon';
import { PressScale } from '../components/shared';
import { Middle } from '../components/panes';
import { Heading, spring, Text, useTheme, View, XStack, YStack, useScreen } from '../design';

export interface PasscodePadProps {
  /** Check it on your server instead with `onCheck`. @default '1234' */
  code?: string;
  /** Return true to open the lock. */
  onCheck?: (code: string) => boolean | Promise<boolean>;
}

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'back'];

export function PasscodePad({ code = '1234', onCheck }: PasscodePadProps) {
  const { posture, width, height } = useScreen();
  const theme = useTheme();
  const [typed, setTyped] = useState('');
  const [state, setState] = useState<'idle' | 'wrong' | 'open'>('idle');
  const shake = useSharedValue(0);
  const length = code.length;
  const press = async (key: string) => {
    if (state !== 'idle') return;
    if (key === 'back') return setTyped((t) => t.slice(0, -1));
    const next = typed + key;
    if (next.length > length) return;
    setTyped(next);
    if (next.length < length) return;
    const right = await (onCheck ? onCheck(next) : next === code);
    setState(right ? 'open' : 'wrong');
    if (right) return;
    shake.value = withSequence(withTiming(-14, { duration: 60 }), withTiming(12, { duration: 80 }), withTiming(-8, { duration: 80 }), withSpring(0, spring('bouncy')));
    setTimeout(() => {
      setTyped('');
      setState('idle');
    }, 560);
  };
  const row = useAnimatedStyle(() => ({ transform: [{ translateX: shake.value }] }));
  const open = state === 'open';
  // Half folded and upright, there is only the lower half to fit in.
  const short = posture === 'half' && height > width;
  return (
    <Middle gap={short ? '4' : '7'}>
      <YStack items="center" gap="3">
        {short ? null : (
          <Animated.View key={open ? 'open' : 'shut'} entering={ZoomIn.springify().damping(12)}>
            <View w={64} h={64} rounded="full" items="center" justify="center" bg={open ? 'accent-9' : 'color-3'}>
              <Icon name={open ? 'check' : 'lock'} size={28} color={open ? theme['on-accent'] : theme.color} />
            </View>
          </Animated.View>
        )}
        <Heading fontSize="7">{open ? 'Welcome back' : state === 'wrong' ? 'Not that one' : 'Enter your code'}</Heading>
      </YStack>
      <Animated.View accessible accessibilityLiveRegion="polite" accessibilityLabel={`${typed.length} of ${length} entered`} style={[{ flexDirection: 'row', gap: 18, height: 18 }, row]}>
        {Array.from({ length }, (_, i) => <Dot key={i} index={i} on={i < typed.length} color={state === 'wrong' ? theme.critical : theme['accent-9']} open={open} />)}
      </Animated.View>
      <XStack flexWrap="wrap" w={276} gap={18}>
        {KEYS.map((key, i) =>
          key === '' ? <View key={i} w={80} h={short ? 60 : 72} /> : (
            <PressScale key={i} to={0.86} disabled={open} onPress={() => void press(key)} accessibilityRole="button" accessibilityLabel={key === 'back' ? 'Delete' : key}>
              <View w={80} h={short ? 60 : 72} rounded="full" items="center" justify="center" bg={key === 'back' ? undefined : 'color-3'} opacity={open ? 0.4 : 1}>
                {key === 'back' ? <Icon name="arrow-left" size={24} /> : <Text fontFamily="heading" fontWeight="600" fontSize="8">{key}</Text>}
              </View>
            </PressScale>
          ),
        )}
      </XStack>
      <Pressable accessibilityRole="button" disabled={!open} onPress={() => { setTyped(''); setState('idle'); }} hitSlop={10}>
        <Text color="muted">{open ? 'Lock it again' : `Hint: it is ${code}`}</Text>
      </Pressable>
    </Middle>
  );
}

function Dot({ index, on, open, color }: { index: number; on: boolean; open: boolean; color: string }) {
  const theme = useTheme();
  const fill = useDerivedValue(() => withSpring(on ? 1 : 0, spring('bouncy')));
  const hop = useDerivedValue(() => (open ? withDelay(index * 70, withSequence(withTiming(-14, { duration: 140 }), withSpring(0, spring('superBouncy')))) : 0));
  const box = useAnimatedStyle(() => ({ transform: [{ translateY: hop.value }] }));
  const dot = useAnimatedStyle(() => ({ transform: [{ scale: Math.max(0, fill.value) }] }));
  return (
    <Animated.View style={[{ width: 18, height: 18, borderRadius: 9, backgroundColor: theme['color-5'] }, box]}>
      <Animated.View style={[{ flex: 1, borderRadius: 9, backgroundColor: color }, dot]} />
    </Animated.View>
  );
}
