/**
 * @title Curtain Menu
 * @category Menus
 * @description A circle grows out of the menu button until it covers the screen, and the links rise into place.
 * @tags menu, clip, stagger
 * @keep the circle closing back into the button it came from
 */
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useDerivedValue, withDelay, withSpring, withTiming } from 'react-native-reanimated';
import { Icon } from '../components/icon';
import { PressScale } from '../components/shared';
import { ease, Heading, Paragraph, spring, Text, useTheme, YStack } from '../design';

export interface CurtainMenuProps {
  /** @default five links */
  links?: string[];
  onSelect?: (link: string) => void;
}

const LINKS = ['Journal', 'Places', 'People', 'Shop', 'Contact'];

export function CurtainMenu({ links = LINKS, onSelect }: CurtainMenuProps) {
  const theme = useTheme();
  const [open, setOpen] = useState(false);
  const [page, setPage] = useState(links[0]);
  const [size, setSize] = useState({ width: 0, height: 0 });
  const far = Math.hypot(size.width, size.height) + 60;
  const curtain = useAnimatedStyle(() => ({ transform: [{ scale: withTiming(open ? 1 : 0, { duration: open ? 620 : 420, easing: ease.inOut }) }] }), [open]);
  return (
    <View style={[StyleSheet.absoluteFill, { overflow: 'hidden', backgroundColor: theme.background }]} onLayout={(e) => setSize(e.nativeEvent.layout)}>
      <YStack p="6" pt={130} gap="3"><Heading level={1}>{page}</Heading><Paragraph color="muted">Notes from the coast, written slowly and mostly outdoors.</Paragraph></YStack>
      <Animated.View pointerEvents="none" style={[{ position: 'absolute', width: far * 2, height: far * 2, borderRadius: far, right: 46 - far, top: 88 - far, backgroundColor: theme['accent-9'] }, curtain]} />
      <View pointerEvents={open ? 'auto' : 'none'} aria-hidden={!open} style={[StyleSheet.absoluteFill, { justifyContent: 'center', paddingLeft: 32, gap: 8 }]}>
        {links.map((link, i) => <Row key={link} link={link} i={i} open={open} on={link === page} onPress={() => { setPage(link); setOpen(false); onSelect?.(link); }} />)}
      </View>
      <PressScale to={0.85} accessibilityRole="button" accessibilityLabel={open ? 'Close the menu' : 'Open the menu'} aria-expanded={open} onPress={() => setOpen(!open)} style={{ position: 'absolute', right: 20, top: 62, width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center', backgroundColor: theme['accent-9'] }}><Icon name={open ? 'close' : 'menu'} color={theme['on-accent']} /></PressScale>
    </View>
  );
}

function Row({ link, i, open, on, onPress }: { link: string; i: number; open: boolean; on: boolean; onPress: () => void }) {
  const t = useDerivedValue(() => (open ? withDelay(210 + i * 55, withSpring(1, spring('medium'))) : withTiming(0, { duration: 130 })), [open]);
  const style = useAnimatedStyle(() => ({ opacity: t.value, transform: [{ translateY: (1 - t.value) * 44 }, { rotate: `${(1 - t.value) * 5}deg` }] }));
  return <Animated.View style={style}><Pressable accessibilityRole="link" onPress={onPress}><Text fontFamily="heading" fontWeight="700" fontSize="10" color="on-accent" style={{ opacity: on ? 1 : 0.7 }}>{link}</Text></Pressable></Animated.View>;
}
