/**
 * @title Title Line
 * @category Carousels
 * @description Pictures move sideways while their titles roll upward through a small window beside them.
 * @tags scroll, text, sync
 * @keep the title and the picture arriving together
 */
import { useState, type ReactNode } from 'react';
import { View } from 'react-native';
import Animated, { interpolate, useAnimatedScrollHandler, useAnimatedStyle, useSharedValue, type SharedValue } from 'react-native-reanimated';
import { Text, useTheme, YStack } from '../design';
import { Scenery } from '../laboratory/scenery';

export interface TitleLineProps {
  /** @default five evenings */
  items?: { title: string; place: string }[];
  /** @default 340 */
  height?: number;
  renderItem?: (index: number) => ReactNode;
}

const ITEMS = [{ title: 'Harbor lights', place: 'Pier nine' }, { title: 'Slow jazz', place: 'The cellar' }, { title: 'Open kitchen', place: 'Mill street' }, { title: 'Star walk', place: 'North hill' }, { title: 'Late cinema', place: 'Old depot' }];
const LINE = 64;

export function TitleLine({ items = ITEMS, height = 340, renderItem = (i) => <Scenery index={i} /> }: TitleLineProps) {
  const theme = useTheme();
  const [width, setWidth] = useState(0);
  const x = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((e) => {
    x.value = e.contentOffset.x / Math.max(1, width);
  });
  const roll = useAnimatedStyle(() => ({ transform: [{ translateY: -x.value * LINE }] }));
  const line = useAnimatedStyle(() => ({ width: `${interpolate(x.value, [0, items.length - 1], [100 / items.length, 100], 'clamp')}%` }));
  return (
    <YStack gap="4" w="100%">
      <View style={{ height: LINE, overflow: 'hidden' }}><Animated.View style={roll}>{items.map((s) => <View key={s.title} style={{ height: LINE }}><Text fontFamily="heading" fontWeight="700" fontSize="8" numberOfLines={1}>{s.title}</Text><Text color="muted">{s.place}</Text></View>)}</Animated.View></View>
      <View style={{ height, borderRadius: 28, overflow: 'hidden' }} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
        <Animated.ScrollView horizontal pagingEnabled onScroll={onScroll} scrollEventThrottle={16} showsHorizontalScrollIndicator={false}>{width > 0 ? items.map((s, i) => <Slide key={s.title} {...{ i, x, width, height }}>{renderItem(i)}</Slide>) : null}</Animated.ScrollView>
      </View>
      <View style={{ height: 4, borderRadius: 2, backgroundColor: theme['color-4'] }}><Animated.View style={[{ height: 4, borderRadius: 2, backgroundColor: theme['accent-9'] }, line]} /></View>
    </YStack>
  );
}

function Slide({ i, x, width, height, children }: { i: number; x: SharedValue<number>; width: number; height: number; children: ReactNode }) {
  const style = useAnimatedStyle(() => ({ transform: [{ translateX: (x.value - i) * width * 0.55 }] }));
  return <View style={{ width, height, overflow: 'hidden' }}><Animated.View style={[{ width, height }, style]}>{children}</Animated.View></View>;
}
