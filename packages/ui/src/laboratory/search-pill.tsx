/**
 * @title Search Pill
 * @category Interface
 * @description A round button that opens into a search field, with results dropping in underneath as you type.
 * @tags input, spring, list
 * @keep the icon sliding with the edge, so the button and the field are plainly the same thing
 */
import { useRef, useState, type ComponentRef } from 'react';
import { TextInput } from 'react-native';
import Animated, { FadeInUp, FadeOut, LinearTransition, useAnimatedStyle, useDerivedValue, withSpring } from 'react-native-reanimated';
import { Icon } from '../components/icon';
import { PressScale, useFieldFont } from '../components/shared';
import { spring, Text, useTheme, View, XStack, YStack } from '../design';
import { useStage } from './kit';

const PLACES = ['Lisbon', 'Lima', 'Ljubljana', 'London', 'Kyoto', 'Oslo', 'Porto', 'Prague', 'Reykjavik', 'Seoul', 'Tallinn', 'Valencia'];

export interface SearchPillProps {
  items?: string[];
  /** @default 'Search places' */
  placeholder?: string;
  onPick?: (item: string) => void;
}

export function SearchPill({ items = PLACES, placeholder = 'Search places', onPick }: SearchPillProps) {
  const theme = useTheme();
  const font = useFieldFont('500');
  const [size, onLayout] = useStage();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  const [picked, setPicked] = useState('');
  const field = useRef<ComponentRef<typeof TextInput>>(null);
  const k = useDerivedValue(() => withSpring(open ? 1 : 0, spring('medium')));
  const wide = Math.min(size.width - 40, 420);
  const pill = useAnimatedStyle(() => ({ width: 64 + (wide - 64) * k.value }));
  const inner = useAnimatedStyle(() => ({ opacity: Math.max(0, k.value * 2 - 1) }));
  const found = items.filter((i) => i.toLowerCase().includes(text.trim().toLowerCase())).slice(0, 5);
  const show = () => {
    setOpen(true);
    setTimeout(() => field.current?.focus(), 120);
  };
  const close = (item?: string) => {
    if (item) {
      setPicked(item);
      onPick?.(item);
    }
    setText('');
    setOpen(false);
    field.current?.blur();
  };
  return (
    <YStack flex={1} bg="background" items="center" onLayout={onLayout} style={{ paddingTop: size.height * 0.2 }}>
      <Animated.View style={[{ height: 64, borderRadius: 32, overflow: 'hidden', backgroundColor: open ? theme['color-3'] : theme['accent-9'] }, pill]}>
        <PressScale to={0.94} disabled={open} onPress={show} accessibilityRole="button" accessibilityLabel={placeholder} style={{ position: 'absolute', left: 0, top: 0, width: 64, height: 64, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="search" size={24} color={open ? 'muted' : 'on-accent'} strokeWidth={2.4} />
        </PressScale>
        <Animated.View pointerEvents={open ? 'auto' : 'none'} style={[{ position: 'absolute', left: 60, top: 0, width: Math.max(0, wide - 60), height: 64, flexDirection: 'row', alignItems: 'center' }, inner]}>
          <TextInput ref={field} value={text} onChangeText={setText} editable={open} placeholder={placeholder} placeholderTextColor={theme.muted} accessibilityLabel={placeholder} onSubmitEditing={() => close(found[0])} style={[font, { flex: 1, height: 64, fontSize: 17, color: theme.color }]} />
          <PressScale to={0.85} onPress={() => close()} accessibilityRole="button" accessibilityLabel="Close search" style={{ width: 56, height: 64, alignItems: 'center', justifyContent: 'center' }}><Icon name="close" size={20} color="muted" /></PressScale>
        </Animated.View>
      </Animated.View>
      <YStack mt="3" gap="1" w={Math.max(0, wide)}>
        {open ? found.map((item, i) => (
          <Animated.View key={item} layout={LinearTransition.springify().damping(24).stiffness(260)} entering={FadeInUp.delay(70 + i * 38).springify().damping(20)} exiting={FadeOut.duration(90)}>
            <XStack items="center" gap="3" px="4" h={54} rounded="5" bg="transparent hover:color-2 press:color-3" onPress={() => close(item)} accessibilityRole="button" accessibilityLabel={item}>
              <Icon name="pin" size={19} color="accent-9" /><Text fontSize="5" fontWeight="500">{item}</Text>
            </XStack>
          </Animated.View>
        )) : (
          <Animated.View entering={FadeInUp.delay(160)} style={{ alignItems: 'center' }}><Text color="muted">{picked ? `You picked ${picked}` : 'Tap to search'}</Text></Animated.View>
        )}
        {open && !found.length ? <View items="center" py="5"><Text color="muted">Nothing by that name</Text></View> : null}
      </YStack>
    </YStack>
  );
}
