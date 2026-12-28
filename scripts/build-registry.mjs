// Reads every component in packages/ui/src and writes:
//   apps/showcase/src/generated/registry.json  titles, props, files, packages
//   apps/showcase/src/generated/sources.json   source text for the Code tab
//   apps/showcase/public/r/<slug>.json         one self-contained file per item
//   apps/showcase/public/llms.txt              an index for agents
//   packages/cli/registry/                     what `kinora add` copies from
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const src = join(root, 'packages/ui/src');
const SECTIONS = ['charts', 'components', 'motion', 'laboratory', 'templates'];
/** Shared files that are copied with a component but are not listed on their own. */
const HELPERS = new Set(['charts/core.tsx', 'motion/core.tsx', 'motion/loop.tsx', 'motion/snap.tsx', 'laboratory/kit.tsx', 'laboratory/scenery.tsx', 'components/shared.tsx', 'templates/shared.tsx']);
/** Always part of a React Native app. */
const BUILT_IN = new Set(['react', 'react-native', 'react/jsx-runtime']);

const read = (path) => readFileSync(path, 'utf8');
const pascal = (slug) => slug.split('-').map((s) => s[0].toUpperCase() + s.slice(1)).join('');

function header(code) {
  const block = /^\/\*\*([\s\S]*?)\*\//.exec(code)?.[1] ?? '';
  const meta = {};
  let key = null;
  for (const line of block.split('\n').map((l) => l.replace(/^\s*\* ?/, ''))) {
    const tag = /^@(\w+)\s*(.*)$/.exec(line);
    if (tag) meta[(key = tag[1])] = tag[2].trim();
    else if (key && line.trim()) meta[key] += ` ${line.trim()}`;
  }
  return meta;
}

function importsOf(code) {
  const found = [];
  for (const m of code.matchAll(/(?:from|import)\s+['"]([^'"]+)['"]/g)) found.push(m[1]);
  return found;
}

function resolveLocal(from, spec) {
  const base = resolve(dirname(join(src, from)), spec);
  const hit = [`${base}.ts`, `${base}.tsx`, join(base, 'index.ts')].find(existsSync);
  if (!hit) throw new Error(`${from} imports ${spec}, which does not exist`);
  return relative(src, hit);
}

const packageName = (spec) => spec.split('/').slice(0, spec.startsWith('@') ? 2 : 1).join('/');

/** Every local file and package a file needs, itself included. */
function closure(entry) {
  const files = new Set();
  const packages = new Set();
  const visit = (file) => {
    if (files.has(file)) return;
    files.add(file);
    for (const spec of importsOf(read(join(src, file)))) {
      if (spec.startsWith('.')) visit(resolveLocal(file, spec));
      else if (!BUILT_IN.has(spec)) packages.add(packageName(spec));
    }
  };
  visit(entry);
  if (packages.has('react-native-reanimated')) packages.add('react-native-worklets');
  return { files: [...files].sort((a, b) => rank(a, entry) - rank(b, entry) || a.localeCompare(b)), packages: [...packages].sort() };
}
const rank = (file, entry) => (file === entry ? 0 : file.startsWith('design/') ? 2 : 1);

// ─── Props, from the types themselves ───────────────────────────────────────

const entries = SECTIONS.flatMap((section) =>
  existsSync(join(src, section))
    ? readdirSync(join(src, section)).filter((f) => f.endsWith('.tsx') && !HELPERS.has(`${section}/${f}`)).sort().map((f) => ({ section, slug: f.replace('.tsx', ''), file: `${section}/${f}` }))
    : [],
);
const config = ts.getParsedCommandLineOfConfigFile(join(root, 'apps/showcase/tsconfig.json'), {}, { ...ts.sys, onUnRecoverableConfigFileDiagnostic: (d) => { throw new Error(ts.flattenDiagnosticMessageText(d.messageText, '\n')); } });
const program = ts.createProgram(entries.map((e) => join(src, e.file)), { ...config.options, noEmit: true });
const checker = program.getTypeChecker();

/** The component's own export, which may be cased differently from its file, as in Columns3DChart. */
function exportOf(file, slug) {
  const names = checker.getExportsOfModule(checker.getSymbolAtLocation(program.getSourceFile(join(src, file)))).map((s) => s.name);
  const hit = names.find((n) => n.toLowerCase() === pascal(slug).toLowerCase()) ?? names.find((n) => n === `${pascal(slug)}Provider`);
  if (!hit) throw new Error(`${file} does not export ${pascal(slug)}. It has ${names.join(', ')}`);
  return hit;
}

function propsOf(file, slug) {
  const source = program.getSourceFile(join(src, file));
  const exported = checker.getExportsOfModule(checker.getSymbolAtLocation(source));
  const symbol = exported.find((s) => s.name.toLowerCase() === `${pascal(slug)}Props`.toLowerCase()) ?? exported.find((s) => s.name.endsWith('Props'));
  if (!symbol) return [];
  return checker.getPropertiesOfType(checker.getDeclaredTypeOfSymbol(symbol)).flatMap((prop) => {
    const node = prop.declarations?.[0];
    if (!node || node.getSourceFile().fileName.includes('node_modules')) return [];
    const written = node.type?.getText().replace(/\s+/g, ' ');
    const tags = Object.fromEntries(prop.getJsDocTags(checker).map((t) => [t.name, ts.displayPartsToString(t.text)]));
    return [{
      name: prop.name,
      type: written ?? checker.typeToString(checker.getTypeOfSymbol(prop)),
      required: !(prop.flags & ts.SymbolFlags.Optional),
      default: tags.default ?? null,
      description: ts.displayPartsToString(prop.getDocumentationComment(checker)).replace(/\s+/g, ' '),
    }];
  }).sort((a, b) => Number(b.required) - Number(a.required));
}

const items = entries.map(({ section, slug, file }) => {
  const code = read(join(src, file));
  const meta = header(code);
  for (const field of ['title', 'category', 'description']) if (!meta[field]) throw new Error(`${file} has no @${field} in its header`);
  return {
    slug, section, file,
    name: exportOf(file, slug),
    title: meta.title,
    category: meta.category,
    description: meta.description,
    tags: (meta.tags ?? '').split(',').map((t) => t.trim()).filter(Boolean),
    keep: meta.keep ?? null,
    lines: code.split('\n').length,
    props: propsOf(file, slug),
    ...closure(file),
  };
});
const seen = new Map();
for (const item of items) {
  if (seen.has(item.slug)) throw new Error(`Two components are called ${item.slug}: ${seen.get(item.slug)} and ${item.file}`);
  seen.set(item.slug, item.file);
}

// ─── Output ─────────────────────────────────────────────────────────────────

const write = (path, data) => {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, typeof data === 'string' ? data : `${JSON.stringify(data, null, 1)}\n`);
};
const generated = join(root, 'apps/showcase/src/generated');
const publicR = join(root, 'apps/showcase/public/r');
const cli = join(root, 'packages/cli/registry');
const allFiles = [...new Set(items.flatMap((i) => i.files))];
const sources = Object.fromEntries(allFiles.map((f) => [f, read(join(src, f))]));

write(join(generated, 'registry.json'), items);
write(join(generated, 'sources.json'), sources);
rmSync(publicR, { recursive: true, force: true });
for (const item of items) write(join(publicR, `${item.slug}.json`), { ...item, files: item.files.map((path) => ({ path, content: sources[path] })) });
rmSync(cli, { recursive: true, force: true });
write(join(cli, 'index.json'), items.map(({ props, keep, ...item }) => item));
const design = readdirSync(join(src, 'design')).map((f) => `design/${f}`);
write(join(cli, 'design.json'), design);
for (const file of new Set([...allFiles, ...design])) {
  mkdirSync(dirname(join(cli, 'files', file)), { recursive: true });
  cpSync(join(src, file), join(cli, 'files', file));
}
write(
  join(root, 'apps/showcase/public/llms.txt'),
  [
    '# Kinora',
    '',
    '> Animated, touch-first components, charts and templates for React Native, built on Skia and Reanimated. You own the code: `npx kinora add <slug>` copies it in.',
    '',
    ...SECTIONS.flatMap((s) => {
      const list = items.filter((i) => i.section === s);
      return list.length ? [`## ${s[0].toUpperCase()}${s.slice(1)}`, '', ...list.map((i) => `- [${i.title}](/r/${i.slug}.json): ${i.description}`), ''] : [];
    }),
  ].join('\n'),
);
console.log(`Registry: ${items.length} items (${SECTIONS.map((s) => `${items.filter((i) => i.section === s).length} ${s}`).join(', ')}), ${allFiles.length} files`);
const undocumented = items.flatMap((i) => i.props.filter((p) => !p.description && !p.default && p.name !== 'style' && p.name !== 'children').map((p) => `${i.slug}.${p.name}`));
if (process.argv.includes('--strict') && undocumented.length) console.log(`Props without a description: ${undocumented.join(', ')}`);
