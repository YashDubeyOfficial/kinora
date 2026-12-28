/**
 * @title Product Page
 * @category Shop
 * @description Swipe the product around, choose a color and size, and the bag counts up.
 * @tags shop, carousel, form
 * @keep the color choice repainting the drawing, not swapping a photo
 */
import { useState } from 'react';
import Svg, { Ellipse, Path } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Accordion } from '../components/accordion';
import { Badge } from '../components/badge';
import { Button } from '../components/button';
import { Icon } from '../components/icon';
import { Rating } from '../components/rating';
import { SegmentedControl } from '../components/segmented-control';
import { Stepper } from '../components/stepper';
import { Panes, useWide } from '../components/panes';
import { Heading, mix, Paragraph, Text, useSeriesColors, useTheme, View, XStack, YStack } from '../design';
import { Coverflow } from '../motion/coverflow';
import { Scroller } from './shared';

const NAMES = ['Ember', 'Lagoon', 'Pollen', 'Petal'];
const ANGLES = ['front', 'side', 'close'] as const;

export interface ProductPageProps {
  /** @default 'Ridge mug' */
  title?: string;
  /** @default 24 */
  price?: number;
  onAdd?: (order: { color: string; size: string; count: number }) => void;
}

export function ProductPage({ title = 'Ridge mug', price = 24, onAdd }: ProductPageProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const wide = useWide();
  const colors = useSeriesColors();
  const [color, setColor] = useState(0);
  const [size, setSize] = useState('300 ml');
  const [count, setCount] = useState(1);
  const [bag, setBag] = useState(0);
  const [liked, setLiked] = useState(false);
  const paint = colors[color];
  return (
    <View flex={1}>
      <Scroller bottom={96}>
        <XStack justify="space-between" items="center">
          <View w={40} h={40} rounded="full" bg="color-3" items="center" justify="center" onPress={() => setLiked(!liked)} accessibilityRole="button" accessibilityLabel={liked ? 'Remove from saved' : 'Save'}><Icon name="heart" size={20} filled={liked} color={liked ? 'accent-9' : 'color'} /></View>
          <View w={40} h={40} items="center" justify="center" accessibilityLabel={`Bag, ${bag} items`}>
            <Icon name="bag" />
            {bag > 0 ? <View position="absolute" top={-4} right={-6}><Badge count={bag} look="solid" /></View> : null}
          </View>
        </XStack>
        <Panes
          first={
            <View mx={wide ? 0 : '-4'} overflow={wide ? 'hidden' : 'visible'} rounded="7">
              <Coverflow data={ANGLES} itemWidth={250} itemHeight={270} renderItem={(angle) => (
                <View flex={1} rounded="7" bg={mix(paint, theme.background, 0.8)} items="center" justify="center" overflow="hidden"><Mug color={paint} angle={angle} /></View>
              )} />
            </View>
          }
          second={
            <YStack gap="5">
              <YStack gap="2">
                <XStack justify="space-between" items="flex-start" gap="3"><Heading level={1} shrink={1}>{title}</Heading><Text fontFamily="heading" fontSize="8" fontWeight="700">{`$${price}`}</Text></XStack>
                <XStack gap="2" items="center"><Rating value={4.5} size={18} step={0.5} /><Text fontSize="3" color="muted">212 reviews</Text></XStack>
                <Paragraph>Thrown by hand, glazed twice, and heavy enough to stay where you put it.</Paragraph>
              </YStack>
              <YStack gap="2">
                <Text fontWeight="600">{`Color: ${NAMES[color]}`}</Text>
                <XStack gap="3">
                  {NAMES.map((n, i) => (
                    <View key={n} w={44} h={44} rounded="full" borderWidth={2} borderColor={i === color ? 'color' : 'transparent'} items="center" justify="center" onPress={() => setColor(i)} accessibilityRole="radio" accessibilityLabel={n} aria-checked={i === color}>
                      <View w={34} h={34} rounded="full" bg={colors[i]} />
                    </View>
                  ))}
                </XStack>
              </YStack>
              <YStack gap="2"><Text fontWeight="600">Size</Text><SegmentedControl options={['200 ml', '300 ml', '450 ml']} value={size} onValueChange={setSize} full /></YStack>
              <Accordion items={[{ key: 'care', title: 'Care', content: 'Safe in the dishwasher and the microwave. The rim is bare clay, so dry it well.' }, { key: 'post', title: 'Delivery', content: 'Leaves the studio in two days. Returns are free for a month.' }]} />
            </YStack>
          }
        />
      </Scroller>
      <XStack position="absolute" left={0} right={0} bottom={0} pl={insets.left + 16} pr={insets.right + 16} pt="3" pb={34} gap="3" items="center" bg="background-strong" borderTopWidth={1} borderTopColor="border-color">
        <Stepper value={count} onValueChange={setCount} min={1} max={9} />
        <View flex={1}><Button full size="lg" onPress={() => { setBag(bag + count); onAdd?.({ color: NAMES[color], size, count }); }}>{`Add, $${price * count}`}</Button></View>
      </XStack>
    </View>
  );
}

function Mug({ color, angle }: { color: string; angle: (typeof ANGLES)[number] }) {
  const dark = mix(color, '#000000', 0.25);
  const light = mix(color, '#ffffff', 0.3);
  const zoom = angle === 'close' ? 1.7 : 1;
  return (
    <View w={200 * zoom} h={200 * zoom}>
      <Svg viewBox="0 0 200 200" width="100%" height="100%">
        <Ellipse cx={96} cy={176} rx={62} ry={9} fill="#000000" opacity={0.14} />
        {angle === 'front' ? null : <Path d="M140 74 C186 66 186 140 134 138" stroke={dark} strokeWidth={15} fill="none" strokeLinecap="round" />}
        <Path d="M42 50 C42 122 50 172 66 174 H126 C142 172 150 122 150 50 Z" fill={color} />
        <Path d="M54 62 C55 120 60 160 70 170" stroke={light} strokeWidth={9} fill="none" strokeLinecap="round" />
        {[84, 104, 124].map((y) => <Path key={y} d={`M46 ${y} Q96 ${y + 13} 147 ${y}`} stroke={dark} strokeWidth={3} fill="none" opacity={0.6} />)}
        <Ellipse cx={96} cy={50} rx={54} ry={13} fill={light} />
        <Ellipse cx={96} cy={52} rx={46} ry={9} fill={dark} />
      </Svg>
    </View>
  );
}
