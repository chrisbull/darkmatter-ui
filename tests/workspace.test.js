import { existsSync } from 'node:fs';
import { expect, test, vi } from 'vitest';

test('direct workspace URL has a closed, namespaced dependency tree with one shared record implementation', async () => {
  expect(existsSync('registry/items.mjs')).toBe(true);
  const { item, blocks } = await import('../registry/items.mjs');
  expect(blocks).toEqual([
    'sidebar',
    'command-menu',
    'issue-list',
    'issue-board',
    'inbox',
    'workspace',
    'view-toolbar',
    'data-table',
    'record-composer',
    'record-inspector',
    'workspace-setup',
    'settings',
    'members',
    'audit-log',
    'app-shell', 'overview-page', 'list-page', 'detail-page', 'settings-page', 'app-starter',
  ]);
  const base = 'http://127.0.0.1:9191/r/0.2.0/';
  const names = new Set();
  const files = new Set();
  function visit(name) {
    if (names.has(name)) return;
    names.add(name);
    const result = item(name, base);
    expect(result.name).toBe(name);
    expect(result.dependencies).toContain('@darkmatter-ui/react@^0.2.0');
    for (const file of result.files) {
      expect(file.target).toMatch(/^@components\/darkmatter\//);
      expect(files.has(file.target)).toBe(false);
      files.add(file.target);
      expect(file.content).not.toMatch(/next\/navigation|@animate-ui/i);
    }
    for (const url of result.registryDependencies) {
      expect(url.startsWith(base)).toBe(true);
      visit(url.slice(base.length, -5));
    }
  }
  visit('workspace');
  expect(names.has('view-toolbar')).toBe(true);
  expect(names.has('data-table')).toBe(false);
  expect(item('data-table', base).registryDependencies).toContain(`${base}view-toolbar.json`);
  for (const name of ['record-composer', 'record-inspector']) {
    expect(names.has(name)).toBe(true);
    expect(item(name, base).type).toBe('registry:block');
  }
  visit('data-table');
  expect(names.has('admin-ui')).toBe(false);
  for (const name of ['workspace-setup', 'settings', 'members', 'audit-log']) {
    expect(names.has(name)).toBe(false);
    expect(item(name, base).type).toBe('registry:block');
    visit(name);
  }
  expect([...names]).toEqual(expect.arrayContaining(blocks.slice(0,14)));
  expect(files.has('@components/darkmatter/issue-tools.tsx')).toBe(true);
});

test('private install instructions target a scoped package endpoint, not the public registry', async () => {
  const { packageMetadata } = await import('../registry/items.mjs');
  expect(packageMetadata).toBeTypeOf('function');
  const feed = packageMetadata('http://127.0.0.1:9191');
  expect(feed.name).toBe('@darkmatter-ui/react');
  expect(feed.versions[feed['dist-tags'].latest].dist.tarball).toBe(
    'http://127.0.0.1:9191/r/0.2.0/controls.tgz',
  );
});

test('docs dev origins accept only bare, exact launcher hostnames', async () => {
  try {
    for (const [value, expected] of [
      [undefined, []],
      [' , , *.example.test, *, https://other.test, path.test/foo, host.test:3000, .example.test', []],
      [' preview.example.test, , *.example.test, DEVBOX, preview.example.test ', ['preview.example.test', 'devbox']],
    ]) {
      vi.stubEnv('DEV_ORIGINS', value);
      vi.resetModules();
      const { default: config } = await import('../apps/docs/next.config.mjs');
      expect(config.allowedDevOrigins ?? []).toEqual(expected);
    }
  } finally {
    vi.unstubAllEnvs();
    vi.resetModules();
  }
});
