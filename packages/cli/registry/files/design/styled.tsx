import { useMemo, useState, type ComponentType, type ReactNode, type Ref } from 'react';
import { Pressable, StyleSheet, Text as RNText, View as RNView, type TextProps, type TextStyle, type ViewProps, type ViewStyle } from 'react-native';
import Animated, { createAnimatedComponent } from 'react-native-reanimated';
import { cssTransition, type MotionName } from './animations';
import type { KinoraConfig } from './config';
import { resolveFace } from './fonts';
import { Theme, useConfig, useMedia, useTheme } from './provider';
import type { ThemeKey, ThemeValues } from './themes';
import type { RadiusToken, SizeToken, SpaceToken } from './tokens';

// ─── Types ──────────────────────────────────────────────────────────────────

type State = 'hover' | 'press' | 'focus' | 'disabled';
type Media = 'sm' | 'md' | 'lg' | 'gtSm' | 'gtMd' | 'gtLg' | 'short';
type Loose = string & {};
/** A value, a flat string like `"2 gtMd:4 hover:5"`, or `{ default, gtMd, hover }`. */
export type Cond<T> = T | Loose | ({ default?: T } & { [K in State | Media]?: T });

type ColorValue = ThemeKey | Loose;
type Space = SpaceToken | number | Loose;
type Size = SizeToken | number | Loose;

type ColorKeys = 'backgroundColor' | 'color' | 'borderColor' | 'borderTopColor' | 'borderBottomColor' | 'borderLeftColor' | 'borderRightColor' | 'shadowColor' | 'textDecorationColor';
type SpaceKeys =
  | 'padding' | 'paddingHorizontal' | 'paddingVertical' | 'paddingTop' | 'paddingBottom' | 'paddingLeft' | 'paddingRight'
  | 'margin' | 'marginHorizontal' | 'marginVertical' | 'marginTop' | 'marginBottom' | 'marginLeft' | 'marginRight'
  | 'gap' | 'rowGap' | 'columnGap' | 'top' | 'bottom' | 'left' | 'right' | 'inset';
type SizeKeys = 'width' | 'height' | 'minWidth' | 'maxWidth' | 'minHeight' | 'maxHeight';

type Mapped = { [K in ColorKeys]?: Cond<ColorValue> } & { [K in SpaceKeys]?: Cond<Space> } & { [K in SizeKeys]?: Cond<Size> };
type Shorthands = {
  p?: Cond<Space>; px?: Cond<Space>; py?: Cond<Space>; pt?: Cond<Space>; pb?: Cond<Space>; pl?: Cond<Space>; pr?: Cond<Space>;
  m?: Cond<Space>; mx?: Cond<Space>; my?: Cond<Space>; mt?: Cond<Space>; mb?: Cond<Space>; ml?: Cond<Space>; mr?: Cond<Space>;
  w?: Cond<Size>; h?: Cond<Size>; minW?: Cond<Size>; maxW?: Cond<Size>; minH?: Cond<Size>; maxH?: Cond<Size>;
  bg?: Cond<ColorValue>; rounded?: Cond<RadiusToken | number>; z?: Cond<number>;
  items?: Cond<NonNullable<ViewStyle['alignItems']>>; justify?: Cond<NonNullable<ViewStyle['justifyContent']>>;
  self?: Cond<NonNullable<ViewStyle['alignSelf']>>; grow?: Cond<number>; shrink?: Cond<number>;
  t?: Cond<Space>; b?: Cond<Space>; l?: Cond<Space>; r?: Cond<Space>; text?: Cond<NonNullable<TextStyle['textAlign']>>;
};
type TextKeys = 'fontSize' | 'lineHeight' | 'letterSpacing' | 'fontWeight' | 'fontFamily';
type Rest = Omit<TextStyle & ViewStyle, keyof Mapped | TextKeys | 'borderRadius' | 'transform' | 'boxShadow'>;

export type StyleProps = Mapped &
  Shorthands & { [K in keyof Rest]?: Cond<NonNullable<Rest[K]>> } & {
    fontSize?: Cond<`${1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11}` | number>;
    lineHeight?: Cond<string | number>;
    letterSpacing?: Cond<number>;
    fontWeight?: Cond<'400' | '500' | '600' | '700'>;
    /** A key of the config's `fonts`, such as `body`, `heading` or `mono`. */
    fontFamily?: Cond<'body' | 'heading' | 'mono'>;
    borderRadius?: Cond<RadiusToken | number>;
    transform?: ViewStyle['transform'];
    boxShadow?: string;
  };

interface SystemProps {
  /** Theme for this element and everything in it. */
  theme?: string;
  /** Animates style changes with a motion token, for example `quick`. */
  transition?: MotionName | null;
  children?: ReactNode;
  disabled?: boolean;
  onPress?: () => void;
  onPressIn?: () => void;
  onPressOut?: () => void;
  onLongPress?: () => void;
  ref?: Ref<RNView>;
}

export interface VariantEnv {
  theme: ThemeValues;
  config: KinoraConfig;
}
interface Dynamic<T> {
  __dynamic: true;
  fn?: (value: T, env: VariantEnv) => StyleProps;
}
type VariantMap = { [value: string]: StyleProps };
export type Variants = { [name: string]: VariantMap | Dynamic<any> };
type ValueOf<V> = V extends Dynamic<infer T> ? T : keyof V extends infer K ? (K extends 'true' | 'false' ? boolean : K) : never;
export type VariantProps<V> = { [K in keyof V]?: ValueOf<V[K]> | ({ default?: ValueOf<V[K]> } & { [M in Media]?: ValueOf<V[K]> }) };

type HostProps<H> = H extends 'text' ? Omit<TextProps, keyof StyleProps | keyof SystemProps> : Omit<ViewProps, keyof StyleProps | keyof SystemProps>;

interface Definition {
  host: 'view' | 'text';
  base: StyleProps;
  variants: Variants;
  defaults: Record<string, unknown>;
  resolvers: ((props: any, env: VariantEnv) => StyleProps | undefined)[];
}

export interface KinoraComponent<H extends 'view' | 'text', V> {
  (props: HostProps<H> & StyleProps & VariantProps<V> & SystemProps): ReactNode;
  /** Adds styles that depend on several props at once. Replaces compound variants. */
  resolve(fn: (props: VariantProps<V> & SystemProps, env: VariantEnv) => StyleProps | undefined): KinoraComponent<H, V>;
  displayName?: string;
  /** @internal */
  definition: Definition;
}

export type GetProps<C> = C extends (props: infer P) => ReactNode ? P : never;

// ─── Resolving values ───────────────────────────────────────────────────────

const STATES = new Set<string>(['hover', 'press', 'focus', 'disabled']);
const COLOR = /color$/i;
const SIZE = /^(min|max)?(width|height)$/i;
const UNITLESS = /^(opacity|flex|flexGrow|flexShrink|aspectRatio|zIndex)$/;
const TEXT_ONLY = new Set(['color', 'textAlign', 'textTransform', 'textDecorationLine', 'fontVariant', 'fontStyle']);

const VIEW_STYLE = new Set(
  ('alignContent alignItems alignSelf aspectRatio backfaceVisibility backgroundColor borderBottomColor borderBottomEndRadius borderBottomLeftRadius ' +
    'borderBottomRightRadius borderBottomStartRadius borderBottomWidth borderColor borderCurve borderEndWidth borderLeftColor borderLeftWidth borderRadius ' +
    'borderRightColor borderRightWidth borderStartWidth borderStyle borderTopColor borderTopEndRadius borderTopLeftRadius borderTopRightRadius borderTopStartRadius ' +
    'borderTopWidth borderWidth bottom boxShadow columnGap cursor direction display elevation end filter flex flexBasis flexDirection flexGrow flexShrink flexWrap gap ' +
    'height inset isolation justifyContent left margin marginBottom marginEnd marginHorizontal marginLeft marginRight marginStart marginTop marginVertical maxHeight ' +
    'maxWidth minHeight minWidth mixBlendMode opacity outlineColor outlineOffset outlineStyle outlineWidth overflow padding paddingBottom paddingEnd ' +
    'paddingHorizontal paddingLeft paddingRight paddingStart paddingTop paddingVertical pointerEvents position right rowGap shadowColor shadowOffset ' +
    'shadowOpacity shadowRadius start top transform transformOrigin userSelect width zIndex color fontFamily fontSize fontStyle fontVariant fontWeight ' +
    'letterSpacing lineHeight textAlign textDecorationColor textDecorationLine textDecorationStyle textTransform').split(' '),
);

type Branch = { when: string[]; value: unknown };
const parsed = new Map<string, Branch[]>();

/** Splits `"2 gtMd:4 hover:5"` into branches. Strings without a known prefix pass through whole. */
function branches(value: unknown, known: (key: string) => boolean): Branch[] {
  if (typeof value === 'string') {
    if (!value.includes(':')) return [{ when: [], value }];
    let hit = parsed.get(value);
    if (!hit) {
      const plain: string[] = [];
      hit = [];
      for (const part of value.split(/\s+/)) {
        const bits = part.split(':');
        const when = bits.slice(0, -1);
        if (when.length > 0 && when.every(known)) hit.push({ when, value: bits[bits.length - 1] });
        else plain.push(part);
      }
      if (plain.length > 0) hit.unshift({ when: [], value: plain.join(' ') });
      parsed.set(value, hit);
    }
    return hit;
  }
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    const entries = Object.entries(value);
    if (entries.length > 0 && entries.every(([k]) => k === 'default' || known(k))) {
      return entries.map(([k, v]) => ({ when: k === 'default' ? [] : [k], value: v }));
    }
  }
  return [{ when: [], value }];
}

function pick(value: unknown, active: Record<string, boolean>, config: KinoraConfig): unknown {
  let result: unknown;
  for (const b of branches(value, (k) => STATES.has(k) || k in config.media)) {
    if (b.when.every((k) => active[k])) result = b.value;
  }
  return result;
}

function toValue(prop: string, value: unknown, theme: ThemeValues, config: KinoraConfig): unknown {
  if (typeof value !== 'string') return value;
  const { tokens } = config;
  if (COLOR.test(prop)) return theme[value as ThemeKey] ?? tokens.color[value] ?? value;
  const table = SIZE.test(prop) ? tokens.size : prop.endsWith('Radius') ? tokens.radius : prop === 'zIndex' ? tokens.zIndex : UNITLESS.test(prop) ? undefined : tokens.space;
  if (table && value in table) return table[value];
  const px = /^(-?\d*\.?\d+)px$/.exec(value);
  if (px) return Number(px[1]);
  if (UNITLESS.test(prop) && !Number.isNaN(Number(value))) return Number(value);
  return value;
}

const NOT_SPACE = /^(position|display|overflow|cursor|flexDirection|flexWrap|align|justify|text|font|border(Style|Curve)|outlineStyle|pointerEvents|userSelect|transform|boxShadow|filter|mix|isolation|backface|direction)/;

function toStyle(flat: Record<string, unknown>, theme: ThemeValues, config: KinoraConfig, isText: boolean) {
  const style: Record<string, unknown> = {};
  for (const [prop, value] of Object.entries(flat)) {
    if (value === undefined) continue;
    if (prop === 'fontFamily' || prop === 'fontSize' || prop === 'lineHeight' || prop === 'fontWeight' || prop === 'letterSpacing') continue;
    style[prop] = NOT_SPACE.test(prop) && !COLOR.test(prop) ? value : toValue(prop, value, theme, config);
  }
  if (isText) {
    const font = config.fonts[(flat.fontFamily as string) ?? 'body'] ?? config.fonts.body;
    const key = String(flat.fontSize ?? '4');
    const fontSize = typeof flat.fontSize === 'number' ? flat.fontSize : (font.size[key] ?? 15);
    Object.assign(style, resolveFace(font, flat.fontWeight as string, flat.fontStyle === 'italic'));
    if (font.face) delete style.fontStyle;
    style.fontSize = fontSize;
    const lh = flat.lineHeight;
    style.lineHeight = typeof lh === 'number' ? lh : typeof lh === 'string' ? (font.lineHeight[lh] ?? Number(lh)) : (font.lineHeight[key] ?? Math.round(fontSize * 1.3));
    style.letterSpacing = flat.letterSpacing ?? font.letterSpacing[key] ?? 0;
    style.color ??= theme.color;
  }
  return style;
}

// ─── styled() ───────────────────────────────────────────────────────────────

const AnimatedPressable = createAnimatedComponent(Pressable);
const TRANSITIONS = ['backgroundColor', 'borderColor', 'color', 'opacity', 'transform', 'width', 'height', 'borderRadius', 'top', 'left', 'right', 'bottom', 'boxShadow'];

const usesState = (props: StyleProps[], keys: RegExp) =>
  props.some((p) => Object.values(p).some((v) => (typeof v === 'string' ? keys.test(v) : v && typeof v === 'object' && Object.keys(v).some((k) => keys.test(`${k}:`)))));

function build<H extends 'view' | 'text', V extends Variants>(definition: Definition): KinoraComponent<H, V> {
  const isText = definition.host === 'text';

  function Render({ theme: themeName, transition, style, children, ...props }: any) {
    const theme = useTheme(themeName);
    const config = useConfig();
    const media = useMedia();
    const [state, setState] = useState({ hover: false, press: false, focus: false });
    const active: Record<string, boolean> = { ...media, ...state, disabled: !!props.disabled };
    const env: VariantEnv = { theme, config };

    const own: Record<string, unknown> = {};
    const rest: Record<string, unknown> = {};
    const chosen: Record<string, unknown> = { ...definition.defaults };
    for (const [key, value] of Object.entries(props)) {
      if (key in definition.variants) {
        if (value !== undefined) chosen[key] = value;
      } else if (key in config.shorthands || VIEW_STYLE.has(key)) own[key] = value;
      else rest[key] = value;
    }

    const tiers: StyleProps[] = [definition.base];
    for (const [name, raw] of Object.entries(chosen)) {
      const value = pick(raw, active, config);
      if (value === undefined || value === null) continue;
      const variant = definition.variants[name];
      const found = (variant as Dynamic<unknown>).__dynamic
        ? (variant as Dynamic<unknown>).fn?.(value, env)
        : (variant as VariantMap)[String(value)];
      if (found) tiers.push(found);
    }
    for (const resolver of definition.resolvers) {
      const found = resolver({ ...props, ...chosen }, env);
      if (found) tiers.push(found);
    }
    tiers.push(own as StyleProps);

    const flat: Record<string, unknown> = {};
    for (const tier of tiers) {
      for (const [key, raw] of Object.entries(tier)) {
        const value = pick(raw, active, config);
        if (value !== undefined) flat[config.shorthands[key] ?? key] = value;
      }
    }
    const resolved = toStyle(flat, theme, config, isText);
    if (!isText) for (const key of TEXT_ONLY) delete resolved[key];

    const motion = transition ? config.animations[transition] : undefined;
    const motionStyle = useMemo(() => (motion ? { transitionProperty: TRANSITIONS, ...cssTransition(motion) } : undefined), [motion]);

    const interactive = !isText && (rest.onPress || rest.onClick || rest.onPressIn || rest.onLongPress || usesState(tiers, /\b(hover|press|focus):/));
    const set = (patch: Partial<typeof state>) => setState((s) => ({ ...s, ...patch }));
    const handlers = interactive
      ? {
          onHoverIn: () => set({ hover: true }),
          onHoverOut: () => set({ hover: false }),
          onPressIn: () => (set({ press: true }), props.onPressIn?.()),
          onPressOut: () => (set({ press: false }), props.onPressOut?.()),
          onFocus: () => set({ focus: true }),
          onBlur: () => set({ focus: false }),
          // Router links hand their web handler over as `onClick`, which `Pressable` would replace with its own.
          ...(rest.onClick ? { onPress: rest.onClick } : null),
        }
      : undefined;

    const Host: ComponentType<any> = interactive ? (motion ? AnimatedPressable : Pressable) : isText ? (motion ? Animated.Text : RNText) : motion ? Animated.View : RNView;
    const element = (
      <Host {...rest} {...handlers} style={StyleSheet.flatten([resolved, motionStyle, style])}>
        {children}
      </Host>
    );
    return themeName ? <Theme name={themeName}>{element}</Theme> : element;
  }

  Render.definition = definition;
  Render.resolve = (fn: Definition['resolvers'][number]) => build({ ...definition, resolvers: [...definition.resolvers, fn] });
  return Render as unknown as KinoraComponent<H, V>;
}

type Options<V> = StyleProps & { variants?: V; defaultVariants?: VariantProps<V>; displayName?: string };

/**
 * Makes a themed component from `View`, `Text` or another styled component.
 * Style precedence runs base, variants, resolvers, props, then `style`.
 */
export function styled<H extends 'view' | 'text', P extends Variants, const V extends Variants = {}>(
  Base: KinoraComponent<H, P>,
  options: Options<V>,
): KinoraComponent<H, Omit<P, keyof V> & V> {
  const { variants, defaultVariants, displayName, ...base } = options;
  const parent = Base.definition;
  const merged: Variants = { ...parent.variants };
  for (const [name, variant] of Object.entries(variants ?? {})) {
    const before = merged[name];
    merged[name] = before && !(before as Dynamic<any>).__dynamic && !(variant as Dynamic<any>).__dynamic ? { ...before, ...variant } : variant;
  }
  // Base props may set the parent's variants: styled(Button, { size: 'lg' }).
  const baseStyle: Record<string, unknown> = {};
  const inherited: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(base)) (key in parent.variants ? inherited : baseStyle)[key] = value;
  const component = build<H, any>({
    host: parent.host,
    base: { ...parent.base, ...baseStyle } as StyleProps,
    variants: merged,
    defaults: { ...parent.defaults, ...inherited, ...defaultVariants },
    resolvers: parent.resolvers,
  });
  component.displayName = displayName;
  return component;
}

/** A variant over an open set of values, for example a whole token scale. */
styled.dynamic = function dynamic<T>(fn?: (value: T, env: VariantEnv) => StyleProps): Dynamic<T> {
  return { __dynamic: true, fn };
};

const empty = { base: {}, variants: {}, defaults: {}, resolvers: [] };
export const View = build<'view', {}>({ host: 'view', ...empty });
export const Text = build<'text', {}>({ host: 'text', ...empty });
View.displayName = 'View';
Text.displayName = 'Text';
