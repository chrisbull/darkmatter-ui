import { candidate } from './source.mjs';
import { readFileSync, lstatSync } from 'node:fs';
import { unpack, verifyPack } from './archive.mjs';
import { inspect, read, safePath } from './safety.mjs';
import { checkedText, requireSafe, verifyTree } from './tree.mjs';

const source = path => checkedText('.', path);
const json = path => JSON.parse(source(path));

function notices(pkg) {
  const notice = source('packages/react/NOTICES.md').toString();
  const dependencies = Object.entries(pkg.dependencies);
  requireSafe(dependencies.length === 13);
  for (const [name, pin] of dependencies) {
    requireSafe(/^(?:@radix-ui\/react-[a-z-]+|lucide-react)$/.test(name) && /^\d+\.\d+\.\d+$/.test(pin));
    const base = `packages/react/node_modules/${name}`;
    const installed = JSON.parse(readFileSync(`${base}/package.json`));
    const license = readFileSync(`${base}/LICENSE`, 'utf8');
    requireSafe(installed.name === name && installed.version === pin && license.includes('MIT License'));
    if (name === 'lucide-react') requireSafe(license.includes('ISC License') && license.includes('Feather'));
    requireSafe(notice.includes(`${name}@${pin}`) && notice.includes(license));
  }
}

function checkPack(bytes) {
  const files = unpack(bytes);
  const list = source('release/packed.txt').toString().trim().split('\n');
  verifyPack(files, list, path => source(`packages/react/${path}`));
  return files.size;
}

async function check() {
  candidate();
  const pkg = json('packages/react/package.json');
  notices(pkg);
  const drag = '@dnd-kit/core';
  const pin = json('registry/package.json').dependencies[drag];
  const base = `registry/node_modules/${drag}`;
  const installed = JSON.parse(readFileSync(`${base}/package.json`));
  const license = readFileSync(`${base}/LICENSE`, 'utf8').trim();
  const inventory = source('docs/release.md').toString();
  requireSafe(installed.name === drag && installed.version === pin && installed.license === 'MIT');
  requireSafe(license.startsWith('MIT License') && inventory.includes(`${drag}@${pin}`) && inventory.includes(license));
  const { version, registryIndex, packageMetadata } = await import('../registry/items.mjs');
  requireSafe(/^\d+\.\d+\.\d+$/.test(version));
  const origin = `http://127.0.0.1:${json('app.json').port}`;
  const index = registryIndex(origin);
  const prefix = `r/${version}/`;
  const root = 'apps/docs/public';
  for (const dir of ['apps', 'apps/docs', root]) requireSafe(lstatSync(dir).isDirectory());
  const bytes = read(root, prefix + 'controls.tgz');
  const count = checkPack(bytes);
  const expected = new Map([[prefix + 'controls.tgz', bytes]]);
  function payload(path, data) {
    const body = JSON.stringify(data);
    requireSafe(safePath(path) && !expected.has(path));
    inspect(path);
    inspect(body);
    expected.set(path, Buffer.from(body));
  }
  payload('registry.json', index);
  payload(prefix + 'package.json', packageMetadata(origin));
  for (const item of index.items) {
    for (const file of item.files) {
      if (file.path.startsWith('registry/templates/') || file.path === 'packages/react/darkmatter.md') {
        const targets = {
          'registry/templates/layout.tsx': 'app/layout.tsx',
          'registry/templates/navigation.tsx': 'app/navigation.tsx',
          'registry/templates/overview.tsx': 'app/page.tsx',
          'registry/templates/list.tsx': 'app/list/page.tsx',
          'registry/templates/detail.tsx': 'app/detail/page.tsx',
          'registry/templates/settings.tsx': 'app/settings/page.tsx',
          'packages/react/darkmatter.md': 'darkmatter.md',
        };
        requireSafe(targets[file.path] === file.target && file.content === source(file.path).toString());
        continue;
      }
      requireSafe(/^registry\/blocks\/[a-z-]+\.(?:tsx?|css|css\.d\.ts)$/.test(file.path));
      requireSafe(file.target === '@components/darkmatter/' + file.path.split('/').at(-1));
      requireSafe(file.content === source(file.path).toString());
    }
    payload(prefix + item.name + '.json', item);
  }
  verifyTree(root, expected);
  console.log(`Verified ${count} packed files, ${index.items.length} items, index and metadata; nothing published.`);
}

check().catch(() => {
  console.error('Release check failed; review local inputs and rebuild.');
  process.exitCode = 1;
});
