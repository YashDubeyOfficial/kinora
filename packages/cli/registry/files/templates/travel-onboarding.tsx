/**
 * @title Travel Onboarding
 * @category Start
 * @description Three pages you can drag, with a landscape that moves at its own pace behind the words.
 * @tags onboarding, parallax, gesture
 * @keep every layer reading the same scroll position
 */
import { useRef, useState, type ComponentRef } from 'react';
import { StyleSheet } from 'react-native';
import Animated, { interpolate, interpolateColor, useAnimatedScrollHandler, useAnimatedStyle, useSharedValue, type SharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button } from '../components/button';
import { useWide } from '../components/panes';
import { Text, useScreen, useSeriesColors, useTheme, View, XStack, YStack } from '../design';

export interface TravelOnboardingProps {
  pages?: readonly { title: string; body: string }[];
  onDone?: () => void;
}

const PAGES = [
  { title: 'Leave when you like', body: 'Pick a mood instead of a date and see where the week could take you.' },
  { title: 'Travel light', body: 'Tickets, maps and phrases stay on your phone, even with no signal.' },
  { title: 'Come back with stories', body: 'Your route draws itself, so all you have to remember is the food.' },
];

export function TravelOnboarding({ pages = PAGES, onDone }: TravelOnboardingProps) {
  const theme = useTheme();
  const colors = useSeriesColors();
  const insets = useSafeAreaInsets();
  const [width, setWidth] = useState(0);
  const [index, setIndex] = useState(0);
  const x = useSharedValue(0);
  const scroll = useRef<ComponentRef<typeof Animated.ScrollView>>(null);
  const onScroll = useAnimatedScrollHandler((e) => {
    x.value = e.contentOffset.x / e.layoutMeasurement.width;
  });
  const skies = [theme['accent-9'], colors[1], theme['accent-12']];
  const sky = useAnimatedStyle(() => ({ backgroundColor: interpolateColor(x.value, [0, 1, 2], skies) }));
  const sun = useAnimatedStyle(() => ({ transform: [{ translateX: interpolate(x.value, [0, 1, 2], [0, 130, 210]) }, { translateY: interpolate(x.value, [0, 1, 2], [0, -70, 90]) }, { scale: interpolate(x.value, [0, 1, 2], [1, 0.7, 1.35]) }] }));
  const last = index === pages.length - 1;
  const next = () => {
    if (last) return onDone?.();
    scroll.current?.scrollTo({ x: width * (index + 1), animated: true });
    setIndex(index + 1);
  };
  return (
    <Animated.View style={[StyleSheet.absoluteFill, { overflow: 'hidden' }, sky]} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      <Animated.View style={[{ position: 'absolute', left: 40, top: 150, width: 130, height: 130, borderRadius: 65, backgroundColor: colors[2] }, sun]} />
      <Hill x={x} speed={40} bottom={210} size={520} left={-190} width={width} color={theme['accent-10']} />
      <Hill x={x} speed={90} bottom={130} size={620} left={60} width={width} color={theme['accent-11']} />
      <Hill x={x} speed={160} bottom={-190} size={760} left={-150} width={width} color={theme['accent-12']} />
      <Animated.ScrollView ref={scroll} horizontal pagingEnabled showsHorizontalScrollIndicator={false} onScroll={onScroll} scrollEventThrottle={16} onMomentumScrollEnd={(e) => setIndex(Math.round(e.nativeEvent.contentOffset.x / Math.max(1, width)))} style={StyleSheet.absoluteFill}>
        {pages.map((p, i) => <Words key={p.title} {...p} index={i} x={x} width={width} />)}
      </Animated.ScrollView>
      <XStack position="absolute" left={insets.left + 24} right={insets.right + 24} bottom={insets.bottom + 28} items="center" justify="space-between">
        <XStack gap="1.5">{pages.map((p, i) => <Dot key={p.title} index={i} x={x} />)}</XStack>
        <Button round size="lg" look="soft" iconAfter={last ? 'check' : 'arrow-right'} onPress={next}>{last ? 'Start' : 'Next'}</Button>
      </XStack>
    </Animated.View>
  );
}

function Hill({ x, speed, bottom, size, left, width, color }: { x: SharedValue<number>; speed: number; bottom: number; size: number; left: number; width: number; color: string }) {
  // The hills are drawn for a phone, so a wider screen stretches them.
  const k = Math.max(1, width / 390);
  const style = useAnimatedStyle(() => ({ transform: [{ translateX: -x.value * speed * k }, { scaleX: k }, { scaleY: 0.62 }] }));
  return <Animated.View style={[{ position: 'absolute', left: left * k + (size * (k - 1)) / 2, bottom: bottom - size * 0.3, width: size, height: size, borderRadius: size / 2, backgroundColor: color }, style]} />;
}

function Dot({ index, x }: { index: number; x: SharedValue<number> }) {
  const style = useAnimatedStyle(() => {
    const near = Math.max(0, 1 - Math.abs(x.value - index));
    return { width: 8 + near * 20, opacity: 0.45 + near * 0.55 };
  });
  return <Animated.View style={[{ height: 8, borderRadius: 4, backgroundColor: '#ffffff' }, style]} />;
}

function Words({ title, body, index, x, width }: { title: string; body: string; index: number; x: SharedValue<number>; width: number }) {
  const insets = useSafeAreaInsets();
  const { height } = useScreen();
  const wide = useWide();
  const style = useAnimatedStyle(() => ({ opacity: Math.max(0, 1 - Math.abs(x.value - index) * 1.5), transform: [{ translateX: (index - x.value) * 90 }] }));
  return (
    <View w={width} flex={1} justify="flex-end" pl={insets.left + 24} pr={insets.right + 24} pb={126}>
      <Animated.View style={style}>
        <YStack gap="2" maxW={wide && height > 480 ? width / 2 - insets.left - 48 : undefined}>
          <Text fontFamily="heading" fontSize="10" fontWeight="700" color="#ffffff">{title}</Text>
          <Text fontSize="5" lineHeight={26} color="rgba(255, 255, 255, 0.88)">{body}</Text>
        </YStack>
      </Animated.View>
    </View>
  );
}
