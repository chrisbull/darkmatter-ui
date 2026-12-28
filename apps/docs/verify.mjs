import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { createServer } from 'node:net';
import { join } from 'node:path';
import assert from 'node:assert/strict';
import { setTimeout as delay } from 'node:timers/promises';
const dir = import.meta.dirname;
export async function withDocs(ready) {
  const loopback = '127.0.0.1';
  const socket = createServer().listen(0, loopback);
  await once(socket, 'listening');
  const port = String(socket.address().port);
  await new Promise((resolve) => socket.close(resolve));
  const origin = `http://${loopback}:${port}`;
  const env = { ...process.env, NEXT_TELEMETRY_DISABLED: '1', DOCS_URL: origin };
  const dev = !ready;
  const server = spawn(
    join(dir, 'node_modules/.bin/next'),
    [...(dev ? ['dev', '--webpack'] : ['start']), '--hostname', loopback, '--port', port],
    { cwd: dir, stdio: 'inherit', env },
  );
  try {
    const signal = AbortSignal.timeout(60000);
    while (!signal.aborted && server.exitCode === null) {
      try {
        await fetch(origin + '/docs', { signal });
        break;
      } catch {
        await delay(100);
      }
    }
    assert.ok(!signal.aborted && server.exitCode === null, 'No docs server');
    if (dev) {
      for (const path of ['/', '/docs', '/docs/record-inspector']) {
        const res = await fetch(origin + path);
        assert.ok(res.ok, path);
        assert.ok((await res.text()).includes(path === '/' ? 'dmx-root' : 'Live preview'));
        console.log('Cold dev OK', path);
      }
    } else {
      await ready(origin);
    }
  } finally {
    if (server.exitCode === null) {
      server.kill();
      await once(server, 'exit');
    }
  }
}
if (process.argv.includes('--dev')) await withDocs();
