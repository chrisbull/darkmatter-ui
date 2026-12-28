import { mkdirSync, writeFileSync } from 'node:fs';
import manifest from '../app.json' with { type: 'json' };
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { registryItemSchema, registrySchema } from 'shadcn/schema';
import { registryIndex, version, packageMetadata } from './items.mjs';
const origin = `http://127.0.0.1:${manifest.port}`;
const index = registryIndex(origin);
registrySchema.parse(index);
const dir = new URL(`../apps/docs/public/r/${version}/`, import.meta.url);
mkdirSync(dir, { recursive: true });
writeFileSync(new URL('../../registry.json', dir), JSON.stringify(index));
for (const item of index.items) {
  registryItemSchema.parse(item);
  writeFileSync(new URL(`${item.name}.json`, dir), JSON.stringify(item));
}
writeFileSync(new URL('package.json', dir), JSON.stringify(packageMetadata(origin)));
execFileSync('pnpm', ['pack', '--out', fileURLToPath(new URL('controls.tgz', dir))], {
  cwd: new URL('../packages/react/', import.meta.url),
});
