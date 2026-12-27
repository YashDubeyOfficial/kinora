import { useId } from 'react';
import Svg, { Circle, Defs, Ellipse, G, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

/** Drawn scenes for the previews, so nothing here needs a photo license. */
export interface Scene {
  key: string;
  title: string;
  place: string;
  sky: [string, string];
  sun: string;
  land: [string, string, string];
  /** Sun position, as shares of the picture. */
  at: [number, number, number];
  kind: 'hills' | 'peaks' | 'sea' | 'dunes';
}

export const scenes: Scene[] = [
  { key: 'ember', title: 'Ember coast', place: 'Evening', sky: ['#ffb36b', '#f0532d'], sun: '#fff0d2', land: ['#a72f2b', '#741f2f', '#3a1328'], at: [0.64, 0.4, 0.15], kind: 'sea' },
  { key: 'pine', title: 'Pine ridge', place: 'Morning', sky: ['#d9efe0', '#7fc4a8'], sun: '#fffbe6', land: ['#3f8f77', '#1f6457', '#0d3b38'], at: [0.3, 0.3, 0.11], kind: 'hills' },
  { key: 'iris', title: 'Iris pass', place: 'Dusk', sky: ['#ffc2d6', '#6a4ce2'], sun: '#ffe7ef', land: ['#5a3bbd', '#3b2587', '#1d1350'], at: [0.5, 0.36, 0.17], kind: 'peaks' },
  { key: 'dune', title: 'Long dune', place: 'Noon', sky: ['#9ed8f2', '#f6e2b8'], sun: '#ffffff', land: ['#f0b660', '#d9893f', '#a7582c'], at: [0.74, 0.22, 0.09], kind: 'dunes' },
  { key: 'fjord', title: 'Blue fjord', place: 'Winter', sky: ['#0f2547', '#3a7fd0'], sun: '#eaf4ff', land: ['#d6e8fb', '#7fa9dc', '#2a4d86'], at: [0.26, 0.26, 0.08], kind: 'peaks' },
  { key: 'orchard', title: 'Orchard hill', place: 'April', sky: ['#fff1c9', '#f7a6b8'], sun: '#ff7a59', land: ['#e36c86', '#7aa95c', '#2f6b45'], at: [0.4, 0.44, 0.14], kind: 'hills' },
  { key: 'night', title: 'Night ferry', place: 'Midnight', sky: ['#0a1230', '#26306f'], sun: '#ffe9a8', land: ['#1c2a63', '#141d49', '#0a0f2b'], at: [0.7, 0.24, 0.08], kind: 'sea' },
];

const W = 300;
const H = 400;

const spot = (i: number, k: number) => {
  const v = Math.sin((i + 1) * k) * 43758.5453;
  return v - Math.floor(v);
};

function ridge(kind: Scene['kind'], layer: number, seed: number): string {
  const base = H * (kind === 'sea' ? 0.62 + layer * 0.12 : 0.5 + layer * 0.15);
  if (kind === 'peaks') {
    const n = 4 + layer;
    let d = `M0 ${H}L0 ${base}`;
    for (let i = 0; i < n; i++) {
      const w = W / n;
      const tall = 70 + ((seed * 37 + i * 53 + layer * 29) % 60) - layer * 18;
      d += `L${(i + 0.5) * w} ${base - tall}L${(i + 1) * w} ${base - ((i * 31 + layer * 17) % 22)}`;
    }
    return `${d}L${W} ${H}Z`;
  }
  const waves = kind === 'dunes' ? 1.1 : kind === 'sea' ? 3.2 : 1.8;
  const tall = kind === 'sea' ? 5 : kind === 'dunes' ? 46 : 34;
  let d = `M0 ${H}`;
  for (let x = 0; x <= W; x += 10) {
    const t = (x / W) * Math.PI * waves + layer * 1.9 + seed;
    d += `L${x} ${(base + Math.sin(t) * tall + Math.sin(t * 2.3) * tall * 0.3).toFixed(1)}`;
  }
  return `${d}L${W} ${H}Z`;
}

export function Poster({ scene, seed = 0 }: { scene: Scene; seed?: number }) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, '');
  const [x, y, r] = scene.at;
  const dark = scene.key === 'night' || scene.key === 'fjord';
  return (
    <Svg width="100%" height="100%" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid slice">
      <Defs>
        <LinearGradient id={`${id}s`} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={scene.sky[0]} />
          <Stop offset="0.75" stopColor={scene.sky[1]} />
        </LinearGradient>
      </Defs>
      <Rect width={W} height={H} fill={`url(#${id}s)`} />
      {dark ? Array.from({ length: 34 }, (_, i) => <Circle key={i} cx={spot(i, 12.9898) * W} cy={spot(i, 78.233) * 190} r={0.6 + (i % 3) * 0.5} fill="#ffffff" opacity={0.7} />) : null}
      <Circle cx={x * W} cy={y * H} r={r * W * 1.7} fill={scene.sun} opacity={0.18} />
      <Circle cx={x * W} cy={y * H} r={r * W} fill={scene.sun} />
      {scene.land.map((fill, layer) => (
        <Path key={fill} d={ridge(scene.kind, layer, seed + scene.key.length)} fill={fill} />
      ))}
    </Svg>
  );
}

export const FILM = 16;
/** One frame of a bird crossing some hills. Played in order it flies. */
export function BirdFrame({ index, ink = '#2b211c', paper = '#f3e6cf' }: { index: number; ink?: string; paper?: string }) {
  const t = (index / FILM) * Math.PI * 2;
  const flap = Math.sin(t * 2);
  const tip = Math.sin(t * 2 - 0.9);
  const y = 74 - flap * 7;
  const wing = (dir: number, dim: number) => {
    const ex = 112 + dir * 26;
    const ey = y - 4 - flap * 26;
    const tx = 112 + dir * 60;
    const ty = y - 2 - flap * 20 - tip * 26;
    return <Path d={`M${112 + dir * 4} ${y - 5}Q${ex - dir * 4} ${ey - 10} ${ex} ${ey}Q${tx - dir * 16} ${ty - 10} ${tx} ${ty}Q${tx - dir * 22} ${ty + 12} ${ex} ${ey + 13}Q${ex - dir * 10} ${ey + 16} ${112 + dir * 2} ${y + 6}Z`} fill={ink} opacity={dim} />;
  };
  const hills = (shift: number, base: number, tall: number) => {
    let d = 'M0 160';
    for (let x = 0; x <= 220; x += 10) d += `L${x} ${base + Math.sin((x / 220) * Math.PI * 2 + (index / FILM) * Math.PI * 2 * shift) * tall}`;
    return `${d}L220 160Z`;
  };
  return (
    <Svg width="100%" height="100%" viewBox="0 0 220 160">
      <Rect width={220} height={160} fill={paper} />
      <Circle cx={172} cy={38} r={15} fill="#f0532d" />
      <Path d={hills(1, 128, 7)} fill={ink} opacity={0.16} />
      <Path d={hills(2, 143, 5)} fill={ink} opacity={0.34} />
      <G>
        {wing(-1, 0.72)}
        <Ellipse cx={112} cy={y} rx={21} ry={7.5} fill={ink} transform={`rotate(${-4 + flap * 3} 112 ${y})`} />
        <Path d={`M94 ${y}L74 ${y - 5}L78 ${y + 1}L73 ${y + 6}Z`} fill={ink} />
        <Circle cx={134} cy={y - 4} r={5.6} fill={ink} />
        <Path d={`M138 ${y - 6}L148 ${y - 3}L138 ${y - 1}Z`} fill="#f0532d" />
        {wing(1, 1)}
      </G>
      <Rect x={0.5} y={0.5} width={219} height={159} fill="none" stroke={ink} strokeOpacity={0.25} />
    </Svg>
  );
}
