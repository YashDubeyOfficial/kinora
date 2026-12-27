/**
 * @title Theme Ripple
 * @category Interface
 * @description Tap anywhere and the other theme spreads out from your finger.
 * @tags theme, reveal
 * @keep the growing circle holding a second full copy of the page
 */
import { useState, type ReactNode } from 'react';
import { useTapGesture } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';
import { Avatar } from '../components/avatar';
import { Icon } from '../components/icon';
import { ease, Heading, Paragraph, Surface, Text, Theme, View, XStack, YStack } from '../design';
import { Stage, useStage } from './kit';

export interface ThemeRippleProps {
  /** @default 750 */
  duration?: number;
  /** The page to flip. Leave it out for a sample page. */
  children?: ReactNode;
}

export function ThemeRipple({ duration = 750, children }: ThemeRippleProps) {
  const [size, onLayout] = useStage();
  const [dark, setDark] = useState(false);
  const t = useSharedValue(0);
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const full = Math.hypot(size.width, size.height);
  const swap = () => {
    setDark((d) => !d);
    // Give the new page one frame underneath before the circle goes.
    requestAnimationFrame(() => requestAnimationFrame(() => (t.value = 0)));
  };
  const tap = useTapGesture({
    onDeactivate: (e) => {
      'worklet';
      if (e.canceled || t.value > 0) return;
      x.value = e.x;
      y.value = e.y;
      t.value = withTiming(1, { duration, easing: ease.inOut }, (ok) => {
        'worklet';
        if (ok) scheduleOnRN(swap);
      });
    },
  });
  const circle = useAnimatedStyle(() => {
    const r = Math.max(0.01, full * t.value);
    return { left: x.value - r, top: y.value - r, width: r * 2, height: r * 2, borderRadius: r, opacity: t.value > 0 ? 1 : 0 };
  });
  const still = useAnimatedStyle(() => {
    const r = Math.max(0.01, full * t.value);
    return { left: r - x.value, top: r - y.value };
  });
  const page = (mode: boolean) => (
    <Theme name={mode ? 'dark' : 'light'}>
      <View flex={1} bg="background">{children ?? <Sample dark={mode} />}</View>
    </Theme>
  );
  return (
    <Stage onLayout={onLayout} gesture={tap} label="Tap to switch between light and dark">
      {page(dark)}
      {size.width > 0 ? (
        <Animated.View pointerEvents="none" style={[{ position: 'absolute', overflow: 'hidden' }, circle]}>
          <Animated.View style={[{ position: 'absolute', width: size.width, height: size.height }, still]}>{page(!dark)}</Animated.View>
        </Animated.View>
      ) : null}
    </Stage>
  );
}

function Sample({ dark }: { dark: boolean }) {
  const insets = useSafeAreaInsets();
  return (
    <YStack flex={1} px="5" style={{ paddingTop: insets.top + 40 }} gap="4">
      <Icon name={dark ? 'moon' : 'sun'} size={44} color="accent-9" />
      <Heading level={1}>{dark ? 'Good evening' : 'Good morning'}</Heading>
      <Paragraph fontSize="5">Tap anywhere and the page turns from where you touched it.</Paragraph>
      {(['Mira Okafor', 'Teo Lind', 'Ana Sousa'] as const).map((name, i) => (
        <Surface key={name}>
          <XStack gap="3" items="center">
            <Avatar name={name} size={42} />
            <YStack>
              <Text fontWeight="600">{name}</Text>
              <Text fontSize="3" color="muted">{['Sent you a sketch', 'Is on the way', 'Shared 12 photos'][i]}</Text>
            </YStack>
          </XStack>
        </Surface>
      ))}
    </YStack>
  );
}
