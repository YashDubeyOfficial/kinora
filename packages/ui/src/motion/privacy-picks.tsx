/**
 * @title Privacy Picks
 * @category Interaction
 * @description Three levels of sharing. Slide between them and the things you allow light up one by one.
 * @tags form, layout, settings
 * @keep every option being off until someone picks it
 */
import { useState } from 'react';
import { View } from 'react-native';
import Animated, { interpolateColor, useAnimatedStyle, useDerivedValue, withDelay, withSpring } from 'react-native-reanimated';
import { Icon, type IconName } from '../components/icon';
import { SegmentedControl } from '../components/segmented-control';
import { spring, Text, useTheme, YStack } from '../design';

export interface PrivacyPicksProps {
  /** Each option names the lowest level that turns it on. */
  options?: { icon: IconName; label: string; level: number }[];
  /** @default ['Needed', 'Some', 'All'] */
  levels?: string[];
  onChange?: (level: number) => void;
}

const OPTIONS: { icon: IconName; label: string; level: number }[] = [{ icon: 'lock', label: 'Keep me signed in', level: 0 }, { icon: 'settings', label: 'Remember my choices', level: 1 }, { icon: 'chart', label: 'Count my visits', level: 1 }, { icon: 'bell', label: 'Suggest things to me', level: 2 }, { icon: 'eye', label: 'Share with partners', level: 2 }];

export function PrivacyPicks({ options = OPTIONS, levels = ['Needed', 'Some', 'All'], onChange }: PrivacyPicksProps) {
  const [level, setLevel] = useState(0);
  return (
    <YStack gap="4">
      <SegmentedControl full value={String(level)} onValueChange={(v) => { setLevel(Number(v)); onChange?.(Number(v)); }} options={levels.map((label, i) => ({ value: String(i), label }))} />
      <View style={{ gap: 8 }}>{options.map((o, i) => <Row key={o.label} icon={o.icon} label={o.label} on={o.level <= level} delay={i * 55} />)}</View>
    </YStack>
  );
}

function Row({ icon, label, on, delay }: { icon: IconName; label: string; on: boolean; delay: number }) {
  const theme = useTheme();
  const t = useDerivedValue(() => withDelay(delay, withSpring(on ? 1 : 0, spring('bouncy'))), [on]);
  const [off, lit] = [theme['color-3'], theme['accent-4']];
  const box = useAnimatedStyle(() => ({ backgroundColor: interpolateColor(t.value, [0, 1], [off, lit]), transform: [{ translateX: t.value * 6 }] }));
  const mark = useAnimatedStyle(() => ({ transform: [{ scale: t.value }] }));
  return (
    <Animated.View accessible accessibilityLabel={`${label}, ${on ? 'on' : 'off'}`} style={[{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 15, borderRadius: 18 }, box]}>
      <Icon name={icon} color={on ? theme['accent-11'] : theme['color-9']} />
      <View style={{ flex: 1 }}><Text fontWeight="600" color={on ? 'color' : 'muted'}>{label}</Text></View>
      <Animated.View style={[{ width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: theme['accent-9'] }, mark]}><Icon name="check" size={15} strokeWidth={2.8} color={theme['on-accent']} /></Animated.View>
    </Animated.View>
  );
}
