import { useState } from 'react';
import { ArcCarousel } from '@kinora/ui/motion/arc-carousel';
import { CardDeck } from '@kinora/ui/motion/card-deck';
import { Coverflow } from '@kinora/ui/motion/coverflow';
import { CubeCarousel } from '@kinora/ui/motion/cube-carousel';
import { FlipCard } from '@kinora/ui/motion/flip-card';
import { FlipReel } from '@kinora/ui/motion/flip-reel';
import { Marquee } from '@kinora/ui/motion/marquee';
import { Odometer } from '@kinora/ui/motion/odometer';
import { ParallaxCarousel } from '@kinora/ui/motion/parallax-carousel';
import { ScrollStack } from '@kinora/ui/motion/scroll-stack';
import { TextReveal } from '@kinora/ui/motion/text-reveal';
import { TiltCard, TiltLayer } from '@kinora/ui/motion/tilt-card';
import { WheelPicker } from '@kinora/ui/motion/wheel-picker';
import { Button } from '@kinora/ui/components/button';
import { Heading, Mono, Paragraph, Surface, Text, View, XStack, YStack } from '@kinora/ui/design';
import { BirdFrame, FILM, Poster, scenes, type Scene } from './art';
import { moreMotion } from './motion-more';
import type { Control, Demo } from './types';

const flag = (name: string, value = false): Control => ({ type: 'boolean', name, value });
const choice = (name: string, options: readonly string[], value = options[0]): Control => ({ type: 'select', name, options, value });
const range = (name: string, min: number, max: number, value: number, step = 1): Control => ({ type: 'number', name, min, max, step, value });

function Card({ scene, words = true }: { scene: Scene; words?: boolean }) {
  return (
    <View flex={1} rounded="7" overflow="hidden">
      <Poster scene={scene} />
      {words ? (
        <YStack position="absolute" left={18} bottom={16}>
          <Text fontFamily="heading" fontSize="6" fontWeight="700" color="#ffffff">{scene.title}</Text>
          <Text fontSize="3" color="rgba(255, 255, 255, 0.8)">{scene.place}</Text>
        </YStack>
      ) : null}
    </View>
  );
}

const poster = (scene: Scene) => <Card scene={scene} />;
const byKey = (scene: Scene) => scene.key;
const usage = (name: string, slug: string, jsx: string) => `import { ${name} } from './kinora/motion/${slug}';\n\n${jsx}`;
const list = (name: string, extra = '') => `<${name}\n  data={places}\n  renderItem={(place) => <Poster place={place} />}${extra}$props\n/>`;

/** Title of the item in the middle, under a carousel. */
function Titled({ initial = 0, children }: { initial?: number; children: (onIndexChange: (i: number) => void) => React.ReactNode }) {
  const [i, setI] = useState(initial);
  return (
    <YStack mx="-3" gap="3">
      {children(setI)}
      <YStack items="center">
        <Heading level={3}>{scenes[i].title}</Heading>
        <Paragraph fontSize="3">{scenes[i].place}</Paragraph>
      </YStack>
    </YStack>
  );
}

function TimeDemo(props: Record<string, any>) {
  const [hour, setHour] = useState(6);
  const [minute, setMinute] = useState(30);
  const [half, setHalf] = useState(0);
  const two = (n: number) => String(n).padStart(2, '0');
  return (
    <YStack gap="4">
      <Heading level={2} text="center">{`Wake me at ${hour + 1}:${two(minute)} ${half ? 'PM' : 'AM'}`}</Heading>
      <XStack>
        <WheelPicker label="Hour" options={Array.from({ length: 12 }, (_, i) => String(i + 1))} value={hour} onValueChange={setHour} {...props} />
        <WheelPicker label="Minute" options={Array.from({ length: 60 }, (_, i) => two(i))} value={minute} onValueChange={setMinute} {...props} />
        <WheelPicker label="Half of the day" options={['AM', 'PM']} value={half} onValueChange={setHalf} visible={props.visible} />
      </XStack>
    </YStack>
  );
}

function OdometerDemo({ size, currency }: { size: number; currency: boolean }) {
  const [value, setValue] = useState(1284);
  return (
    <YStack gap="6" items="center">
      <Odometer value={value} size={size} format={currency ? (v) => `$${v.toLocaleString('en-US')}` : undefined} />
      <XStack gap="2" flexWrap="wrap" justify="center">
        <Button size="sm" look="soft" onPress={() => setValue((v) => v + 1)}>Add 1</Button>
        <Button size="sm" look="soft" onPress={() => setValue((v) => v + 137)}>Add 137</Button>
        <Button size="sm" look="soft" onPress={() => setValue((v) => Math.max(0, v - 995))}>Take 995</Button>
        <Button size="sm" onPress={() => setValue(Math.round(Math.random() * 99999))}>Surprise me</Button>
      </XStack>
    </YStack>
  );
}

export const motion: Demo[] = [
  {
    slug: 'arc-carousel',
    controls: [range('radius', 260, 1400, 900, 20), range('itemWidth', 140, 280, 220, 10), range('gap', 0, 60, 18), range('sideScale', 0.6, 1, 0.9, 0.05), flag('loop', true)],
    render: (v) => <Titled>{(set) => <ArcCarousel key={String(v.loop)} data={scenes} keyExtractor={byKey} renderItem={(s) => <Card scene={s} words={false} />} onIndexChange={set} itemHeight={300} {...v} />}</Titled>,
    usage: usage('ArcCarousel', 'arc-carousel', list('ArcCarousel')),
  },
  {
    slug: 'coverflow',
    controls: [range('turn', 0, 85, 58), range('spacing', 16, 100, 46), range('perspective', 300, 1600, 700, 50)],
    render: (v) => <Titled initial={2}>{(set) => <Coverflow data={scenes} keyExtractor={byKey} renderItem={(s) => <Card scene={s} words={false} />} onIndexChange={set} initial={2} itemHeight={240} {...v} />}</Titled>,
    usage: usage('Coverflow', 'coverflow', list('Coverflow')),
  },
  {
    slug: 'cube-carousel',
    controls: [range('perspective', 400, 2000, 900, 50), range('height', 240, 520, 420, 10)],
    render: (v) => <CubeCarousel data={scenes} keyExtractor={byKey} renderItem={(s) => <View flex={1}><Poster scene={s} /><YStack position="absolute" left={20} bottom={20}><Text fontFamily="heading" fontSize="8" fontWeight="700" color="#ffffff">{s.title}</Text><Text color="rgba(255, 255, 255, 0.8)">{s.place}</Text></YStack></View>} {...v} />,
    usage: usage('CubeCarousel', 'cube-carousel', list('CubeCarousel')),
  },
  {
    slug: 'parallax-carousel',
    controls: [range('depth', 0, 0.5, 0.28, 0.02), range('itemWidth', 200, 330, 280, 10), range('gap', 0, 40, 14)],
    render: (v) => (
      <View mx="-3">
        <ParallaxCarousel
          data={scenes}
          keyExtractor={byKey}
          renderItem={(s) => <Poster scene={s} />}
          renderCaption={(s) => <YStack p="5"><Text fontFamily="heading" fontSize="8" fontWeight="700" color="#ffffff">{s.title}</Text><Text color="rgba(255, 255, 255, 0.8)">{s.place}</Text></YStack>}
          itemHeight={420}
          {...v}
        />
      </View>
    ),
    usage: usage('ParallaxCarousel', 'parallax-carousel', list('ParallaxCarousel', '\n  renderCaption={(place) => <Title>{place.name}</Title>}')),
  },
  {
    slug: 'flip-reel',
    controls: [range('speed', 2, 24, 10), range('distance', 6, 40, 16), flag('autoPlay', true)],
    render: (v) => (
      <YStack items="center" gap="2">
        <FlipReel frames={FILM} renderFrame={(i) => <BirdFrame index={i} />} width={250} height={182} {...v} />
        <Paragraph fontSize="3">Drag sideways to crank it.</Paragraph>
      </YStack>
    ),
    usage: usage('FlipReel', 'flip-reel', `<FlipReel\n  frames={16}\n  renderFrame={(i) => <Image source={frames[i]} />}$props\n/>`),
  },
  {
    slug: 'card-deck',
    controls: [range('visible', 2, 6, 4)],
    render: (v) => <CardDeck key={v.visible} data={scenes} renderItem={poster} {...v} />,
    usage: usage('CardDeck', 'card-deck', list('CardDeck', "\n  onThrow={(place, side) => save(place, side)}")),
  },
  {
    slug: 'flip-card',
    controls: [range('perspective', 300, 1800, 900, 50)],
    render: (v) => (
      <YStack items="center" gap="4">
        <FlipCard
          {...v}
          front={
            <YStack flex={1} rounded="6" p="5" bg="accent-9" justify="space-between">
              <XStack justify="space-between"><Text fontFamily="heading" fontWeight="700" fontSize="6" color="on-accent">Meridian</Text><View w={38} h={28} rounded="2" bg="rgba(255, 255, 255, 0.35)" /></XStack>
              <Mono fontSize="5" color="on-accent">•••• •••• •••• 4821</Mono>
            </YStack>
          }
          back={
            <YStack flex={1} rounded="6" bg="color-12" overflow="hidden">
              <View h={40} mt="5" bg="color-11" />
              <XStack p="5" justify="space-between"><Text color="color-1">Call before you travel</Text><Mono color="color-1">907</Mono></XStack>
            </YStack>
          }
        />
        <Paragraph fontSize="3">Tap it, or drag it round.</Paragraph>
      </YStack>
    ),
    usage: usage('FlipCard', 'flip-card', `<FlipCard\n  front={<CardFront />}\n  back={<CardBack />}$props\n/>`),
  },
  {
    slug: 'tilt-card',
    controls: [range('max', 4, 30, 16), range('glare', 0, 1, 0.4, 0.05)],
    render: (v) => (
      <YStack items="center" py="4">
        <TiltCard {...v}>
          <View flex={1} rounded="7" overflow="hidden"><Poster scene={scenes[2]} /></View>
          <YStack position="absolute" left={22} bottom={22}>
            <TiltLayer depth={1.6}><Text fontFamily="heading" fontSize="9" fontWeight="700" color="#ffffff">Iris pass</Text></TiltLayer>
            <TiltLayer depth={0.9}><Text color="rgba(255, 255, 255, 0.85)">2,140 metres</Text></TiltLayer>
          </YStack>
        </TiltCard>
      </YStack>
    ),
    usage: usage('TiltCard, TiltLayer', 'tilt-card', `<TiltCard$props\n>\n  <Poster />\n  <TiltLayer depth={1.6}>\n    <Title>Iris pass</Title>\n  </TiltLayer>\n</TiltCard>`),
  },
  {
    slug: 'scroll-stack',
    frame: 'fill',
    controls: [range('peek', 0, 40, 12), range('itemHeight', 200, 420, 300, 10)],
    render: (v) => <ScrollStack data={scenes} renderItem={poster} top={70} {...v} />,
    usage: usage('ScrollStack', 'scroll-stack', list('ScrollStack')),
  },
  {
    slug: 'marquee',
    controls: [range('speed', -200, 200, 50, 10), range('gap', 0, 80, 24)],
    render: (v) => (
      <YStack gap="4" mx="-3">
        <Marquee {...v}><XStack gap="3">{scenes.slice(0, 4).map((s) => <View key={s.key} w={130} h={170}><Card scene={s} words={false} /></View>)}</XStack></Marquee>
        <Marquee {...v} speed={-v.speed}><Text fontFamily="heading" fontWeight="700" fontSize="9">Grab it and throw it</Text></Marquee>
        <Marquee {...v}><XStack gap="3">{scenes.slice(3).map((s) => <View key={s.key} w={130} h={170}><Card scene={s} words={false} /></View>)}</XStack></Marquee>
      </YStack>
    ),
    usage: usage('Marquee', 'marquee', `<Marquee$props\n>\n  <Logos />\n</Marquee>`),
  },
  { slug: 'wheel-picker', controls: [range('visible', 3, 7, 5, 2), range('rowHeight', 32, 60, 42), flag('loop')], render: (v) => <Surface><TimeDemo {...v} /></Surface>, usage: usage('WheelPicker', 'wheel-picker', `<WheelPicker\n  label="Hour"\n  options={hours}\n  value={hour}\n  onValueChange={setHour}$props\n/>`) },
  { slug: 'odometer', controls: [range('size', 28, 84, 60)], render: (v) => <OdometerDemo size={v.size} currency />, usage: usage('Odometer', 'odometer', `<Odometer\n  value={balance}\n  format={(v) => \`$\${v}\`}$props\n/>`) },
  {
    slug: 'text-reveal',
    controls: [choice('effect', ['rise', 'blur', 'flip', 'drop']), choice('by', ['word', 'letter']), range('stagger', 10, 200, 60, 5), range('size', 20, 64, 42), choice('align', ['left', 'center'])],
    render: (v) => <View px="2"><TextReveal key={JSON.stringify(v)} {...v}>Good motion explains what just happened</TextReveal></View>,
    usage: usage('TextReveal', 'text-reveal', `<TextReveal$props\n>\n  Good motion explains what just happened\n</TextReveal>`),
  },
  ...moreMotion,
];
