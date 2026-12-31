import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { copyFileSync, mkdirSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { scratch } from '../scratch.mjs';
import { createServer } from 'node:http';
import { join, resolve, sep } from 'node:path';
import { registryIndex, packageMetadata, version } from '../../registry/items.mjs';
import manifest from '../../app.json' with { type: 'json' };

export const fixture = import.meta.dirname;
export const root = resolve(fixture, '../..');
export const loopback = '127.0.0.1';
export const cli = join(root, 'node_modules/.bin/shadcn');
export const env = {
  ...process.env,
  NEXT_TELEMETRY_DISABLED: '1',
  SHADCN_TELEMETRY_DISABLED: '1',
  GOMAXPROCS: '2',
};
delete env.NODE_PATH;
export const json = (path) => JSON.parse(readFileSync(path, 'utf8'));
export const prefix = `/r/${version}/`;
const assets = join(root, 'apps/docs/public');
export const tarball = join(assets, prefix, 'controls.tgz');

export async function run(exe, args, cwd, { input = '', quiet = false } = {}) {
  const child = spawn(exe, args, { cwd, env, stdio: ['pipe', 'pipe', 'pipe'] });
  let log = '';
  for (const stream of [child.stdout, child.stderr])
    stream.on('data', (data) => {
      log += data;
      if (!quiet) process.stdout.write(data);
    });
  child.stdin.end(input);
  const [code] = await once(child, 'close');
  assert.equal(code, 0, `${exe} ${args.join(' ')}\n${log.slice(0, 2000)}`);
  return log;
}

// Only the port is disposable. Never regenerate a missing artifact for the fixture.
export async function serveRelease() {
  const host = `http://${loopback}:${manifest.port}`;
  const index = json(join(assets, 'registry.json'));
  assert.deepEqual(index, registryIndex(host));
  const metadata = json(join(assets, prefix, 'package.json'));
  assert.deepEqual(metadata, packageMetadata(host));
  const items = new Map();
  for (const item of index.items) {
    const path = `${prefix}${item.name}.json`;
    const payload = json(join(assets, path));
    assert.deepEqual(payload, item);
    items.set(path, payload);
  }
  const archives = new Map([[`${prefix}controls.tgz`, readFileSync(tarball)]]);
  const requests = new Set();
  const server = createServer((req, res) => {
    const path = decodeURIComponent(req.url);
    requests.add(path);
    if (archives.has(path)) {
      res.writeHead(200, { 'Content-Type': 'application/octet-stream' });
      return res.end(archives.get(path));
    }
    const payload = path === `/local-npm/${metadata.name}` ? metadata : items.get(path);
    res.writeHead(payload ? 200 : 404, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(payload));
  });
  server.listen(0, loopback);
  await once(server, 'listening');
  const origin = `http://${loopback}:${server.address().port}`;
  const rebase = (url) => new URL(new URL(url).pathname, origin).href;
  for (const item of items.values()) item.registryDependencies = item.registryDependencies.map(rebase);
  for (const release of Object.values(metadata.versions)) release.dist.tarball = rebase(release.dist.tarball);
  return { server, origin, items, archives, metadata, requests };
}

export function initialize(cwd, origin, directory = 'widgets', alias = false) {
  mkdirSync(join(cwd, 'app'), { recursive: true });
  for (const file of ['package.json', 'tsconfig.json']) copyFileSync(join(fixture, file), join(cwd, file));
  copyFileSync(join(fixture, 'layout.tsx'), join(cwd, 'app/layout.tsx'));
  const config = json(join(fixture, 'components.json'));
  config.aliases.components = `@/${directory}`;
  config.aliases.ui = `@/${directory}/ui`;
  if (alias) config.registries = { '@darkmatter-ui': `${origin}${prefix}{name}.json` };
  writeFileSync(join(cwd, 'components.json'), JSON.stringify(config, null, 2) + '\n');
  writeFileSync(join(cwd, 'pnpm-workspace.yaml'), 'packages: []\n');
  writeFileSync(join(cwd, '.npmrc'), `@darkmatter-ui:registry=${origin}/local-npm/\n`);
  writeFileSync(join(cwd, 'app/globals.css'), '@import "tailwindcss";\n');
  writeFileSync(join(cwd, 'postcss.config.mjs'), `export default {plugins:{'@tailwindcss/postcss':{}}};`);
  writeFileSync(
    join(cwd, 'next.config.mjs'),
    `export default {experimental:{cpus:2},outputFileTracingRoot:import.meta.dirname};`,
  );
}

export function local(cwd, path) {
  const resolved = realpathSync(path);
  assert.ok(resolved.startsWith(realpathSync(cwd) + sep), `Outside consumer: ${resolved}`);
  return resolved;
}

export async function withConsumer(check) {
  const cwd = scratch();
  let release;
  try {
    release = await serveRelease();
    await check(cwd, release);
  } finally {
    if (release?.server.listening) release.server.close();
    rmSync(cwd, { recursive: true, force: true });
  }
}

export async function production(cwd, server, origin, verify) {
  const bin = (name) => join(cwd, 'node_modules/.bin', name);
  await run(bin('next'), ['build', '--webpack'], cwd);
  await new Promise((resolve) => server.close(resolve));
  const next = spawn(bin('next'), ['start', '--hostname', loopback, '--port', new URL(origin).port], {
    cwd,
    env,
    stdio: 'inherit',
  });
  try {
    const ready = AbortSignal.timeout(30000);
    while (!ready.aborted && next.exitCode === null) {
      try {
        if ((await fetch(origin, { signal: ready })).ok) break;
      } catch {}
      await new Promise((resolve) => setTimeout(resolve, 100));
    }
    assert.ok(!ready.aborted && next.exitCode === null, 'Consumer did not start');
    await verify();
  } finally {
    if (next.exitCode === null) {
      next.kill();
      await once(next, 'exit');
    }
  }
}
