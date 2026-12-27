/**
 * @title Loading Button
 * @category Interface
 * @description Shrinks to a ring while it works, then opens again with the answer.
 * @tags button, morph, state
 * @keep the same view all the way through, so nothing jumps
 */
import { useEffect, useState } from 'react';
import Animated, { FadeInDown, FadeOutUp, interpolateColor, useAnimatedStyle, useDerivedValue, withSpring, withTiming } from 'react-native-reanimated';
import { Icon } from '../components/icon';
import { PressScale } from '../components/shared';
import { Spinner } from '../components/spinner';
import { spring, Text, useTheme, YStack } from '../design';

type State = 'idle' | 'busy' | 'done' | 'failed';

export interface LoadingButtonProps {
  /** @default 'Send payment' */
  label?: string;
  /** Your work. Resolve for a tick, reject for a cross. */
  onPress?: () => Promise<unknown>;
}

const wait = () => new Promise((resolve) => setTimeout(resolve, 1700));

export function LoadingButton({ label = 'Send payment', onPress = wait }: LoadingButtonProps) {
  const theme = useTheme();
  const [state, setState] = useState<State>('idle');
  useEffect(() => {
    if (state !== 'done' && state !== 'failed') return;
    const timer = setTimeout(() => setState('idle'), 1800);
    return () => clearTimeout(timer);
  }, [state]);
  const run = async () => {
    if (state !== 'idle') return;
    setState('busy');
    await onPress().then(() => setState('done'), () => setState('failed'));
  };
  const width = useDerivedValue(() => withSpring(state === 'busy' ? 64 : state === 'idle' ? 250 : 170, spring('bouncy')));
  const tone = useDerivedValue(() => withTiming(state === 'done' ? 1 : state === 'failed' ? 2 : 0, { duration: 240 }));
  const box = useAnimatedStyle(() => ({ width: width.value, backgroundColor: interpolateColor(tone.value, [0, 1, 2], [theme['accent-9'], theme.good, theme.critical]) }));
  return (
    <YStack flex={1} items="center" justify="center" bg="background">
      <PressScale onPress={run} accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ busy: state === 'busy' }}>
        <Animated.View style={[{ height: 64, borderRadius: 32, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }, box]}>
          <Animated.View key={state} entering={FadeInDown.springify().damping(20).stiffness(260)} exiting={FadeOutUp.duration(140)} style={{ position: 'absolute', flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            {state === 'busy' ? <Spinner color={theme['on-accent']} /> : state === 'idle' ? <Text fontSize="5" fontWeight="600" color="on-accent" numberOfLines={1}>{label}</Text> : (
              <>
                <Icon name={state === 'done' ? 'check' : 'close'} color="#ffffff" strokeWidth={2.6} />
                <Text fontSize="5" fontWeight="600" color="#ffffff">{state === 'done' ? 'Sent' : 'Try again'}</Text>
              </>
            )}
          </Animated.View>
        </Animated.View>
      </PressScale>
    </YStack>
  );
}
