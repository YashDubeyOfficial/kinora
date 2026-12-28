// Takes a still of every preview from a running showcase, for the cards and icons.
//   npm run dev                              in one terminal
//   node scripts/capture-thumbs.mjs          every item
//   node scripts/capture-thumbs.mjs aurora   only some
// Uses the Chrome that is already on this computer.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const app = join(resolve(dirname(fileURLToPath(import.meta.url)), '..'), 'apps/showcase');
const out = join(app, 'assets/thumbs');
const base = process.env.BASE ?? 'http://localhost:8081';
const items = JSON.parse(readFileSync(join(app, 'src/generated/registry.json'), 'utf8'));
const all = items.map((i) => i.slug);
// Templates are whole screens, so their stills are too.
const tall = new Set(items.filter((i) => i.section === 'templates').map((i) => i.slug));
const only = process.argv.slice(2);
const queue = only.length ? only : [...all];
mkdirSync(out, { recursive: true });

const VIEW = { width: 390, height: 640 };
const SCREEN = { width: 390, height: 780 };
const SHOT = { x: 0, y: (VIEW.height - 325) / 2, width: 390, height: 325 };
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu', '--ignore-gpu-blocklist', ...(process.platform === 'darwin' ? ['--use-angle=metal'] : [])] });
let failed = 0;
await Promise.all(Array.from({ length: 4 }, async () => {
  const page = await browser.newPage({ viewport: VIEW, deviceScaleFactor: 1.25 });
  for (let slug = queue.shift(); slug; slug = queue.shift()) {
    try {
      const whole = tall.has(slug);
      await page.setViewportSize(whole ? SCREEN : VIEW);
      await page.goto(`${base}/preview/${slug}`, { waitUntil: 'load' });
      await page.waitForTimeout(3600);
      // The dev server draws its own badge over the page.
      await page.addStyleTag({ content: '#error-toast, body > div:not(#root) { display: none !important; }' });
      await page.screenshot({ path: join(out, `${slug}.jpg`), type: 'jpeg', quality: 82, clip: whole ? { x: 0, y: 0, ...SCREEN } : SHOT });
    } catch (error) {
      failed++;
      console.error(`${slug}: ${error.message.split('\n')[0]}`);
    }
  }
}));
await browser.close();

const have = all.filter((slug) => existsSync(join(out, `${slug}.jpg`)));
writeFileSync(
  join(app, 'src/generated/thumbs.ts'),
  `// Written by scripts/capture-thumbs.mjs.\nimport type { ImageSourcePropType } from 'react-native';\n\nexport const thumbs: Record<string, ImageSourcePropType | undefined> = {\n${have.map((s) => `  '${s}': require('../../assets/thumbs/${s}.jpg'),`).join('\n')}\n};\n`,
);
console.log(`${have.length} of ${all.length} have a still${failed ? `, ${failed} failed` : ''}`);
