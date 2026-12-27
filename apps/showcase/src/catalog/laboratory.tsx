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
];
