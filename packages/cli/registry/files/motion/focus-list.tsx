/**
 * @title Focus List
 * @category Lists
 * @description Scroll and one row at a time comes into focus. The others step back and dim.
 * @tags scroll, snap, list
 * @keep the focused row staying in one place on the screen
 */
import { useState, type ReactNode } from 'react';
import { View } from 'react-native';
import Animated, { interpolate, useAnimatedScrollHandler, useAnimatedStyle, useSharedValue, type SharedValue } from 'react-native-reanimated';
import { Heading, Text, useTheme } from '../design';
import { snapList, snapStop } from './snap';

export interface FocusListProps<T> {
  data?: T[];
  /** Height of one row. @default 96 */
  rowHeight?: number;
  /** Strength of rows out of focus, 0 to 1. @default 0.22 */
  dim?: number;
  renderItem?: (item: T, index: number) => ReactNode;
}

const TOPICS = ['Tide tables', 'Bread at home', 'Night trains', 'Old synths', 'Paper maps', 'City birds', 'Slow cinema', 'Wild swimming', 'Tiny gardens'];

export function FocusList<T = string>({ data = TOPICS as T[], rowHeight = 96, dim = 0.22, renderItem }: FocusListProps<T>) {
  const theme = useTheme();
  const [room, setRoom] = useState(0);
  const y = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((e) => {
    y.value = e.contentOffset.y / rowHeight;
  });
  const pad = (room - rowHeight) / 2;
  return (
    <View style={{ flex: 1, backgroundColor: theme.background }} onLayout={(e) => setRoom(e.nativeEvent.layout.height)}>
      <Animated.ScrollView onScroll={onScroll} scrollEventThrottle={16} style={snapList('y')} snapToInterval={rowHeight} decelerationRate="fast" showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingVertical: Math.max(0, pad) }}>
        {data.map((item, i) => (
          <Row key={i} i={i} y={y} dim={dim} height={rowHeight}>
            {renderItem ? renderItem(item, i) : <><Heading fontSize="8">{String(item)}</Heading><Text color="muted">{`${(i * 7) % 11 + 3} new stories`}</Text></>}
          </Row>
        ))}
      </Animated.ScrollView>
    </View>
  );
}

function Row({ i, y, dim, height, children }: { i: number; y: SharedValue<number>; dim: number; height: number; children: ReactNode }) {
  const style = useAnimatedStyle(() => {
    const d = Math.min(3, Math.abs(y.value - i));
    return { opacity: interpolate(d, [0, 1, 3], [1, dim, dim * 0.5]), transform: [{ translateX: interpolate(d, [0, 1, 3], [0, 14, 18]) }, { scale: interpolate(d, [0, 1, 3], [1, 0.86, 0.8]) }] };
  });
  return <View style={snapStop('center')}><Animated.View style={[{ height, justifyContent: 'center', paddingHorizontal: 26, transformOrigin: 'left' }, style]}>{children}</Animated.View></View>;
}
