import { createElement } from 'react';
import { Pressable } from 'react-native';
import Animated, { useAnimatedStyle, useDerivedValue, withSpring } from 'react-native-reanimated';
import { spring, Text, useTheme, View, XStack, YStack } from '@kinora/ui/design';
import { Icon } from '@kinora/ui/components/icon';
import { SegmentedControl } from '@kinora/ui/components/segmented-control';
import { fontSets, type FontSet } from '../lib/fonts';
import { ACCENTS, useSettings } from '../lib/settings';
import { isWeb, webStyle } from './web';

/** Accent swatches. The whole site and every preview follow the choice. */
export function Swatches() {
  const { accent, set } = useSettings();
  const theme = useTheme();
  const custom = !ACCENTS.some((a) => a.hex === accent);
  return (
    <XStack items="center" gap="1" accessibilityRole="radiogroup" accessibilityLabel="Accent color">
      {ACCENTS.map((a) => (
        <Swatch key={a.hex} hex={a.hex} name={a.name} on={a.hex === accent} onPress={() => set({ accent: a.hex })} />
      ))}
      {isWeb ? (
        <View w={26} h={26} items="center" justify="center">
          <View w={20} h={20} rounded="full" overflow="hidden" style={[webStyle({ background: 'conic-gradient(#f0532d, #e79a00, #1c9348, #2573e6, #6a4ce2, #d2468e, #f0532d)' }), custom ? { boxShadow: `0 0 0 2px ${theme['background-strong']}, 0 0 0 4px ${accent}` } : null]}>
            {createElement('input', {
              type: 'color',
              value: accent,
              'aria-label': 'Custom accent color',
              onChange: (e: { target: { value: string } }) => set({ accent: e.target.value }),
              style: { opacity: 0, width: 40, height: 40, margin: -8, cursor: 'pointer', border: 0 },
            })}
          </View>
        </View>
      ) : null}
    </XStack>
  );
}

function Swatch({ hex, name, on, onPress }: { hex: string; name: string; on: boolean; onPress: () => void }) {
  const state = useDerivedValue(() => withSpring(on ? 1 : 0, spring('bouncy')));
  const ring = useAnimatedStyle(() => ({ opacity: state.value, transform: [{ scale: 0.6 + state.value * 0.4 }] }));
  const dot = useAnimatedStyle(() => ({ transform: [{ scale: 1 - state.value * 0.22 }] }));
  return (
    <Pressable onPress={onPress} accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={name} style={{ width: 26, height: 26, alignItems: 'center', justifyContent: 'center' }}>
      <Animated.View style={[{ position: 'absolute', width: 26, height: 26, borderRadius: 13, borderWidth: 2, borderColor: hex }, ring]} />
      <Animated.View style={[{ width: 20, height: 20, borderRadius: 10, backgroundColor: hex }, dot]} />
    </Pressable>
  );
}

export function FontPicker() {
  const { font, set } = useSettings();
  return (
    <SegmentedControl
      size="sm"
      value={font}
      onValueChange={(next) => set({ font: next as FontSet })}
      options={Object.entries(fontSets).map(([value, { label }]) => ({ value, label }))}
    />
  );
}

export function CornerPicker() {
  const { corners, set } = useSettings();
  return (
    <SegmentedControl
      size="sm"
      value={String(corners)}
      onValueChange={(next) => set({ corners: Number(next) })}
      options={[{ value: '0', label: 'Square' }, { value: '0.5', label: 'Tight' }, { value: '1', label: 'Round' }, { value: '1.5', label: 'Soft' }]}
    />
  );
}

export function SchemeToggle() {
  const { resolved, set } = useSettings();
  return (
    <View
      w={34}
      h={34}
      items="center"
      justify="center"
      rounded="3"
      bg="transparent hover:color-3 press:color-4"
      onPress={() => set({ scheme: resolved === 'dark' ? 'light' : 'dark' })}
      accessibilityRole="button"
      accessibilityLabel={`Switch to ${resolved === 'dark' ? 'light' : 'dark'} mode`}
    >
      <Icon name={resolved === 'dark' ? 'sun' : 'moon'} size={18} />
    </View>
  );
}

/** All of the theme choices in one panel, for the theming page and small screens. */
export function ThemePanel() {
  const row = (label: string, control: React.ReactNode) => (
    <YStack gap="2" items="flex-start">
      <Text fontSize="2" color="muted">{label}</Text>
      {control}
    </YStack>
  );
  return (
    <YStack gap="4">
      {row('Accent', <Swatches />)}
      {row('Type', <FontPicker />)}
      {row('Corners', <CornerPicker />)}
    </YStack>
  );
}
