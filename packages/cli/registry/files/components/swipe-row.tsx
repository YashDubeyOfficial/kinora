/**
 * @title Swipe Row
 * @category Navigation
 * @description A list row with actions behind it. Pull further and the last action takes over the whole width.
 * @tags gesture, spring, list
 * @keep the last action growing once you pass the half-way point
 */
import { useState, type ReactNode } from 'react';
import { Pressable, View as RNView } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useDerivedValue, useSharedValue, withSpring, withTiming, type SharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { readableOn, spring, Text, useTheme, type ThemeKey } from '../design';
import { Icon, type IconName } from './icon';

export interface SwipeAction {
  label: string;
  icon: IconName;
  /** A theme key or any color. */
  color: ThemeKey | (string & {});
  onPress: () => void;
}

export interface SwipeRowProps {
  /** Actions behind the row, left to right. A full swipe runs the last one. */
  actions: SwipeAction[];
  children: ReactNode;
  /** Width of each action. @default 76 */
  actionWidth?: number;
}

export function SwipeRow({ actions, children, actionWidth = 76 }: SwipeRowProps) {
  const theme = useTheme();
  const [width, setWidth] = useState(0);
  const x = useSharedValue(0);
  const start = useSharedValue(0);
  const open = actions.length * actionWidth;
  const far = Math.max(open + 30, width * 0.62);
  const run = () => actions[actions.length - 1]?.onPress();
  const pan = usePanGesture({
    activeOffsetX: [-12, 12],
    failOffsetY: [-10, 10],
    onActivate: () => {
      'worklet';
      start.value = x.value;
    },
    onUpdate: (e) => {
      'worklet';
      const raw = start.value + e.translationX;
      x.value = raw > 0 ? Math.sqrt(raw) * 1.6 : raw;
    },
    onDeactivate: (e) => {
      'worklet';
      if (-x.value > far) {
        x.value = withTiming(-width, { duration: 180 }, () => {
          'worklet';
          x.value = withSpring(0, spring('medium'));
        });
        scheduleOnRN(run);
        return;
      }
      const aim = x.value + e.velocityX * 0.1;
      x.value = withSpring(aim < -open / 2 ? -open : 0, spring('snappy'));
    },
  });
  const takeover = useDerivedValue<number>(() => withSpring(-x.value > far ? 1 : 0, spring('quick')));
  const row = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));
  return (
    <RNView onLayout={(e) => setWidth(e.nativeEvent.layout.width)} style={{ width: '100%', overflow: 'hidden' }}>
      {actions.map((a, i) => (
        <Action key={a.label} action={a} index={i} count={actions.length} x={x} takeover={takeover} onPress={() => {
          x.value = withSpring(0, spring('quick'));
          a.onPress();
        }} />
      ))}
      <GestureDetector gesture={pan}>
        <Animated.View style={[{ backgroundColor: theme['background-strong'] }, row]}>{children}</Animated.View>
      </GestureDetector>
    </RNView>
  );
}

function Action({ action, index, count, x, takeover, onPress }: { action: SwipeAction; index: number; count: number; x: SharedValue<number>; takeover: SharedValue<number>; onPress: () => void }) {
  const theme = useTheme();
  const fill = theme[action.color as ThemeKey] ?? action.color;
  const last = index === count - 1;
  const style = useAnimatedStyle(() => {
    const total = Math.max(0, -x.value);
    const each = total / count;
    const share = last ? each + (total - each) * takeover.value : each * (1 - takeover.value);
    const after = last ? 0 : (count - 1 - index) * each + (total - each - (count - 1 - index) * each) * takeover.value;
    return { width: share + 1, right: after };
  });
  return (
    <Animated.View style={[{ position: 'absolute', top: 0, bottom: 0, backgroundColor: fill, overflow: 'hidden' }, style]}>
      <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={action.label} style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 3, minWidth: 64 }}>
        <Icon name={action.icon} size={19} color={readableOn(fill)} />
        <Text fontSize="1" fontWeight="600" style={{ color: readableOn(fill) }} numberOfLines={1}>{action.label}</Text>
      </Pressable>
    </Animated.View>
  );
}
