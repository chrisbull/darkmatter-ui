import { snippet } from '../../apps/docs/snippet.mjs';
import assert from 'node:assert/strict';
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  cli,
  fixture,
  initialize,
  local,
  production,
  prefix,
  root,
  run,
  withConsumer,
} from './consumer.mjs';

export const withNext = (ready) => withConsumer(async (cwd, { server, origin, items }) => {
  initialize(cwd, origin);
  copyFileSync(join(fixture, 'page.tsx'), join(cwd, 'app/page.tsx'));
  mkdirSync(join(cwd, 'app/resources'), { recursive: true });
  copyFileSync(join(fixture, 'resources.tsx'), join(cwd, 'app/resources/page.tsx'));
  // Build and exercise the documented mounts against installed files, not workspace imports.
  mkdirSync(join(cwd, 'app/records'), { recursive: true });
  const directory = join(root, 'apps/docs/examples');
  for (const file of readdirSync(directory)) {
    const route = join(cwd, 'app', 'examples', file.replace('.tsx', ''));
    mkdirSync(route, { recursive: true });
    const example = readFileSync(join(directory, file), 'utf8');
    // The combined records page owns one container, so compose the raw examples there.
    if (file === 'record-composer.tsx' || file === 'record-inspector.tsx') {
      writeFileSync(join(cwd, 'app/records', file),
        example.replaceAll('../../../registry/blocks/', '../../widgets/darkmatter/'));
    }
    const source = snippet(example, '../../widgets');
    writeFileSync(join(route, 'page.tsx'), source);
  }
  const records = readFileSync(join(root, 'apps/docs/app/docs/records.tsx'), 'utf8');
  writeFileSync(
    join(cwd, 'app/records/page.tsx'),
    records.replaceAll('../../examples/', './'),
  );
  mkdirSync(join(cwd, 'app/record-host'), { recursive: true });
  copyFileSync(join(fixture, 'record-host.tsx'), join(cwd, 'app/record-host/page.tsx'));
  mkdirSync(join(cwd, 'app/admin-host'), { recursive: true });
  copyFileSync(join(fixture, 'admin-host.tsx'), join(cwd, 'app/admin-host/page.tsx'));
  mkdirSync(join(cwd, 'app/host'), { recursive: true });
  copyFileSync(join(fixture, 'host.tsx'), join(cwd, 'app/host/page.tsx'));
  await run('pnpm', ['install', '--ignore-scripts'], cwd);
  await run(
    cli,
    ['add', `${origin}${prefix}workspace.json`, `${origin}${prefix}data-table.json`, '--yes'],
    cwd,
  );
  const optional = ['workspace-setup', 'settings', 'members', 'audit-log'];
  for (const file of [
    ...optional.map((name) => name + '.tsx'),
    'admin-ui.tsx',
    'admin.css',
    'admin.css.d.ts',
  ])
    assert.ok(!existsSync(join(cwd, 'widgets/darkmatter', file)), `Unexpected optional file: ${file}`);
  await run(cli, ['add', ...optional.map((name) => `${origin}${prefix}${name}.json`), '--yes'], cwd);
  const modules = join(cwd, 'node_modules');
  for (const name of ['@darkmatter-ui/react', 'next', 'react', 'lucide-react', '@dnd-kit/core'])
    local(modules, join(modules, name));
  for (const item of items.values())
    for (const file of item.files.filter(file => file.target.startsWith('@components/')))
      assert.ok(
        readFileSync(join(cwd, file.target.replace('@components', 'widgets')), 'utf8').length > 0,
        file.target,
      );
  assert.equal(
    readFileSync(join(cwd, 'app/page.tsx'), 'utf8'),
    readFileSync(join(fixture, 'page.tsx'), 'utf8'),
  );
  await production(cwd, server, origin, () => ready(origin));
});
