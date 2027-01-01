import assert from 'node:assert/strict';
import { execFile, execFileSync, spawn } from 'node:child_process';
import { once } from 'node:events';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { BoundSocket } from 'node:net';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { test } from 'node:test';
import { promisify } from 'node:util';
import manifest from '../app.json' with { type: 'json' };
import web from '../apps/web/package.json' with { type: 'json' };
import { version } from '../registry/items.mjs';

const root = resolve(import.meta.dirname, '..');
const exec = promisify(execFile);
function fixture(t) {
  const dir = mkdtempSync(join(tmpdir(), 'catalog-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return dir;
}

test('the catalog advertises its reserved range and readiness route', () => {
  assert.equal(manifest.ports, 10);
  assert.equal(manifest.healthPath, '/api/health');
});

test('the health handler rechecks the catalog and install payloads on every request', async (t) => {
  const { GET } = await import('../apps/docs/app/api/health/route.ts');
  const dir = fixture(t);
  const cwd = process.cwd();
  process.chdir(dir);
  try {
    const assets = join('public', 'r', version);
    mkdirSync(assets, { recursive: true });
    mkdirSync('content/docs', { recursive: true });
    writeFileSync('content/docs/index.mdx', '# Getting started');
    writeFileSync('public/registry.json', JSON.stringify({ name: '@darkmatter-ui', items: [{ name: 'app-starter' }] }));
    for (const name of ['package.json', 'app-starter.json']) writeFileSync(join(assets, name), '{}');
    assert.equal((await GET()).status, 503);
    writeFileSync(join(assets, 'controls.tgz'), 'fixture');
    const response = await GET();
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { ready: true });
    writeFileSync('public/registry.json', 'broken');
    const failure = await GET();
    assert.equal(failure.status, 503);
    assert.deepEqual(await failure.json(), { ready: false });
  } finally {
    process.chdir(cwd);
  }
});

function commands(t, port) {
  const dir = fixture(t);
  copyFileSync(join(root, 'run.sh'), join(dir, 'run.sh'));
  writeFileSync(join(dir, 'app.json'), JSON.stringify({ ...manifest, port, healthPath: '/fixture-ready' }));
  const env = { PATH: `${dir}:${process.env.PATH}` };
  const run = (command, options = {}) => exec('./run.sh', [command], { cwd: dir, env: { ...env, ...options }, timeout: 12000 });
  return { dir, run, port };
}

async function launcher(t) {
  const server = createServer();
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => server.close());
  return { server, ...commands(t, server.address().port) };
}

test('status accepts only an affirmative readiness response at the configured path', async (t) => {
  const { server, run, port } = await launcher(t);
  let status = 200;
  let ready = true;
  server.on('request', (req, res) => {
    res.writeHead(req.url === '/fixture-ready' ? status : 404);
    res.end(JSON.stringify({ ready }));
  });
  assert.equal((await run('status')).stdout.trim(), `http://127.0.0.1:${port}`);
  for ([status, ready] of [[503, true], [404, true], [200, false]]) {
    await assert.rejects(run('status'), { code: 1 });
  }
});

test('stop refuses an untracked listener, even when it is unhealthy', async (t) => {
  const { server, run } = await launcher(t);
  server.on('request', (_, res) => res.writeHead(503).end());
  await assert.rejects(run('stop'), { code: 1 });
  assert.ok(server.listening);
  await new Promise((resolveClose) => server.close(resolveClose));
  await run('stop');
});

test('a bound but non-listening port is not free for stop or start', async (t) => {
  const held = new BoundSocket({ host: '127.0.0.1' });
  t.after(() => held.close());
  const { dir, run } = commands(t, held.address().port);
  symlinkSync(process.execPath, join(dir, 'pnpm'));
  writeFileSync(join(dir, 'run'), 'process.exit(0)');
  // Some kernels time out on connect instead of returning ECONNREFUSED. Keep the real bind occupied.
  writeFileSync(join(dir, 'refused.cjs'), `
    const net = require('node:net');
    net.connect = () => {
      const s = new net.Socket();
      queueMicrotask(() => s.destroy(Object.assign(new Error(), { code: 'ECONNREFUSED' })));
      return s;
    };
  `);
  const env = { NODE_OPTIONS: '--require=./refused.cjs' };
  await assert.rejects(run('stop', env), { code: 1 });
  await assert.rejects(run('start', env), { code: 1 });
});

test('stop and the exiting launcher both preserve a replacement PID marker', async (t) => {
  const { dir, server, run } = await launcher(t);
  await new Promise((done) => server.close(done));
  symlinkSync(process.execPath, join(dir, 'pnpm'));
  writeFileSync(join(dir, 'run'), `
    const fs = require('node:fs');
    process.on('SIGTERM', () => {
      fs.writeFileSync('.data/app.pid', '123 replacement');
      process.exit(0);
    });
    fs.writeFileSync('ready', '1');
    setTimeout(() => process.exit(1), 8000);
  `);
  const running = run('start');
  const pidFile = join(dir, '.data/app.pid');
  for (let i = 0; i < 100 && !(existsSync(pidFile) && existsSync(join(dir, 'ready'))); i++) {
    await new Promise((done) => setTimeout(done, 20));
  }
  const [start, stop] = await Promise.allSettled([running, run('stop')]);
  assert.equal(start.status, 'fulfilled');
  assert.equal(stop.status, 'rejected');
  assert.equal(readFileSync(pidFile, 'utf8'), '123 replacement');
});

test('stop retains a stubborn PID and clears it only after a verified exit', async (t) => {
  const { dir, server, run } = await launcher(t);
  await new Promise((resolveClose) => server.close(resolveClose));
  const child = spawn(process.execPath, ['-e', 'process.once("SIGTERM", () => {}); setInterval(() => {}, 1000); console.log("up")']);
  t.after(() => { if (!child.signalCode) child.kill('SIGKILL'); });
  await once(child.stdout, 'data');
  const started = execFileSync('ps', ['-o', 'lstart=', '-p', String(child.pid)], { encoding: 'utf8' }).replace(/\n$/, '').replace(/ +/g, '_');
  mkdirSync(join(dir, '.data'));
  const pidFile = join(dir, '.data/app.pid');
  writeFileSync(pidFile, `${child.pid} ${started}\n`);
  await assert.rejects(run('stop'), { code: 1 });
  assert.ok(existsSync(pidFile));
  await run('stop');
  assert.equal(child.signalCode, 'SIGTERM');
  assert.ok(!existsSync(pidFile));
});

test('website scripts run through Node without shell syntax and preserve overrides', (t) => {
  const dir = fixture(t);
  const cwd = join(dir, 'apps/web');
  const next = join(cwd, 'node_modules/next');
  mkdirSync(next, { recursive: true });
  writeFileSync(join(dir, 'app.json'), JSON.stringify({ webPort: 4321 }));
  writeFileSync(join(next, 'package.json'), JSON.stringify({ bin: { next: 'cli.cjs' } }));
  writeFileSync(join(next, 'cli.cjs'), 'console.log(JSON.stringify([process.env.PORT, ...process.argv.slice(2)]))');
  for (const command of ['dev', 'start']) {
    const [node, script, action] = web.scripts[command].split(' ');
    assert.equal(node, 'node');
    assert.equal(action, command);
    copyFileSync(join(root, 'apps/web', script), join(cwd, script));
    for (const PORT of ['', '4567']) {
      const args = [script, command, '--port', '4568'];
      const output = execFileSync(process.execPath, args, { cwd, env: { PORT }, encoding: 'utf8' });
      assert.deepEqual(JSON.parse(output), [PORT || '4321', command, '--port', '4568']);
    }
  }
});

test('the website metadata defaults to the independent site port', () => {
  const cwd = join(root, 'apps/web');
  const env = { PATH: process.env.PATH };
  const url = execFileSync(process.execPath, ['-e', 'import("./lib/site.ts").then(({site}) => console.log(site.url))'], { cwd, env, encoding: 'utf8' });
  assert.equal(url.trim(), 'http://localhost:4104');
});

test('environment files and temporary pulls stay ignored; examples remain trackable', () => {
  for (const prefix of ['', 'apps/docs/', 'apps/web/']) {
    const paths = ['.env', '.env.production.local', '.env-pull.abc', '.env.example'].map(name => prefix + name);
    const ignored = execFileSync('git', ['check-ignore', '--no-index', ...paths], { cwd: root, encoding: 'utf8' });
    assert.deepEqual(ignored.trim().split('\n'), paths.slice(0, -1));
  }
});
