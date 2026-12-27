import { Canvas as SkiaCanvas, type CanvasProps } from '@shopify/react-native-skia';

/** Skia's canvas in sRGB, so theme colors match the React Native views beside it. */
export function Canvas(props: CanvasProps) {
  return <SkiaCanvas colorSpace="srgb" {...props} />;
}
