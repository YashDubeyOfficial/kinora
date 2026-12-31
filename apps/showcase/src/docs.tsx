import type { ReactNode } from 'react';
import { Heading, Mono, Paragraph, Text, View, XStack, YStack } from '@kinora/ui/design';
import { catalog } from './catalog';
import { brand } from './lib/brand';
import { CodeBlock } from './shell/code-block';

/** A heading with what belongs under it. */
function Part({ title, children }: { title: string; children: ReactNode }) {
  return <YStack gap="3" pt="4"><Heading level={3}>{title}</Heading>{children}</YStack>;
}
const P = ({ children }: { children: ReactNode }) => <Paragraph fontSize="5" lineHeight={27}>{children}</Paragraph>;
function Rows({ rows }: { rows: [string, string][] }) {
  return (
    <YStack borderWidth={1} borderColor="border-color" rounded="4" overflow="hidden">
      {rows.map(([name, text], i) => (
        <XStack key={name} px="4" py="3" gap="4" flexWrap="wrap" borderTopWidth={i === 0 ? 0 : 1} borderTopColor="border-color">
          <View w={210}><Mono fontWeight="600">{name}</Mono></View>
          <Text flex={1} minW={220} color="muted">{text}</Text>
        </XStack>
      ))}
    </YStack>
  );
}

const PROVIDER = `import { createKinora, createThemes, KinoraProvider } from './kinora/design';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

const config = createKinora({
  themes: createThemes({ accent: '#1f7ae0' }),
});

export default function App() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <KinoraProvider config={config} defaultTheme="system">
          <Home />
        </KinoraProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}`;

const FROM_REPO = `git clone ${brand.repo}.git
cd your-app
node ../kinora/packages/cli/bin/kinora.mjs add line-chart`;

export const docs: { slug: string; title: string; lead: string; body: () => ReactNode }[] = [
  {
    slug: 'introduction',
    title: 'Introduction',
    lead: 'Kinora is a set of animated parts for React Native. You copy the source into your app and it is yours.',
    body: () => (
      <>
        <P>{`There are ${catalog.length} items: charts, everyday components, carousels and other motion pieces, experiments, and whole screens. They are drawn with Skia, moved by Reanimated, and steered by Gesture Handler, so the work happens on the UI thread and follows a finger closely.`}</P>
        <Part title="What to expect">
          <Rows rows={[
            ['Touch first', 'Every chart can be scrubbed, every carousel can be flicked, and most things react before you let go.'],
            ['One design system', 'Colors, type, space and motion come from a config. Change the accent and charts, buttons and shaders follow.'],
            ['Readable source', 'Each item is one file plus a few shared helpers. The header says which parts make the motion work.'],
            ['Made for everyone', 'Labels and actions for screen readers are included, and motion settles down when the device asks for less.'],
          ]} />
        </Part>
        <Part title="The name"><P>A Kinora was a small viewer from around 1900. You turned a crank, a reel of photographs flipped past, and the picture moved. The reel on the front page is a working one.</P></Part>
      </>
    ),
  },
  {
    slug: 'installation',
    title: 'Installation',
    lead: 'Start from an Expo app. The showcase is built and checked with Expo SDK 58.',
    body: () => (
      <>
        <Part title="1. Add a component">
          <CodeBlock title="Terminal" code={`${brand.cli} add line-chart`} />
          <P>This copies the component, its helpers and the design system into a folder called kinora. The command works once the package is on npm. Until then, run it from a clone:</P>
          <CodeBlock title="Terminal" code={FROM_REPO} />
        </Part>
        <Part title="2. Install the packages">
          <P>The command prints the exact line for what you added. This covers everything:</P>
          <CodeBlock title="Terminal" code={`npx expo install ${[...new Set(catalog.flatMap((i) => i.packages))].sort().join(' ')}`} />
        </Part>
        <Part title="3. Wrap your app"><P>Do this once, at the root.</P><CodeBlock title="App.tsx" code={PROVIDER} /></Part>
        <Part title="On the web">
          <P>Skia needs its WebAssembly file before anything is drawn. Copy it into your public folder, load it, and only then import your app.</P>
          <CodeBlock title="Terminal" code="npx setup-skia-web public" />
          <CodeBlock title="index.web.ts" code={`import { LoadSkiaWeb } from '@shopify/react-native-skia/lib/module/web';\n\nLoadSkiaWeb({ locateFile: (file) => \`/\${file}\` }).then(() => import('./app-entry'));`} />
          <P>Browsers allow about 16 live canvases on one page. Show stills in long lists and mount the live version when someone opens it.</P>
        </Part>
      </>
    ),
  },
  {
    slug: 'design-system',
    title: 'Design system',
    lead: 'Small primitives with short props, tokens for every size, and conditions written right where they apply.',
    body: () => (
      <>
        <CodeBlock title="card.tsx" code={`import { Surface, Text, XStack } from './kinora/design';\n\n<Surface p="4 gtMd:6" bg="background-strong hover:color-2" rounded="5">\n  <XStack gap="3" items="center">\n    <Text fontSize="5" fontWeight="600">Hello</Text>\n  </XStack>\n</Surface>`} />
        <Part title="Primitives"><Rows rows={[['View, Text', 'The base of everything. They accept every style as a prop.'], ['XStack, YStack, ZStack', 'A row, a column, and a layer.'], ['Heading, Paragraph', 'Type with sensible sizes. Heading takes level 1 to 4.'], ['Label, Mono', 'Small captions, and code.'], ['Surface', 'A panel with a border, padding and rounded corners.']]} /></Part>
        <Part title="Conditions"><P>A value can hold more than one setting. Write the plain value first, then a condition and a colon.</P><Rows rows={[['hover: press: focus:', 'While someone points at it, holds it, or reaches it with the keyboard.'], ['gtSm: gtMd: gtLg:', 'Wider than 640, 900 or 1180 points.'], ['sm: md: lg:', 'Up to those same widths.']]} /></Part>
        <Part title="Your own parts">
          <P>Use styled to make a component with named looks.</P>
          <CodeBlock title="tag.tsx" code={`import { styled, View } from './kinora/design';\n\nexport const Tag = styled(View, {\n  px: '2',\n  rounded: 'full',\n  bg: 'color-3',\n  variants: {\n    tone: {\n      calm: { bg: 'color-3' },\n      loud: { bg: 'accent-9' },\n    },\n  },\n  defaultVariants: { tone: 'calm' },\n});`} />
        </Part>
        <Part title="Motion"><P>Springs are named by feel, so the same words work everywhere.</P><CodeBlock title="motion.ts" code={`import { withSpring } from 'react-native-reanimated';\nimport { spring } from './kinora/design';\n\nx.value = withSpring(1, spring('bouncy'));\nx.value = withSpring(0, spring({ duration: 480, bounce: 0.2 }));`} /></Part>
      </>
    ),
  },
  {
    slug: 'theming',
    title: 'Theming',
    lead: 'Give it one color. It works out twelve steps, dark mode, readable text and a set of chart colors.',
    body: () => (
      <>
        <CodeBlock title="kinora.config.ts" code={`import { createFont, createKinora, createThemes } from './kinora/design';\n\nexport const config = createKinora({\n  themes: createThemes({ accent: '#0f9d76' }),\n  fonts: {\n    heading: createFont({ family: 'Fraunces_700Bold', tracking: -0.02 }),\n    body: createFont({ family: 'Inter_400Regular' }),\n  },\n});`} />
        <Part title="Theme keys"><Rows rows={[['background', 'The page. background-strong is one level above it.'], ['color, muted', 'Text, and quieter text.'], ['color-1 to color-12', 'Neutral steps from the page to the text.'], ['accent-1 to accent-12', 'The same steps in your color. accent-9 is the one you gave.'], ['on-accent', 'Text that can be read on accent-9.'], ['chart-1 to chart-8', 'Series colors, in a fixed order.'], ['good, warning, critical', 'For states, never for a series.']]} /></Part>
        <Part title="Change part of a screen"><P>Wrap anything in Theme to switch it, and nest them as you like.</P><CodeBlock title="promo.tsx" code={`import { Surface, Text, Theme } from './kinora/design';\n\n<Theme name="dark">\n  <Surface><Text>Always dark</Text></Surface>\n</Theme>`} /></Part>
        <Part title="One component, one color"><P>Accent gives its subtree a color of its own. A green bar chart and a pink pie chart can share a screen, and the rest of the app keeps its accent.</P><CodeBlock title="report.tsx" code={`<Accent color="#1c9348"><BarChart {...visits} /></Accent>\n<Accent color="#d2468e"><PieChart {...spending} /></Accent>`} /></Part>
        <Part title="Bring your own greys"><P>The greys are worked out from your accent. If your brand has its own, hand over twelve for each mode, from the page to the text.</P><CodeBlock title="kinora.config.ts" code={`createThemes({ accent: '#0f9d76', neutral: { light: myGreys, dark: myDarkGreys } })`} /></Part>
        <Part title="Read colors in code"><P>Skia and Reanimated need plain values. useTheme hands them over.</P><CodeBlock title="ring.tsx" code={`const theme = useTheme();\n\n<Circle cx={50} cy={50} r={40} color={theme['accent-9']} />`} /></Part>
      </>
    ),
  },
  {
    slug: 'foldables',
    title: 'Foldables',
    lead: 'Screens that open into two panes, keep clear of the fold, and remember what you were doing.',
    body: () => (
      <>
        <P>Every template already does this. Open one, choose Foldable above the preview, and drag the slider under the phone to open and close it. The buttons beside it go straight to closed, half open and flat, or turn the phone.</P>
        <Part title="Two panes">
          <P>Panes is one column on a phone and two on anything wider. The gap between them falls on the fold.</P>
          <CodeBlock title="mail.tsx" code={`import { Panes } from './kinora/components/panes';\n\n<Panes\n  first={<Inbox />}\n  second={<Message />}\n/>`} />
          <Rows rows={[['fill', 'Two halves that fill the screen, side by side or one above the other.'], ['minWidth', 'The width where the second pane appears. It is 600 points unless you change it.'], ['useWide()', 'True while there is room for two panes.'], ['Half', 'Uses the whole screen, or one half of it while the phone is half folded.'], ['Middle', 'The same, with what is inside centred.']]} />
        </Part>
        <Part title="The hinge">
          <P>To know how far the device is folded, install expo-hinge and hand its value to FoldProvider at the top of your app.</P>
          <CodeBlock title="Terminal" code="npx expo install expo-hinge" />
          <CodeBlock title="app.tsx" code={`import { useHinge } from 'expo-hinge';\nimport { FoldProvider } from './kinora/design';\n\nexport default function App() {\n  const hinge = useHinge();\n  return (\n    <FoldProvider hinge={hinge}>\n      <Home />\n    </FoldProvider>\n  );\n}`} />
          <Rows rows={[['width, height', 'The size of the screen. Choose layouts with these.'], ['posture', 'flat, folded, half or open. A device without a hinge is flat.'], ['angle', 'Degrees between the halves, from 0 to 180. Use it for effects, because it changes all the time.']]} />
          <CodeBlock title="lid.tsx" code={`const { posture, angle } = useFold();`} /><P>The angle changes all the time while the hinge turns. For layout, read useScreen, which has the size and posture and stays still in between.</P>
        </Part>
        <Part title="Keep people in their place"><P>Opening the screen should never lose anything. Show the same components in both layouts, and keep what someone typed or chose in the screen above the panes.</P></Part>
      </>
    ),
  },
  {
    slug: 'cli',
    title: 'CLI',
    lead: 'Copies source into your app. It works offline and leaves your changes alone.',
    body: () => (
      <>
        <CodeBlock title="Terminal" code={`${brand.cli} list charts\n${brand.cli} add line-chart arc-carousel`} />
        <P>The package is not on npm yet. Until it is, run the same command from a clone of the repository:</P>
        <CodeBlock title="Terminal" code={FROM_REPO} />
        <Part title="Commands"><Rows rows={[['add <name...>', 'Copies components with everything they import, then prints what to install.'], ['list [section]', 'Shows every item, or one section.'], ['init', 'Copies only the design system.']]} /></Part>
        <Part title="Options"><Rows rows={[['--dir <folder>', 'Where files go. The choice is saved in kinora.json.'], ['--dry-run', 'Says what would happen and writes nothing.'], ['--overwrite', 'Replaces files you have changed. Without it they are listed and left as they are.']]} /></Part>
      </>
    ),
  },
  {
    slug: 'agents',
    title: 'Agents',
    lead: 'Every item can be handed to a coding agent, either as a prompt or as one file it can fetch.',
    body: () => (
      <>
        <P>Open any item and copy the text under Agent. It says which command to run, which packages to install, how to use your theme, and which lines have to stay for the motion to work.</P>
        <Part title="Files for machines"><Rows rows={[['/llms.txt', 'An index of every item with one line each.'], ['/r/<name>.json', 'Source, props, packages and notes for one item.']]} /></Part>
        <Part title="Rules worth adding to your project"><CodeBlock prose title="CLAUDE.md or AGENTS.md" code={`Kinora components live in ./kinora and belong to this project.\n- Read colors from useTheme() or theme keys such as "accent-9". Do not write hex values in components.\n- Use spring() from kinora/design for motion instead of new spring numbers.\n- Read the @keep line at the top of a file before changing how it moves.\n- Reuse an existing Kinora component before writing a new one.`} /></Part>
      </>
    ),
  },
];
