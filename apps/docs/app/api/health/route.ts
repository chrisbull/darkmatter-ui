import { readFile, stat } from 'node:fs/promises';
import { join } from 'node:path';
import { version } from '../../../../../registry/items.mjs';

async function catalogReady() {
  const root = process.cwd();
  const assets = join(root, 'public', 'r', version);
  const index = JSON.parse(await readFile(join(root, 'public/registry.json'), 'utf8'));
  if (index.name !== '@darkmatter-ui' || !index.items.some((item: { name: string }) => item.name === 'app-starter')) return false;

  const files = await Promise.all([
    stat(join(root, 'content/docs/index.mdx')),
    stat(join(assets, 'app-starter.json')),
    stat(join(assets, 'package.json')),
    stat(join(assets, 'controls.tgz')),
  ]);
  return files.every(file => file.isFile() && file.size > 0);
}

export async function GET() {
  const ready = await catalogReady().catch(() => false);
  return Response.json({ ready }, { status: ready ? 200 : 503, headers: { 'Cache-Control': 'no-store' } });
}
