// Prepares the web build for a static host: every page gets its own file, so a
// direct link or a refresh works without a server that knows the routes.
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(root, 'apps/showcase/dist');
const base = process.env.KINORA_BASE ?? '';
const items = JSON.parse(readFileSync(join(root, 'apps/showcase/src/generated/registry.json'), 'utf8'));
const docs = [...readFileSync(join(root, 'apps/showcase/src/docs.tsx'), 'utf8').matchAll(/^ {4}slug: '([^']+)'/gm)].map((m) => m[1]);

const routes = [
  ...new Set(items.map((i) => i.section)),
  ...items.flatMap((i) => [`${i.section}/${i.slug}`, `preview/${i.slug}`]),
  ...docs.map((slug) => `docs/${slug}`),
];
for (const route of routes) {
  const file = join(dist, `${route}.html`);
  mkdirSync(dirname(file), { recursive: true });
  copyFileSync(join(dist, 'index.html'), file);
}
copyFileSync(join(dist, 'index.html'), join(dist, '404.html'));
// Without this file GitHub Pages leaves out folders that start with an underscore.
writeFileSync(join(dist, '.nojekyll'), '');
const llms = join(dist, 'llms.txt');
writeFileSync(llms, readFileSync(llms, 'utf8').replaceAll('](/', `](${base}/`));
console.log(`${routes.length} pages ready in apps/showcase/dist, served from ${base || '/'}`);
