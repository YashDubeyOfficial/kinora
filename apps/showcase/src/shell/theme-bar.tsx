import { createElement } from 'react';
import { Pressable } from 'react-native';
import Animated, { useAnimatedStyle, useDerivedValue, withSpring } from 'react-native-reanimated';
import { spring, useTheme, View, XStack } from '@kinora/ui/design';
import { Icon } from '@kinora/ui/components/icon';
import { SegmentedControl } from '@kinora/ui/components/segmented-control';
import { fontSets, type FontSet } from '../lib/fonts';
import { ACCENTS, useLook, useSettings } from '../lib/settings';
import { isWeb, webStyle } from './web';

/** Accent swatches for one item. The site and the other items keep their own color. */
export function Swatches({ id }: { id: string }) {
  const { accent, change } = useLook(id);
  const theme = useTheme();
  const custom = !ACCENTS.some((a) => a.hex === accent);
  return (
    <XStack items="center" gap="1" accessibilityRole="radiogroup" accessibilityLabel="Accent color">
      {ACCENTS.map((a) => (
        <Swatch key={a.hex} hex={a.hex} name={a.name} on={a.hex === accent} onPress={() => change({ accent: a.hex })} />
      ))}
      {isWeb ? (
        <View w={26} h={26} items="center" justify="center">
          <View w={20} h={20} rounded="full" overflow="hidden" style={[webStyle({ background: 'conic-gradient(#f0532d, #e79a00, #1c9348, #2573e6, #6a4ce2, #d2468e, #f0532d)' }), custom ? { boxShadow: `0 0 0 2px ${theme['background-strong']}, 0 0 0 4px ${accent}` } : null]}>
            {createElement('input', {
              type: 'color',
              value: accent,
              'aria-label': 'Custom accent color',
              onChange: (e: { target: { value: string } }) => change({ accent: e.target.value }),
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
    <Pressable onPress={onPress} accessibilityRole="radio" aria-checked={on} accessibilityLabel={name} style={{ width: 26, height: 26, alignItems: 'center', justifyContent: 'center' }}>
      <Animated.View style={[{ position: 'absolute', width: 26, height: 26, borderRadius: 13, borderWidth: 2, borderColor: hex }, ring]} />
      <Animated.View style={[{ width: 20, height: 20, borderRadius: 10, backgroundColor: hex }, dot]} />
    </Pressable>
  );
}

/** Type for one item. */
export function FontPicker({ id }: { id: string }) {
  const { font, change } = useLook(id);
  return (
    <SegmentedControl
      size="sm"
      value={font}
      onValueChange={(next) => change({ font: next as FontSet })}
      options={Object.entries(fontSets).map(([value, { label }]) => ({ value, label }))}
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
      rounded="full"
      bg="transparent hover:color-3 press:color-4"
      onPress={() => set({ scheme: resolved === 'dark' ? 'light' : 'dark' })}
      accessibilityRole="button"
      accessibilityLabel={`Switch to ${resolved === 'dark' ? 'light' : 'dark'} mode`}
    >
      <Icon name={resolved === 'dark' ? 'sun' : 'moon'} size={18} />
    </View>
  );
}
