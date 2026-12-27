#!/usr/bin/env node
// Copies Kinora source into an app. It reads from the registry folder that ships
// with this package, so it never touches the network.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, isAbsolute, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const registry = join(dirname(fileURLToPath(import.meta.url)), '../registry');
const items = JSON.parse(readFileSync(join(registry, 'index.json'), 'utf8'));
const bySlug = new Map(items.map((i) => [i.slug, i]));
const color = process.stdout.isTTY && !process.env.NO_COLOR;
const paint = (code) => (text) => (color ? `\x1b[${code}m${text}\x1b[0m` : text);
const bold = paint(1);
const dim = paint(2);
const green = paint(32);
const yellow = paint(33);

const HELP = `
${bold('kinora')}  components for React Native that you own

  kinora add <name...>    copy components and everything they import
  kinora list [section]   show what there is
  kinora init             copy only the design system

  --dir <folder>    where files go, saved in kinora.json (default: kinora)
  --overwrite       replace files you have changed
  --dry-run         say what would happen and write nothing
`;

function fail(message) {
  console.error(message);
  process.exit(1);
}

function parse(argv) {
  const options = { names: [], dir: undefined, overwrite: false, dryRun: false, help: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--overwrite') options.overwrite = true;
    else if (a === '--dry-run') options.dryRun = true;
    else if (a === '--help' || a === '-h') options.help = true;
    else if (a === '--dir') options.dir = argv[++i] ?? fail('--dir needs a folder name');
    else if (a.startsWith('--dir=')) options.dir = a.slice(6);
    else if (a.startsWith('-')) fail(`Unknown option ${a}. Run kinora --help.`);
    else options.names.push(a);
  }
  return options;
}

/** How many letters differ, for "did you mean". */
function distance(a, b) {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) next[j] = Math.min(next[j - 1] + 1, row[j] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    row = next;
  }
  return row[b.length];
}
function suggest(name) {
  const near = items.map((i) => ({ slug: i.slug, d: i.slug.includes(name) ? 0 : distance(name, i.slug) })).filter((x) => x.d <= 3).sort((a, b) => a.d - b.d);
  return near.slice(0, 3).map((x) => x.slug);
}

function projectOf(options) {
  const root = process.cwd();
  const manifest = join(root, 'package.json');
  if (!existsSync(manifest)) fail('There is no package.json here. Run this in the root of your app.');
  const pkg = JSON.parse(readFileSync(manifest, 'utf8'));
  const saved = join(root, 'kinora.json');
  const dir = options.dir ?? (existsSync(saved) ? JSON.parse(readFileSync(saved, 'utf8')).dir : undefined) ?? 'kinora';
  const target = resolve(root, dir);
  const inside = relative(root, target);
  if (!inside || inside.startsWith('..') || isAbsolute(inside)) fail(`${dir} is outside this project.`);
  return { root, dir: inside, target, installed: { ...pkg.dependencies, ...pkg.devDependencies } };
}

function copy(files, packages, options) {
  const project = projectOf(options);
  const result = { added: [], replaced: [], same: 0, kept: [] };
  for (const file of files) {
    const content = readFileSync(join(registry, 'files', file), 'utf8');
    const to = join(project.target, file);
    const shown = join(project.dir, file);
    if (existsSync(to)) {
      if (readFileSync(to, 'utf8') === content) {
        result.same++;
        continue;
      }
      if (!options.overwrite) {
        result.kept.push(shown);
        continue;
      }
      result.replaced.push(shown);
    } else result.added.push(shown);
    if (options.dryRun) continue;
    mkdirSync(dirname(to), { recursive: true });
    writeFileSync(to, content);
  }
  const saved = join(project.root, 'kinora.json');
  if (!options.dryRun && (options.dir || !existsSync(saved))) writeFileSync(saved, `${JSON.stringify({ dir: project.dir }, null, 2)}\n`);

  const would = options.dryRun ? 'would be ' : '';
  for (const f of result.added) console.log(`${green('+')} ${f}`);
  for (const f of result.replaced) console.log(`${yellow('~')} ${f}`);
  if (result.same) console.log(dim(`  ${result.same} ${result.same === 1 ? 'file is' : 'files are'} already up to date`));
  if (result.kept.length) {
    console.log(`\n${yellow('Not touched, because you changed them:')}`);
    for (const f of result.kept) console.log(`  ${f}`);
    console.log(dim('  Add --overwrite to replace them.'));
  }
  if (options.dryRun) console.log(dim(`\n${result.added.length} ${would}added, ${result.replaced.length} ${would}replaced.`));
  const missing = packages.filter((p) => !project.installed[p]);
  if (missing.length) console.log(`\nInstall what they use:\n\n  ${bold(`npx expo install ${missing.join(' ')}`)}`);
  return project;
}

const commands = {
  add(options) {
    if (options.names.length === 0) fail('Name at least one component, for example: kinora add line-chart');
    const unknown = options.names.filter((n) => !bySlug.has(n));
    if (unknown.length) {
      fail(unknown.map((n) => {
        const near = suggest(n);
        return `There is no "${n}".${near.length ? ` Did you mean ${near.join(', ')}?` : ' Run kinora list to see them all.'}`;
      }).join('\n'));
    }
    const picked = options.names.map((n) => bySlug.get(n));
    const project = copy([...new Set(picked.flatMap((i) => i.files))], [...new Set(picked.flatMap((i) => i.packages))].sort(), options);
    if (options.dryRun) return;
    console.log('\nThen use it:\n');
    for (const i of picked) console.log(`  import { ${i.name} } from './${project.dir}/${i.file.replace(/\.tsx$/, '')}';`);
    console.log('');
  },
  init(options) {
    const files = JSON.parse(readFileSync(join(registry, 'design.json'), 'utf8'));
    const packages = bySlug.get('sparkline').packages;
    copy(files, packages, options);
  },
  list(options) {
    const [section] = options.names;
    const shown = section ? items.filter((i) => i.section === section) : items;
    if (shown.length === 0) fail(`There is no section "${section}". Try ${[...new Set(items.map((i) => i.section))].join(', ')}.`);
    const wide = Math.max(...shown.map((i) => i.slug.length)) + 2;
    let last = '';
    for (const i of shown) {
      if (i.section !== last) console.log(`\n${bold((last = i.section))}`);
      console.log(`  ${i.slug.padEnd(wide)}${dim(i.description)}`);
    }
    console.log('');
  },
};

const [command, ...rest] = process.argv.slice(2);
const options = parse(rest);
if (!command || command === 'help' || command === '--help' || command === '-h' || options.help) console.log(HELP);
else if (Object.hasOwn(commands, command)) commands[command](options);
else fail(`Unknown command "${command}".\n${HELP}`);
