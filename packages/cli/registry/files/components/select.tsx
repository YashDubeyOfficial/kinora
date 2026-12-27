/**
 * @title Select
 * @category Inputs
 * @description A field that opens into its own list. Slide down the options without lifting your finger, then let go.
 * @tags gesture, spring
 * @keep the list growing out of the field, and the highlight following a held finger
 */
import { useState } from 'react';
import { Pressable, View as RNView } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { useAnimatedReaction, useAnimatedStyle, useDerivedValue, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { spring, Text, useConfig, useTheme } from '../design';
import { Icon } from './icon';

export interface SelectProps<T extends string = string> {
  options: readonly { value: T; label: string }[];
  value: T | null;
  onValueChange?: (value: T) => void;
  /** Shown while nothing is chosen. @default 'Choose one' */
  placeholder?: string;
  /** Spoken name for screen readers. */
  label?: string;
}

const ROW = 44;

export function Select<T extends string>({ options, value, onValueChange, placeholder = 'Choose one', label }: SelectProps<T>) {
  const theme = useTheme();
  const { tokens } = useConfig();
  const [open, setOpen] = useState(false);
  const [over, setOver] = useState(-1);
  const at = useDerivedValue(() => withSpring(open ? 1 : 0, spring(open ? 'snappy' : 'quicker')));
  const finger = useSharedValue(-1);
  const total = options.length * ROW + 12;
  const chosen = options.find((o) => o.value === value);
  const pick = (i: number) => {
    setOver(-1);
    if (i < 0 || i >= options.length) return;
    onValueChange?.(options[i].value);
    setOpen(false);
  };
  useAnimatedReaction(
    () => finger.value,
    (now, before) => {
      if (now !== before) scheduleOnRN(setOver, now);
    },
  );
  const pan = usePanGesture({
    enabled: open,
    minDistance: 0,
    onUpdate: (e) => {
      'worklet';
      const row = Math.floor((e.y - 6) / 44);
      finger.value = row >= 0 && row < options.length ? row : -1;
    },
    onDeactivate: () => {
      'worklet';
      const row = finger.value;
      finger.value = -1;
      scheduleOnRN(pick, row);
    },
  });
  const list = useAnimatedStyle(() => ({ opacity: Math.min(1, at.value * 2.5), height: 20 + (total - 20) * Math.max(0, at.value), transform: [{ translateY: -6 * (1 - at.value) }] }));
  const turn = useAnimatedStyle(() => ({ transform: [{ rotate: `${at.value * 180}deg` }] }));
  const mark = useAnimatedStyle(() => ({ opacity: withTiming(over >= 0 ? 1 : 0, { duration: 90 }), transform: [{ translateY: withSpring(Math.max(0, over) * ROW, spring('quickest')) }] }));
  return (
    <RNView style={{ width: '100%', zIndex: open ? 30 : 0 }}>
      <Pressable
        onPress={() => setOpen((o) => !o)}
        accessibilityRole="combobox"
        accessibilityLabel={label}
        accessibilityState={{ expanded: open }}
        accessibilityValue={{ text: chosen?.label ?? placeholder }}
        style={{ height: 50, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, borderRadius: tokens.radius['4'], borderWidth: 1.5, borderColor: open ? theme['accent-9'] : theme['border-color-hover'], backgroundColor: theme['background-strong'] }}
      >
        <Text grow={1} color={chosen ? 'color' : 'muted'}>{chosen?.label ?? placeholder}</Text>
        <Animated.View style={turn}><Icon name="chevron-down" size={18} color="muted" /></Animated.View>
      </Pressable>
      <GestureDetector gesture={pan}>
        <Animated.View pointerEvents={open ? 'auto' : 'none'} accessibilityElementsHidden={!open} style={[{ position: 'absolute', top: 56, left: 0, right: 0, padding: 6, borderRadius: tokens.radius['5'], borderWidth: 1, borderColor: theme['border-color'], backgroundColor: theme['background-strong'], overflow: 'hidden', boxShadow: `0 18px 40px -14px ${theme['shadow-color']}` }, list]}>
          <Animated.View style={[{ position: 'absolute', left: 6, right: 6, top: 6, height: ROW, borderRadius: tokens.radius['3'], backgroundColor: theme['color-3'] }, mark]} />
          {options.map((o, i) => (
            <RNView key={o.value} accessible={open} accessibilityRole="menuitem" accessibilityState={{ selected: o.value === value }} accessibilityActions={[{ name: 'activate' }]} onAccessibilityAction={() => pick(i)} style={{ height: ROW, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 10 }}>
              <Text grow={1} fontWeight={o.value === value ? '600' : '400'}>{o.label}</Text>
              {o.value === value ? <Icon name="check" size={16} color="accent-9" /> : null}
            </RNView>
          ))}
        </Animated.View>
      </GestureDetector>
    </RNView>
  );
}
