/**
 * @title Stretchy Header
 * @category Interface
 * @description A cover that stretches when you pull, folds into a bar when you scroll, and shows how far you have read.
 * @tags scroll, header
 * @keep the title moving between its two sizes instead of cross-fading
 */
import type { ReactNode } from 'react';
import Animated, { interpolate, useAnimatedScrollHandler, useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import { Paragraph, Text, useSeriesColors, useTheme, View, YStack } from '../design';

const TALL = 280;
const BAR = 96;

export interface StretchyHeaderProps {
  /** @default 'The slow ferry' */
  title?: string;
  /** Picture behind the title. Leave it out for a drawn one. */
  cover?: ReactNode;
  children?: ReactNode;
}

const STORY = [
  'It leaves at seven and arrives when it arrives. Nobody on board seems to mind, least of all the captain, who grows tomatoes on the upper deck.',
  'The first hour is all gulls. They follow the kitchen, not the boat, and they know to the minute when breakfast ends.',
  'By ten the coast has thinned to a pencil line. People stop checking their phones around here, partly from choice.',
  'There is a library of sorts beside the engine room. Forty books, all missing a cover, all warm to the touch.',
  'Lunch is soup. It is always soup. On Thursdays there is also cake, and the queue starts at noon.',
  'You see the island long before you reach it. It sits there the whole afternoon and does not get any bigger, and then suddenly it does.',
];

export function StretchyHeader({ title = 'The slow ferry', cover, children }: StretchyHeaderProps) {
  const theme = useTheme();
  const colors = useSeriesColors();
  const y = useSharedValue(0);
  const length = useSharedValue(1);
  const onScroll = useAnimatedScrollHandler((e) => {
    y.value = e.contentOffset.y;
    length.value = Math.max(1, e.contentSize.height - e.layoutMeasurement.height);
  });
  const head = useAnimatedStyle(() => ({ height: Math.max(BAR, TALL - y.value) }));
  const art = useAnimatedStyle(() => ({ opacity: interpolate(y.value, [0, TALL - BAR], [1, 0], 'clamp'), transform: [{ scale: y.value < 0 ? 1 - y.value / 340 : 1 }] }));
  const name = useAnimatedStyle(() => ({ transform: [{ scale: interpolate(y.value, [0, TALL - BAR], [1, 0.55], 'clamp') }], left: interpolate(y.value, [0, TALL - BAR], [20, 20], 'clamp'), bottom: interpolate(y.value, [0, TALL - BAR], [20, 8], 'clamp') }));
  const read = useAnimatedStyle(() => ({ width: `${Math.min(100, Math.max(0, (y.value / length.value) * 100))}%` }));
  return (
    <View flex={1} bg="background">
      <Animated.ScrollView onScroll={onScroll} scrollEventThrottle={16} showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingTop: TALL + 20, paddingHorizontal: 20, paddingBottom: 70 }}>
        {children ?? <YStack gap="4">{STORY.map((p) => <Paragraph key={p} fontSize="5" color="color" lineHeight={28}>{p}</Paragraph>)}</YStack>}
      </Animated.ScrollView>
      <Animated.View style={[{ position: 'absolute', left: 0, right: 0, top: 0, overflow: 'hidden', backgroundColor: theme['accent-9'] }, head]}>
        <Animated.View style={[{ position: 'absolute', left: 0, right: 0, bottom: 0, height: TALL }, art]}>
          {cover ?? (
            <View flex={1} bg={colors[1]} overflow="hidden">
              <View position="absolute" top={46} right={54} w={104} h={104} rounded="full" bg={colors[2]} />
              <View position="absolute" top={130} left={-60} w={360} h={360} rounded="full" bg={colors[0]} />
              <View position="absolute" top={168} right={-120} w={420} h={420} rounded="full" bg={theme['accent-11']} />
            </View>
          )}
        </Animated.View>
        <Animated.View style={[{ position: 'absolute', transformOrigin: 'left bottom' }, name]}>
          <Text fontFamily="heading" fontSize="10" fontWeight="700" color="#ffffff">{title}</Text>
        </Animated.View>
        <Animated.View style={[{ position: 'absolute', left: 0, bottom: 0, height: 4, backgroundColor: '#ffffff' }, read]} />
      </Animated.View>
    </View>
  );
}
