/**
 * @title Notice Stack
 * @category Interface
 * @description Notifications in a pile. Tap to fan them out, swipe one to clear it.
 * @tags gesture, list, stack
 * @keep only three cards showing in the pile
 */
import { useState } from 'react';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useDerivedValue, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';
import { Button } from '../components/button';
import { Icon, type IconName } from '../components/icon';
import { spring, Text, useSeriesColors, useTheme, View, XStack, YStack } from '../design';

interface Notice {
  id: string;
  icon: IconName;
  title: string;
  body: string;
}

const NOTICES: Notice[] = [
  { id: 'a', icon: 'mail', title: 'Mira', body: 'The proofs are in, page nine sings.' },
  { id: 'b', icon: 'calendar', title: 'Ferry at 16:40', body: 'Gate opens in twenty minutes.' },
  { id: 'c', icon: 'heart', title: 'Teo liked your photo', body: 'Harbour, last light.' },
  { id: 'd', icon: 'bag', title: 'Parcel delivered', body: 'Left with the florist downstairs.' },
  { id: 'e', icon: 'bolt', title: 'Battery full', body: 'You can unplug the bike.' },
];
const CARD = 78;

export interface NoticeStackProps {
  notices?: Notice[];
}

export function NoticeStack({ notices = NOTICES }: NoticeStackProps) {
  const insets = useSafeAreaInsets();
  const [list, setList] = useState(notices);
  const [open, setOpen] = useState(false);
  return (
    <YStack flex={1} bg="background" px="4" style={{ paddingTop: insets.top + 34 }} gap="4">
      <XStack justify="space-between" items="center" h={36}>
        <Text fontFamily="heading" fontSize="7" fontWeight="700">Notifications</Text>
        {open && list.length > 0 ? <Button size="sm" look="soft" round onPress={() => setOpen(false)}>Stack</Button> : null}
      </XStack>
      <View flex={1}>
        {list.map((n, i) => <Card key={n.id} notice={n} index={i} open={open} onPress={() => setOpen(true)} onClear={() => setList((all) => all.filter((x) => x.id !== n.id))} />)}
        {list.length === 0 ? (
          <YStack items="center" gap="4" pt="9"><Text color="muted">All caught up.</Text><Button look="soft" onPress={() => { setList(notices); setOpen(false); }}>Bring them back</Button></YStack>
        ) : null}
      </View>
    </YStack>
  );
}

function Card({ notice, index, open, onPress, onClear }: { notice: Notice; index: number; open: boolean; onPress: () => void; onClear: () => void }) {
  const theme = useTheme();
  const colors = useSeriesColors();
  const place = useDerivedValue(() => withSpring(open ? index * (CARD + 10) : Math.min(index, 3) * 11, spring({ duration: 480 + index * 40, bounce: 0.22 })));
  const depth = useDerivedValue(() => withSpring(open ? 0 : Math.min(index, 3), spring('medium')));
  const x = useSharedValue(0);
  const pan = usePanGesture({
    enabled: open || index === 0,
    activeOffsetX: [-10, 10],
    onUpdate: (e) => {
      'worklet';
      x.value = e.translationX;
    },
    onDeactivate: (e) => {
      'worklet';
      const out = Math.abs(e.translationX + e.velocityX * 0.12) > 130;
      if (!out) x.value = withSpring(0, spring('bouncy'));
      else x.value = withTiming(Math.sign(e.translationX) * 460, { duration: 200 }, () => {
        'worklet';
        scheduleOnRN(onClear);
      });
    },
  });
  const style = useAnimatedStyle(() => ({
    opacity: Math.max(0, Math.min(1, 3 - depth.value)) * (1 - Math.min(1, Math.abs(x.value) / 420)),
    transform: [{ translateY: place.value }, { translateX: x.value }, { rotate: `${x.value / 60}deg` }, { scale: 1 - depth.value * 0.045 }],
  }));
  return (
    <GestureDetector gesture={pan}>
      <Animated.View style={[{ position: 'absolute', left: 0, right: 0, height: CARD, zIndex: 10 - index, borderRadius: 22, backgroundColor: theme['background-strong'], borderWidth: 1, borderColor: theme['border-color'], boxShadow: `0px 6px 18px ${theme['shadow-color']}` }, style]}>
        <XStack flex={1} items="center" gap="3" px="4" onPress={onPress} accessibilityRole="button" accessibilityLabel={`${notice.title}. ${notice.body}`} accessibilityActions={[{ name: 'delete', label: 'Clear' }]} onAccessibilityAction={onClear}>
          <View w={42} h={42} rounded="4" bg={colors[index % colors.length]} items="center" justify="center"><Icon name={notice.icon} color="#ffffff" /></View>
          <YStack flex={1}><Text fontWeight="600">{notice.title}</Text><Text fontSize="3" color="muted" numberOfLines={1}>{notice.body}</Text></YStack>
        </XStack>
      </Animated.View>
    </GestureDetector>
  );
}
