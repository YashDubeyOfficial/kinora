/**
 * @title Icon
 * @category Basics
 * @description A small set of line icons on a 24pt grid, colored by the theme.
 * @tags svg
 * @keep the 24pt grid and the round caps
 */
import Svg, { Path } from 'react-native-svg';
import { useTheme, type ThemeKey } from '../design';

const PATHS = {
  check: 'M5 12.5 10 17.5 19.5 7',
  close: 'M6 6l12 12M18 6 6 18',
  plus: 'M12 5v14M5 12h14',
  minus: 'M5 12h14',
  menu: 'M4 7h16M4 12h16M4 17h16',
  search: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14ZM16 16l4.5 4.5',
  'chevron-down': 'M6 9.5 12 15.5 18 9.5',
  'chevron-up': 'M6 14.5 12 8.5 18 14.5',
  'chevron-right': 'M9.5 6 15.5 12 9.5 18',
  'chevron-left': 'M14.5 6 8.5 12 14.5 18',
  'arrow-right': 'M5 12h14M13 6l6 6-6 6',
  'arrow-left': 'M19 12H5M11 6l-6 6 6 6',
  'arrow-up': 'M12 19V5M6 11l6-6 6 6',
  'arrow-down': 'M12 5v14M6 13l6 6 6-6',
  sun: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8ZM12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4',
  moon: 'M20 14.2A8.2 8.2 0 0 1 9.8 4a8.2 8.2 0 1 0 10.2 10.2Z',
  copy: 'M9 9h9a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2h-7a2 2 0 0 1-2-2V9ZM5.5 15A1.5 1.5 0 0 1 4 13.5V6a2 2 0 0 1 2-2h7.5A1.5 1.5 0 0 1 15 5.5',
  code: 'M8.5 7 3.5 12l5 5M15.5 7l5 5-5 5',
  terminal: 'M4 5h16v14H4zM7.5 9.5l3 2.5-3 2.5M12.5 15H16',
  sparkle: 'M12 3.5 13.9 10 20.5 12 13.9 14 12 20.5 10.1 14 3.5 12 10.1 10Z',
  refresh: 'M20 11.5A8 8 0 0 0 6 6.8L4 9M4 4.5V9h4.5M4 12.5a8 8 0 0 0 14 4.7l2-2.2M20 19.5V15h-4.5',
  shuffle: 'M4 7h3.5c4 0 5 10 9 10H20M4 17h3.5c1.4 0 2.4-1.2 3.2-2.8M13.4 9.6C14.2 8.1 15.1 7 16.5 7H20M17.5 4.5 20 7l-2.5 2.5M17.5 14.5 20 17l-2.5 2.5',
  play: 'M8 5.5v13l10.5-6.5Z',
  pause: 'M8.5 5.5v13M15.5 5.5v13',
  next: 'M6 6v12l8.5-6ZM18 6v12',
  previous: 'M18 6v12l-8.5-6ZM6 6v12',
  heart: 'M12 19.5S4 14.8 4 9.4A4.4 4.4 0 0 1 12 6.8 4.4 4.4 0 0 1 20 9.4c0 5.4-8 10.1-8 10.1Z',
  star: 'M12 4l2.5 5.2 5.6.8-4 4 .9 5.6-5-2.7-5 2.7.9-5.6-4-4 5.6-.8Z',
  bell: 'M6.5 16.5V11a5.5 5.5 0 0 1 11 0v5.5L19 18H5ZM10 20.5h4',
  user: 'M12 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8ZM4.5 20c.8-3.5 3.8-5.5 7.5-5.5s6.7 2 7.5 5.5',
  home: 'M4 11 12 4.5 20 11v8a1 1 0 0 1-1 1h-4.5v-5.5h-5V20H5a1 1 0 0 1-1-1Z',
  chart: 'M5 19V11M12 19V5M19 19v-5',
  card: 'M3.5 6.5h17v11h-17zM3.5 10.5h17M7 14.5h3',
  settings: 'M4 7.5h9M17 7.5h3M4 16.5h3M11 16.5h9M15 5.5a2 2 0 1 0 0 4 2 2 0 0 0 0-4ZM9 14.5a2 2 0 1 0 0 4 2 2 0 0 0 0-4Z',
  lock: 'M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3',
  mail: 'M4 6h16v12H4zM4.5 7l7.5 6 7.5-6',
  eye: 'M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12ZM12 9.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5Z',
  bag: 'M5.5 8h13l1 12h-15ZM9 10.5V7a3 3 0 0 1 6 0v3.5',
  trash: 'M4.5 7h15M9 7V4.5h6V7M6.5 7l.8 13h9.4l.8-13M10 11v5.5M14 11v5.5',
  send: 'M20.5 3.5 10 14M20.5 3.5 14 20.5 10 14 3.5 10Z',
  mic: 'M12 3.5a2.5 2.5 0 0 0-2.5 2.5v5a2.5 2.5 0 0 0 5 0V6A2.5 2.5 0 0 0 12 3.5ZM6.5 11a5.5 5.5 0 0 0 11 0M12 16.5v4',
  camera: 'M4 8h3.5L9 5.5h6L16.5 8H20v11H4ZM12 10a3.2 3.2 0 1 0 0 6.4A3.2 3.2 0 0 0 12 10Z',
  pin: 'M12 21s6.5-6 6.5-11a6.5 6.5 0 0 0-13 0c0 5 6.5 11 6.5 11ZM12 7.8a2.2 2.2 0 1 0 0 4.4 2.2 2.2 0 0 0 0-4.4Z',
  calendar: 'M4.5 6h15v13.5h-15zM4.5 10h15M8.5 3.5V7M15.5 3.5V7',
  clock: 'M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16ZM12 7.5V12l3 2',
  bolt: 'M13 3 5 13.5h6L10.5 21 19 10.5h-6Z',
  flask: 'M9.5 3.5h5M10.5 3.5V10L5 18.5A1.5 1.5 0 0 0 6.3 21h11.4a1.5 1.5 0 0 0 1.3-2.5L13.5 10V3.5M7.5 15.5h9',
  layers: 'M12 4 3.5 8.5 12 13l8.5-4.5ZM4 12.5l8 4.2 8-4.2M4 16.3l8 4.2 8-4.2',
  grid: 'M4.5 4.5h6v6h-6zM13.5 4.5h6v6h-6zM4.5 13.5h6v6h-6zM13.5 13.5h6v6h-6z',
  phone: 'M7.5 2.5h9a1.5 1.5 0 0 1 1.5 1.5v16a1.5 1.5 0 0 1-1.5 1.5h-9A1.5 1.5 0 0 1 6 20V4a1.5 1.5 0 0 1 1.5-1.5ZM10.5 18.5h3',
  external: 'M13.5 4.5h6v6M19.5 4.5 11 13M17.5 14v5.5h-13v-13H10',
  fold: 'M12 4v16M12 5.5 5.5 4A1 1 0 0 0 4 5v13a1 1 0 0 0 .8 1l7.2 1.5 7.2-1.5a1 1 0 0 0 .8-1V5a1 1 0 0 0-1.5-1Z',
  tablet: 'M6.5 3h11A1.5 1.5 0 0 1 19 4.5v15a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 5 19.5v-15A1.5 1.5 0 0 1 6.5 3ZM10.5 18h3',
  turn: 'M20 12a8 8 0 1 1-2.6-5.9M20 3.5V8h-4.5',
  info: 'M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16ZM12 11v5M12 8v.1',
  alert: 'M12 4 2.8 19.5h18.4ZM12 10v4.5M12 17v.1',
} as const;

export type IconName = keyof typeof PATHS;
export const iconNames = Object.keys(PATHS) as IconName[];

export interface IconProps {
  /** Which icon to draw. */
  name: IconName;
  /** Width and height in points. @default 20 */
  size?: number;
  /** A theme key or any color. @default 'color' */
  color?: ThemeKey | (string & {});
  /** Line width on the 24pt grid. @default 1.8 */
  strokeWidth?: number;
  /** Fills the shape too. Suits `heart`, `star` and `play`. @default false */
  filled?: boolean;
}

export function Icon({ name, size = 20, color = 'color', strokeWidth = 1.8, filled = false }: IconProps) {
  const theme = useTheme();
  const ink = theme[color as ThemeKey] ?? color;
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path d={PATHS[name]} stroke={ink} fill={filled ? ink : 'none'} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}
