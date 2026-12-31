import { useMemo, useState } from 'react';
import Animated, { FadeIn } from 'react-native-reanimated';
import { Heading, Mono, Paragraph, Text, useMedia, View, XStack, YStack } from '@kinora/ui/design';
import { Icon, type IconName } from '@kinora/ui/components/icon';
import { SegmentedControl } from '@kinora/ui/components/segmented-control';
import { byCategory, catalog, hrefFor, inSection, type CatalogItem, type RegistryItem } from '../catalog';
import sources from '../generated/sources.json';
import { brand } from '../lib/brand';
import { Dressed, useLook } from '../lib/settings';
import { Page } from './app-shell';
import { CodeBlock } from './code-block';
import { FoldStage } from './fold-stage';
import { changedProps, defaultsOf, Knobs } from './knobs';
import { LinkBox } from './link';
import { Device, DeviceRoom, Screen, useDeviceView, ViewOptions } from './phone';
import { FontPicker, Swatches } from './theme-bar';
import { Thumb } from './thumb';
import { isWeb, useTitle, webStyle } from './web';

const files = sources as Record<string, string>;

/** What someone pastes into a coding agent to add this item to their app. */
export function agentPrompt(item: RegistryItem, accent?: string): string {
  const steps = [
    `Run \`${brand.cli} add ${item.slug}\` in the project root. If the command is not available, copy these files from ${brand.repo}/tree/main/packages/ui/src into a \`kinora\` folder and keep the folder structure: ${item.files.slice(0, 4).join(', ')}${item.files.length > 4 ? ', and everything in design/' : ''}.`,
    item.packages.length ? `Install what it needs with \`npx expo install ${item.packages.join(' ')}\`.` : 'It needs no packages beyond React Native.',
    item.keep ? `Keep these parts as they are, because they make the motion work: ${item.keep}.` : null,
    `Read colors and type from the Kinora theme. Wrap the app in \`KinoraProvider\` once, and set our brand color with \`createThemes({ accent })\` instead of editing colors in the component.`,
    accent ? `Give this one its own color: wrap it in \`<Accent color="${accent}">\` from \`kinora/design\`. The rest of the app keeps its accent.` : null,
    `Replace the sample data with ours, then tell me where you mounted it and what you changed.`,
  ].filter(Boolean);
  return [`Add the "${item.title}" ${item.section === 'laboratory' ? 'demo' : item.section === 'templates' ? 'screen' : 'component'} from ${brand.name} to this React Native app.`, '', ...steps.map((s, i) => `${i + 1}. ${s}`)].join('\n');
}

export function DetailPage({ item }: { item: CatalogItem }) {
  const { demo } = item;
  const { gtLg, gtMd, gtSm } = useMedia();
  const view = useDeviceView();
  const look = useLook(item.slug);
  // Anything wider than an upright phone gets the full width, above the details.
  const beside = gtLg && !view.wide;
  const [values, setValues] = useState(() => defaultsOf(demo.controls));
  const [seed, setSeed] = useState(0);
  const [take, setTake] = useState(0);
  const [tab, setTab] = useState<'agent' | 'cli' | 'code'>('agent');
  useTitle(`${item.title} for React Native | ${brand.name}`);

  const plain = useMemo(() => demo.usage.replace('$props', changedProps(demo.controls, values)), [demo, values]);
  const usage = look.changed ? `${plain}\n\n// Only this one gets the color\nimport { Accent } from './kinora/design';\n\n<Accent color="${look.accent}">…</Accent>` : plain;
  const screen = useMemo(() => <Screen key={take} frame={demo.frame}>{demo.render(values, seed)}</Screen>, [demo, seed, take, values]);
  const siblings = inSection(item.section);
  const at = siblings.findIndex((s) => s.slug === item.slug);
  const related = [...(byCategory(siblings).find(([c]) => c === item.category)?.[1] ?? []), ...siblings].filter((s, i, all) => s.slug !== item.slug && all.indexOf(s) === i).slice(0, 4);

  const stage = (
    <YStack gap="4" items="center" w={beside ? 414 : '100%'} style={beside ? webStyle({ position: 'sticky', top: 24 }) : undefined}>
      <View w="100%" py={gtSm ? '5' : '0'} items="center" gap="4" {...(gtSm ? { bg: 'color-3', rounded: '7' } : null)}>
        <XStack flexWrap="wrap" items="center" justify="center" columnGap={28} rowGap={14}>
          <ViewOptions />
          <Swatches id={item.slug} />
        </XStack>
        <DeviceRoom view={view}>
          <Dressed id={item.slug}>
            {view.folds ? (
              <FoldStage ink={demo.ink}>{screen}</FoldStage>
            ) : (
              <Device view={view} ink={demo.ink}>{screen}</Device>
            )}
          </Dressed>
        </DeviceRoom>
        <XStack gap="2">
          <StageButton icon="refresh" onPress={() => setTake((t) => t + 1)}>Replay</StageButton>
          {demo.shuffle ? <StageButton icon="shuffle" onPress={() => setSeed((s) => s + 1)}>Shuffle data</StageButton> : null}
          <LinkBox href={`/preview/${item.slug}`} external={isWeb} accessibilityLabel="Open full screen" flexDirection="row" items="center" gap="1.5" h={34} px="3" rounded="full" bg="background-strong hover:color-3" borderWidth={1} borderColor="border-color">
            <Icon name="external" size={14} />
          </LinkBox>
        </XStack>
      </View>
      <FontPicker id={item.slug} />
    </YStack>
  );

  const info = (
    <YStack flex={beside ? 1 : undefined} gap="7" minW={0}>
      <YStack gap="3">
        <XStack justify="space-between" items="flex-start" gap="4">
          <Heading level={1} fontSize={gtMd ? '10' : '9'} shrink={1}>{item.title}</Heading>
          <XStack gap="1.5" pt="2">
            <Neighbour item={siblings[at - 1]} icon="arrow-left" label="Previous" />
            <Neighbour item={siblings[at + 1]} icon="arrow-right" label="Next" />
          </XStack>
        </XStack>
        <Paragraph fontSize="5" maxW={620}>{item.description}</Paragraph>
        <XStack gap="1.5" flexWrap="wrap" mt="1">
          <Chip accent>Made with Expo SDK 58</Chip>
          {item.tags.map((t) => <Chip key={t}>{t}</Chip>)}
        </XStack>
      </YStack>

      <YStack gap="3">
        <SegmentedControl
          value={tab}
          onValueChange={setTab}
          options={[{ value: 'agent', label: 'Agent', icon: 'sparkle' }, { value: 'cli', label: 'CLI', icon: 'terminal' }, { value: 'code', label: 'Code', icon: 'code' }]}
        />
        <Animated.View key={tab} entering={FadeIn.duration(180)}>
          {tab === 'agent' ? (
            <YStack gap="3">
              <Paragraph>Paste this into Claude Code, Cursor or Codex. It adds the real source and fits it to your app.</Paragraph>
              <CodeBlock prose title="Prompt" code={agentPrompt(item, look.changed ? look.accent : undefined)} copyLabel="Copy prompt" />
            </YStack>
          ) : tab === 'cli' ? (
            <YStack gap="3">
              <Paragraph>One command copies the source into your project. Shared files come along once.</Paragraph>
              <CodeBlock title="Add it" code={`${brand.cli} add ${item.slug}`} />
              <CodeBlock prose title="Packages it uses" code={`npx expo install ${item.packages.join(' ')}`} />
            </YStack>
          ) : (
            <Source item={item} />
          )}
        </Animated.View>
      </YStack>

      <Block title="Usage">
        <CodeBlock title="Follows the variables below" code={usage} />
      </Block>

      {demo.controls?.length ? (
        <Block title="Variables" action={<TextButton onPress={() => setValues(defaultsOf(demo.controls))}>Reset</TextButton>}>
          <Knobs controls={demo.controls} values={values} onChange={(name, value) => setValues((v) => ({ ...v, [name]: value }))} />
        </Block>
      ) : null}

      {item.props.length ? (
        <Block title="Props">
          <PropsTable props={item.props} />
        </Block>
      ) : null}

      <Block title="Info">
        <XStack flexWrap="wrap" borderWidth={1} borderColor="border-color" rounded="5" overflow="hidden">
          <Fact label="File">{item.file}</Fact>
          <Fact label="Lines">{item.lines}</Fact>
          <Fact label="Platforms">iOS, Android, web</Fact>
          <Fact label="License">MIT</Fact>
          <Fact label="Packages" wide>{item.packages.join(', ') || 'None'}</Fact>
          {item.keep ? <Fact label="Keep as written" wide>{item.keep[0].toUpperCase() + item.keep.slice(1)}</Fact> : null}
        </XStack>
      </Block>

      {related.length ? (
        <Block title="More like this">
          <XStack flexWrap="wrap" mx="-2">
            {related.map((r) => <ItemCard key={r.slug} item={r} />)}
          </XStack>
        </Block>
      ) : null}
    </YStack>
  );

  return (
    <Page wide>
      {/* One container for both layouts, so the preview keeps its state when it changes size. */}
      <View flexDirection={beside ? 'row' : 'column'} gap={beside ? '8' : '7'} items={beside ? 'flex-start' : 'stretch'}>
        {stage}
        {info}
      </View>
    </Page>
  );
}

function Source({ item }: { item: RegistryItem }) {
  const [file, setFile] = useState(item.file);
  return (
    <YStack gap="3">
      <XStack gap="1" flexWrap="wrap">
        {item.files.map((f) => (
          <View key={f} px="2.5" py="1.5" rounded="2" bg={f === file ? 'color-4' : 'transparent hover:color-3'} onPress={() => setFile(f)} accessibilityRole="tab" aria-selected={f === file}>
            <Mono fontSize="2" color={f === file ? 'color' : 'muted'}>{f}</Mono>
          </View>
        ))}
      </XStack>
      <CodeBlock key={file} title={file} code={files[file] ?? ''} lineNumbers />
    </YStack>
  );
}

export function Block({ title, action, children }: { title: string; action?: React.ReactNode; children: React.ReactNode }) {
  return (
    <YStack gap="3">
      <XStack justify="space-between" items="center">
        <Heading level={3}>{title}</Heading>
        {action}
      </XStack>
      {children}
    </YStack>
  );
}

function PropsTable({ props }: { props: RegistryItem['props'] }) {
  return (
    <YStack borderWidth={1} borderColor="border-color" rounded="5" overflow="hidden">
      {props.map((p, i) => (
        <YStack key={p.name} px="4" py="3" gap="1" borderTopWidth={i === 0 ? 0 : 1} borderTopColor="border-color">
          <XStack gap="3" items="baseline" flexWrap="wrap">
            <Mono fontWeight="600">{p.name}</Mono>
            <Mono fontSize="2" color="accent-11" shrink={1}>{p.type}</Mono>
            {p.required ? <Text fontSize="2" color="muted">required</Text> : p.default ? <Mono fontSize="2" color="muted">{`= ${p.default}`}</Mono> : null}
          </XStack>
          {p.description ? <Paragraph fontSize="3">{p.description}</Paragraph> : null}
        </YStack>
      ))}
    </YStack>
  );
}

function Fact({ label, wide, children }: { label: string; wide?: boolean; children: React.ReactNode }) {
  return (
    <YStack width={wide ? '100%' : '50%'} px="4" py="3" gap="0.5" style={{ borderTopWidth: 1, marginTop: -1 }} borderTopColor="border-color">
      <Text fontSize="2" color="muted">{label}</Text>
      <Text fontSize="3">{children}</Text>
    </YStack>
  );
}

export function Chip({ children, accent }: { children: React.ReactNode; accent?: boolean }) {
  return (
    <View px="2.5" py="1" rounded="full" bg={accent ? 'accent-3' : 'color-3'}>
      <Text fontSize="2" fontWeight="500" color={accent ? 'accent-11' : 'muted'}>{children}</Text>
    </View>
  );
}

function StageButton({ icon, onPress, children }: { icon: IconName; onPress: () => void; children: string }) {
  return (
    <View flexDirection="row" items="center" gap="1.5" h={34} px="3" rounded="full" bg="background-strong hover:color-3" borderWidth={1} borderColor="border-color" onPress={onPress} accessibilityRole="button">
      <Icon name={icon} size={15} />
      <Text fontSize="3" fontWeight="500">{children}</Text>
    </View>
  );
}

function TextButton({ onPress, children }: { onPress: () => void; children: string }) {
  return (
    <View px="2" py="1" rounded="2" bg="transparent hover:color-3" onPress={onPress} accessibilityRole="button">
      <Text fontSize="3" color="muted">{children}</Text>
    </View>
  );
}

function Neighbour({ item, icon, label }: { item?: CatalogItem; icon: IconName; label: string }) {
  if (!item) return null;
  return (
    <LinkBox href={hrefFor(item)} w={34} h={34} items="center" justify="center" rounded="full" bg="color-3 hover:color-4" accessibilityLabel={`${label}: ${item.title}`}>
      <Icon name={icon} size={16} />
    </LinkBox>
  );
}

/** Card used on the section pages and under "More like this". */
export function ItemCard({ item }: { item: CatalogItem }) {
  const { gtSm, gtLg } = useMedia();
  return (
    <LinkBox href={hrefFor(item)} width={gtLg ? '25%' : gtSm ? '33.33%' : '50%'} gap="2.5" p="2" rounded="6" bg="transparent hover:color-2 press:color-3">
      <Thumb item={item} />
      <YStack px="1.5" pb="1.5">
        <Text fontSize="4" fontWeight="600">{item.title}</Text>
        <Text fontSize="2" color="muted">{item.category}</Text>
      </YStack>
    </LinkBox>
  );
}

export const totalItems = catalog.length;
