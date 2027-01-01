import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { chromium, expect } from '@playwright/test';
import { join } from 'node:path';
import { lstatSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { diagnostics } from './diagnostics.mjs';
import { verifyChanges } from './changes.mjs';
import { snippet } from '../../apps/docs/snippet.mjs';
import { blocks, compatible, templates } from '../../registry/items.mjs';
import {
  cli,
  initialize,
  json,
  local,
  prefix,
  production,
  root,
  run,
  tarball,
  withConsumer,
} from './consumer.mjs';

function snapshot(cwd, directory = '') {
  const files = {};
  for (const entry of readdirSync(join(cwd, directory))) {
    if (!directory && entry === 'node_modules') continue;
    const path = join(directory, entry);
    const absolute = join(cwd, path);
    const stat = lstatSync(absolute);
    assert(!stat.isSymbolicLink(), path);
    if (stat.isDirectory()) Object.assign(files, snapshot(cwd, path));
    else files[path] = readFileSync(absolute, 'utf8');
  }
  return files;
}

function closure(items, block, directory) {
  const files = new Map();
  const paths = new Set();
  function visit(path) {
    if (paths.has(path)) return;
    paths.add(path);
    const item = items.get(path);
    for (const file of item.files) files.set(file.target.replace('@components', directory), file.content);
    for (const url of item.registryDependencies) visit(new URL(url).pathname);
  }
  visit(`${prefix}${block}.json`);
  return { paths, files };
}

function dependencies(cwd, release, snapshots) {
  const modules = join(cwd, 'node_modules');
  const consumer = createRequire(join(cwd, 'package.json'));
  const controls = local(modules, join(modules, release.name, 'package.json'));
  assert.equal(json(controls).version, release.version);
  const fromControls = createRequire(controls);
  for (const name of ['react', 'react-dom', 'lucide-react']) {
    const installed = local(modules, consumer.resolve(name));
    assert.equal(local(modules, fromControls.resolve(name)), installed, `Duplicate ${name}`);
  }
  // pnpm can retain unlinked old directories in its virtual store after an update.
  // Count active peer contexts in the lock, not those stale cache entries.
  for (const name of [release.name, 'react', 'react-dom', 'lucide-react']) {
    const copies = Object.keys(snapshots).filter((key) => key.startsWith(`${name}@`));
    assert.equal(copies.length, 1, `${name}: ${copies.join(', ')}`);
  }
}

async function install(cwd, release, directory, alias, block) {
  const { items, origin, metadata, requests } = release;
  const { paths, files } = closure(items, block, directory);
  initialize(cwd, origin, directory, alias);
  writeFileSync(join(cwd, 'next-env.d.ts'), '/// <reference types="next" />\n');
  if(files.has('app/layout.tsx')) rmSync(join(cwd,'app/layout.tsx'));
  if (!templates[block]) {
    const source = readFileSync(join(root, 'apps/docs/examples', `${block}.tsx`), 'utf8');
    writeFileSync(join(cwd, 'app/page.tsx'), snippet(source, directory));
  }
  await run('pnpm', ['install', '--ignore-scripts', '--prefer-offline'], cwd, { quiet: true });
  const before = snapshot(cwd);
  const address = alias ? `@darkmatter-ui/${block}` : `${origin}${prefix}${block}.json`;
  requests.clear();
  await run(cli, ['add', address, '--yes'], cwd, { quiet: true });
  const after = snapshot(cwd);
  for (const path of paths) assert(requests.has(path), `Missing request for ${path}`);
  assert.deepEqual(Object.keys(after).sort(), [...Object.keys(before), ...files.keys()].sort());
  for (const [path, content] of Object.entries(before)) {
    if (!['package.json', 'pnpm-lock.yaml'].includes(path)) assert.equal(after[path], content, path);
  }
  const expected = {};
  for (const dependency of [...paths].flatMap((path) => items.get(path).dependencies)) {
    const split = dependency.lastIndexOf('@');
    const name = dependency.slice(0, split);
    const version = dependency.slice(split + 1);
    if (name in expected) assert.equal(expected[name], version, `Conflicting pins for ${name}`);
    expected[name] = version;
  }
  const snapshots = verifyChanges(before, after, expected);
  for (const [file, content] of files) assert.equal(after[file], content, file);
  if (block === 'app-starter') await run('npx',['--no-install','darkmatter-ui','check'],cwd);
  dependencies(cwd, metadata.versions[metadata['dist-tags'].latest], snapshots);
  const output = await run(join(cwd, 'node_modules/.bin/tsc'), ['--noEmit', '--listFiles'], cwd, {
    quiet: true,
  });
  for (const file of output.trim().split(/\r?\n/)) local(cwd, file);
  console.log(`PASS ${alias ? 'alias' : 'url'} ${directory} ${block} (${files.size} files)`);
  return address;
}

async function matrix(scratch, release) {
  const cwd = join(scratch, 'project');
  for (const directory of ['components', 'widgets']) {
    for (const alias of [false, true]) {
      for (const block of blocks) {
        mkdirSync(cwd);
        await install(cwd, release, directory, alias, block);
        rmSync(cwd, { recursive: true });
      }
    }
  }
}

async function patch(scratch, { metadata, archives, origin }) {
  const base = metadata.versions[metadata['dist-tags'].latest];
  const version = base.version.replace(/\d+$/, (n) => String(Number(n) + 1));
  await run('tar', ['-xzf', tarball], scratch);
  const dir = join(scratch, 'package');
  const manifest = join(dir, 'package.json');
  const packed = json(manifest);
  assert.equal(packed.version, base.version);
  writeFileSync(manifest, JSON.stringify({ ...packed, version }, null, 2));
  const file = join(scratch, 'patch.tgz');
  await run('pnpm', ['pack', '--out', file], dir, { quiet: true });
  const path = `${prefix}patch.tgz`;
  archives.set(path, readFileSync(file));
  metadata.versions[version] = { ...base, version, dist: { tarball: origin + path } };
  metadata['dist-tags'].latest = version;
  return metadata.versions[version];
}

async function starter(scratch, release) {
  const cwd = join(scratch,'starter');
  mkdirSync(cwd);
  await install(cwd,release,'components',false,'app-starter');
  await production(cwd,release.server,release.origin,async()=>{
    const browser=await chromium.launch();
    try {
      const page=await browser.newPage({colorScheme:'light'});
      const errors=diagnostics(page);
      await page.goto(release.origin);
      await page.getByRole('button',{name:'Switch to dark mode'}).click();
      await page.getByRole('separator').press('ArrowLeft');
      await page.getByRole('button',{name:'Workspace',exact:true}).click();
      const html=await (await page.request.get(release.origin)).text();
      assert.match(html,/data-dm-theme="dark"/);
      assert.match(html,/width:236px/);
      assert.match(html,/aria-expanded="false"[^>]*>Workspace/);
      await page.reload();
      await expect(page.locator('.dm-app-sidebar')).toHaveCSS('width','236px');
      await expect(page.locator('.dm-app-shell')).toHaveCSS('color-scheme','dark');
      await page.getByRole('button',{name:'Workspace',exact:true}).click();
      await page.getByRole('link',{name:'Collection',exact:true}).click();
      await page.getByRole('link',{name:/River bend/}).click();
      await expect(page.getByRole('heading',{name:'River bend'})).toBeVisible();
      await expect(page.locator('.dm-sidebar-groups')).not.toContainText('Settings');
      await page.locator('.dm-sidebar-footer').getByRole('link',{name:'Settings'}).click();
      await expect(page.locator('.dm-sidebar-footer a')).toHaveAttribute('aria-current','page');
      await page.getByLabel('System').check();
      await expect(page.locator('.dm-app-shell')).toHaveCSS('color-scheme','light');
      for (const invalid of [null, [], 'text', {width: 288}, {pinned:false}, {width:'210',pinned:true,folded:[]},
        {width:331,pinned:false,folded:['Workspace']}]) {
        await page.context().addCookies([{url:release.origin,name:'dm-sidebar',value:encodeURIComponent(JSON.stringify(invalid))}]);
        await page.reload();
        await expect(page.locator('.dm-app-sidebar')).toHaveCSS('width','244px');
        await expect(page.getByRole('button',{name:'Workspace',exact:true})).toHaveAttribute('aria-expanded','true');
      }
      assert.deepEqual(errors,[]);
      console.log('PASS starter server preferences and four routes');
    } finally {await browser.close()}
  });
}

async function upgrade(scratch, release) {
  const cwd = join(scratch, 'custom');
  mkdirSync(cwd);
  const address = await install(cwd, release, 'widgets', true, 'workspace');
  const args = ['add', address];
  const initial = snapshot(cwd);
  await run(cli, args, cwd, { quiet: true });
  assert.deepEqual(snapshot(cwd), initial, 'Repeated add changed the project');
  const path = 'widgets/darkmatter/sidebar.tsx';
  const edited = initial[path].replace('label="Search"', 'label="Search projects"');
  assert.notEqual(edited, initial[path]);
  writeFileSync(join(cwd, path), edited);
  const customized = snapshot(cwd);
  const diff = await run(cli, [...args, '--diff', path], cwd);
  assert.match(diff, /- +<IconButton label="Search projects"/);
  assert.match(diff, /\+ +<IconButton label="Search"/);
  assert.deepEqual(snapshot(cwd), customized, 'Preview changed files');
  const prompt = await run(cli, args, cwd, { quiet: true, input: 'n\n' });
  assert.match(prompt, /sidebar.tsx already exists.*overwrite/);
  assert.deepEqual(snapshot(cwd), customized, 'Declining overwrite changed files');

  const base = release.metadata['dist-tags'].latest;
  const next = await patch(scratch, release);
  assert.equal(json(join(cwd, 'package.json')).dependencies[next.name], compatible);
  release.requests.clear();
  await run('pnpm', ['update', next.name], cwd);
  assert(release.requests.has(`${prefix}patch.tgz`));
  assert.deepEqual(readFileSync(join(cwd, path)), Buffer.from(edited));
  const updated = snapshot(cwd);
  dependencies(cwd, next, verifyChanges(customized, updated, { [next.name]: `^${next.version}` }));
  assert.deepEqual(Object.keys(updated).sort(), Object.keys(customized).sort());
  for (const [file, content] of Object.entries(customized)) {
    if (!['package.json', 'pnpm-lock.yaml'].includes(file)) assert.equal(updated[file], content, file);
  }
  await production(cwd, release.server, release.origin, async () => {
    const browser = await chromium.launch();
    try {
      const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
      const errors = diagnostics(page);
      await page.goto(release.origin);
      await expect(page.locator('.dmx-root')).toBeFocused();
      const button = page.getByRole('button', { name: 'Search projects', exact: true });
      await button.click();
      await expect(page.getByRole('combobox')).toBeFocused();
      await page.keyboard.press('Escape');
      await expect(page.getByRole('combobox')).toHaveCount(0);
      assert.deepEqual(errors, []);
    } finally {
      await browser.close();
    }
  });
  assert.deepEqual(readFileSync(join(cwd, path)), Buffer.from(edited));
  console.log(
    `PASS repeated add, sidebar diff, declined overwrite, ${base} -> ${next.version}, production search`,
  );
}

if (!process.argv.includes('--upgrade-only')) {
  await withConsumer(starter);
  if (!process.argv.includes('--starter-only')) await withConsumer(matrix);
}
if (!process.argv.includes('--starter-only')) await withConsumer(upgrade);
