import { lstatSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { isDeepStrictEqual } from 'node:util';
import { checkedText, requireSafe } from './tree.mjs';
import { safePath, read } from './safety.mjs';

const rootFiles = new Set([
  '.gitignore', 'app.json', 'package.json', 'pnpm-lock.yaml', 'pnpm-workspace.yaml', 'turbo.json',
  'playwright.config.js', 'vitest.config.js', 'LICENSE', 'packages/react/LICENSE', 'README.md', 'CONTRIBUTING.md', 'SECURITY.md',
  'CHANGELOG.md', 'docs/accessibility.md', 'docs/release.md',
]);

// Compare names before opening any source. Never infer approval from discovery.
const omitted = new Set([
  'apps/docs/.next', 'apps/docs/public', 'apps/docs/next-env.d.ts', 'packages/react/dist',
  'release/private.mjs', 'tests/provenance.test.js',
  'docs/.gitkeep', 'docs/adr', 'docs/architecture.md', 'docs/PLAN.md',
  'docs/SPEC.md', 'docs/superpowers',
]);

function checkInventory(root, paths) {
  const known = new Set(paths);
  function walk(dir) {
    requireSafe(lstatSync(join(root, dir)).isDirectory());
    for (const entry of readdirSync(join(root, dir), { withFileTypes: true })) {
      const path = `${dir}/${entry.name}`;
      if (omitted.has(path) || entry.name === 'node_modules' || entry.name === '.turbo' ||
          entry.name.endsWith('.tsbuildinfo')) continue;
      requireSafe(safePath(path));
      if (entry.isDirectory()) walk(path);
      else requireSafe(entry.isFile() && known.has(path));
    }
  }
  for (const dir of ['apps', 'packages']) requireSafe(lstatSync(join(root, dir)).isDirectory());
  for (const dir of ['apps/docs', 'packages/react', 'fixtures', 'registry', 'tests', 'release', 'docs']) walk(dir);
}

function select(root) {
  const paths = checkedText(root, 'release/source.txt').toString().trim().split('\n');
  requireSafe(isDeepStrictEqual(paths, [...new Set(paths)].sort()));
  checkInventory(root, paths);
  for (const path of paths) {
    requireSafe(!omitted.has(path) && safePath(path) && (rootFiles.has(path) ||
      /^(?:apps\/docs|packages\/react|fixtures|registry|tests|release)\/.+\.(?:[cm]?js|tsx?|css|mdx?|json|txt)$/.test(path)));
    requireSafe(!/(?:^|\/)(?:node_modules|public|dist|history\.mjs|provenance\.test\.js|AGENTS\.md|CLAUDE\.md)(?:\/|$)/i.test(path));
  }
  const files = new Map();
  for (const path of paths) {
    if (path === '.gitignore') {
      files.set(path, Buffer.from([
        'node_modules/', '.data/', '.env*', '.turbo/', '.vitest/', 'packages/react/dist/', 'apps/docs/.next/',
        'apps/docs/next-env.d.ts', 'apps/docs/public/', '*.tsbuildinfo', '',
      ].join('\n')));
    } else if (path === 'app.json') {
      const { name, port } = JSON.parse(read(root, path));
      requireSafe(name === 'Darkmatter UI' && Number.isInteger(port) && port > 1023 && port <= 65535);
      files.set(path, Buffer.from(JSON.stringify({ name, port }, null, 2) + '\n'));
    } else {
      const data = checkedText(root, path);
      if (path.endsWith('package.json')) {
        const pkg = JSON.parse(data);
        // Only the controls package may be published; every other manifest stays private.
        if (path === 'packages/react/package.json') {
          requireSafe(pkg.name === '@darkmatter-ui/react' && !('private' in pkg) && pkg.publishConfig?.access === 'public');
        } else requireSafe(pkg.private === true);
      }
      if (/^(?:packages|registry\/blocks|apps\/docs\/(?:examples|content))\//.test(path)) {
        requireSafe(!data.includes('@animate-ui/'));
      }
      files.set(path, data);
    }
  }
  for (const path of rootFiles) requireSafe(files.has(path));
  return files;
}

export function candidate(root = '.') {
  try {
    return select(root);
  } catch {
    throw Error('Source inventory blocked');
  }
}
