import type { ComponentType } from 'react';
import { ArrivalPicker } from '@kinora/ui/motion/arrival-picker';
import { BackdropCarousel } from '@kinora/ui/motion/backdrop-carousel';
import { BalloonSlider } from '@kinora/ui/motion/balloon-slider';
import { BatteryLevel } from '@kinora/ui/motion/battery-level';
import { CallRing } from '@kinora/ui/motion/call-ring';
import { CardWallet } from '@kinora/ui/motion/card-wallet';
import { ChatGradient } from '@kinora/ui/motion/chat-gradient';
import { ColorFan } from '@kinora/ui/motion/color-fan';
import { CrawlText } from '@kinora/ui/motion/crawl-text';
import { CurtainMenu } from '@kinora/ui/motion/curtain-menu';
import { Dialpad } from '@kinora/ui/motion/dialpad';
import { DotsRipple } from '@kinora/ui/motion/dots-ripple';
import { DownloadButton } from '@kinora/ui/motion/download-button';
import { DriftingCards } from '@kinora/ui/motion/drifting-cards';
import { ExpandRow } from '@kinora/ui/motion/expand-row';
import { FilterList } from '@kinora/ui/motion/filter-list';
import { FocusList } from '@kinora/ui/motion/focus-list';
import { GoalSteps } from '@kinora/ui/motion/goal-steps';
import { HopLoader } from '@kinora/ui/motion/hop-loader';
import { IconTabs } from '@kinora/ui/motion/icon-tabs';
import { IsoGrid } from '@kinora/ui/motion/iso-grid';
import { JellyList } from '@kinora/ui/motion/jelly-list';
import { Leaderboard } from '@kinora/ui/motion/leaderboard';
import { LivePlayers } from '@kinora/ui/motion/live-players';
import { MoreButton } from '@kinora/ui/motion/more-button';
import { ReadingBar } from '@kinora/ui/motion/reading-bar';
import { RollingWords } from '@kinora/ui/motion/rolling-words';
import { ScanFrame } from '@kinora/ui/motion/scan-frame';
import { ShimmerText } from '@kinora/ui/motion/shimmer-text';
import { SignalLoader } from '@kinora/ui/motion/signal-loader';
import { SmileSwitch } from '@kinora/ui/motion/smile-switch';
import { SplashWord } from '@kinora/ui/motion/splash-word';
import { SquishyRow } from '@kinora/ui/motion/squishy-row';
import { StreakButton } from '@kinora/ui/motion/streak-button';
import { StrikeList } from '@kinora/ui/motion/strike-list';
import { TimerDots } from '@kinora/ui/motion/timer-dots';
import { TrailLoader } from '@kinora/ui/motion/trail-loader';
import { TumbleCarousel } from '@kinora/ui/motion/tumble-carousel';
import { TwinGallery } from '@kinora/ui/motion/twin-gallery';
import { WeekPlanner } from '@kinora/ui/motion/week-planner';
import { WipePages } from '@kinora/ui/motion/wipe-pages';
import { WormTabs } from '@kinora/ui/motion/worm-tabs';
import { AddFile } from '@kinora/ui/motion/add-file';
import { ChaseLoader } from '@kinora/ui/motion/chase-loader';
import { ColorTags } from '@kinora/ui/motion/color-tags';
import { FillSlider } from '@kinora/ui/motion/fill-slider';
import { FoldHeader } from '@kinora/ui/motion/fold-header';
import { GrowingRows } from '@kinora/ui/motion/growing-rows';
import { LetterInput } from '@kinora/ui/motion/letter-input';
import { LinkedSections } from '@kinora/ui/motion/linked-sections';
import { MadeBadge } from '@kinora/ui/motion/made-badge';
import { NestedTriangles } from '@kinora/ui/motion/nested-triangles';
import { PackedCircles } from '@kinora/ui/motion/packed-circles';
import { PrivacyPicks } from '@kinora/ui/motion/privacy-picks';
import { ReadyButton } from '@kinora/ui/motion/ready-button';
import { RoomLights } from '@kinora/ui/motion/room-lights';
import { SnapChips } from '@kinora/ui/motion/snap-chips';
import { TickerTape } from '@kinora/ui/motion/ticker-tape';
import { TitleLine } from '@kinora/ui/motion/title-line';
import { WindowCarousel } from '@kinora/ui/motion/window-carousel';
import { StaggerDemo } from '@kinora/ui/motion/stagger';
import { BorderBeam } from '@kinora/ui/motion/border-beam';
import { GridBackground } from '@kinora/ui/motion/grid-background';
import { Typewriter } from '@kinora/ui/motion/typewriter';
import { Heading, Paragraph, Text, View, YStack } from '@kinora/ui/design';
import type { Control, Demo } from './types';

const choice = (name: string, options: readonly string[], value = options[0]): Control => ({ type: 'select', name, options, value });
const range = (name: string, min: number, max: number, value: number, step = 1): Control => ({ type: 'number', name, min, max, step, value });
const flag = (name: string, value = false): Control => ({ type: 'boolean', name, value });

/** These come with data of their own, so a preview is just the component. */
function show(slug: string, Component: ComponentType<any>, { controls, fill, ink }: { controls?: Control[]; fill?: boolean; ink?: Demo['ink'] } = {}): Demo {
  const name = slug.split('-').map((s) => s[0].toUpperCase() + s.slice(1)).join('');
  return {
    slug,
    controls,
    ink,
    frame: fill ? 'fill' : undefined,
    render: (values) => (fill ? <Component {...values} /> : <View px="2" py="4" items={SMALL.has(slug) ? 'center' : undefined}><Component {...values} /></View>),
    usage: `import { ${name} } from './kinora/motion/${slug}';\n\n${fill ? '// Fills its parent\n' : ''}<${name}${controls ? '$props\n' : ' '}/>`,
  };
}

const SMALL = new Set(['more-button', 'download-button', 'call-ring', 'smile-switch', 'hop-loader', 'signal-loader', 'trail-loader', 'color-fan', 'nested-triangles', 'chase-loader', 'made-badge', 'add-file', 'packed-circles']);

export const moreMotion: Demo[] = [
  show('arrival-picker', ArrivalPicker, { controls: [range('rowHeight', 40, 80, 58), range('visible', 3, 9, 7, 2)] }),
  show('backdrop-carousel', BackdropCarousel, { controls: [range('card', 0.5, 0.86, 0.7, 0.02), range('shade', 0, 0.8, 0.42, 0.02)], fill: true, ink: 'light' }),
  show('balloon-slider', BalloonSlider, { controls: [range('lean', 0, 70, 38), range('max', 10, 500, 100, 10)] }),
  show('battery-level', BatteryLevel, { controls: [range('value', 0, 1, 0.68, 0.01), range('cells', 8, 28, 20)] }),
  show('call-ring', CallRing, { controls: [range('size', 56, 104, 84), range('rings', 1, 6, 3), range('duration', 1000, 5000, 2400, 100)] }),
  show('card-wallet', CardWallet, { controls: [range('peek', 40, 100, 74)] }),
  show('chat-gradient', ChatGradient, { fill: true }),
  show('color-fan', ColorFan, { controls: [range('size', 180, 320, 260, 10)] }),
  show('crawl-text', CrawlText, { controls: [range('speed', 0, 120, 34, 2), range('tilt', 20, 65, 48)], fill: true }),
  show('curtain-menu', CurtainMenu, { fill: true }),
  show('dialpad', Dialpad),
  show('dots-ripple', DotsRipple, { controls: [range('gap', 26, 60, 34), range('band', 30, 200, 90, 5), range('duration', 500, 3000, 1400, 100)], fill: true }),
  show('download-button', DownloadButton, { controls: [range('width', 180, 300, 240, 10)] }),
  show('drifting-cards', DriftingCards, { controls: [range('count', 5, 10, 7), range('duration', 10000, 60000, 34000, 1000)], fill: true }),
  show('expand-row', ExpandRow, { controls: [range('height', 220, 480, 360, 10), range('grow', 2, 12, 6)] }),
  show('filter-list', FilterList),
  show('focus-list', FocusList, { controls: [range('rowHeight', 70, 150, 96), range('dim', 0, 1, 0.22, 0.02)], fill: true }),
  show('goal-steps', GoalSteps),
  show('hop-loader', HopLoader, { controls: [range('count', 2, 7, 4), range('size', 10, 30, 18), range('duration', 250, 1200, 620, 10)] }),
  show('icon-tabs', IconTabs),
  show('iso-grid', IsoGrid, { controls: [range('count', 3, 10, 7), range('depth', 6, 50, 26), range('reach', 1, 4, 1.8, 0.1)], fill: true }),
  show('jelly-list', JellyList, { controls: [range('rowHeight', 60, 140, 92), range('lean', 0, 20, 7)], fill: true }),
  show('leaderboard', Leaderboard, { controls: [range('height', 160, 320, 260, 10), range('stagger', 20, 300, 90, 10)] }),
  show('live-players', LivePlayers, { controls: [range('size', 200, 310, 260, 10)] }),
  show('more-button', MoreButton, { controls: [choice('direction', ['up', 'left']), range('size', 44, 84, 64)] }),
  show('reading-bar', ReadingBar, { fill: true }),
  show('rolling-words', RollingWords, { controls: [range('hold', 800, 4000, 1900, 100)] }),
  show('scan-frame', ScanFrame, { controls: [range('hold', 1000, 6000, 2600, 100)], fill: true, ink: 'light' }),
  show('shimmer-text', ShimmerText, { controls: [range('duration', 600, 4000, 1800, 100), range('spread', 2, 12, 5), range('size', 18, 48, 30)] }),
  show('signal-loader', SignalLoader, { controls: [range('size', 60, 220, 120, 10), range('arcs', 2, 5, 3), range('duration', 800, 3600, 1700, 100)] }),
  show('smile-switch', SmileSwitch, { controls: [range('size', 40, 110, 72)] }),
  show('splash-word', SplashWord, { fill: true }),
  show('squishy-row', SquishyRow, { controls: [range('swell', 1.2, 4, 1.9, 0.1)] }),
  show('streak-button', StreakButton, { controls: [range('days', 0, 40, 16), range('size', 140, 260, 200, 10)] }),
  show('strike-list', StrikeList),
  show('timer-dots', TimerDots, { controls: [range('count', 2, 7, 5), range('duration', 1200, 8000, 3200, 100), range('height', 240, 480, 380, 10)] }),
  show('trail-loader', TrailLoader, { controls: [choice('shape', ['infinity', 'clover', 'circle', 'heart']), range('size', 80, 240, 130, 10), range('dots', 6, 40, 22), range('duration', 900, 5000, 2200, 100)] }),
  show('tumble-carousel', TumbleCarousel, { controls: [range('height', 240, 460, 360, 10), range('turn', 0, 90, 50), range('tip', 0, 70, 16)] }),
  show('twin-gallery', TwinGallery, { controls: [range('count', 3, 14, 9), range('thumb', 48, 100, 72)], fill: true }),
  show('week-planner', WeekPlanner, { controls: [range('most', 1, 3, 3)] }),
  show('wipe-pages', WipePages, { controls: [range('edge', 10, 60, 26)], fill: true, ink: 'light' }),
  show('worm-tabs', WormTabs, { fill: true }),
  show('add-file', AddFile, { controls: [range('size', 110, 230, 170, 10)] }),
  show('chase-loader', ChaseLoader, { controls: [range('size', 100, 280, 180, 10), range('duration', 900, 4000, 1900, 100)] }),
  show('color-tags', ColorTags),
  show('fill-slider', FillSlider, { controls: [range('max', 100, 5000, 1000, 100), range('step', 5, 100, 10, 5)], fill: true }),
  show('fold-header', FoldHeader, { controls: [range('cardHeight', 160, 260, 210, 10)], fill: true }),
  show('growing-rows', GrowingRows, { controls: [range('tall', 220, 460, 340, 10), range('slim', 70, 160, 104)], fill: true, ink: 'light' }),
  show('letter-input', LetterInput),
  show('linked-sections', LinkedSections, { fill: true }),
  show('made-badge', MadeBadge, { controls: [range('size', 44, 90, 64), range('hold', 800, 6000, 2600, 100)] }),
  show('nested-triangles', NestedTriangles, { controls: [range('count', 3, 16, 9), range('size', 160, 330, 300, 10), range('duration', 2000, 12000, 6000, 500)] }),
  show('packed-circles', PackedCircles, { controls: [range('count', 20, 160, 90, 5), range('size', 220, 330, 330, 10), range('gap', 0, 12, 3)] }),
  show('privacy-picks', PrivacyPicks),
  show('ready-button', ReadyButton),
  show('room-lights', RoomLights, { fill: true, ink: 'light' }),
  show('snap-chips', SnapChips),
  show('ticker-tape', TickerTape),
  show('title-line', TitleLine, { controls: [range('height', 220, 460, 340, 10)] }),
  show('window-carousel', WindowCarousel, { fill: true, ink: 'light' }),
  {
    slug: 'stagger',
    controls: [choice('from', ['first', 'last', 'center', 'edges']), choice('motion', ['up', 'down', 'side', 'zoom']), range('gap', 10, 200, 60, 10)],
    render: (values) => <View items="center"><StaggerDemo {...values} /></View>,
    usage: `import { Stagger } from './kinora/motion/stagger';\n\n<Stagger$props\n>\n  <Card />\n  <Card />\n  <Card />\n</Stagger>`,
  },
  show('typewriter', Typewriter, { controls: [range('speed', 20, 200, 70, 5), range('erase', 10, 120, 35, 5), range('hold', 400, 4000, 1600, 100), flag('loop', true), range('size', 18, 48, 30)] }),
  {
    slug: 'border-beam',
    controls: [range('thickness', 1, 6, 2, 0.5), range('length', 20, 170, 80, 5), range('duration', 1500, 9000, 4000, 250), range('radius', 0, 40, 20)],
    render: (values) => (
      <View items="center" py="4">
        <BorderBeam {...values}>
          <YStack flex={1} p="5" gap="2" justify="center">
            <Text fontSize="3" fontWeight="600" color="accent-9">New</Text>
            <Heading level={3}>Pro plan</Heading>
            <Paragraph fontSize="3">Every component, every update, one price.</Paragraph>
          </YStack>
        </BorderBeam>
      </View>
    ),
    usage: `import { BorderBeam } from './kinora/motion/border-beam';\n\n<BorderBeam$props\n>\n  <PlanCard />\n</BorderBeam>`,
  },
  {
    slug: 'grid-background',
    frame: 'fill',
    controls: [choice('pattern', ['lines', 'dots']), range('gap', 16, 64, 32, 2), range('fade', 0, 1, 0.8, 0.05), range('every', 0, 2000, 700, 50)],
    render: (values) => (
      <GridBackground {...values}>
        <YStack items="center" gap="2" pointerEvents="none">
          <Heading level={2}>Build in the open</Heading>
          <Paragraph>Tap anywhere on the grid.</Paragraph>
        </YStack>
      </GridBackground>
    ),
    usage: `import { GridBackground } from './kinora/motion/grid-background';\n\n// Fills its parent\n<GridBackground$props\n>\n  <Hero />\n</GridBackground>`,
  },
];
