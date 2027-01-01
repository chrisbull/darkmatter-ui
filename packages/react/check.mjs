#!/usr/bin/env node
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join, normalize, relative, resolve } from 'node:path';

if (process.argv[2] !== 'check') {
  console.error('Usage: darkmatter-ui check');
  process.exit(2);
}
const code = /\.[jt]sx?$/;
const excluded = new Set(['node_modules', 'dist', 'build', 'coverage', 'out', 'vendor', 'public']);
function workspaceRoot() {
  for (let dir = resolve('.'); ; dir = dirname(dir)) {
    const manifest = join(dir, 'package.json');
    if (
      existsSync(join(dir, 'pnpm-workspace.yaml')) ||
      (existsSync(manifest) && readConfig(manifest)?.workspaces)
    )
      return dir;
    if (existsSync(join(dir, '.git')) || dirname(dir) === dir) return resolve('.');
  }
}

function* files(dir) {
  for (const item of readdirSync(dir || '.', { withFileTypes: true })) {
    if (item.name.startsWith('.') || excluded.has(item.name)) continue;
    const path = join(dir, item.name);
    if (item.isDirectory()) yield* files(path);
    const file = relative('.', path);
    if (item.isFile() && /^(?:package|tsconfig(?:\.[\w-]+)?|jsconfig)\.json$/.test(item.name)) {
      const config = readConfig(file);
      configs.set(file, config);
      if (item.name === 'package.json' && config?.name)
        packages.set(config.name, { dir: dirname(file), config });
    }
    if (item.isFile() && (code.test(file) || /\.(css|scss|less)$/.test(file))) yield file;
  }
}
let errors = 0;
function report(file, line, message) {
  console.error(file + ':' + line + ' ' + message);
  errors++;
}
const modules = new Map();
const configs = new Map();
const packages = new Map();
const layouts = [];
const wrappers = [];

function readConfig(file) {
  try {
    // Preserve quoted strings (including path wildcards) in JSON with comments.
    const json = readFileSync(file, 'utf8').replace(
      /"(?:\\.|[^"\\])*"|\/\/[^\n]*|\/\*[\s\S]*?\*\//g,
      (text) => (text.startsWith('"') ? text : ''),
    );
    return JSON.parse(json.replace(/,\s*([}\]])/g, '$1'));
  } catch {
    return {};
  }
}

function sourceFile(path) {
  const base = normalize(path).replace(/\.jsx?$/, '');
  for (const candidate of [normalize(path), base, join(base, 'index')]) {
    if (modules.has(candidate)) return candidate;
    for (const ext of ['.tsx', '.ts', '.jsx', '.js']) {
      if (modules.has(candidate + ext)) return candidate + ext;
    }
  }
}

// Only resolve to files enumerated inside this project. Never execute project code.
function mapped(dir, paths, id) {
  for (const [pattern, targets] of Object.entries(paths ?? {})) {
    const [prefix, suffix] = pattern.split('*');
    if (suffix === undefined ? id !== pattern : !id.startsWith(prefix) || !id.endsWith(suffix)) continue;
    const middle = id.slice(prefix.length, id.length - (suffix?.length ?? 0));
    const entries = targets && typeof targets === 'object' ? Object.values(targets) : [targets];
    for (const target of entries) {
      if (typeof target !== 'string') continue;
      const file = sourceFile(join(dir, target.replace('*', middle)));
      if (file) return file;
    }
  }
}

function resolveLocal(file, id) {
  if (id.startsWith('.')) return sourceFile(join(dirname(file), id));
  for (let dir = dirname(file); ; dir = dirname(dir)) {
    const config = configs.get(join(dir, 'tsconfig.json')) ?? configs.get(join(dir, 'jsconfig.json'));
    const options = config?.compilerOptions;
    const base = join(dir, options?.baseUrl ?? '.');
    const alias = mapped(base, options?.paths, id) || (options?.baseUrl && sourceFile(join(base, id)));
    if (alias) return alias;
    if (dir === '.') break;
  }
  const name = id
    .split('/')
    .slice(0, id.startsWith('@') ? 2 : 1)
    .join('/');
  const pkg = packages.get(name);
  if (!pkg) return;
  const subpath = id.slice(name.length + 1);
  const { dir, config } = pkg;
  const entries = config.exports;
  const targets =
    entries && !Object.keys(entries).some((key) => key.startsWith('.')) ? { '.': entries } : entries;
  return (
    mapped(dir, targets, subpath ? './' + subpath : '.') ||
    (!subpath && sourceFile(join(dir, config.module ?? config.main ?? 'index'))) ||
    sourceFile(join(dir, 'src', subpath || 'index')) ||
    sourceFile(join(dir, subpath || 'index'))
  );
}

function bindings(clause) {
  const result = new Map();
  const name = clause.trim().match(/^(\w+)\b/)?.[1];
  if (name && name !== 'type') result.set(name, 'default');
  for (const part of clause.match(/\{([^}]*)\}/)?.[1].split(',') ?? []) {
    const [original, local = original] = part.trim().split(/\s+as\s+/);
    if (original) result.set(local, original);
  }
  return result;
}

// Keep adjacent components separate, including local helpers and default
// exports declared by name. A tag can refer to a local or an imported binding.
function components(source) {
  const jsx = source.replace(/"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`[^`]*`/g, '');
  const declarations = [...jsx.matchAll(
    /\b(?:export\s+(default)\b(?:\s+(?:async\s+)?(?:function|class)\b(?:\s+(\w+))?)?|(?:export\s+)?(?:async\s+)?(?:function|class|const|let)\s+([A-Z]\w*))/g,
  )];
  const bodies = new Map();
  declarations.forEach((match, index) => {
    const body = jsx.slice(match.index, declarations[index + 1]?.index);
    if (match[1]) bodies.set('default', body);
    if (match[2] || match[3]) bodies.set(match[2] || match[3], body);
  });
  if (!declarations.length) bodies.set('default', jsx);
  return bodies;
}

function reachesShell(file, symbol = 'default', seen = new Set()) {
  const key = file + ':' + symbol;
  if (!file || seen.has(key)) return false;
  seen.add(key);
  const source = modules.get(file) ?? stripComments(readFileSync(file, 'utf8'));
  modules.set(file, source);
  const bodies = components(source);
  const body = bodies.get(symbol) ?? '';
  const tags = new Set(Array.from(body.matchAll(/<([A-Z][\w.]*)\b/g), (m) => m[1]));
  const forwarded = body.match(/^export\s+default\s+([A-Z]\w*)\s*(?:;|$)/);
  if (forwarded) tags.add(forwarded[1]);
  for (const [, clause] of source.matchAll(/\bexport\s+(\{[^}]*\})(?!\s*from\b)/g)) {
    const local = bindings(clause).get(symbol);
    if (local) tags.add(local);
  }
  if (tags.has('AppShell')) return true;
  for (const tag of tags) {
    if (bodies.has(tag) && reachesShell(file, tag, seen)) return true;
  }
  for (const [, kind, clause, id] of source.matchAll(
    /\b(import|export)\s+(?!type\b)((?:\w+\s*,?\s*)?(?:\{[^}]*\}|\*(?:\s+as\s+\w+)?)?)\s*from\s*['"]([^'"]+)['"]/g,
  )) {
    const names = bindings(clause);
    if (kind === 'export') {
      const original = clause.trim() === '*' ? symbol : names.get(symbol);
      if (original && reachesShell(resolveLocal(file, id), original, seen)) return true;
      continue;
    }
    const namespace = clause.match(/\*\s+as\s+(\w+)/)?.[1];
    for (const tag of tags) {
      const original =
        namespace && tag.startsWith(namespace + '.') ? tag.slice(namespace.length + 1) : names.get(tag);
      if (!original) continue;
      if (id === '@darkmatter-ui/react' && original === 'AppShell') return true;
      if (reachesShell(resolveLocal(file, id), original, seen)) return true;
    }
  }
  return false;
}

const shell =
  /\.dm-(?:(?:app-)?(?:shell|body|main|scroll|area|sidebar|header|switcher|banner)|sidebar[\w-]*|header-action|status-(?:bar|chip)|container)\b/;
const own = /\.(?:[\w-]+-)?(?:(?:app-?)?shell|sidebar|app-header)\b/i;
const size =
  /\b(?:(?:min-|max-)?(?:width|height|inline-size|block-size)|padding[\w-]*|margin[\w-]*|gap|font(?:-size)?|line-height|border-radius|grid-template-columns|flex-basis)\s*:|--dm-(?:sidebar|shell|page|header|container|status)-[\w-]+\s*:/;
function stripComments(source) {
  return source.replace(/\/\*[\s\S]*?\*\/|^\s*\/\/[^\n]*/gm, (s) => s.replace(/[^\n]/g, ' '));
}

for (const file of files(workspaceRoot())) {
  // Index sibling sources for workspace imports, but apply rules only to the app.
  if (file.startsWith('../')) {
    if (code.test(file)) modules.set(file, null);
    continue;
  }
  const source = readFileSync(file, 'utf8');
  const lines = source.split('\n');
  const ignore = (i) => /(?:\/\/|\/\*)\s*dm-ignore:\s*[^\s*/].*?(?:\*\/)?\s*$/.test(lines[i]);
  const issue = (pos, message) => {
    const line = source.slice(0, pos).split('\n').length;
    if (!ignore(line - 1)) report(file, line, message);
  };
  const clean = stripComments(source);
  if (code.test(file)) {
    modules.set(file, clean);
    if (/(?:^|[/\\])layout\.[jt]sx?$/i.test(file)) layouts.push({ file, ignored: ignore(0) });
    for (const m of clean.matchAll(
      /\b(?:function|class|const|let|var)\s+(?:[A-Z]\w*Shell|\w*Sidebar|AppHeader|Shell)\b|className\s*=\s*["'](?:app-shell|sidebar|app-header)\b/g,
    )) {
      const warn = () =>
        issue(m.index, 'Use the package shell and navigation instead of defining a local shell.');
      if (m[0].endsWith('Shell') && !/\bAppShell$/.test(m[0]))
        wrappers.push({ file, symbol: m[0].split(/\s+/).at(-1), warn });
      else warn();
    }
    const stack = [];
    for (const m of clean.matchAll(/<(\/?)([\w.]+)\b((?:[^>"']|"[^"]*"|'[^']*')*)>/g)) {
      const [, end, tag, attrs] = m;
      if (end) {
        const i = stack.findLastIndex((item) => item.tag === tag);
        if (i >= 0) stack.length = i;
        continue;
      }
      const container = tag === 'Container' || /\bdm-container\b/.test(attrs);
      if (container && stack.some((item) => item.container))
        issue(m.index, 'Use one Container per page. Remove this nested container.');
      if (!attrs.trimEnd().endsWith('/')) stack.push({ tag, container });
      if (
        /^(AppShell|AppSidebar|AppHeader|Sidebar\w+|StatusBar|Container)$/.test(tag) &&
        /style\s*=/.test(attrs) &&
        /(?:[Ww]idth|[Hh]eight|padding\w*|margin\w*|gap|fontSize)\s*:/.test(attrs)
      )
        issue(m.index, 'Remove inline shell sizing.');
    }
  } else {
    for (const rule of clean.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
      const [, selector, body] = rule;
      if (own.test(selector) && !selector.includes('.dm-'))
        issue(
          rule.index + selector.search(/\S/),
          'Use AppShell, AppSidebar and AppHeader instead of local shell CSS.',
        );
      if (shell.test(selector) || body.includes('--dm-')) {
        for (const m of body.matchAll(new RegExp(size, 'g'))) {
          if (shell.test(selector) || m[0].startsWith('--dm-'))
            issue(rule.index + selector.length + 1 + m.index, 'Remove the shell size override ' + m[0]);
        }
      }
    }
  }
}
for (const { file, symbol, warn } of wrappers) if (!reachesShell(file, symbol)) warn();
if (!layouts.some(({ file, ignored }) => ignored || reachesShell(file)))
  report(layouts[0]?.file ?? 'app/layout.tsx', 1, 'Use AppShell in a layout.');
if (!existsSync('darkmatter.md')) report('darkmatter.md', 1, 'Install the rules with app-starter.');
if (errors) process.exitCode = 1;
else console.log('Darkmatter UI check passed.');
