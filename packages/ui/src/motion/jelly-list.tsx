/**
 * @title Jelly List
 * @category Lists
 * @description Rows lean and stretch with the speed of the scroll, then wobble to a stop.
 * @tags scroll, spring, list
 * @keep each row settling a little after the one before
 */
import type { ReactNode } from 'react';
import { View } from 'react-native';
import Animated, { useAnimatedScrollHandler, useAnimatedStyle, useDerivedValue, useSharedValue, withSpring, type SharedValue } from 'react-native-reanimated';
import { mix, Text, useTheme } from '../design';

export interface JellyListProps {
  /** @default twelve names */
  items?: string[];
  /** @default 92 */
  rowHeight?: number;
  /** Greatest lean in degrees. @default 7 */
  lean?: number;
  renderItem?: (item: string, index: number) => ReactNode;
}

const ITEMS = ['Apricot', 'Blackcurrant', 'Cherry', 'Damson', 'Elderflower', 'Fig', 'Gooseberry', 'Honeydew', 'Kumquat', 'Lychee', 'Mulberry', 'Nectarine'];

export function JellyList({ items = ITEMS, rowHeight = 92, lean = 7, renderItem }: JellyListProps) {
  const theme = useTheme();
  const push = useSharedValue(0);
  const last = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler({
    onScroll: (e) => {
      const d = e.contentOffset.y - last.value;
      last.value = e.contentOffset.y;
      push.value = Math.max(-1, Math.min(1, d / 26));
      // Falls back to rest unless the next scroll event pushes again.
      push.value = withSpring(0, { mass: 1, stiffness: 120, damping: 9 });
    },
  });
  return (
    <View style={{ flex: 1, backgroundColor: theme.background }}>
      <Animated.ScrollView onScroll={onScroll} scrollEventThrottle={16} showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingVertical: 60 }}>
        {items.map((item, i) => <Row key={item} {...{ i, push, lean }} height={rowHeight} color={mix(theme['accent-9'], '#000000', (i / items.length) * 0.45)}>{renderItem ? renderItem(item, i) : <Text fontFamily="heading" fontWeight="700" fontSize="7" color="#ffffff">{item}</Text>}</Row>)}
      </Animated.ScrollView>
    </View>
  );
}

function Row({ i, push, lean, height, color, children }: { i: number; push: SharedValue<number>; lean: number; height: number; color: string; children: ReactNode }) {
  const soft = useDerivedValue(() => withSpring(push.value, { mass: 0.5 + (i % 4) * 0.14, stiffness: 190, damping: 13 }));
  const style = useAnimatedStyle(() => ({ transform: [{ skewY: `${soft.value * lean}deg` }, { scaleY: 1 + Math.abs(soft.value) * 0.14 }] }));
  return <Animated.View style={[{ height: height + 1, paddingHorizontal: 28, justifyContent: 'center', backgroundColor: color }, style]}>{children}</Animated.View>;
}
