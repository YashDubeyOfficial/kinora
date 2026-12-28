/**
 * @title Reading Bar
 * @category Menus
 * @description An article with a bar that hides as you read, returns when you look back, and settles under the last line.
 * @tags scroll, progress, footer
 * @keep the bar joining the page at the end instead of covering it
 */
import { useState } from 'react';
import { View } from 'react-native';
import Animated, { useAnimatedScrollHandler, useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { Icon } from '../components/icon';
import { Heading, Paragraph, spring, Text, useTheme, XStack } from '../design';

export interface ReadingBarProps {
  /** @default 'The slow ferry' */
  title?: string;
  /** One entry for each paragraph. */
  text?: string[];
}

const TEXT = ['It leaves at ten past seven, whatever the timetable says. Everyone who takes it knows, so nobody runs.', 'The crossing is forty minutes in good weather. You can sit inside with the engine, or outside with the birds. Most people choose the birds.', 'Halfway over, the phone signal gives up. You can see it happen: one after another, heads come up and look at the water.', 'There is a man who sells tea from a flask. He has never named a price. People put coins in a tin and he looks at the hills.', 'By the time the island is close enough to have windows, the whole deck has gone quiet. Not sad. Just finished with talking.', 'Then the ropes go over, somebody waves at somebody, and the ordinary day begins again with a bump.'];

export function ReadingBar({ title = 'The slow ferry', text = TEXT }: ReadingBarProps) {
  const theme = useTheme();
  const [sizes, setSizes] = useState({ room: 0, tall: 0 });
  const y = useSharedValue(0);
  const last = useSharedValue(0);
  const hide = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((e) => {
    const now = Math.max(0, e.contentOffset.y);
    const d = now - last.value;
    if (Math.abs(d) > 5) hide.value = withSpring(d > 0 && now > 40 ? 1 : 0, spring('medium'));
    last.value = now;
    y.value = now;
  });
  const end = Math.max(1, sizes.tall - sizes.room);
  // Room left under the text. When the end is this close, the bar stays put and scrolls with it.
  const bar = useAnimatedStyle(() => ({ transform: [{ translateY: Math.min(hide.value * 110, Math.max(0, end - y.value)) }] }));
  const line = useAnimatedStyle(() => ({ width: `${Math.min(1, y.value / end) * 100}%` }));
  return (
    <View style={{ flex: 1, backgroundColor: theme.background, overflow: 'hidden' }}>
      <Animated.ScrollView onScroll={onScroll} scrollEventThrottle={16} onLayout={(e) => { const room = e.nativeEvent.layout.height; setSizes((s) => ({ ...s, room })); }} onContentSizeChange={(_, tall) => setSizes((s) => ({ ...s, tall }))} contentContainerStyle={{ padding: 26, paddingTop: 84, paddingBottom: 120, gap: 20 }}>
        <Heading level={1}>{title}</Heading>
        {text.map((p) => <Paragraph key={p} fontSize="6" lineHeight={30}>{p}</Paragraph>)}
      </Animated.ScrollView>
      <Animated.View style={[{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 88, backgroundColor: theme['background-strong'], borderTopWidth: 1, borderColor: theme['border-color'] }, bar]}>
        <Animated.View style={[{ height: 3, backgroundColor: theme['accent-9'] }, line]} />
        <XStack flex={1} items="center" justify="space-between" px="6" pb="3"><XStack gap="2" items="center"><Icon name="heart" color="accent-9" /><Text fontWeight="600">214</Text></XStack><Text color="muted">4 min read</Text><Icon name="send" /></XStack>
      </Animated.View>
    </View>
  );
}
