import 'expo';
import { LoadSkiaWeb } from '@shopify/react-native-skia/lib/module/web';

// CanvasKit always asks for a Display P3 buffer, which makes sRGB theme colors
// look more saturated on the canvas than in the views next to it. Stay in sRGB.
Object.defineProperty(WebGL2RenderingContext.prototype, 'drawingBufferColorSpace', { get: () => 'srgb', set() {}, configurable: true });

// Skia runs on CanvasKit in the browser, and it must be ready before any
// component that draws is imported.
LoadSkiaWeb({ locateFile: (file: string) => `${process.env.EXPO_BASE_URL ?? ''}/${file}` })
  .then(() => import('expo-router/entry'))
  .catch((error: unknown) => {
    console.error('Skia failed to load', error);
    document.body.textContent = 'Kinora needs WebGL and WebAssembly to run. Try a current version of Chrome, Safari or Firefox.';
  });
