import type { ComponentType } from 'react';
import { Aurora } from '@kinora/ui/laboratory/aurora';
import { FractalGlass } from '@kinora/ui/laboratory/fractal-glass';
import { Halftone } from '@kinora/ui/laboratory/halftone';
import { HoloCard } from '@kinora/ui/laboratory/holo-card';
import { InkMarble } from '@kinora/ui/laboratory/ink-marble';
import { LiquidLens } from '@kinora/ui/laboratory/liquid-lens';
import { Metaballs } from '@kinora/ui/laboratory/metaballs';
import { SceneDissolve } from '@kinora/ui/laboratory/scene-dissolve';
import { SoftSolids } from '@kinora/ui/laboratory/soft-solids';
import { WaterRipple } from '@kinora/ui/laboratory/water-ripple';
import { DotSphere } from '@kinora/ui/laboratory/dot-sphere';
import { WaveField } from '@kinora/ui/laboratory/wave-field';
import { RibbonKnot } from '@kinora/ui/laboratory/ribbon-knot';
import { StarWarp } from '@kinora/ui/laboratory/star-warp';
import { DoubleHelix } from '@kinora/ui/laboratory/double-helix';
import { FourierSketch } from '@kinora/ui/laboratory/fourier-sketch';
import { SpiroWheel } from '@kinora/ui/laboratory/spiro-wheel';
import { MagnetGrid } from '@kinora/ui/laboratory/magnet-grid';
import { Cloth } from '@kinora/ui/laboratory/cloth';
import { BallPit } from '@kinora/ui/laboratory/ball-pit';
import { SnakeGame } from '@kinora/ui/laboratory/snake-game';
import { PaperFold } from '@kinora/ui/laboratory/paper-fold';
import { ActionTray } from '@kinora/ui/laboratory/action-tray';
import { ThemeRipple } from '@kinora/ui/laboratory/theme-ripple';
import { MiniPlayer } from '@kinora/ui/laboratory/mini-player';
import { DragToSort } from '@kinora/ui/laboratory/drag-to-sort';
import { NoticeStack } from '@kinora/ui/laboratory/notice-stack';
import { RadialMenu } from '@kinora/ui/laboratory/radial-menu';
import { JellyTabBar } from '@kinora/ui/laboratory/jelly-tab-bar';
import { BalanceSlider } from '@kinora/ui/laboratory/balance-slider';
import { SlideToUnlock } from '@kinora/ui/laboratory/slide-to-unlock';
import { HoldToConfirm } from '@kinora/ui/laboratory/hold-to-confirm';
import { LoadingButton } from '@kinora/ui/laboratory/loading-button';
import { RecordButton } from '@kinora/ui/laboratory/record-button';
import { ClockPicker } from '@kinora/ui/laboratory/clock-picker';
import { DialKnob } from '@kinora/ui/laboratory/dial-knob';
import { StretchyHeader } from '@kinora/ui/laboratory/stretchy-header';
import { Confetti } from '@kinora/ui/laboratory/confetti';
import { MeshGradient } from '@kinora/ui/laboratory/mesh-gradient';
import { PageCurl } from '@kinora/ui/laboratory/page-curl';
import { Galaxy } from '@kinora/ui/laboratory/galaxy';
import { Tunnel } from '@kinora/ui/laboratory/tunnel';
import { ParticleShapes } from '@kinora/ui/laboratory/particle-shapes';
import { SoundRing } from '@kinora/ui/laboratory/sound-ring';
import { ScratchCard } from '@kinora/ui/laboratory/scratch-card';
import { PendulumWave } from '@kinora/ui/laboratory/pendulum-wave';
import { ReactionBar } from '@kinora/ui/laboratory/reaction-bar';
import { MagnifyDock } from '@kinora/ui/laboratory/magnify-dock';
import { PhotoExpand } from '@kinora/ui/laboratory/photo-expand';
import { PullRefresh } from '@kinora/ui/laboratory/pull-refresh';
import { AmountKeypad } from '@kinora/ui/laboratory/amount-keypad';
import { Honeycomb } from '@kinora/ui/laboratory/honeycomb';
import { CompareSlider } from '@kinora/ui/laboratory/compare-slider';
import { SleepDial } from '@kinora/ui/laboratory/sleep-dial';
import { LikeBurst } from '@kinora/ui/laboratory/like-burst';
import { SkySwitch } from '@kinora/ui/laboratory/sky-switch';
import { RainWindow } from '@kinora/ui/laboratory/rain-window';
import { VoiceOrb } from '@kinora/ui/laboratory/voice-orb';
import { Kaleidoscope } from '@kinora/ui/laboratory/kaleidoscope';
import { BlackHole } from '@kinora/ui/laboratory/black-hole';
import { Campfire } from '@kinora/ui/laboratory/campfire';
import { TerrainFlight } from '@kinora/ui/laboratory/terrain-flight';
import { FlowField } from '@kinora/ui/laboratory/flow-field';
import { Fireworks } from '@kinora/ui/laboratory/fireworks';
import { Flock } from '@kinora/ui/laboratory/flock';
import { WaterLevel } from '@kinora/ui/laboratory/water-level';
import { HarpStrings } from '@kinora/ui/laboratory/harp-strings';
import { SolarSystem } from '@kinora/ui/laboratory/solar-system';
import { MergeTiles } from '@kinora/ui/laboratory/merge-tiles';
import { SlidePuzzle } from '@kinora/ui/laboratory/slide-puzzle';
import { PrizeWheel } from '@kinora/ui/laboratory/prize-wheel';
import { SplitFlap } from '@kinora/ui/laboratory/split-flap';
import { PasscodePad } from '@kinora/ui/laboratory/passcode-pad';
import { RulerPicker } from '@kinora/ui/laboratory/ruler-picker';
import { SideDrawer } from '@kinora/ui/laboratory/side-drawer';
import { ColorWheel } from '@kinora/ui/laboratory/color-wheel';
import { SignaturePad } from '@kinora/ui/laboratory/signature-pad';
import { MoodSlider } from '@kinora/ui/laboratory/mood-slider';
import { StoryViewer } from '@kinora/ui/laboratory/story-viewer';
import { MagnetLetters } from '@kinora/ui/laboratory/magnet-letters';
import { TicketTear } from '@kinora/ui/laboratory/ticket-tear';
import { DayRange } from '@kinora/ui/laboratory/day-range';
import { BrickBreaker } from '@kinora/ui/laboratory/brick-breaker';
import { TinyPlanet } from '@kinora/ui/laboratory/tiny-planet';
import { OpenSea } from '@kinora/ui/laboratory/open-sea';
import { SandBox } from '@kinora/ui/laboratory/sand-box';
import { LifeGrid } from '@kinora/ui/laboratory/life-grid';
import { ShatterGlass } from '@kinora/ui/laboratory/shatter-glass';
import { FlightGlobe } from '@kinora/ui/laboratory/flight-globe';
import { HangingLights } from '@kinora/ui/laboratory/hanging-lights';
import { NewtonCradle } from '@kinora/ui/laboratory/newton-cradle';
import { DominoRun } from '@kinora/ui/laboratory/domino-run';
import { JellyFriend } from '@kinora/ui/laboratory/jelly-friend';
import { TwistCube } from '@kinora/ui/laboratory/twist-cube';
import { LightningArc } from '@kinora/ui/laboratory/lightning-arc';
import { MoonPhase } from '@kinora/ui/laboratory/moon-phase';
import { SoapBubbles } from '@kinora/ui/laboratory/soap-bubbles';
import { PopUpBook } from '@kinora/ui/laboratory/pop-up-book';
import { GearTrain } from '@kinora/ui/laboratory/gear-train';
import { StackTower } from '@kinora/ui/laboratory/stack-tower';
import { MemoryMatch } from '@kinora/ui/laboratory/memory-match';
import { CardFan } from '@kinora/ui/laboratory/card-fan';
import { ReceiptPrinter } from '@kinora/ui/laboratory/receipt-printer';
import { WordSphere } from '@kinora/ui/laboratory/word-sphere';
import { VinylDeck } from '@kinora/ui/laboratory/vinyl-deck';
import { CurveEditor } from '@kinora/ui/laboratory/curve-editor';
import { SnowGlobe } from '@kinora/ui/laboratory/snow-globe';
import { LiquidDots } from '@kinora/ui/laboratory/liquid-dots';
import { SearchPill } from '@kinora/ui/laboratory/search-pill';
import { SeatMap } from '@kinora/ui/laboratory/seat-map';
import { SplitPie } from '@kinora/ui/laboratory/split-pie';
import { PulseLine } from '@kinora/ui/laboratory/pulse-line';
import { LyricLines } from '@kinora/ui/laboratory/lyric-lines';
import { ScrambleText } from '@kinora/ui/laboratory/scramble-text';
import { WaveText } from '@kinora/ui/laboratory/wave-text';
import { Thermometer } from '@kinora/ui/laboratory/thermometer';
import { PullCord } from '@kinora/ui/laboratory/pull-cord';
import { InfiniteWall } from '@kinora/ui/laboratory/infinite-wall';
import { PhotoPile } from '@kinora/ui/laboratory/photo-pile';
import { WindowBlinds } from '@kinora/ui/laboratory/window-blinds';
import { Equalizer } from '@kinora/ui/laboratory/equalizer';
import { BubbleWrap } from '@kinora/ui/laboratory/bubble-wrap';
import { MirrorDraw } from '@kinora/ui/laboratory/mirror-draw';
import { PatternLock } from '@kinora/ui/laboratory/pattern-lock';
import { KoiPond } from '@kinora/ui/laboratory/koi-pond';
import { GrowingTree } from '@kinora/ui/laboratory/growing-tree';
import { AirHockey } from '@kinora/ui/laboratory/air-hockey';
import type { Control, Demo } from './types';

const range = (name: string, min: number, max: number, value: number, step = 1): Control => ({ type: 'number', name, min, max, step, value });

/** Every experiment fills the screen and needs no data, so one line is enough. */
function lab(slug: string, Component: ComponentType<any>, options: { controls?: Control[]; ink?: Demo['ink']; name?: string } = {}): Demo {
  const name = options.name ?? slug.split('-').map((s) => s[0].toUpperCase() + s.slice(1)).join('');
  return {
    slug,
    frame: 'fill',
    ink: options.ink,
    controls: options.controls,
    render: (values) => <Component {...values} />,
    usage: `import { ${name} } from './kinora/laboratory/${slug}';\n\n// Fills its parent\n<${name}${options.controls ? '$props\n' : ' '}/>`,
  };
}

export const laboratory: Demo[] = [
  lab('metaballs', Metaballs, { controls: [range('radius', 30, 110, 62), range('speed', 0, 3, 1, 0.1)] }),
  lab('liquid-lens', LiquidLens, { controls: [range('radius', 40, 140, 78), range('power', 0, 0.8, 0.45, 0.05)] }),
  lab('water-ripple', WaterRipple, { ink: 'light' }),
  lab('ink-marble', InkMarble, { controls: [range('scale', 1, 6, 2.6, 0.1), range('speed', 0, 4, 1, 0.1)] }),
  lab('aurora', Aurora, { ink: 'light', controls: [range('speed', 0, 4, 1, 0.1)] }),
  lab('fractal-glass', FractalGlass, { controls: [range('ribs', 4, 40, 14), range('bend', 0, 0.6, 0.24, 0.02)] }),
  lab('halftone', Halftone, { ink: 'dark', controls: [range('cell', 6, 28, 12)] }),
  lab('scene-dissolve', SceneDissolve, { ink: 'light', controls: [range('duration', 400, 4000, 1300, 100)] }),
  lab('holo-card', HoloCard),
  lab('soft-solids', SoftSolids),
  lab('dot-sphere', DotSphere, { controls: [range('count', 100, 1200, 620, 20), range('dot', 1, 8, 3.4, 0.2)] }),
  lab('wave-field', WaveField, { controls: [range('columns', 10, 34, 22), range('speed', 0, 3, 1, 0.1)] }),
  lab('ribbon-knot', RibbonKnot, { controls: [range('p', 1, 5, 2), range('q', 1, 7, 3), range('thickness', 8, 54, 34)] }),
  lab('star-warp', StarWarp, { ink: 'light', controls: [range('count', 60, 500, 260, 20)] }),
  lab('double-helix', DoubleHelix, { controls: [range('rungs', 12, 48, 30)] }),
  lab('fourier-sketch', FourierSketch, { controls: [range('circles', 1, 100, 48)] }),
  lab('spiro-wheel', SpiroWheel),
  lab('magnet-grid', MagnetGrid, { controls: [range('spacing', 16, 48, 27)] }),
  lab('cloth', Cloth, { controls: [range('gravity', 0, 3, 1, 0.1), range('wind', 0, 3, 0.5, 0.1)] }),
  lab('ball-pit', BallPit, { controls: [range('bounce', 0, 0.95, 0.5, 0.05)] }),
  lab('snake-game', SnakeGame, { controls: [range('speed', 2, 14, 6)] }),
  lab('paper-fold', PaperFold, { controls: [range('panels', 2, 5, 3)] }),
  lab('action-tray', ActionTray),
  lab('theme-ripple', ThemeRipple, { controls: [range('duration', 200, 3000, 750, 50)] }),
  lab('mini-player', MiniPlayer),
  lab('drag-to-sort', DragToSort),
  lab('notice-stack', NoticeStack),
  lab('radial-menu', RadialMenu),
  lab('jelly-tab-bar', JellyTabBar),
  lab('balance-slider', BalanceSlider, { controls: [range('total', 20, 900, 120, 10)] }),
  lab('slide-to-unlock', SlideToUnlock),
  lab('hold-to-confirm', HoldToConfirm, { controls: [range('duration', 300, 4000, 1200, 100)] }),
  lab('loading-button', LoadingButton),
  lab('record-button', RecordButton),
  lab('clock-picker', ClockPicker, { controls: [range('step', 1, 30, 5)] }),
  lab('dial-knob', DialKnob),
  lab('stretchy-header', StretchyHeader, { ink: 'light' }),
  lab('confetti', Confetti, { controls: [range('count', 20, 240, 110, 10), range('power', 0.4, 2, 1, 0.1)] }),
  lab('mesh-gradient', MeshGradient, { controls: [range('speed', 0, 4, 1, 0.1), range('grain', 0, 0.3, 0.07, 0.01)] }),
  lab('page-curl', PageCurl, { ink: 'dark', controls: [range('roll', 16, 90, 46)] }),
  lab('galaxy', Galaxy, { ink: 'light', controls: [range('arms', 1, 6, 2), range('speed', 0, 4, 1, 0.1)] }),
  lab('tunnel', Tunnel, { ink: 'light', controls: [range('speed', 0, 3, 1, 0.1), range('sides', 6, 36, 18)] }),
  lab('particle-shapes', ParticleShapes, { controls: [range('count', 200, 1000, 620, 20), range('dot', 1, 6, 3, 0.2)] }),
  lab('sound-ring', SoundRing, { controls: [range('bars', 16, 72, 40)] }),
  lab('scratch-card', ScratchCard, { controls: [range('brush', 16, 80, 46)] }),
  lab('pendulum-wave', PendulumWave, { controls: [range('count', 5, 24, 16), range('cycle', 20, 120, 60, 5)] }),
  lab('reaction-bar', ReactionBar),
  lab('magnify-dock', MagnifyDock, { controls: [range('zoom', 1, 2.4, 1.6, 0.05)] }),
  lab('photo-expand', PhotoExpand),
  lab('pull-refresh', PullRefresh),
  lab('amount-keypad', AmountKeypad, { controls: [range('limit', 100, 99999, 9999, 100)] }),
  lab('honeycomb', Honeycomb, { controls: [range('rings', 1, 4, 3), range('itemSize', 50, 100, 74)] }),
  lab('compare-slider', CompareSlider, { ink: 'light' }),
  lab('sleep-dial', SleepDial, { controls: [range('step', 5, 60, 5, 5)] }),
  lab('like-burst', LikeBurst, { controls: [range('size', 40, 140, 92, 2)] }),
  lab('sky-switch', SkySwitch, { controls: [range('width', 120, 310, 230, 10)] }),
  lab('rain-window', RainWindow, { ink: 'light', controls: [range('rain', 0, 1, 0.6, 0.05)] }),
  lab('voice-orb', VoiceOrb),
  lab('kaleidoscope', Kaleidoscope, { ink: 'light', controls: [range('slices', 3, 14, 6)] }),
  lab('black-hole', BlackHole, { ink: 'light', controls: [range('speed', 0, 4, 1, 0.1)] }),
  lab('campfire', Campfire, { ink: 'light', controls: [range('heat', 0.4, 1.4, 1, 0.05)] }),
  lab('terrain-flight', TerrainFlight, { controls: [range('speed', 0, 4, 1, 0.1), range('height', 0, 2, 1, 0.1)] }),
  lab('flow-field', FlowField, { controls: [range('count', 60, 600, 300, 20), range('length', 4, 28, 14)] }),
  lab('fireworks', Fireworks, { ink: 'light', controls: [range('sparks', 20, 160, 100, 5)] }),
  lab('flock', Flock, { controls: [range('count', 20, 130, 90, 5), range('speed', 0.2, 2.5, 1, 0.1)] }),
  lab('water-level', WaterLevel),
  lab('harp-strings', HarpStrings, { controls: [range('strings', 4, 16, 11)] }),
  lab('solar-system', SolarSystem, { controls: [range('speed', 0, 4, 1, 0.1)] }),
  lab('merge-tiles', MergeTiles, { controls: [range('grid', 3, 6, 4)] }),
  lab('slide-puzzle', SlidePuzzle, { controls: [range('grid', 2, 5, 3)] }),
  lab('prize-wheel', PrizeWheel, { controls: [range('size', 220, 340, 320, 10)] }),
  lab('split-flap', SplitFlap, { controls: [range('duration', 30, 260, 70, 10)] }),
  lab('passcode-pad', PasscodePad),
  lab('ruler-picker', RulerPicker),
  lab('side-drawer', SideDrawer, { controls: [range('angle', 0, 60, 32, 2)] }),
  lab('color-wheel', ColorWheel, { controls: [range('size', 200, 330, 290, 10)] }),
  lab('signature-pad', SignaturePad, { controls: [range('ink', 2, 14, 6)] }),
  lab('mood-slider', MoodSlider),
  lab('story-viewer', StoryViewer, { ink: 'dark', controls: [range('seconds', 1, 10, 4)] }),
  lab('magnet-letters', MagnetLetters, { controls: [range('force', 20, 200, 90, 10)] }),
  lab('ticket-tear', TicketTear, { controls: [range('distance', 60, 260, 150, 10)] }),
  lab('day-range', DayRange),
  lab('brick-breaker', BrickBreaker, { controls: [range('speed', 0.5, 2, 1, 0.1), range('rows', 2, 8, 5)] }),
  lab('tiny-planet', TinyPlanet, { ink: 'light', controls: [range('sea', 0, 1, 0.5, 0.05)] }),
  lab('open-sea', OpenSea, { ink: 'light', controls: [range('swell', 0, 2, 1, 0.1)] }),
  lab('sand-box', SandBox, { controls: [range('grain', 5, 14, 7), range('pour', 1, 8, 3)] }),
  lab('life-grid', LifeGrid, { controls: [range('speed', 1, 20, 8), range('cell', 10, 28, 15)] }),
  lab('shatter-glass', ShatterGlass, { ink: 'dark', controls: [range('spokes', 7, 20, 13)] }),
  lab('flight-globe', FlightGlobe, { controls: [range('speed', 0, 3, 1, 0.1)] }),
  lab('hanging-lights', HangingLights, { ink: 'light', controls: [range('bulbs', 3, 10, 7), range('strings', 1, 5, 3)] }),
  lab('newton-cradle', NewtonCradle, { controls: [range('balls', 3, 8, 5), range('keep', 0.8, 1, 0.96, 0.01)] }),
  lab('domino-run', DominoRun, { controls: [range('count', 8, 18, 13), range('shelves', 2, 6, 4)] }),
  lab('jelly-friend', JellyFriend, { controls: [range('stiffness', 0.3, 3, 1, 0.1), range('gravity', 0, 2, 1, 0.1)] }),
  lab('twist-cube', TwistCube, { controls: [range('speed', 1, 10, 4), range('turns', 4, 30, 14)] }),
  lab('lightning-arc', LightningArc, { ink: 'light', controls: [range('wander', 0.2, 2, 1, 0.1), range('branches', 0, 10, 5)] }),
  lab('moon-phase', MoonPhase, { ink: 'light' }),
  lab('soap-bubbles', SoapBubbles, { ink: 'light', controls: [range('lift', 0, 3, 1, 0.1)] }),
  lab('pop-up-book', PopUpBook, { controls: [range('tilt', 15, 70, 34), range('height', 0.6, 1.4, 1, 0.05)] }),
  lab('gear-train', GearTrain),
  lab('stack-tower', StackTower, { controls: [range('speed', 0.4, 2.5, 1, 0.1)] }),
  lab('memory-match', MemoryMatch),
  lab('card-fan', CardFan),
  lab('receipt-printer', ReceiptPrinter),
  lab('word-sphere', WordSphere, { controls: [range('speed', 0, 4, 1, 0.1)] }),
  lab('vinyl-deck', VinylDeck, { controls: [range('rpm', 0, 78, 33)] }),
  lab('curve-editor', CurveEditor, { controls: [range('seconds', 0.4, 4, 1.4, 0.1)] }),
  lab('snow-globe', SnowGlobe, { controls: [range('flakes', 60, 400, 220, 10)] }),
  lab('liquid-dots', LiquidDots, { ink: 'dark' }),
  lab('search-pill', SearchPill),
  lab('seat-map', SeatMap, { controls: [range('rows', 4, 9, 7), range('seats', 6, 11, 9), range('price', 5, 40, 12)] }),
  lab('split-pie', SplitPie, { controls: [range('total', 20, 400, 126)] }),
  lab('pulse-line', PulseLine),
  lab('lyric-lines', LyricLines, { ink: 'light', controls: [range('pace', 1, 6, 2.6, 0.1)] }),
  lab('scramble-text', ScrambleText, { controls: [range('speed', 8, 60, 22)] }),
  lab('wave-text', WaveText, { controls: [range('height', 10, 90, 46)] }),
  lab('thermometer', Thermometer),
  lab('pull-cord', PullCord),
  lab('infinite-wall', InfiniteWall, { controls: [range('across', 1.6, 3.6, 2.6, 0.2)] }),
  lab('photo-pile', PhotoPile, { controls: [range('count', 4, 12, 9)] }),
  lab('window-blinds', WindowBlinds, { ink: 'light', controls: [range('slats', 7, 20, 13)] }),
  lab('equalizer', Equalizer),
  lab('bubble-wrap', BubbleWrap, { controls: [range('across', 4, 9, 6)] }),
  lab('mirror-draw', MirrorDraw, { controls: [range('slices', 3, 14, 8), range('thickness', 2, 14, 5)] }),
  lab('pattern-lock', PatternLock),
  lab('koi-pond', KoiPond, { ink: 'light', controls: [range('fish', 2, 10, 6)] }),
  lab('growing-tree', GrowingTree, { controls: [range('depth', 5, 9, 8), range('wind', 0, 4, 1, 0.1)] }),
  lab('air-hockey', AirHockey, { controls: [range('skill', 0.4, 2, 1, 0.1)] }),
];
