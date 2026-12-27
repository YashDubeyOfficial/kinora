/**
 * @title Radial Menu
 * @category Interface
 * @description Press the button and slide to an action without lifting. A tap opens it and leaves it open.
 * @tags gesture, menu
 * @keep one gesture for open, aim and pick
 */
import { useState } from 'react';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { interpolate, useAnimatedStyle, useSharedValue, withSpring, type SharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { Icon, type IconName } from '../components/icon';
import { spring, Text, useTheme, View, YStack } from '../design';

const REACH = 128;
const DOT = 58;

export interface RadialMenuProps {
  /** Two to six actions work best. */
  actions?: readonly { icon: IconName; label: string }[];
  onSelect?: (index: number) => void;
}

const ACTIONS = [
  { icon: 'camera', label: 'Photo' },
  { icon: 'mic', label: 'Voice' },
  { icon: 'pin', label: 'Place' },
  { icon: 'send', label: 'Send' },
  { icon: 'heart', label: 'Like' },
] as const;

export function RadialMenu({ actions = ACTIONS, onSelect }: RadialMenuProps) {
  const theme = useTheme();
  const open = useSharedValue(0);
  const aim = useSharedValue(-1);
  const wasOpen = useSharedValue(false);
  const moved = useSharedValue(false);
  const [picked, setPicked] = useState<number | null>(null);
  const n = actions.length;
  const pick = (i: number) => {
    setPicked(i);
    onSelect?.(i);
  };
  const find = (x: number, y: number) => {
    'worklet';
    if (Math.hypot(x, y) < 52) return -1;
    let best = -1;
    let near = 0.45;
    for (let i = 0; i < n; i++) {
      const a = Math.PI + (Math.PI * (i + 0.5)) / n;
      const d = Math.abs(Math.atan2(Math.sin(Math.atan2(y, x) - a), Math.cos(Math.atan2(y, x) - a)));
      if (d < near) {
        near = d;
        best = i;
      }
    }
    return best;
  };
  const pan = usePanGesture({
    minDistance: 0,
    onBegin: () => {
      'worklet';
      wasOpen.value = open.value > 0.5;
      moved.value = false;
      open.value = withSpring(1, spring('bouncy'));
    },
    onUpdate: (e) => {
      'worklet';
      aim.value = find(e.translationX, e.translationY);
      if (Math.hypot(e.translationX, e.translationY) > 12) moved.value = true;
    },
    onFinalize: () => {
      'worklet';
      if (aim.value >= 0) scheduleOnRN(pick, aim.value);
      if (moved.value || wasOpen.value) open.value = withSpring(0, spring('quick'));
      aim.value = -1;
    },
  });
  const plus = useAnimatedStyle(() => ({ transform: [{ rotate: `${open.value * 135}deg` }, { scale: interpolate(open.value, [0, 1], [1, 0.86]) }] }));
  const ring = useAnimatedStyle(() => ({ opacity: open.value * 0.9, transform: [{ scale: 0.3 + open.value * 0.7 }] }));
  return (
    <YStack flex={1} items="center" justify="flex-end" pb={96} bg="background">
      <Text fontFamily="heading" fontSize="8" fontWeight="700">{picked === null ? 'Press and slide' : actions[picked].label}</Text>
      <View h={190} />
      <View w={72} h={72} items="center" justify="center">
        <Animated.View pointerEvents="none" style={[{ position: 'absolute', width: (REACH + 44) * 2, height: (REACH + 44) * 2, borderRadius: REACH + 44, backgroundColor: theme['color-2'] }, ring]} />
        {actions.map((a, i) => (
          <Item key={a.label} icon={a.icon} label={a.label} angle={Math.PI + (Math.PI * (i + 0.5)) / n} index={i} open={open} aim={aim} onPress={() => { pick(i); open.value = withSpring(0, spring('quick')); }} />
        ))}
        <GestureDetector gesture={pan}>
          <Animated.View accessible accessibilityRole="button" accessibilityLabel="Open menu" style={[{ width: 72, height: 72, borderRadius: 36, backgroundColor: theme['accent-9'], alignItems: 'center', justifyContent: 'center' }, plus]}>
            <Icon name="plus" size={30} color="on-accent" />
          </Animated.View>
        </GestureDetector>
      </View>
    </YStack>
  );
}

interface ItemProps {
  icon: IconName;
  label: string;
  angle: number;
  index: number;
  open: SharedValue<number>;
  aim: SharedValue<number>;
  onPress: () => void;
}

function Item({ icon, label, angle, index, open, aim, onPress }: ItemProps) {
  const theme = useTheme();
  const style = useAnimatedStyle(() => {
    const hot = aim.value === index;
    // Later items start later, so the fan opens from left to right.
    const t = Math.max(0, open.value * (1 + index * 0.12) - index * 0.12);
    return {
      opacity: Math.min(1, t * 1.6),
      backgroundColor: withSpring(hot ? theme['accent-9'] : theme['background-strong'], spring('quickest')),
      transform: [{ translateX: Math.cos(angle) * REACH * t }, { translateY: Math.sin(angle) * REACH * t }, { scale: withSpring(hot ? 1.25 : 1, spring('bouncy')) }],
    };
  });
  return (
    <Animated.View style={[{ position: 'absolute', width: DOT, height: DOT, borderRadius: DOT / 2, borderWidth: 1, borderColor: theme['border-color'] }, style]}>
      <View flex={1} items="center" justify="center" accessibilityRole="button" accessibilityLabel={label} onPress={onPress}><Icon name={icon} /></View>
    </Animated.View>
  );
}
