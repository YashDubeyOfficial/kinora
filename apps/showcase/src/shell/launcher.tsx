import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { Image, ScrollView, StyleSheet, View as RNView } from 'react-native';
import Animated, { interpolate, useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { spring, Text, useTheme, View } from '@kinora/ui/design';
import { Icon } from '@kinora/ui/components/icon';
import { PressScale } from '@kinora/ui/components/shared';
import { byCategory, inSection, type CatalogItem } from '../catalog';
import { thumbs } from '../generated/thumbs';
import { Dressed } from '../lib/settings';
import { defaultsOf } from './knobs';

export const experiments = inSection('laboratory');
const groups = byCategory(experiments);

type Node = ComponentRef<typeof RNView>;

interface Rect {
  x: number;
  y: number;
  size: number;
}

/**
 * A home screen where every icon is an experiment. The open one grows out of its
 * icon and shrinks back into it, and only that one is running.
 */
export function Launcher({ open, onOpen, top = 58 }: { open: string | null; onOpen: (slug: string | null) => void; top?: number }) {
  const theme = useTheme();
  const root = useRef<Node>(null);
  const icons = useRef(new Map<string, Node>());
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [shown, setShown] = useState<CatalogItem | null>(null);
  const from = useSharedValue<Rect>({ x: 0, y: 0, size: 60 });
  const t = useSharedValue(0);

  useEffect(() => {
    if (open) {
      const item = experiments.find((i) => i.slug === open) ?? null;
      const icon = icons.current.get(open);
      const grow = () => {
        setShown(item);
        t.value = 0;
        t.value = withSpring(1, spring({ duration: 460, bounce: 0.12 }));
      };
      if (!icon || !root.current) return grow();
      root.current.measureInWindow((rx, ry) => icon.measureInWindow((x, y, w) => {
        from.value = { x: x - rx, y: y - ry, size: w };
        grow();
      }));
    } else {
      t.value = withSpring(0, spring('quick'), (ok) => {
        'worklet';
        if (ok) scheduleOnRN(setShown, null);
      });
    }
  }, [open, from, t]);

  const card = useAnimatedStyle(() => {
    const p = t.value;
    const f = from.value;
    return {
      left: interpolate(p, [0, 1], [f.x, 0]),
      top: interpolate(p, [0, 1], [f.y, 0]),
      width: interpolate(p, [0, 1], [f.size, size.width]),
      height: interpolate(p, [0, 1], [f.size, size.height]),
      borderRadius: interpolate(p, [0, 1], [16, 44], 'clamp'),
      opacity: interpolate(p, [0, 0.15], [0, 1], 'clamp'),
    };
  });
  const page = useAnimatedStyle(() => {
    const w = interpolate(t.value, [0, 1], [from.value.size, size.width]);
    const h = interpolate(t.value, [0, 1], [from.value.size, size.height]);
    const scale = size.width > 0 ? w / size.width : 1;
    return { left: (w - size.width) / 2, top: (h - size.height) / 2, transform: [{ scale }] };
  });
  const home = useAnimatedStyle(() => ({ transform: [{ scale: 1 - t.value * 0.06 }], opacity: 1 - t.value * 0.7 }));

  return (
    <RNView ref={root} style={StyleSheet.absoluteFill} onLayout={(e) => setSize(e.nativeEvent.layout)}>
      <Animated.View style={[StyleSheet.absoluteFill, home]} aria-hidden={!!shown}>
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingTop: top, paddingBottom: 40, paddingHorizontal: 14, gap: 18 }}>
          {groups.map(([category, items]) => (
            <View key={category} gap="2">
              <Text fontSize="3" fontWeight="600" color="muted" px="2">{category}</Text>
              <View flexDirection="row" flexWrap="wrap" rowGap="3">
                {items.map((item) => (
                  <PressScale key={item.slug} to={0.88} onPress={() => onOpen(item.slug)} accessibilityRole="button" accessibilityLabel={item.title} style={{ width: '25%', alignItems: 'center', gap: 5 }}>
                    <RNView ref={(node) => { if (node) icons.current.set(item.slug, node); }} style={{ width: 62, height: 62, borderRadius: 16, overflow: 'hidden', backgroundColor: theme['color-4'], borderWidth: 1, borderColor: theme['border-color'] }}>
                      {thumbs[item.slug] ? <Image source={thumbs[item.slug]} accessibilityIgnoresInvertColors style={{ width: '100%', height: '100%' }} resizeMode="cover" /> : null}
                    </RNView>
                    <Text fontSize="1" numberOfLines={1} text="center">{item.title}</Text>
                  </PressScale>
                ))}
              </View>
            </View>
          ))}
        </ScrollView>
      </Animated.View>
      {shown && size.width > 0 ? (
        <Animated.View style={[{ position: 'absolute', overflow: 'hidden', backgroundColor: theme.background }, card]}>
          <Animated.View style={[{ position: 'absolute', width: size.width, height: size.height }, page]}>
            <Dressed id={shown.slug}>{shown.demo.render(defaultsOf(shown.demo.controls), 0)}</Dressed>
          </Animated.View>
          <View position="absolute" top={top - 4} right={14}>
            <PressScale onPress={() => onOpen(null)} accessibilityRole="button" accessibilityLabel="Back to all experiments">
              <View w={36} h={36} rounded="full" items="center" justify="center" bg="background-strong" borderWidth={1} borderColor="border-color"><Icon name="grid" size={18} /></View>
            </PressScale>
          </View>
        </Animated.View>
      ) : null}
    </RNView>
  );
}
