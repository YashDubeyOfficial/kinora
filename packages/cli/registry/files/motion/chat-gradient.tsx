/**
 * @title Chat Gradient
 * @category Lists
 * @description Your messages share one gradient across the screen, so each bubble changes color as it scrolls.
 * @tags scroll, chat, color
 * @keep the color belonging to the screen and not to the bubble
 */
import { useState } from 'react';
import { View } from 'react-native';
import Animated, { interpolateColor, useAnimatedScrollHandler, useAnimatedStyle, useSharedValue, type SharedValue } from 'react-native-reanimated';
import { Text, useSeriesColors, useTheme } from '../design';

export interface ChatGradientProps {
  /** @default a short conversation */
  messages?: { text: string; mine?: boolean }[];
  /** Top to bottom. Uses your accent and two series colors when left out. */
  colors?: string[];
}

const TALK = ['Are you near the window?', '*Yes, why?', 'Look at the sky', '*Oh wow', '*That is not a normal pink', 'It started ten minutes ago', '*I am going up to the roof', 'Take a jacket this time', '*You always say that', 'And I am always right', '*Fine. Taking the jacket', '*It is even better from here', 'Send me one', '*The camera makes it look fake', 'Then just tell me about it', '*Okay. So it is orange at the edge', '*Then pink, then something that is nearly green', 'Nearly green is my favorite color'].map((t) => ({ text: t.replace('*', ''), mine: t.startsWith('*') }));

export function ChatGradient({ messages = TALK, colors }: ChatGradientProps) {
  const theme = useTheme();
  const series = useSeriesColors();
  const [room, setRoom] = useState(1);
  const y = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((e) => {
    y.value = e.contentOffset.y;
  });
  const stops = colors ?? [series[4] ?? series[0], theme['accent-9'], series[2]];
  return (
    <View style={{ flex: 1, backgroundColor: theme.background }} onLayout={(e) => setRoom(e.nativeEvent.layout.height)}>
      <Animated.ScrollView onScroll={onScroll} scrollEventThrottle={16} contentContainerStyle={{ padding: 16, paddingTop: 70, paddingBottom: 60, gap: 8 }}>
        {messages.map((m, i) => <Bubble key={i} {...m} y={y} room={room} stops={stops} />)}
      </Animated.ScrollView>
    </View>
  );
}

function Bubble({ text, mine, y, room, stops }: { text: string; mine?: boolean; y: SharedValue<number>; room: number; stops: string[] }) {
  const theme = useTheme();
  const top = useSharedValue(0);
  const plain = theme['color-3'];
  const color = useAnimatedStyle(() => ({ backgroundColor: mine ? interpolateColor((top.value - y.value) / room, stops.map((_, i) => i / (stops.length - 1)), stops) : plain }));
  return (
    <Animated.View onLayout={(e) => { top.value = e.nativeEvent.layout.y; }} style={[{ alignSelf: mine ? 'flex-end' : 'flex-start', maxWidth: '78%', paddingHorizontal: 16, paddingVertical: 11, borderRadius: 22, borderBottomRightRadius: mine ? 6 : 22, borderBottomLeftRadius: mine ? 22 : 6 }, color]}>
      <Text fontSize="5" color={mine ? '#ffffff' : 'color'}>{text}</Text>
    </Animated.View>
  );
}
