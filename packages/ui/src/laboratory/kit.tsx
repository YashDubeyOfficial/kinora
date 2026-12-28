/** Shared by the experiments: a stage that knows its size, a clock and shader helpers. */
import { useState, type ReactNode } from 'react';
import { StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import { createPicture, Fill, Picture, Shader, Skia, useClock, type SkCanvas, type SkPaint, type SkPicture, type SkRuntimeEffect } from '@shopify/react-native-skia';
import { GestureDetector, usePanGesture, type ComposedGesture, type PanGesture, type TapGesture } from 'react-native-gesture-handler';
import Animated, { useDerivedValue, useReducedMotion, useSharedValue, withDecay, type SharedValue } from 'react-native-reanimated';
import { Text, useScreen } from '../design';
import { Canvas } from '../design/skia';

export interface Size {
  width: number;
  height: number;
}

export function useStage(): [Size, (e: LayoutChangeEvent) => void] {
  const [size, setSize] = useState<Size>({ width: 0, height: 0 });
  return [
    size,
    (e) => {
      const { width, height } = e.nativeEvent.layout;
      setSize((s) => (s.width === width && s.height === height ? s : { width, height }));
    },
  ];
}

interface StageProps {
  onLayout: (e: LayoutChangeEvent) => void;
  /** Read out by screen readers. */
  label: string;
  background?: string;
  gesture?: PanGesture | TapGesture | ComposedGesture;
  /** Short instruction along the bottom. */
  hint?: string;
  hintColor?: string;
  children?: ReactNode;
}

/** Fills its parent and puts a gesture on the whole surface. */
export function Stage({ onLayout, label, background, gesture, hint, hintColor, children }: StageProps) {
  const { posture, width, height } = useScreen();
  // While the phone is half folded, words across the middle would bend with it.
  const bent = posture === 'half' && width > height;
  const surface = (
    <Animated.View accessible={!!gesture} accessibilityLabel={label} onLayout={onLayout} style={[StyleSheet.absoluteFill, { backgroundColor: background, overflow: 'hidden' }]}>
      {children}
      {hint ? (
        <View pointerEvents="none" style={{ position: 'absolute', left: bent ? '50%' : 24, right: 24, bottom: 44, alignItems: 'center' }}>
          <Text fontSize="3" color={hintColor ?? 'muted'} text="center">{hint}</Text>
        </View>
      ) : null}
    </Animated.View>
  );
  return gesture ? <GestureDetector gesture={gesture as ComposedGesture}>{surface}</GestureDetector> : surface;
}

/** Seconds since mount, times `speed`. Stands still when motion is reduced. */
export function useSeconds(speed = 1): SharedValue<number> {
  const clock = useClock();
  const reduced = useReducedMotion();
  return useDerivedValue(() => (reduced ? 4 : (clock.value / 1000) * speed));
}

/** Compiles SkSL the first time it is used, after Skia has loaded on the web. */
export function sksl(source: string): () => SkRuntimeEffect {
  let effect: SkRuntimeEffect | null = null;
  return () => {
    effect ??= Skia.RuntimeEffect.Make(source);
    if (!effect) throw new Error('This shader did not compile');
    return effect;
  };
}

type Uniforms = React.ComponentProps<typeof Shader>['uniforms'];

export function ShaderFill({ effect, uniforms }: { effect: () => SkRuntimeEffect; uniforms: Uniforms }) {
  return (
    <Canvas style={StyleSheet.absoluteFill}>
      <Fill>
        <Shader source={effect()} uniforms={uniforms} />
      </Fill>
    </Canvas>
  );
}

/** A color as three numbers from 0 to 1, ready for a `float3` uniform. */
export const rgb = (color: string): number[] => Array.from(Skia.Color(color)).slice(0, 3);

export const NOISE = `
float hash(float2 p) { p = fract(p * float2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(float2 p) {
  float2 i = floor(p); float2 f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + float2(1, 0)), f.x), mix(hash(i + float2(0, 1)), hash(i + float2(1, 1)), f.x), f.y);
}
float fbm(float2 p) {
  float v = 0.0; float a = 0.5;
  for (int i = 0; i < 5; i++) { v += a * noise(p); p = p * 2.03 + float2(17.1, 9.2); a *= 0.5; }
  return v;
}
`;

type Draw = (canvas: SkCanvas, paint: SkPaint) => void;

/** Records a picture on the UI thread with a ready, smooth paint. */
export function paintPicture(draw: Draw): SkPicture {
  'worklet';
  return createPicture((canvas) => {
    'worklet';
    const paint = Skia.Paint();
    paint.setAntiAlias(true);
    draw(canvas, paint);
  });
}

/** Turns a point round the vertical axis, then tips it toward the viewer. */
export function orbit(x: number, y: number, z: number, yaw: number, pitch: number): [number, number, number] {
  'worklet';
  const rx = x * Math.cos(yaw) - z * Math.sin(yaw);
  const rz = x * Math.sin(yaw) + z * Math.cos(yaw);
  return [rx, y * Math.cos(pitch) - rz * Math.sin(pitch), y * Math.sin(pitch) + rz * Math.cos(pitch)];
}

/** Drag to turn, let go and it keeps spinning down. */
export function useOrbit(yaw0 = 0, pitch0 = 0.4, limit = 1.4) {
  const yaw = useSharedValue(yaw0);
  const pitch = useSharedValue(pitch0);
  const pan = usePanGesture({
    minDistance: 2,
    onUpdate: (e) => {
      'worklet';
      yaw.value -= e.changeX * 0.009;
      pitch.value = Math.min(limit, Math.max(-limit, pitch.value - e.changeY * 0.009));
    },
    onDeactivate: (e) => {
      'worklet';
      yaw.value = withDecay({ velocity: -e.velocityX * 0.009, deceleration: 0.997 });
    },
  });
  return { yaw, pitch, pan };
}

export function PictureFill({ picture }: { picture: SharedValue<SkPicture> }) {
  return (
    <Canvas style={StyleSheet.absoluteFill}>
      <Picture picture={picture} />
    </Canvas>
  );
}
