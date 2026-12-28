# Kinora

Animated components, charts and screens for React Native. They are drawn with Skia, moved by Reanimated and follow your finger. You copy the source into your app, so everything can be changed.

![The Kinora showcase](docs/showcase.png)

| | |
|---|---|
| **22 charts** | Line, area, stacked, column, bar, pie, doughnut, radar, radial, polar, scatter, bubble, candlestick, heatmap, treemap, gauge, rings, sparkline, 3D columns and a 3D surface. All of them respond to touch. |
| **26 components** | Buttons, inputs, sheets, dialogs, tabs, sliders, toasts and the rest of what a screen needs. |
| **74 motion pieces** | Carousels, animated text, buttons, loaders, lists, menus, pickers and welcome screens. |
| **127 experiments** | Shaders, 3D, physics and interface ideas, together in the Laboratory. |
| **12 templates** | Onboarding, sign up, wallet, sales, product, weather, music, chat, health, recipe, focus and habits. |

## Run the showcase

You need Node 20 or newer.

```bash
npm install
npm run web
```

`npm run ios` and `npm run android` open the same app on a simulator or a phone. So far it has been checked in Chrome and on the iOS Simulator, not yet on Android.

## Add something to your app

The `kinora` package is not on npm yet. Until it is, run the command from a clone, inside your own app:

```bash
node ../kinora/packages/cli/bin/kinora.mjs add line-chart arc-carousel
```

It copies the files into `kinora/`, prints the packages to install, and leaves files you have changed alone. `list` shows every name.

Wrap your app once:

```tsx
import { createKinora, createThemes, KinoraProvider } from './kinora/design';

const config = createKinora({ themes: createThemes({ accent: '#1f7ae0' }) });

<KinoraProvider config={config}>
  <App />
</KinoraProvider>
```

One accent color produces the full light and dark themes and the chart colors. Wrap a single component in `<Accent color="#1c9348">` to give it a color of its own.

## Working on it

```
packages/ui/src/design       tokens, themes, fonts, primitives, springs
packages/ui/src/charts       one file per chart, plus core.tsx
packages/ui/src/components
packages/ui/src/motion
packages/ui/src/laboratory
packages/ui/src/templates
packages/cli                 the command, and the source it copies
apps/showcase                the site and the app, built with Expo
scripts                      builds the registry and takes the stills
```

To add a component, write one file in the right folder with the header the others have, add a preview in `apps/showcase/src/catalog`, and run `npm run registry`. The detail page, props table, agent prompt and CLI entry come from that. `npm run thumbs` takes its picture while the showcase is running.

```bash
npm run typecheck
npm test
```

## Website

The showcase is published to GitHub Pages by [a workflow](.github/workflows/pages.yml) on every push to `main`: https://yashdubeyofficial.github.io/kinora/. To build the same files yourself, run `KINORA_BASE=/kinora npm run build:pages`.

## Credits

The website is set in [Figtree](https://github.com/erikdkennedy/figtree) (SIL Open Font License). Its greys and rounded controls follow [Astryx](https://github.com/meta/astryx), the design system Meta publishes under the MIT license. Kinora is not affiliated with Meta.

## Planned

[TODO.md](TODO.md) lists what comes next.

## License

MIT
