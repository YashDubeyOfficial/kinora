/**
 * @title Photo Pile
 * @category Interface
 * @description A loose pile of prints that deals itself into a grid. Tap a print to bring it to the front.
 * @tags layout, spring, gallery
 * @keep the small tilt of each print, different every time you gather them
 */
import { useState } from 'react';
import { Pressable } from 'react-native';
import Animated, { useAnimatedStyle, useDerivedValue, withDelay, withSpring } from 'react-native-reanimated';
import { Button } from '../components/button';
import { Half } from '../components/panes';
import { spring, View } from '../design';
import { useStage, type Size } from './kit';
import { Scenery } from './scenery';

export interface PhotoPileProps {
  /** @default 9 */
  count?: number;
}

export function PhotoPile({ count = 9 }: PhotoPileProps) {
  const [size, onLayout] = useStage();
  const [open, setOpen] = useState(false);
  const [round, setRound] = useState(1);
  const [big, setBig] = useState(-1);
  const toggle = () => {
    setBig(-1);
    if (open) setRound(round + 1);
    setOpen(!open);
  };
  return (
    <Half>
      <View flex={1} bg="background" onLayout={onLayout}>
        {size.width > 0 ? Array.from({ length: count }, (_, i) => <Print key={i} index={i} {...{ count, size, open, round }} big={big === i} dim={big >= 0 && big !== i} onPress={() => (open ? setBig(big === i ? -1 : i) : toggle())} />) : null}
        <View position="absolute" left={0} right={0} bottom={56} items="center"><Button look="soft" onPress={toggle}>{open ? 'Gather' : 'Deal'}</Button></View>
      </View>
    </Half>
  );
}

function Print({ index, count, size, open, round, big, dim, onPress }: { index: number; count: number; size: Size; open: boolean; round: number; big: boolean; dim: boolean; onPress: () => void }) {
  const cols = 3;
  const w = Math.min((size.width - 40) / cols, (size.height * 0.68) / Math.ceil(count / cols) / 1.22);
  const h = w * 1.22;
  const tilt = Math.sin(index * 12.9 + round * 4.1) * 13;
  const rows = Math.ceil(count / cols);
  const goal = big
    ? { x: 0, y: -size.height * 0.04, r: 0, s: Math.min(2.5, (size.width - 56) / w) }
    : open
      ? { x: ((index % cols) - 1) * w, y: (Math.floor(index / cols) - (rows - 1) / 2) * h - size.height * 0.04, r: 0, s: 1 }
      : { x: Math.sin(index * 5.3 + round) * 14, y: Math.cos(index * 3.1 + round * 2) * 12 - size.height * 0.04, r: tilt, s: 1.65 };
  const wait = big || dim ? 0 : (open ? count - index : index) * 34;
  const [x, y] = [useDerivedValue(() => withDelay(wait, withSpring(goal.x, spring('medium')))), useDerivedValue(() => withDelay(wait, withSpring(goal.y, spring('medium'))))];
  const [r, s] = [useDerivedValue(() => withDelay(wait, withSpring(goal.r, spring('bouncy')))), useDerivedValue(() => withDelay(wait, withSpring(goal.s, spring('medium'))))];
  const fade = useDerivedValue(() => withSpring(dim ? 0.25 : 1, spring('medium')));
  const style = useAnimatedStyle(() => ({ opacity: Math.min(1, fade.value), transform: [{ translateX: x.value }, { translateY: y.value }, { rotateZ: `${r.value}deg` }, { scale: s.value }] }));
  return (
    <Animated.View style={[{ position: 'absolute', left: size.width / 2 - w / 2, top: size.height / 2 - h / 2, width: w, height: h, padding: 5, zIndex: big ? 100 : index }, style]}>
      <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={`Print ${index + 1}`} aria-expanded={big} style={{ flex: 1 }}>
        <View flex={1} p={5} pb={16} bg="#ffffff" rounded="2" style={{ boxShadow: '0 3px 12px rgba(30,20,20,0.22)' }}><View flex={1} overflow="hidden" rounded="1"><Scenery index={index} /></View></View>
      </Pressable>
    </Animated.View>
  );
}
