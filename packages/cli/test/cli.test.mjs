import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const bin = join(here, '../bin/kinora.mjs');
const registry = join(here, '../registry');
const items = JSON.parse(readFileSync(join(registry, 'index.json'), 'utf8'));

function app(pkg = { dependencies: {} }) {
  const dir = mkdtempSync(join(tmpdir(), 'kinora-test-'));
  if (pkg) writeFileSync(join(dir, 'package.json'), JSON.stringify(pkg));
  const run = (...args) => spawnSync(process.execPath, [bin, ...args], { cwd: dir, encoding: 'utf8' });
  return { dir, run };
}

test('add copies a component with everything it imports', () => {
  const { dir, run } = app();
  const out = run('add', 'line-chart');
  assert.equal(out.status, 0, out.stderr);
  for (const file of items.find((i) => i.slug === 'line-chart').files) assert.ok(existsSync(join(dir, 'kinora', file)), file);
  assert.match(out.stdout, /npx expo install .*@shopify\/react-native-skia/);
  assert.match(out.stdout, /import \{ LineChart \} from '\.\/kinora\/charts\/line-chart'/);
});

test('every relative import in every item points at a file that comes with it', () => {
  for (const item of items) {
    const files = new Set(item.files);
    for (const file of item.files) {
      const code = readFileSync(join(registry, 'files', file), 'utf8');
      for (const [, spec] of code.matchAll(/from\s+['"](\.[^'"]+)['"]/g)) {
        const base = resolve('/', dirname(file), spec).slice(1);
        assert.ok([`${base}.ts`, `${base}.tsx`, `${base}/index.ts`].some((f) => files.has(f)), `${item.slug}: ${file} imports ${spec}`);
      }
    }
  }
});

test('the import line names something the file exports', () => {
  for (const item of items) {
    const code = readFileSync(join(registry, 'files', item.file), 'utf8');
    assert.match(code, new RegExp(`export (function|const) ${item.name}\\b`), item.slug);
  }
});

test('changed files are kept unless --overwrite is given', () => {
  const { dir, run } = app();
  run('add', 'button');
  const file = join(dir, 'kinora/components/button.tsx');
  writeFileSync(file, '// mine');
  const kept = run('add', 'button');
  assert.equal(readFileSync(file, 'utf8'), '// mine');
  assert.match(kept.stdout, /Not touched/);
  run('add', 'button', '--overwrite');
  assert.notEqual(readFileSync(file, 'utf8'), '// mine');
});

test('--dry-run writes nothing', () => {
  const { dir, run } = app();
  assert.equal(run('add', 'aurora', '--dry-run').status, 0);
  assert.deepEqual(readdirSync(dir), ['package.json']);
});

test('--dir is remembered and has to stay inside the project', () => {
  const { dir, run } = app();
  run('add', 'badge', '--dir', 'src/ui');
  run('add', 'switch');
  assert.ok(existsSync(join(dir, 'src/ui/components/switch.tsx')));
  assert.equal(run('add', 'badge', '--dir', '../elsewhere').status, 1);
});

test('installed packages are not listed again', () => {
  const { run } = app({ dependencies: { 'react-native-reanimated': '*' } });
  const line = /npx expo install (.*)/.exec(run('add', 'line-chart').stdout)[1];
  assert.ok(!line.split(' ').includes('react-native-reanimated'));
});

test('mistakes get a helpful answer and a failing exit code', () => {
  const { run } = app();
  const typo = run('add', 'line-chrat');
  assert.equal(typo.status, 1);
  assert.match(typo.stderr, /Did you mean line-chart/);
  assert.equal(run('nonsense').status, 1);
  assert.equal(run('add').status, 1);
  assert.equal(app(null).run('add', 'button').status, 1);
});

test('init copies only the design system, and list shows every item', () => {
  const { dir, run } = app();
  assert.equal(run('init').status, 0);
  assert.deepEqual(readdirSync(join(dir, 'kinora')), ['design']);
  const listed = run('list').stdout;
  for (const { slug } of items) assert.ok(listed.includes(slug), slug);
});
