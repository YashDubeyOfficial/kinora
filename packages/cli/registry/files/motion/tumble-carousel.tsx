/**
 * @title Tumble Carousel
 * @category Carousels
 * @description Cards turn on two axes as they leave, as if they were being dealt off the table.
 * @tags scroll, 3d, carousel
 * @keep the lean and the turn happening together
 */
import { useState, type ReactNode } from 'react';
import { View } from 'react-native';
import Animated, { interpolate, useAnimatedScrollHandler, useAnimatedStyle, useSharedValue, type SharedValue } from 'react-native-reanimated';
import { Scenery } from '../laboratory/scenery';
import { snapList, snapStop } from './snap';

export interface TumbleCarouselProps {
  /** @default 7 */
  count?: number;
  /** @default 360 */
  height?: number;
  /** Turn round the upright axis in degrees. @default 50 */
  turn?: number;
  /** Tip forward in degrees. @default 16 */
  tip?: number;
  renderItem?: (index: number) => ReactNode;
}

export function TumbleCarousel({ count = 7, height = 360, turn = 50, tip = 16, renderItem = (i) => <Scenery index={i} /> }: TumbleCarouselProps) {
  const [width, setWidth] = useState(0);
  const x = useSharedValue(0);
  const card = Math.min(300, width * 0.74);
  const onScroll = useAnimatedScrollHandler((e) => {
    x.value = e.contentOffset.x / card;
  });
  return (
    <View style={{ height: height + 60, width: '100%' }} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      {width > 0 ? (
        <Animated.ScrollView horizontal onScroll={onScroll} scrollEventThrottle={16} style={snapList('x')} snapToInterval={card} decelerationRate="fast" showsHorizontalScrollIndicator={false} contentContainerStyle={{ alignItems: 'center', paddingHorizontal: (width - card) / 2 }}>
          {Array.from({ length: count }, (_, i) => <Card key={i} {...{ i, x, turn, tip, height }} width={card}>{renderItem(i)}</Card>)}
        </Animated.ScrollView>
      ) : null}
    </View>
  );
}

function Card({ i, x, width, height, turn, tip, children }: { i: number; x: SharedValue<number>; width: number; height: number; turn: number; tip: number; children: ReactNode }) {
  const style = useAnimatedStyle(() => {
    const d = Math.max(-1.5, Math.min(1.5, x.value - i));
    return { opacity: interpolate(Math.abs(d), [0, 1, 1.5], [1, 0.8, 0]), transform: [{ perspective: 850 }, { translateX: d * width * 0.16 }, { rotateY: `${d * turn}deg` }, { rotateX: `${Math.abs(d) * tip}deg` }, { scale: interpolate(Math.abs(d), [0, 1], [1, 0.82], 'clamp') }] };
  });
  return <View style={[{ width, height }, snapStop('center')]}><Animated.View style={[{ width, height, paddingHorizontal: 6 }, style]}><View style={{ flex: 1, borderRadius: 30, overflow: 'hidden' }}>{children}</View></Animated.View></View>;
}
