/**
 * @title Ticket Tear
 * @category Interface
 * @description Pull the stub sideways. The holes give way one by one until it comes off in your hand.
 * @tags gesture, 3d, card
 * @keep the stub hinging at the last hole that still holds
 */
import { useState } from 'react';
import { View as RNView } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { FadeIn, interpolate, useAnimatedStyle, useSharedValue, withDelay, withSpring, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { Button } from '../components/button';
import { Heading, Mono, spring, Text, useTheme, View, XStack, YStack } from '../design';
import { Scenery } from './scenery';

export interface TicketTearProps {
  /** Pull needed to tear it, in points. @default 150 */
  distance?: number;
  onTear?: () => void;
}

const W = 300;
const STUB = 118;
const NOTCH = 11;

export function TicketTear({ distance = 150, onTear }: TicketTearProps) {
  const theme = useTheme();
  const [torn, setTorn] = useState(false);
  const pull = useSharedValue(0);
  const off = useSharedValue(0);
  const dx = useSharedValue(0);
  const dy = useSharedValue(0);
  const done = () => {
    setTorn(true);
    onTear?.();
  };
  const pan = usePanGesture({
    enabled: !torn,
    onUpdate: (e) => {
      'worklet';
      if (off.value > 0) {
        dx.value = e.translationX;
        dy.value = e.translationY;
        return;
      }
      pull.value = Math.min(1, Math.max(0, Math.hypot(e.translationX, Math.max(0, e.translationY)) / distance));
      if (pull.value < 1) return;
      dx.value = e.translationX;
      dy.value = e.translationY;
      off.value = withSpring(1, spring('snappy'));
    },
    onDeactivate: (e) => {
      'worklet';
      if (off.value === 0) {
        pull.value = withSpring(0, spring('bouncy'));
        return;
      }
      dx.value = withTiming(dx.value + e.velocityX * 0.4, { duration: 700 });
      dy.value = withTiming(900, { duration: 700 }, (finished) => {
        'worklet';
        if (finished) scheduleOnRN(done);
      });
    },
  });
  const reset = () => {
    setTorn(false);
    pull.value = 0;
    off.value = 0;
    dx.value = 0;
    dy.value = -40;
    dy.value = withDelay(60, withSpring(0, spring('bouncy')));
  };
  const stub = useAnimatedStyle(() => {
    // It tears from the left, so the hinge walks to the right edge.
    const hinge = interpolate(pull.value, [0, 1], [W * 0.3, W]);
    return {
      transformOrigin: [hinge, 0, 0],
      transform: [{ translateX: dx.value * off.value }, { translateY: dy.value * off.value + (off.value === 0 ? Math.min(0, dy.value) : 0) }, { rotate: `${-pull.value * 13 - off.value * 9 + dx.value * off.value * 0.04}deg` }],
    };
  });
  const main = useAnimatedStyle(() => ({ transform: [{ rotate: `${pull.value * (1 - off.value) * 1.6}deg` }, { translateY: -off.value * 8 }] }));
  const notch = (side: 'left' | 'right', edge: 'top' | 'bottom') => <RNView key={side + edge} style={{ position: 'absolute', [side]: -NOTCH, [edge]: -NOTCH, width: NOTCH * 2, height: NOTCH * 2, borderRadius: NOTCH, backgroundColor: theme.background }} />;
  return (
    <YStack flex={1} items="center" justify="center" bg="background" gap="7">
      <RNView>
        <Animated.View style={[{ width: W, borderRadius: 24, overflow: 'hidden', backgroundColor: theme['accent-9'] }, main]}>
          <View h={168}><Scenery index={0} /></View>
          <YStack p="5" gap="3">
            <Heading fontSize="8" color="on-accent">Night boat</Heading>
            <XStack justify="space-between">
              {[['Leaves', '21:40'], ['Deck', 'Upper'], ['Seat', '14C']].map(([k, v]) => <YStack key={k}><Text fontSize="2" color="on-accent" opacity={0.75}>{k}</Text><Text fontWeight="600" fontSize="5" color="on-accent">{v}</Text></YStack>)}
            </XStack>
          </YStack>
          {notch('left', 'bottom')}
          {notch('right', 'bottom')}
        </Animated.View>
        <GestureDetector gesture={pan}>
          <Animated.View accessible accessibilityLabel={torn ? 'Stub torn off' : 'Ticket stub. Pull to tear it off.'} accessibilityActions={[{ name: 'activate', label: 'Tear off' }]} onAccessibilityAction={done} style={[{ width: W, height: STUB, borderRadius: 24, overflow: 'hidden', backgroundColor: theme['accent-9'], opacity: torn ? 0 : 1 }, stub]}>
            <XStack position="absolute" top={-3} left={18} right={18} justify="space-between">{Array.from({ length: 17 }, (_, i) => <View key={i} w={6} h={6} rounded="full" bg="background" />)}</XStack>
            <XStack flex={1} items="center" justify="space-between" px="5">
              <YStack><Text color="on-accent" fontWeight="600" fontSize="5">Admit one</Text><Mono color="on-accent" opacity={0.75}>No. 004127</Mono></YStack>
              <XStack h={48} gap={3}>{[3, 1, 2, 5, 1, 3, 2, 1, 4, 2].map((w, i) => <View key={i} w={w} h={48} bg="on-accent" />)}</XStack>
            </XStack>
            {notch('left', 'top')}
            {notch('right', 'top')}
          </Animated.View>
        </GestureDetector>
        {torn ? (
          <Animated.View entering={FadeIn} style={{ position: 'absolute', bottom: 0, width: W, height: STUB, alignItems: 'center', justifyContent: 'center' }}>
            <Button look="soft" onPress={reset}>Print another</Button>
          </Animated.View>
        ) : null}
      </RNView>
      <Text color="muted">{torn ? 'Enjoy the crossing' : 'Pull the stub until it tears'}</Text>
    </YStack>
  );
}
