/**
 * @title Radio Group
 * @category Inputs
 * @description One choice from a list of rows. The dot springs in and a soft panel slides to the chosen row.
 * @tags spring, layout
 * @keep the panel moving between rows instead of fading
 */
import { useEffect, useState } from 'react';
import { Pressable, View as RNView } from 'react-native';
import Animated, { useAnimatedStyle, useDerivedValue, useSharedValue, withSpring } from 'react-native-reanimated';
import { alpha, spring, Text, useConfig, useTheme } from '../design';

export interface RadioGroupProps<T extends string = string> {
  options: readonly { value: T; label: string; description?: string }[];
  value: T;
  onValueChange?: (value: T) => void;
  /** Spoken name for screen readers. */
  label?: string;
}

export function RadioGroup<T extends string>({ options, value, onValueChange, label }: RadioGroupProps<T>) {
  const theme = useTheme();
  const { tokens } = useConfig();
  const [rows, setRows] = useState<Record<string, { y: number; height: number }>>({});
  const y = useSharedValue(0);
  const height = useSharedValue(0);
  const ready = useSharedValue(0);
  const row = rows[value];
  useEffect(() => {
    if (!row) return;
    const first = ready.value === 0;
    y.value = first ? row.y : withSpring(row.y, spring('snappy'));
    height.value = first ? row.height : withSpring(row.height, spring('snappy'));
    ready.value = 1;
  }, [row?.y, row?.height]);
  const panel = useAnimatedStyle(() => ({ opacity: ready.value, height: Math.max(0, height.value), transform: [{ translateY: y.value }] }));
  return (
    <RNView accessibilityRole="radiogroup" accessibilityLabel={label} style={{ width: '100%' }}>
      <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: 0, right: 0, top: 0, borderRadius: tokens.radius['4'], borderWidth: 1.5, borderColor: theme['accent-9'], backgroundColor: alpha(theme['accent-9'], 0.08) }, panel]} />
      {options.map((o) => {
        const on = o.value === value;
        return (
          <Pressable
            key={o.value}
            onPress={() => onValueChange?.(o.value)}
            onLayout={(e) => {
              const box = e.nativeEvent.layout;
              setRows((r) => (r[o.value]?.y === box.y && r[o.value]?.height === box.height ? r : { ...r, [o.value]: { y: box.y, height: box.height } }));
            }}
            accessibilityRole="radio"
            accessibilityLabel={o.label}
            accessibilityState={{ checked: on }}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 12, minHeight: 48 }}
          >
            <Dot on={on} />
            <RNView style={{ flex: 1 }}>
              <Text fontSize="4" fontWeight="500">{o.label}</Text>
              {o.description ? <Text fontSize="3" color="muted">{o.description}</Text> : null}
            </RNView>
          </Pressable>
        );
      })}
    </RNView>
  );
}

function Dot({ on }: { on: boolean }) {
  const theme = useTheme();
  const at = useDerivedValue(() => withSpring(on ? 1 : 0, spring(on ? 'bouncy' : 'quick')));
  const dot = useAnimatedStyle(() => ({ opacity: Math.min(1, at.value * 2), transform: [{ scale: at.value }] }));
  return (
    <RNView style={{ width: 22, height: 22, borderRadius: 11, borderWidth: 1.5, borderColor: on ? theme['accent-9'] : theme['color-7'], alignItems: 'center', justifyContent: 'center' }}>
      <Animated.View style={[{ width: 11, height: 11, borderRadius: 6, backgroundColor: theme['accent-9'] }, dot]} />
    </RNView>
  );
}
