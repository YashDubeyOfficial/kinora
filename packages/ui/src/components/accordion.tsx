/**
 * @title Accordion
 * @category Navigation
 * @description Rows that open in place. The height springs to the real size of the content and the chevron turns with it.
 * @tags spring, layout
 * @keep measuring the content once and animating the clip, not the content
 */
import { useState, type ReactNode } from 'react';
import { Pressable, View as RNView } from 'react-native';
import Animated, { useAnimatedStyle, useDerivedValue, useSharedValue, withSpring } from 'react-native-reanimated';
import { spring, Text, useTheme } from '../design';
import { Icon } from './icon';

export interface AccordionProps {
  items: { key: string; title: string; content: ReactNode }[];
  /** Lets several rows stay open. @default false */
  multiple?: boolean;
  /** Keys that start open. */
  initial?: string[];
}

export function Accordion({ items, multiple = false, initial = [] }: AccordionProps) {
  const theme = useTheme();
  const [open, setOpen] = useState<string[]>(initial);
  const toggle = (key: string) => setOpen((o) => (o.includes(key) ? o.filter((k) => k !== key) : multiple ? [...o, key] : [key]));
  return (
    <RNView style={{ width: '100%' }}>
      {items.map((item, i) => (
        <RNView key={item.key} style={{ borderTopWidth: i === 0 ? 0 : 1, borderTopColor: theme['border-color'] }}>
          <Item title={item.title} open={open.includes(item.key)} onToggle={() => toggle(item.key)}>
            {typeof item.content === 'string' ? <Text color="muted">{item.content}</Text> : item.content}
          </Item>
        </RNView>
      ))}
    </RNView>
  );
}

function Item({ title, open, onToggle, children }: { title: string; open: boolean; onToggle: () => void; children: ReactNode }) {
  const height = useSharedValue(0);
  const at = useDerivedValue(() => withSpring(open ? 1 : 0, spring(open ? 'snappy' : 'quick')));
  const clip = useAnimatedStyle(() => ({ height: Math.max(0, height.value * at.value) }));
  const body = useAnimatedStyle(() => ({ opacity: Math.min(1, Math.max(0, at.value * 1.6 - 0.6)), transform: [{ translateY: (1 - at.value) * -8 }] }));
  const turn = useAnimatedStyle(() => ({ transform: [{ rotate: `${at.value * 180}deg` }] }));
  return (
    <>
      <Pressable onPress={onToggle} accessibilityRole="button" accessibilityState={{ expanded: open }} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 52, paddingVertical: 12 }}>
        <Text fontSize="4" fontWeight="600" grow={1} shrink={1}>{title}</Text>
        <Animated.View style={turn}><Icon name="chevron-down" size={18} color="muted" /></Animated.View>
      </Pressable>
      <Animated.View style={[{ overflow: 'hidden' }, clip]} accessibilityElementsHidden={!open} importantForAccessibility={open ? 'auto' : 'no-hide-descendants'}>
        <Animated.View onLayout={(e) => (height.value = e.nativeEvent.layout.height)} style={[{ position: 'absolute', left: 0, right: 0, top: 0, paddingBottom: 16 }, body]}>
          {children}
        </Animated.View>
      </Animated.View>
    </>
  );
}
