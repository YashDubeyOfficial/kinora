/**
 * @title Color Fan
 * @category Pickers
 * @description A dot fans out into a flower of colors. Pick a petal and the flower closes into it.
 * @tags color, spring, menu
 * @keep the petals opening like a hand of cards
 */
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import Animated, { useAnimatedStyle, useDerivedValue, withDelay, withSpring } from 'react-native-reanimated';
import { PressScale } from '../components/shared';
import { spring, useTheme } from '../design';

export interface ColorFanProps {
  /** @default ten colors */
  colors?: string[];
  /** @default 260 */
  size?: number;
  onValueChange?: (color: string) => void;
}

const COLORS = ['#ef4444', '#f97316', '#f5b301', '#84cc16', '#16a34a', '#0d9488', '#0ea5e9', '#4f46e5', '#a21caf', '#ec4899'];

export function ColorFan({ colors = COLORS, size = 260, onValueChange }: ColorFanProps) {
  const theme = useTheme();
  const [open, setOpen] = useState(false);
  const [color, setColor] = useState<string | null>(null);
  const pick = (next: string) => {
    setColor(next);
    setOpen(false);
    onValueChange?.(next);
  };
  const core = size * 0.26;
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      {colors.map((c, i) => <Petal key={c} {...{ color: c, i, open, size, count: colors.length }} onPress={() => pick(c)} />)}
      <PressScale to={0.86} accessibilityRole="button" accessibilityLabel={open ? 'Close the colors' : 'Choose a color'} aria-expanded={open} onPress={() => setOpen(!open)} style={{ width: core, height: core, borderRadius: core / 2, borderWidth: 6, borderColor: theme['background-strong'], backgroundColor: color ?? theme['accent-9'], boxShadow: '0 4px 14px rgba(0,0,0,0.2)' }} />
    </View>
  );
}

function Petal({ color, i, count, open, size, onPress }: { color: string; i: number; count: number; open: boolean; size: number; onPress: () => void }) {
  const t = useDerivedValue(() => withDelay((open ? i : count - i) * 18, withSpring(open ? 1 : 0, spring('bouncy'))), [open]);
  const tall = size * 0.47;
  const wide = size * 0.24;
  const style = useAnimatedStyle(() => ({ opacity: Math.min(1, t.value * 3), transform: [{ rotate: `${(i / count) * 360 * t.value}deg` }, { scaleY: 0.4 + t.value * 0.6 }] }));
  return (
    <Animated.View pointerEvents={open ? 'auto' : 'none'} style={[{ position: 'absolute', left: (size - wide) / 2, top: size / 2 - tall, width: wide, height: tall, transformOrigin: 'bottom' }, style]}>
      <Pressable accessibilityRole="button" accessibilityLabel={color} onPress={onPress} style={{ flex: 1, borderRadius: wide / 2, backgroundColor: color, opacity: 0.92 }} />
    </Animated.View>
  );
}
