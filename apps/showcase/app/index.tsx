import { useMemo, useState, type ReactNode } from 'react';
import { Image, ScrollView } from 'react-native';
import Animated, { Easing, FadeInDown, ReduceMotion } from 'react-native-reanimated';
import { AreaChart } from '@kinora/ui/charts/area-chart';
import { Avatar } from '@kinora/ui/components/avatar';
import { Button } from '@kinora/ui/components/button';
import { ChipGroup } from '@kinora/ui/components/chip-group';
import { Icon } from '@kinora/ui/components/icon';
import { Rating } from '@kinora/ui/components/rating';
import { SegmentedControl } from '@kinora/ui/components/segmented-control';
import { Slider } from '@kinora/ui/components/slider';
import { Switch } from '@kinora/ui/components/switch';
import { createThemes, DEFAULT_ACCENT, Heading, Mono, Paragraph, Surface, Text, Theme, useMedia, View, XStack, YStack } from '@kinora/ui/design';
import { Metaballs } from '@kinora/ui/laboratory/metaballs';
import { FlipReel } from '@kinora/ui/motion/flip-reel';
import { catalog, inSection, type Section } from '@/catalog';
import { BirdFrame, FILM } from '@/catalog/art';
import { platforms, trend } from '@/catalog/data';
import { thumbs } from '@/generated/thumbs';
import { brand } from '@/lib/brand';
import { Dressed } from '@/lib/settings';
import { CopyButton } from '@/shell/copy-button';
import { defaultsOf } from '@/shell/knobs';
import { FoldStage } from '@/shell/fold-stage';
import { LinkBox } from '@/shell/link';
import { Phone, Screen } from '@/shell/phone';
import { Swatches } from '@/shell/theme-bar';
import { isWeb, useTitle, webStyle } from '@/shell/web';
import { WhenSeen } from '@/shell/when-seen';

// Lines of even length, where the browser can work them out.
const centred = { textAlign: 'center' as const, ...webStyle({ textWrap: 'balance' }) };
/** The page color of the previews in dark mode, so the liquid has no edge. */
const NIGHT = createThemes({ accent: DEFAULT_ACCENT }).dark.background;
const ADD = `${brand.cli} add arc-carousel`;

export default function Home() {
  const { gtMd } = useMedia();
  useTitle('Kinora | Animated components for React Native');
  return (
    <ScrollView contentContainerStyle={{ flexGrow: 1 }}>
      <Hero />
      <View w="100%" maxW={1200} self="center" px="3 gtMd:6" gap="3 gtMd:4">
        {isWeb ? (
          <Tile href="/docs/foldables" link="How it adapts" title="Made to fold." body="Drag the slider to close the phone. Screens split into two panes, stay clear of the hinge and keep your place.">
            <View w="100%" px="2 gtMd:6" pb="6"><WhenSeen height={gtMd ? 660 : 420}><Folding /></WhenSeen></View>
          </Tile>
        ) : null}
        <Tile section="charts" title="Charts you can touch." body="Slide a finger along any of them and the numbers follow.">
          <View w="100%" maxW={880} px="4 gtMd:7" pb="6"><Dressed id="home"><AreaChart data={trend(3)} x="month" series={platforms} height={gtMd ? 320 : 240} /></Dressed></View>
        </Tile>
        <XStack flexDirection={gtMd ? 'row' : 'column'} gap="3 gtMd:4">
          <Tile half section="motion" title="Motion with weight." body="Carousels, loaders, menus and type that answer to your hand.">
            <View pt="4" pb="9"><WhenSeen height={gtMd ? 258 : 202}><FlipReel frames={FILM} renderFrame={(i) => <BirdFrame index={i} />} width={gtMd ? 340 : 264} height={gtMd ? 248 : 192} speed={5} /></WhenSeen></View>
          </Tile>
          <Tile half dark section="laboratory" title="The Laboratory." body="Shaders, physics and 3D. Put a finger in the liquid.">
            {/* Taller than its window, which leaves out the hint the tile already gives. */}
            <View w="100%" h={gtMd ? 340 : 280} overflow="hidden"><WhenSeen height={gtMd ? 410 : 350}><Dressed id="home"><Theme name="dark"><Metaballs /></Theme></Dressed></WhenSeen></View>
          </Tile>
        </XStack>
        <Tile section="components" title="One color. Everything follows." body="Pick one. Tokens, themes and charts are worked out from it.">
          <YStack items="center" gap="5" w="100%" px="4" pb={gtMd ? '9' : '6'}>
            <Swatches id="home" />
            <View w="100%" maxW={520}><Dressed id="home"><Controls /></Dressed></View>
          </YStack>
        </Tile>
        <Tile section="templates" title="Whole screens, ready to ship." body="Onboarding, wallet, music, health and more. Each one fits phones, foldables and tablets.">
          <Screens count={gtMd ? 5 : 3} />
        </Tile>
      </View>
      <TakeHome />
      <Footer />
    </ScrollView>
  );
}

const rise = (delay: number) => FadeInDown.duration(900).delay(delay).easing(Easing.bezier(0.24, 1, 0.4, 1)).reduceMotion(ReduceMotion.System);

function Hero() {
  const { gtMd, gtLg } = useMedia();
  return (
    <YStack items="center" pt={gtMd ? '10' : '8'} pb="8 gtMd:10">
      <Animated.View entering={rise(0)} style={{ alignItems: 'center', gap: 20, paddingHorizontal: 20 }}>
        <Heading level={1} maxW={860} style={{ ...centred, fontSize: gtMd ? 80 : 46, lineHeight: gtMd ? 84 : 50, letterSpacing: gtMd ? -3 : -1.6 }}>{brand.headline}</Heading>
        <Paragraph maxW={560} style={{ ...centred, fontSize: gtMd ? 21 : 18, lineHeight: gtMd ? 30 : 26 }}>
          {`${catalog.length} charts, animations and screens for React Native. Copy the source and make it yours.`}
        </Paragraph>
        <XStack gap="3" items="center" justify="center" flexWrap="wrap" pt="2">
          <Pill href="/docs/installation">Get started</Pill>
          <More href="/components">Browse components</More>
        </XStack>
      </Animated.View>
      <Animated.View entering={rise(140)} style={{ width: '100%', maxWidth: 1200, marginTop: gtMd ? 64 : 44, flexDirection: 'row', justifyContent: 'center', gap: 36, paddingHorizontal: 12 }}>
        {gtLg ? <View mt={96}><Live slug="music-player" /></View> : null}
        {/* On a phone the page itself should scroll, not the screen inside this one. */}
        <View w="100%" maxW={366} pointerEvents={gtMd ? 'auto' : 'none'}><Live slug="wallet-home" /></View>
        {gtLg ? <View mt={96}><Live slug="weather-today" /></View> : null}
      </Animated.View>
    </YStack>
  );
}

/** A template running in a phone, the same way its own page shows it. */
function Live({ slug }: { slug: string }) {
  const item = catalog.find((i) => i.slug === slug);
  const screen = useMemo(() => item?.demo.render(defaultsOf(item.demo.controls), 0), [item]);
  if (!item) return null;
  return (
    <View w={366} maxW="100%">
      <Dressed id="home"><Phone ink={item.demo.ink}><Screen frame={item.demo.frame}>{screen}</Screen></Phone></Dressed>
    </View>
  );
}

function Pill({ href, children }: { href: string; children: string }) {
  return (
    <LinkBox href={href} bg="accent-9 hover:accent-10" rounded="full" h={48} px="6" justify="center">
      <Text fontSize="5" fontWeight="600" color="on-accent">{children}</Text>
    </LinkBox>
  );
}

function More({ href, ink = 'color', children }: { href: string; ink?: string; children: string }) {
  return (
    <LinkBox href={href} flexDirection="row" items="center" gap="1" h={44} px="3" rounded="full">
      <Text fontSize="5" fontWeight="500" style={ink === 'color' ? undefined : { color: ink }}>{children}</Text>
      <Icon name="chevron-right" size={16} color={ink} />
    </LinkBox>
  );
}

/** A template on the foldable, half open so the hinge is the first thing you see. */
function Folding() {
  const item = catalog.find((i) => i.slug === 'sales-dashboard');
  const screen = useMemo(() => item?.demo.render(defaultsOf(item.demo.controls), 0), [item]);
  if (!item) return null;
  return <Dressed id="home"><FoldStage begin="half" tall={600} ink={item.demo.ink}><Screen frame={item.demo.frame}>{screen}</Screen></FoldStage></Dressed>;
}

interface TileProps {
  /** Links to the section, with its count. Give `href` and `link` for any other place. */
  section?: Section;
  href?: string;
  link?: string;
  title: string;
  body: string;
  half?: boolean;
  /** Stays dark in light mode, for work that glows. */
  dark?: boolean;
  children: ReactNode;
}

function Tile({ section, href, link, title, body, half, dark, children }: TileProps) {
  const { gtMd } = useMedia();
  const ink = dark ? { color: '#ffffff' } : undefined;
  return (
    <YStack flex={half && gtMd ? 1 : undefined} minW={0} items="center" justify="space-between" overflow="hidden" rounded="7" bg="color-3" gap="5" pt={gtMd ? '10' : '8'} style={dark ? { backgroundColor: NIGHT } : undefined}>
      <YStack items="center" gap="2" px="5">
        <Heading level={2} style={[{ ...centred, fontSize: gtMd ? (half ? 38 : 52) : 32, lineHeight: gtMd ? (half ? 43 : 56) : 36, letterSpacing: gtMd ? -1.5 : -1 }, ink]}>{title}</Heading>
        <Paragraph fontSize="5" maxW={460} style={[{ ...centred }, dark ? { color: '#b0b5bb' } : null]}>{body}</Paragraph>
        <More href={href ?? `/${section}`} ink={dark ? '#ffffff' : undefined}>{link ?? `See all ${inSection(section!).length} ${section === 'laboratory' ? 'experiments' : section === 'motion' ? 'motion pieces' : section}`}</More>
      </YStack>
      {children}
    </YStack>
  );
}

function Screens({ count }: { count: number }) {
  const slugs = ['health-rings', 'travel-onboarding', 'product-page', 'habit-garden', 'focus-timer'].slice(0, count);
  return (
    <XStack gap="3 gtMd:4" px="4 gtMd:7" w="100%" style={{ marginBottom: -48 }}>
      {slugs.map((slug, i) => (
        <LinkBox key={slug} href={`/templates/${slug}`} flex={1} minW={0} accessibilityLabel={catalog.find((c) => c.slug === slug)?.title} style={{ marginTop: Math.abs(i - (count - 1) / 2) * 22 }}>
          <View aspectRatio={0.5} rounded="6" overflow="hidden" bg="color-4">
            <Image source={thumbs[slug]} accessibilityIgnoresInvertColors style={{ width: '100%', height: '100%' }} resizeMode="cover" />
          </View>
        </LinkBox>
      ))}
    </XStack>
  );
}

/** Real components, repainted by the swatches above them. */
function Controls() {
  const [plan, setPlan] = useState<'Solo' | 'Team' | 'Studio'>('Team');
  const [on, setOn] = useState(true);
  const [level, setLevel] = useState(64);
  const [stars, setStars] = useState(4);
  const [tags, setTags] = useState<string[]>(['Skia', 'Springs']);
  return (
    <Surface gap="5" p="5" rounded="6">
      <XStack items="center" justify="space-between" gap="3">
        <XStack items="center" gap="3"><Avatar name="Ana Sousa" size={44} status="online" /><YStack><Text fontWeight="600">Ana Sousa</Text><Text fontSize="3" color="muted">Editor</Text></YStack></XStack>
        <Switch value={on} onValueChange={setOn} label="Notifications" />
      </XStack>
      <SegmentedControl options={['Solo', 'Team', 'Studio']} value={plan} onValueChange={setPlan} full />
      <Slider value={level} onValueChange={setLevel} label="Intensity" />
      <ChipGroup options={['Skia', 'Springs', 'Shaders', 'Haptics']} value={tags} onValueChange={setTags} />
      <XStack justify="space-between" items="center" flexWrap="wrap" gap="3"><Rating value={stars} onValueChange={setStars} /><XStack gap="2"><Button round look="soft">Later</Button><Button round icon="check">Publish</Button></XStack></XStack>
    </Surface>
  );
}

function TakeHome() {
  const { gtMd } = useMedia();
  return (
    <YStack items="center" gap="5" px="5" py={gtMd ? '12' : '10'}>
      <Heading level={2} style={{ ...centred, fontSize: gtMd ? 52 : 32, lineHeight: gtMd ? 56 : 36, letterSpacing: gtMd ? -1.5 : -1 }}>Yours in one line.</Heading>
      <Paragraph fontSize="5" maxW={480} style={{ ...centred }}>The command copies the source into your app. No package to update, nothing hidden.</Paragraph>
      <XStack items="center" gap="3" bg="color-3" rounded="full" pl="5" pr="2" h={56} maxW="100%">
        <Mono numberOfLines={1} shrink={1}>{ADD}</Mono>
        <CopyButton value={ADD} />
      </XStack>
      <XStack gap="2" flexWrap="wrap" justify="center">
        <More href="/docs/agents">Use it with an agent</More>
        <More href="/docs/cli">Read about the CLI</More>
      </XStack>
    </YStack>
  );
}

function Footer() {
  return (
    <View w="100%" maxW={1200} self="center" px="5 gtMd:6" pb="7">
      <XStack justify="space-between" flexWrap="wrap" gap="3" pt="5" borderTopWidth={1} borderTopColor="border-color">
        <Text fontSize="3" color="muted">MIT licensed. The code is yours once you copy it.</Text>
        <XStack gap="5">
          <LinkBox href="/docs"><Text fontSize="3" color="muted">Docs</Text></LinkBox>
          <LinkBox href={brand.repo} external><Text fontSize="3" color="muted">GitHub</Text></LinkBox>
        </XStack>
      </XStack>
    </View>
  );
}
