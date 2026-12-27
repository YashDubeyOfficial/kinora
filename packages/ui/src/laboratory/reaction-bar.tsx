/**
 * @title Reaction Bar
 * @category Interface
 * @description Hold a message, slide across the bar and let go on a reaction.
 * @tags gesture, chat, hold
 * @keep one gesture for the whole thing, from the hold to the pick
 */
import { useState } from 'react';
import { View as RNView } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { useAnimatedReaction, useAnimatedStyle, useSharedValue, withDelay, withSpring, ZoomIn, type SharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { Icon, type IconName } from '../components/icon';
import { spring, Text, useSeriesColors, useTheme, YStack } from '../design';

const CELL = 50;

export interface ReactionBarProps {
  /** @default ['heart', 'star', 'bolt', 'sun', 'moon'] */
  reactions?: IconName[];
  /** @default 'The boat leaves at six. Bring the good bread.' */
  message?: string;
  onReact?: (reaction: IconName) => void;
}

const DEFAULTS: IconName[] = ['heart', 'star', 'bolt', 'sun', 'moon'];

export function ReactionBar({ reactions = DEFAULTS, message = 'The boat leaves at six. Bring the good bread.', onReact }: ReactionBarProps) {
  const theme = useTheme();
  const series = useSeriesColors();
  const [picked, setPicked] = useState<number | null>(null);
  const open = useSharedValue(0);
  const over = useSharedValue(-1);
  const wide = reactions.length * CELL + 16;
  const choose = (i: number) => {
    setPicked((now) => (now === i ? null : i));
    onReact?.(reactions[i]);
  };
  const pan = usePanGesture({
    activateAfterLongPress: 220,
    onActivate: () => {
      'worklet';
      open.value = 1;
    },
    onUpdate: (e) => {
      'worklet';
      const i = Math.floor((e.x - 8) / CELL);
      over.value = i >= 0 && i < reactions.length && e.y > -110 && e.y < 90 ? i : -1;
    },
    onFinalize: () => {
      'worklet';
      if (open.value === 1 && over.value >= 0) scheduleOnRN(choose, over.value);
      open.value = 0;
      over.value = -1;
    },
  });
  const bar = useAnimatedStyle(() => ({ opacity: withSpring(open.value, spring('quick')), transform: [{ translateY: withSpring(open.value ? 0 : 24, spring('snappy')) }, { scale: withSpring(open.value ? 1 : 0.6, spring('snappy')) }] }));
  const bubble = useAnimatedStyle(() => ({ transform: [{ scale: withSpring(open.value ? 1.03 : 1, spring('bouncy')) }] }));
  return (
    <YStack flex={1} justify="center" px="5" bg="background">
      <GestureDetector gesture={pan}>
        <Animated.View accessible accessibilityLabel={message} accessibilityActions={reactions.map((name) => ({ name, label: `React with ${name}` }))} onAccessibilityAction={(e) => choose(reactions.indexOf(e.nativeEvent.actionName as IconName))} style={{ width: wide }}>
          <Animated.View pointerEvents="none" style={[{ position: 'absolute', bottom: '100%', marginBottom: 12, left: 0, width: wide, height: 62, borderRadius: 31, paddingHorizontal: 8, flexDirection: 'row', alignItems: 'center', backgroundColor: theme['background-strong'], boxShadow: `0 10px 30px ${theme['shadow-color']}`, transformOrigin: 'bottom left' }, bar]}>
            {reactions.map((name, i) => <Choice key={name} name={name} index={i} color={series[i]} {...{ open, over }} />)}
          </Animated.View>
          <Animated.View style={[{ padding: 18, borderRadius: 24, borderBottomLeftRadius: 6, backgroundColor: theme['color-3'], transformOrigin: 'left' }, bubble]}>
            <Text fontSize="5">{message}</Text>
          </Animated.View>
          <RNView style={{ height: 34, marginTop: -12, paddingLeft: 14 }}>
            {picked === null ? null : (
              <Animated.View key={picked} entering={ZoomIn.springify()} style={{ width: 40, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: theme['background-strong'], borderWidth: 1, borderColor: theme['border-color'] }}>
                <Icon name={reactions[picked]} size={16} color={series[picked]} filled />
              </Animated.View>
            )}
          </RNView>
        </Animated.View>
      </GestureDetector>
      <Text color="muted" mt="4">Hold the message, then slide</Text>
    </YStack>
  );
}

function Choice({ name, index, color, open, over }: { name: IconName; index: number; color: string; open: SharedValue<number>; over: SharedValue<number> }) {
  const show = useSharedValue(0);
  const big = useSharedValue(0);
  useAnimatedReaction(
    () => open.value,
    (now, was) => {
      if (now !== was) show.value = now ? withDelay(index * 34, withSpring(1, spring('bouncy'))) : withSpring(0, spring('quick'));
    },
  );
  useAnimatedReaction(
    () => (over.value === index ? 1 : over.value >= 0 ? -0.35 : 0),
    (now, was) => {
      if (now !== was) big.value = withSpring(now, spring('bouncy'));
    },
  );
  const style = useAnimatedStyle(() => ({ opacity: show.value, transform: [{ translateY: (1 - show.value) * 20 - Math.max(0, big.value) * 26 }, { scale: Math.max(0.01, show.value * (1 + big.value * 0.65)) }] }));
  return (
    <Animated.View style={[{ width: CELL, height: CELL, alignItems: 'center', justifyContent: 'center' }, style]}>
      <Icon name={name} size={28} color={color} filled />
    </Animated.View>
  );
}
