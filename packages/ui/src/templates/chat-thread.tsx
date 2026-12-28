/**
 * @title Chat Thread
 * @category Life
 * @description A conversation that answers back. Bubbles spring in from their own side, and a double tap leaves a heart.
 * @tags chat, keyboard, layout
 * @keep the dots turning into the message that replaces them
 */
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, TextInput } from 'react-native';
import { GestureDetector, useTapGesture } from 'react-native-gesture-handler';
import Animated, { FadeIn, LinearTransition, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withSequence, withTiming, ZoomIn, ZoomOut } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';
import { Avatar } from '../components/avatar';
import { Icon } from '../components/icon';
import { PressScale, useFieldFont } from '../components/shared';
import { useWide } from '../components/panes';
import { Heading, Text, useTheme, View, XStack, YStack } from '../design';

export interface Message {
  id: number;
  text: string;
  mine: boolean;
  loved?: boolean;
}

export interface Chat {
  name: string;
  last: string;
  time: string;
}

export interface ChatThreadProps {
  /** @default 'Ana Sousa' */
  name?: string;
  messages?: Message[];
  /** Answer a message. The dots show until it settles. */
  onSend?: (text: string) => Promise<string | void>;
  /** Listed beside the conversation when the screen is wide enough. */
  chats?: Chat[];
  onOpenChat?: (name: string) => void;
}

const START: Message[] = [
  { id: 1, text: 'The boat leaves at six', mine: false },
  { id: 2, text: 'Six in the morning?', mine: true },
  { id: 3, text: 'In the evening, thankfully', mine: false, loved: true },
  { id: 4, text: 'Then I can bring the good bread', mine: true },
];
const CHATS: Chat[] = [
  { name: 'Ana Sousa', last: 'Then I can bring the good bread', time: '17:42' },
  { name: 'Theo Lind', last: 'The key is under the blue pot', time: '16:05' },
  { name: 'Mira Okafor', last: 'Sent you the photos from Sunday', time: '12:31' },
  { name: 'Jun Park', last: 'Same table as last time?', time: 'Fri' },
  { name: 'Rosa Marin', last: 'It fits. Thank you for looking', time: 'Thu' },
];
const REPLIES = ['Perfect, I will save you a seat', 'Ha, I was about to say the same', 'Bring a coat. It gets windy past the lighthouse', 'See you on the upper deck'];
const slide = LinearTransition.springify().damping(22).stiffness(240);

export function ChatThread({ name = 'Ana Sousa', messages = START, onSend, chats = CHATS, onOpenChat }: ChatThreadProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const wide = useWide();
  const font = useFieldFont();
  const [list, setList] = useState(messages);
  const [text, setText] = useState('');
  const [typing, setTyping] = useState(false);
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const next = useRef(100);
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);
  const send = async () => {
    const said = text.trim();
    if (!said) return;
    setText('');
    setList((l) => [...l, { id: next.current++, text: said, mine: true }]);
    setTyping(true);
    const answer = await (onSend?.(said) ?? new Promise<string>((resolve) => setTimeout(() => resolve(REPLIES[next.current % REPLIES.length]), 1700)));
    if (!alive.current) return;
    setTyping(false);
    if (answer) setList((l) => [...l, { id: next.current++, text: answer, mine: false }]);
  };
  const love = (id: number) => setList((l) => l.map((m) => (m.id === id ? { ...m, loved: !m.loved } : m)));
  return (
    <View flex={1} flexDirection="row" bg="background">
      {wide ? <Inbox chats={chats} current={name} onOpen={onOpenChat} /> : null}
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, minWidth: 0, paddingLeft: wide ? 0 : insets.left, paddingRight: insets.right, backgroundColor: theme.background }}>
        <XStack items="center" gap="3" px="4" pb="3" borderBottomWidth={1} borderBottomColor="border-color" style={{ paddingTop: insets.top + 10 }}>
          <Avatar name={name} size={42} />
          <YStack><Text fontWeight="600" fontSize="5">{name}</Text><Text fontSize="3" color="muted">{typing ? 'Typing' : 'Online'}</Text></YStack>
        </XStack>
        <ScrollView ref={scroll} keyboardShouldPersistTaps="handled" onContentSizeChange={() => scroll.current?.scrollToEnd({ animated: true })} contentContainerStyle={{ flexGrow: 1, justifyContent: 'flex-end', padding: 16, gap: 6 }}>
          <Text text="center" fontSize="3" color="muted" mb="3">Double tap a message to love it</Text>
          {list.map((m, i) => <Bubble key={m.id} message={m} last={list[i + 1]?.mine !== m.mine} onLove={love} />)}
          {typing ? (
            <Animated.View key="dots" entering={ZoomIn.springify().damping(15).stiffness(240)} exiting={ZoomOut.duration(110)} style={{ alignSelf: 'flex-start', transformOrigin: 'left bottom', flexDirection: 'row', gap: 5, paddingHorizontal: 16, height: 42, alignItems: 'center', borderRadius: 21, backgroundColor: theme['color-3'] }}>
              {[0, 1, 2].map((i) => <Dot key={i} index={i} />)}
            </Animated.View>
          ) : null}
        </ScrollView>
        <XStack items="center" gap="2" px="3" pt="2" style={{ paddingBottom: insets.bottom + 10 }}>
          <TextInput
            value={text}
            onChangeText={setText}
            onSubmitEditing={() => void send()}
            submitBehavior="submit"
            returnKeyType="send"
            placeholder="Write a message"
            placeholderTextColor={theme.muted}
            accessibilityLabel="Message"
            style={[font, { flex: 1, height: 46, borderRadius: 23, paddingHorizontal: 18, fontSize: 16, color: theme.color, backgroundColor: theme['color-3'] }]}
          />
          <PressScale to={0.85} disabled={!text.trim()} onPress={() => void send()} accessibilityRole="button" accessibilityLabel="Send">
            <View w={46} h={46} rounded="full" items="center" justify="center" bg={text.trim() ? 'accent-9' : 'color-3'}><Icon name="arrow-up" color={text.trim() ? 'on-accent' : 'muted'} strokeWidth={2.4} /></View>
          </PressScale>
        </XStack>
      </KeyboardAvoidingView>
    </View>
  );
}

/** The other half of a large screen: every chat, with this one marked. */
function Inbox({ chats, current, onOpen }: { chats: Chat[]; current: string; onOpen?: (name: string) => void }) {
  const insets = useSafeAreaInsets();
  return (
    <YStack w="50%" shrink={0} borderRightWidth={1} borderRightColor="border-color" style={{ paddingLeft: insets.left, paddingTop: insets.top + 14 }}>
      <Heading level={2} px="4" mb="3">Chats</Heading>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 8, paddingBottom: insets.bottom + 16 }}>
        {chats.map((c) => (
          <XStack key={c.name} items="center" gap="3" p="2.5" rounded="5" bg={c.name === current ? 'accent-3' : 'transparent press:color-3'} onPress={() => onOpen?.(c.name)} accessibilityRole="button" accessibilityLabel={`${c.name}. ${c.last}`} aria-selected={c.name === current}>
            <Avatar name={c.name} size={46} />
            <YStack flex={1} minW={0}>
              <Text fontWeight="600">{c.name}</Text>
              <Text fontSize="3" color="muted" numberOfLines={1}>{c.last}</Text>
            </YStack>
            <Text fontSize="2" color="muted">{c.time}</Text>
          </XStack>
        ))}
      </ScrollView>
    </YStack>
  );
}

function Bubble({ message, last, onLove }: { message: Message; last: boolean; onLove: (id: number) => void }) {
  const theme = useTheme();
  const { mine, text, loved, id } = message;
  const tap = useTapGesture({
    numberOfTaps: 2,
    onDeactivate: (e) => {
      'worklet';
      if (!e.canceled) scheduleOnRN(onLove, id);
    },
  });
  return (
    <Animated.View layout={slide} entering={ZoomIn.springify().damping(17).stiffness(230)} style={{ alignSelf: mine ? 'flex-end' : 'flex-start', transformOrigin: mine ? 'right bottom' : 'left bottom', maxWidth: '80%', marginBottom: loved ? 14 : last ? 8 : 0 }}>
      <GestureDetector gesture={tap}>
        <Animated.View
          accessible
          accessibilityLabel={`${mine ? 'You' : 'They'} said: ${text}${loved ? '. Loved' : ''}`}
          accessibilityActions={[{ name: 'activate', label: 'Love' }]}
          onAccessibilityAction={() => onLove(id)}
          style={{ paddingHorizontal: 16, paddingVertical: 11, borderRadius: 21, borderBottomRightRadius: mine && last ? 6 : 21, borderBottomLeftRadius: !mine && last ? 6 : 21, backgroundColor: mine ? theme['accent-9'] : theme['color-3'] }}
        >
          <Text fontSize="5" color={mine ? 'on-accent' : 'color'}>{text}</Text>
        </Animated.View>
      </GestureDetector>
      {loved ? (
        <Animated.View pointerEvents="none" entering={ZoomIn.springify().damping(9).stiffness(280)} exiting={ZoomOut.duration(120)} style={{ position: 'absolute', bottom: -13, [mine ? 'left' : 'right']: 10, width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: theme.background, borderWidth: 1, borderColor: theme['border-color'] }}>
          <Icon name="heart" size={15} filled color="accent-9" />
        </Animated.View>
      ) : null}
    </Animated.View>
  );
}

function Dot({ index }: { index: number }) {
  const theme = useTheme();
  const y = useSharedValue(0);
  useEffect(() => {
    y.value = withDelay(index * 130, withRepeat(withSequence(withTiming(-5, { duration: 240 }), withTiming(0, { duration: 240 }), withTiming(0, { duration: 340 })), -1));
  }, [index, y]);
  const style = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }] }));
  return <Animated.View entering={FadeIn} style={[{ width: 8, height: 8, borderRadius: 4, backgroundColor: theme['color-9'] }, style]} />;
}
