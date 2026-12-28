/**
 * @title Stagger
 * @category Lists
 * @description Wrap anything and its children arrive one after another, from whichever side or center you choose.
 * @tags stagger, entrance, layout
 * @keep the order being worked out from the number of children
 */
import { Children, isValidElement, useState, type ReactNode } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { FadeInDown, FadeInLeft, FadeInUp, ZoomIn } from 'react-native-reanimated';
import { Button } from '../components/button';
import { Icon, type IconName } from '../components/icon';
import { useTheme, YStack } from '../design';

export interface StaggerProps {
  children: ReactNode;
  /** Milliseconds between children. @default 60 */
  gap?: number;
  /** Which child goes first. @default 'first' */
  from?: 'first' | 'last' | 'center' | 'edges';
  /** @default 'up' */
  motion?: 'up' | 'down' | 'side' | 'zoom';
  style?: StyleProp<ViewStyle>;
}

const MOTIONS = { up: FadeInDown, down: FadeInUp, side: FadeInLeft, zoom: ZoomIn };

export function Stagger({ children, gap = 60, from = 'first', motion = 'up', style }: StaggerProps) {
  const all = Children.toArray(children);
  const middle = (all.length - 1) / 2;
  const turn = (i: number) => (from === 'first' ? i : from === 'last' ? all.length - 1 - i : from === 'center' ? Math.abs(i - middle) : middle - Math.abs(i - middle));
  return <View style={style}>{all.map((child, i) => <Animated.View key={isValidElement(child) ? child.key : i} entering={MOTIONS[motion].delay(turn(i) * gap).springify().damping(14).stiffness(170)}>{child}</Animated.View>)}</View>;
}

const ICONS: IconName[] = ['home', 'heart', 'star', 'bell', 'camera', 'mic', 'mail', 'bag', 'card', 'chart', 'calendar', 'pin'];

/** A grid that shows `Stagger` and can be played again. */
export function StaggerDemo(props: Omit<StaggerProps, 'children'>) {
  const theme = useTheme();
  const [run, setRun] = useState(0);
  return (
    <YStack gap="6" items="center">
      <Stagger key={`${run}${props.from}${props.motion}${props.gap}`} {...props} style={{ flexDirection: 'row', flexWrap: 'wrap', width: 288, gap: 12 }}>
        {ICONS.map((icon, i) => <View key={icon} style={{ width: 88, height: 88, borderRadius: 24, alignItems: 'center', justifyContent: 'center', backgroundColor: i % 5 === 0 ? theme['accent-9'] : theme['accent-4'] }}><Icon name={icon} size={30} color={i % 5 === 0 ? theme['on-accent'] : theme['accent-11']} /></View>)}
      </Stagger>
      <Button look="soft" icon="refresh" onPress={() => setRun((n) => n + 1)}>Play again</Button>
    </YStack>
  );
}
