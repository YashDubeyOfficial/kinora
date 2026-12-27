/**
 * @title Holo Card
 * @category Light
 * @description A foil trading card. Tilt it and the rainbow, the sparkle and the light all move differently.
 * @tags shader, 3d, gesture
 * @keep three separate layers for rainbow, sparkle and light
 */
import { StyleSheet } from 'react-native';
import { GestureDetector, useHoverGesture, usePanGesture, useSimultaneousGestures } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useDerivedValue, useSharedValue, withSpring } from 'react-native-reanimated';
import { spring, Text, useTheme, View, YStack } from '../design';
import { NOISE, rgb, ShaderFill, sksl, Stage, useStage } from './kit';

const effect = sksl(`
uniform float2 size; uniform float2 tilt; uniform float3 a; uniform float3 b;
${NOISE}
half4 main(float2 xy) {
  float2 uv = xy / size;
  float3 col = mix(b, a, uv.y + (uv.x - 0.5) * 0.3);
  float2 c = (xy - size * float2(0.5, 0.42)) / size.x; float ang = atan(c.y, c.x); float rad = length(c);
  float rays = smoothstep(0.0, 0.04, sin(ang * 18.0)) * smoothstep(0.9, 0.14, rad); col += rays * 0.09;
  float sun = smoothstep(0.215, 0.205, rad); col = mix(col, float3(1.0, 0.95, 0.86), sun);
  float band = fract((uv.x * 0.9 + uv.y * 1.3) * 1.4 + tilt.x * 0.9 + tilt.y * 0.6);
  float3 rainbow = 0.5 + 0.5 * cos(6.28318 * (band + float3(0.0, 0.33, 0.67)));
  float lines = 0.7 + 0.3 * sin((xy.x + xy.y) * 1.1);
  float gloss = smoothstep(0.55, 0.0, abs(uv.x + uv.y * 0.6 - 0.8 - tilt.x * 0.9));
  col += rainbow * lines * (0.13 + gloss * 0.34);
  float2 g = floor(xy / 5.0); float seed = hash(g); float tw = pow(max(0.0, sin(seed * 40.0 + tilt.x * 9.0 + tilt.y * 7.0)), 24.0);
  col += tw * step(0.72, seed) * 0.75 * smoothstep(2.6, 0.4, length(fract(xy / 5.0) * 5.0 - 2.5));
  col += gloss * gloss * 0.16;
  return half4(half3(col), 1.0);
}`);

const W = 270;
const H = 380;

export function HoloCard() {
  const theme = useTheme();
  const [size, onLayout] = useStage();
  const x = useSharedValue(0.15);
  const y = useSharedValue(-0.1);
  const colors = { a: rgb(theme['accent-9']), b: rgb(theme['chart-3']) };
  const lean = (px: number, py: number) => {
    'worklet';
    x.value = withSpring(Math.max(-1, Math.min(1, (px / size.width) * 2 - 1)), spring('quick'));
    y.value = withSpring(Math.max(-1, Math.min(1, (py / size.height) * 2 - 1)), spring('quick'));
  };
  const pan = usePanGesture({
    minDistance: 0,
    onUpdate: (e) => {
      'worklet';
      lean(e.x, e.y);
    },
  });
  const hover = useHoverGesture({
    onUpdate: (e) => {
      'worklet';
      lean(e.x, e.y);
    },
  });
  const gesture = useSimultaneousGestures(pan, hover);
  const uniforms = useDerivedValue(() => ({ size: [W, H], tilt: [x.value, y.value], a: colors.a, b: colors.b }));
  const card = useAnimatedStyle(() => ({ transform: [{ perspective: 900 }, { rotateY: `${x.value * 22}deg` }, { rotateX: `${-y.value * 22}deg` }], boxShadow: `${-x.value * 24}px ${24 - y.value * 16}px 50px rgba(0, 0, 0, 0.35)` }));
  return (
    <GestureDetector gesture={gesture}>
      <Animated.View style={StyleSheet.absoluteFill}>
        <Stage onLayout={onLayout} label="Foil card. Drag to tilt it." background={theme['color-3']} hint="Drag to tilt the card">
          <View flex={1} items="center" justify="center">
            <Animated.View style={[{ width: W, height: H, borderRadius: 24 }, card]}>
              <View w={W} h={H} rounded={24} overflow="hidden">
                <ShaderFill effect={effect} uniforms={uniforms} />
                <YStack flex={1} justify="flex-end" p="5">
                  <Text fontFamily="heading" fontSize="8" fontWeight="700" color="#ffffff">Solar flare</Text>
                  <Text color="rgba(255, 255, 255, 0.85)">First light, 12 of 40</Text>
                </YStack>
                <View position="absolute" inset={10} rounded={16} borderWidth={1.5} borderColor="rgba(255, 255, 255, 0.4)" />
              </View>
            </Animated.View>
          </View>
        </Stage>
      </Animated.View>
    </GestureDetector>
  );
}
