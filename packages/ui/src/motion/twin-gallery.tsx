/**
 * @title Twin Gallery
 * @category Carousels
 * @description Big pictures and a strip of thumbnails that always agree. Move either one and the other follows.
 * @tags scroll, gallery, sync
 * @keep the ring round the current thumbnail
 */
import { useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import Animated, { useAnimatedStyle, withSpring } from 'react-native-reanimated';
import { spring, useTheme } from '../design';
import { Scenery } from '../laboratory/scenery';

export interface TwinGalleryProps {
  /** Number of pictures. @default 9 */
  count?: number;
  /** @default 72 */
  thumb?: number;
  renderItem?: (index: number) => ReactNode;
}

export function TwinGallery({ count = 9, thumb = 72, renderItem = (i) => <Scenery index={i} /> }: TwinGalleryProps) {
  const theme = useTheme();
  const [{ width, height }, setSize] = useState({ width: 0, height: 0 });
  const [at, setAt] = useState(0);
  const big = useRef<ComponentRef<typeof ScrollView>>(null);
  const small = useRef<ComponentRef<typeof ScrollView>>(null);
  const step = thumb + 10;
  const go = (i: number, jump: boolean) => {
    if (i === at || i < 0 || i >= count) return;
    setAt(i);
    small.current?.scrollTo({ x: Math.max(0, i * step - width / 2 + step / 2 + 14), animated: true });
    if (jump) big.current?.scrollTo({ x: i * width, animated: true });
  };
  return (
    <View style={{ flex: 1, backgroundColor: theme.background }} onLayout={(e) => setSize(e.nativeEvent.layout)}>
      {width > 0 ? (
        <>
          <ScrollView ref={big} horizontal pagingEnabled showsHorizontalScrollIndicator={false} scrollEventThrottle={32} onScroll={(e) => go(Math.round(e.nativeEvent.contentOffset.x / width), false)}>
            {Array.from({ length: count }, (_, i) => <View key={i} style={{ width, height, overflow: 'hidden' }}>{renderItem(i)}</View>)}
          </ScrollView>
          <ScrollView ref={small} horizontal showsHorizontalScrollIndicator={false} style={{ position: 'absolute', bottom: 48, left: 0, right: 0 }} contentContainerStyle={{ gap: 10, paddingHorizontal: 14, paddingVertical: 6 }}>
            {Array.from({ length: count }, (_, i) => <Thumb key={i} on={i === at} size={thumb} label={`Picture ${i + 1}`} onPress={() => go(i, true)}>{renderItem(i)}</Thumb>)}
          </ScrollView>
        </>
      ) : null}
    </View>
  );
}

function Thumb({ on, size, label, onPress, children }: { on: boolean; size: number; label: string; onPress: () => void; children: ReactNode }) {
  const theme = useTheme();
  const ring = useAnimatedStyle(() => ({ borderWidth: withSpring(on ? 4 : 0, spring('quick')), transform: [{ scale: withSpring(on ? 1.06 : 0.94, spring('bouncy')) }] }), [on]);
  return (
    <Animated.View style={[{ width: size, height: size, borderRadius: 16, overflow: 'hidden', borderColor: theme['accent-9'], backgroundColor: theme.background }, ring]}>
      <Pressable accessibilityRole="button" accessibilityLabel={label} aria-selected={on} onPress={onPress} style={{ flex: 1, borderRadius: 11, overflow: 'hidden' }}>{children}</Pressable>
    </Animated.View>
  );
}
