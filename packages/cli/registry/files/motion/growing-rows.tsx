/**
 * @title Growing Rows
 * @category Lists
 * @description Slim strips swell to full height as they reach the top, and their words grow with them.
 * @tags scroll, parallax, gallery
 * @keep the row at the top never leaving a gap
 */
import { useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { interpolate, useAnimatedScrollHandler, useAnimatedStyle, useSharedValue, type SharedValue } from 'react-native-reanimated';
import { Text } from '../design';
import { Scenery } from '../laboratory/scenery';

export interface GrowingRowsProps {
  /** @default eight places */
  items?: string[];
  /** Height of the tall row. @default 340 */
  tall?: number;
  /** Height of a slim row. @default 104 */
  slim?: number;
  renderItem?: (index: number) => ReactNode;
}

const ITEMS = ['North shore', 'Old harbor', 'Pine ridge', 'Salt flats', 'High road', 'Glass lake', 'Red canyon', 'Last light'];

export function GrowingRows({ items = ITEMS, tall = 340, slim = 104, renderItem = (i) => <Scenery index={i} /> }: GrowingRowsProps) {
  const [room, setRoom] = useState(0);
  const y = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((e) => {
    y.value = e.contentOffset.y / tall;
  });
  return (
    <View style={[StyleSheet.absoluteFill, { overflow: 'hidden', backgroundColor: '#000000' }]} onLayout={(e) => setRoom(e.nativeEvent.layout.height)}>
      {/* The rows are placed by hand. The list on top only supplies the scrolling. */}
      {items.map((title, i) => <Row key={title} {...{ title, i, y, tall, slim }}>{renderItem(i)}</Row>)}
      <Animated.ScrollView onScroll={onScroll} scrollEventThrottle={16} snapToInterval={tall} decelerationRate="fast" showsVerticalScrollIndicator={false} style={StyleSheet.absoluteFill}><View style={{ height: tall * (items.length - 1) + room }} /></Animated.ScrollView>
    </View>
  );
}

function Row({ title, i, y, tall, slim, children }: { title: string; i: number; y: SharedValue<number>; tall: number; slim: number; children: ReactNode }) {
  const style = useAnimatedStyle(() => {
    const d = i - y.value;
    const top = d <= 0 ? d * tall : d < 1 ? d * tall : tall + (d - 1) * slim;
    return { top, height: d <= 0 ? tall : d < 1 ? slim + (1 - d) * (tall - slim) : slim };
  });
  const words = useAnimatedStyle(() => ({ transform: [{ scale: interpolate(Math.abs(i - y.value), [0, 1], [1, 0.52], 'clamp') }] }));
  return (
    <Animated.View style={[{ position: 'absolute', left: 0, right: 0, overflow: 'hidden', justifyContent: 'flex-end' }, style]}>
      <View style={{ position: 'absolute', left: 0, right: 0, top: 0, height: tall }}>{children}</View>
      <Animated.View style={[{ padding: 22, transformOrigin: 'bottom left' }, words]}><Text fontFamily="heading" fontWeight="700" color="#ffffff" numberOfLines={1} style={{ fontSize: 42, lineHeight: 50 }}>{title}</Text></Animated.View>
    </Animated.View>
  );
}
