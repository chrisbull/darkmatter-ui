import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { registryItemSchema, registrySchema } from 'shadcn/schema';
import * as source from '../registry/items.mjs';

const origin = 'http://127.0.0.1:9191';
const json = (path) => JSON.parse(readFileSync(path, 'utf8'));

test('the schema-valid index describes exactly the reachable versioned payloads', () => {
  expect(source.registryIndex).toBeTypeOf('function');
  const index = source.registryIndex(origin);
  expect(registrySchema.parse(index).name).toBe('@darkmatter-ui');
  expect(index.homepage).toBe(origin);
  const items = source.registry(origin);
  const seen = new Set();
  const targets = new Set();
  function visit(url, parents = []) {
    expect(parents).not.toContain(url);
    if (seen.has(url)) return;
    seen.add(url);
    const item = items.get(new URL(url).pathname);
    expect(url).toBe(`${origin}/r/${source.version}/${item.name}.json`);
    expect(registryItemSchema.parse(item).name).toBe(item.name);
    expect(item.type === 'registry:block').toBe(source.blocks.includes(item.name));
    for (const file of item.files) {
      expect(targets.has(file.target)).toBe(false);
      targets.add(file.target);
      expect(file.content).toBe(readFileSync(file.path, 'utf8'));
    }
    for (const child of item.registryDependencies) visit(child, [...parents, url]);
  }
  for (const name of source.blocks) visit(`${origin}/r/${source.version}/${name}.json`);
  expect(seen.size).toBe(items.size);
  expect(index.items).toEqual([...items.values()]);
});

test('documented addresses, CLI pin and package range match the release', () => {
  const host = `http://127.0.0.1:${json('app.json').port}`;
  const cli = `pnpm dlx shadcn@${json('package.json').devDependencies.shadcn} add`;
  const readme = readFileSync('README.md', 'utf8');
  expect(readme).toContain(`${cli} ${host}/r/${source.version}/workspace.json`);
  expect(readme).toContain(`${cli} @darkmatter-ui/workspace`);
  expect(readme).toContain(`${cli} @darkmatter-ui/workspace --diff`);
  expect(readme).toContain(`${host}/r/${source.version}/{name}.json`);
  expect(readme).toContain(`@darkmatter-ui:registry=${host}/local-npm/`);
  const controls = json('packages/react/package.json');
  expect(readme).toContain(`pnpm update ${controls.name}`);
  expect(readme).toContain(`lucide-react@${controls.dependencies['lucide-react']}`);
  expect(source.packageMetadata(host)['dist-tags'].latest).toBe(controls.version);
  for (const item of source.registry(host).values()) {
    expect(item.dependencies).toContain(`${controls.name}@${source.compatible}`);
    expect(item.dependencies).toContain(`lucide-react@${controls.dependencies['lucide-react']}`);
  }
});

test('production docs cannot report a cache hit without their build output', () => {
  expect(json('turbo.json').tasks['@private/docs#build']?.cache).toBe(false);
});

test('an undeclared runtime import cannot resolve through the consumer parent', async () => {
  const { spawnSync } = await import('node:child_process');
  const { scratch } = await import('../fixtures/scratch.mjs');
  const { mkdirSync, rmSync, symlinkSync } = await import('node:fs');
  const cwd = scratch();
  try {
    const result = spawnSync(process.execPath, ['-e', `require.resolve('vitest')`], {
      cwd,
      env: { ...process.env, NODE_PATH: '' },
      encoding: 'utf8',
    });
    expect(result.status).toBe(1);
    expect(result.stderr).toContain("Cannot find module 'vitest'");
    mkdirSync(`${cwd}/host/node_modules`, { recursive: true });
    mkdirSync(`${cwd}/host/tmp`);
    symlinkSync(`${cwd}/host/tmp`, `${cwd}/indirect`, 'junction');
    expect(() => scratch(`${cwd}/indirect`)).toThrow(/ancestor/);
  } finally {
    rmSync(cwd, { recursive: true, force: true });
  }
});

test('a hydration warning is a browser diagnostic even without a console error', async () => {
  const { EventEmitter } = await import('node:events');
  const { diagnostics } = await import('../fixtures/next/diagnostics.mjs');
  const page = new EventEmitter();
  const messages = diagnostics(page);
  page.emit('console', { type: () => 'warning', text: () => 'Hydration mismatch' });
  expect(messages).toEqual(['Hydration mismatch']);
});

test('install and patch reject unrelated lock changes, orphan packages and manifest edits', async () => {
  const { verifyChanges } = await import('../fixtures/next/changes.mjs');
  const project = (version) => {
    const dependencies = { next: '16', ...(version && { kit: '^1' }) };
    const packages = { 'next@16': { resolution: 'original' }, ...(version && { [`kit@${version}`]: {} }) };
    return {
      'package.json': JSON.stringify({ dependencies }),
      'pnpm-lock.yaml': JSON.stringify({
        importers: {
          '.': {
            dependencies: { next: { version: '16' }, ...(version && { kit: { version, specifier: '^1' } }) },
          },
        },
        packages,
        snapshots: Object.fromEntries(Object.keys(packages).map((key) => [key, {}])),
      }),
    };
  };
  for (const [from, to] of [
    [undefined, '1.0.0'],
    ['1.0.0', '1.0.1'],
  ]) {
    const check = (after) => verifyChanges(project(from), after, { kit: '^1' });
    const after = project(to);
    check(after);
    const lock = after['pnpm-lock.yaml'];
    expect(() => check({ ...after, 'pnpm-lock.yaml': lock.replace('original', 'changed') })).toThrow();
    expect(() =>
      check({ ...after, 'pnpm-lock.yaml': lock.replace('"packages":{', '"packages":{"orphan@1":{},') }),
    ).toThrow();
    expect(() => check({ ...after, 'package.json': after['package.json'].replace('16', '17') })).toThrow();
  }
});

test('only issue tools and table declare the pinned drag runtime, never the controls package', () => {
  const pin = json('registry/package.json').dependencies['@dnd-kit/core'];
  expect(pin).toBe('6.3.1');
  expect(json('packages/react/package.json').dependencies).not.toHaveProperty('@dnd-kit/core');
  const owners = [...source.registry('http://localhost').values()]
    .filter((item) => item.dependencies.includes(`@dnd-kit/core@${pin}`))
    .map((item) => item.name);
  expect(owners.sort()).toEqual(['data-table', 'issue-tools']);
});
