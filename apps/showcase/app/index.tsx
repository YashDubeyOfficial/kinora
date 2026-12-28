import { useState } from 'react';
import { Image, ScrollView } from 'react-native';
import { AreaChart } from '@kinora/ui/charts/area-chart';
import { Columns3DChart } from '@kinora/ui/charts/columns-3d-chart';
import { DoughnutChart } from '@kinora/ui/charts/doughnut-chart';
import { Avatar } from '@kinora/ui/components/avatar';
import { Button } from '@kinora/ui/components/button';
import { ChipGroup } from '@kinora/ui/components/chip-group';
import { Icon } from '@kinora/ui/components/icon';
import { Rating } from '@kinora/ui/components/rating';
import { SegmentedControl } from '@kinora/ui/components/segmented-control';
import { Slider } from '@kinora/ui/components/slider';
import { Switch } from '@kinora/ui/components/switch';
import { Heading, Mono, Paragraph, Surface, Text, useMedia, View, XStack, YStack } from '@kinora/ui/design';
import { Metaballs } from '@kinora/ui/laboratory/metaballs';
import { ArcCarousel } from '@kinora/ui/motion/arc-carousel';
import { FlipReel } from '@kinora/ui/motion/flip-reel';
import { hrefFor, inSection, sections, type CatalogItem, type Section } from '@/catalog';
import { BirdFrame, FILM, Poster, scenes } from '@/catalog/art';
import { platforms, shares, terrain, trend } from '@/catalog/data';
import { thumbs } from '@/generated/thumbs';
import { brand } from '@/lib/brand';
import { Dressed } from '@/lib/settings';
import { CopyButton } from '@/shell/copy-button';
import { LinkBox } from '@/shell/link';
import { FontPicker, Swatches } from '@/shell/theme-bar';
import { useTitle } from '@/shell/web';

export default function Home() {
  const { gtMd, gtLg } = useMedia();
  useTitle('Kinora | Animated components for React Native');
  return (
    <ScrollView contentContainerStyle={{ flexGrow: 1 }}>
      <View w="100%" maxW={1240} self="center" px="4 gtMd:8" pb="10" gap="10">
        <XStack flexDirection={gtLg ? 'row' : 'column'} items="center" gap="7" pt={gtMd ? '9' : '6'}>
          <YStack flex={gtLg ? 1 : undefined} w="100%" gap="5">
            <Heading level={1} style={{ fontSize: gtMd ? 58 : 40, lineHeight: gtMd ? 62 : 44 }}>{brand.tagline}</Heading>
            <Paragraph fontSize="5" maxW={520} lineHeight={27}>
              Charts, carousels, shaders and whole screens built on Skia and Reanimated. Copy the source into your app and change anything you like.
            </Paragraph>
            <XStack gap="3" flexWrap="wrap" items="center">
              <LinkBox href="/docs/installation" bg="accent-9 hover:accent-10" rounded="4" h={50} px="5" justify="center"><Text fontSize="5" fontWeight="600" color="on-accent">Get started</Text></LinkBox>
              <LinkBox href="/laboratory" bg="color-3 hover:color-4" rounded="4" h={50} px="5" justify="center"><Text fontSize="5" fontWeight="600">Open the Laboratory</Text></LinkBox>
            </XStack>
            <XStack items="center" justify="space-between" gap="3" bg="color-2" borderWidth={1} borderColor="border-color" rounded="4" pl="4" pr="2" h={48} w="100%" maxW={390}>
              <Mono numberOfLines={1} shrink={1}>{`${brand.cli} add arc-carousel`}</Mono>
              <CopyButton value={`${brand.cli} add arc-carousel`} />
            </XStack>
          </YStack>
          <YStack items="center" w={gtLg ? 480 : '100%'} gap="2">
            <FlipReel frames={FILM} renderFrame={(i) => <BirdFrame index={i} />} width={gtMd ? 400 : 290} height={gtMd ? 300 : 218} autoPlay />
            <Text fontSize="3" color="muted">Drag sideways to crank the reel</Text>
          </YStack>
        </XStack>

        <Band section="charts">
          <XStack flexDirection={gtMd ? 'row' : 'column'} gap="4">
            <Surface flex={gtMd ? 1.5 : undefined} gap="3">
              <Text fontWeight="600">Installs by platform</Text>
              <AreaChart data={trend(3)} x="month" series={platforms} height={250} />
            </Surface>
            <Surface flex={gtMd ? 1 : undefined} gap="3">
              <Text fontWeight="600">Spin it</Text>
              <Columns3DChart data={terrain(2, 8)} height={280} />
            </Surface>
            {gtLg ? (
              <Surface flex={1} gap="3">
                <Text fontWeight="600">Where it went</Text>
                <DoughnutChart data={shares(1)} height={200} />
              </Surface>
            ) : null}
          </XStack>
        </Band>

        <Band section="motion">
          <View mx="-4 gtMd:-8" overflow="hidden" pb="5">
            <ArcCarousel data={scenes} radius={gtMd ? 1100 : 620} itemWidth={gtMd ? 250 : 210} itemHeight={gtMd ? 330 : 280} keyExtractor={(s) => s.key} renderItem={(s) => <View flex={1} rounded="7" overflow="hidden"><Poster scene={s} /></View>} />
          </View>
        </Band>

        <Band section="laboratory">
          <XStack flexDirection={gtMd ? 'row' : 'column'} gap="4">
            <View flex={gtMd ? 1 : undefined} h={gtMd ? 420 : 340} rounded="7" overflow="hidden" borderWidth={1} borderColor="border-color"><Metaballs radius={54} /></View>
            <View flex={gtMd ? 1.15 : undefined}><Wall items={['black-hole', 'cloth', 'kaleidoscope', 'campfire', 'ribbon-knot', 'voice-orb']} section="laboratory" columns={gtMd ? 3 : 2} height={gtMd ? 202 : 130} /></View>
          </XStack>
        </Band>

        <Band section="components"><Repaint wide={gtMd} /></Band>

        <Band section="templates"><Wall items={['travel-onboarding', 'wallet-home', 'music-player', 'health-rings', 'weather-today', 'product-page', 'focus-timer', 'habit-garden']} section="templates" columns={gtMd ? 4 : 2} titled /></Band>

        <YStack gap="5">
          <Heading level={2}>Three ways to take one home</Heading>
          <XStack flexDirection={gtMd ? 'row' : 'column'} gap="6">
            {([
              ['sparkle', 'Hand it to your agent', 'Every page has a prompt that names the files, the packages and the parts that must stay as they are.', '/docs/agents'],
              ['terminal', 'Run one command', 'The CLI copies the source and tells you what to install. It never replaces a file you have changed.', '/docs/cli'],
              ['code', 'Copy the code', 'Each file is readable on its page, with its props, its variables and the helpers it imports.', '/docs/installation'],
            ] as const).map(([icon, title, body, href]) => (
              <LinkBox key={title} href={href} flex={gtMd ? 1 : undefined} gap="2" pt="4" borderTopWidth={2} borderTopColor="color hover:accent-9">
                <Icon name={icon} color="accent-9" />
                <Text fontSize="5" fontWeight="600">{title}</Text>
                <Paragraph>{body}</Paragraph>
              </LinkBox>
            ))}
          </XStack>
        </YStack>

        <XStack justify="space-between" flexWrap="wrap" gap="3" pt="5" borderTopWidth={1} borderTopColor="border-color">
          <Text fontSize="3" color="muted">MIT licensed. The code is yours once you copy it.</Text>
          <LinkBox href={brand.repo} external><Text fontSize="3" fontWeight="500">GitHub</Text></LinkBox>
        </XStack>
      </View>
    </ScrollView>
  );
}

function Band({ section, children }: { section: Section; children: React.ReactNode }) {
  const meta = sections.find((s) => s.id === section)!;
  return (
    <YStack gap="5">
      <XStack justify="space-between" items="flex-end" gap="4" flexWrap="wrap">
        <YStack gap="1" shrink={1}>
          <Heading level={2}>{meta.title}</Heading>
          <Paragraph fontSize="5">{meta.blurb}</Paragraph>
        </YStack>
        <LinkBox href={`/${section}`} flexDirection="row" items="center" gap="2" rounded="4" px="3" h={38} bg="color-3 hover:color-4">
          <Text fontWeight="600" fontSize="3">{`See all ${inSection(section).length}`}</Text>
          <Icon name="arrow-right" size={16} />
        </LinkBox>
      </XStack>
      {children}
    </YStack>
  );
}

function Wall({ items, section, columns, height, titled = false }: { items: string[]; section: Section; columns: number; height?: number; titled?: boolean }) {
  const all = inSection(section);
  const found = items.map((slug) => all.find((i) => i.slug === slug)).filter((i): i is CatalogItem => !!i);
  return (
    <XStack flexWrap="wrap" m={-8}>
      {found.map((item) => (
        <LinkBox key={item.slug} href={hrefFor(item)} w={`${100 / columns}%`} p={8} gap="2" accessibilityLabel={item.title}>
          <View h={height} aspectRatio={height ? undefined : 0.5} rounded="6" overflow="hidden" bg="color-3" borderWidth={1} borderColor="border-color hover:accent-9">
            {thumbs[item.slug] ? <Image source={thumbs[item.slug]} accessibilityIgnoresInvertColors style={{ width: '100%', height: '100%' }} resizeMode="cover" /> : null}
          </View>
          {titled ? <Text fontWeight="600" fontSize="3">{item.title}</Text> : null}
        </LinkBox>
      ))}
    </XStack>
  );
}

/** Real components beside the controls that repaint them. */
function Repaint({ wide }: { wide: boolean }) {
  const [plan, setPlan] = useState<'Solo' | 'Team' | 'Studio'>('Team');
  const [on, setOn] = useState(true);
  const [level, setLevel] = useState(64);
  const [stars, setStars] = useState(4);
  const [tags, setTags] = useState<string[]>(['Skia', 'Springs']);
  return (
    <XStack flexDirection={wide ? 'row' : 'column'} gap="6" items={wide ? 'center' : undefined}>
      <YStack flex={wide ? 1 : undefined} gap="4">
        <Text fontFamily="heading" fontSize="7" fontWeight="700">Change one color and everything follows</Text>
        <Paragraph fontSize="5">Tokens, themes and fonts live in one config, so rebranding is a line of code and not an afternoon. Try it here.</Paragraph>
        <XStack><Swatches id="home" /></XStack>
        <FontPicker id="home" />
      </YStack>
      <View flex={wide ? 1.1 : undefined}><Dressed id="home"><Surface gap="5" p="5">
        <XStack items="center" justify="space-between" gap="3">
          <XStack items="center" gap="3"><Avatar name="Ana Sousa" size={44} status="online" /><YStack><Text fontWeight="600">Ana Sousa</Text><Text fontSize="3" color="muted">Editor</Text></YStack></XStack>
          <Switch value={on} onValueChange={setOn} label="Notifications" />
        </XStack>
        <SegmentedControl options={['Solo', 'Team', 'Studio']} value={plan} onValueChange={setPlan} full />
        <Slider value={level} onValueChange={setLevel} label="Intensity" />
        <ChipGroup options={['Skia', 'Springs', 'Shaders', 'Haptics']} value={tags} onValueChange={setTags} />
        <XStack justify="space-between" items="center" flexWrap="wrap" gap="3"><Rating value={stars} onValueChange={setStars} /><XStack gap="2"><Button look="soft">Later</Button><Button icon="check">Publish</Button></XStack></XStack>
      </Surface></Dressed></View>
    </XStack>
  );
}
