/**
 * @title Expand Row
 * @category Carousels
 * @description A row of slim pictures. The one you pick opens wide and the others fold into slivers.
 * @tags layout, flex, gallery
 * @keep the words arriving after the picture has opened
 */
import { useState, type ReactNode } from 'react';
import { Pressable } from 'react-native';
import Animated, { FadeInDown, FadeOut, useAnimatedStyle, withSpring } from 'react-native-reanimated';
import { spring, Text, XStack } from '../design';
import { Scenery } from '../laboratory/scenery';

export interface ExpandRowProps {
  /** @default five places */
  items?: string[];
  /** @default 360 */
  height?: number;
  /** Width of the open one, compared with a closed one. @default 6 */
  grow?: number;
  renderItem?: (index: number) => ReactNode;
}

const ITEMS = ['Low tide', 'Red hills', 'First snow', 'Long road', 'Blue hour'];

export function ExpandRow({ items = ITEMS, height = 360, grow = 6, renderItem = (i) => <Scenery index={i} /> }: ExpandRowProps) {
  const [open, setOpen] = useState(0);
  return <XStack gap="2" h={height} w="100%">{items.map((title, i) => <Panel key={title} title={title} open={i === open} grow={grow} onPress={() => setOpen(i)}>{renderItem(i)}</Panel>)}</XStack>;
}

function Panel({ title, open, grow, onPress, children }: { title: string; open: boolean; grow: number; onPress: () => void; children: ReactNode }) {
  const style = useAnimatedStyle(() => ({ flexGrow: withSpring(open ? grow : 1, spring('medium')), borderRadius: withSpring(open ? 28 : 18, spring('medium')) }), [grow, open]);
  return (
    <Animated.View style={[{ flexBasis: 0, overflow: 'hidden' }, style]}>
      <Pressable accessibilityRole="button" accessibilityLabel={title} aria-expanded={open} onPress={onPress} style={{ flex: 1, justifyContent: 'flex-end' }}>
        {children}
        {open ? <Animated.View entering={FadeInDown.delay(180).springify()} exiting={FadeOut.duration(80)} style={{ padding: 18 }}><Text fontFamily="heading" fontWeight="700" fontSize="7" color="#ffffff" numberOfLines={1}>{title}</Text></Animated.View> : null}
      </Pressable>
    </Animated.View>
  );
}
