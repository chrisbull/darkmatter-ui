import { readFileSync } from 'node:fs';
import manifest from './package.json' with { type: 'json' };
import controls from '../packages/react/package.json' with { type: 'json' };

export const version = '0.2.0';
export const compatible = '^0.2.0';
export const templates = {
  'app-shell': { 'layout.tsx': 'app/layout.tsx', 'navigation.tsx': 'app/navigation.tsx' },
  'overview-page': { 'overview.tsx': 'app/page.tsx' },
  'list-page': { 'list.tsx': 'app/list/page.tsx' },
  'detail-page': { 'detail.tsx': 'app/detail/page.tsx' },
  'settings-page': { 'settings.tsx': 'app/settings/page.tsx' },
  'app-starter': { 'darkmatter.md': 'darkmatter.md' },
};
export const blocks = [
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
  ...Object.keys(templates),
];
const graph = new Map([
  ...Object.entries(templates).map(([name, files]) => [name, [Object.keys(files),
    name === 'app-starter' ? Object.keys(templates).filter(key => key !== name) : []]]),
  ['admin-ui', [['admin-ui.tsx', 'admin.css', 'admin.css.d.ts'], ['block-styles']]],
  ['workspace-setup', [['workspace-setup.tsx'], ['admin-ui']]],
  ['settings', [['settings.tsx'], ['admin-ui']]],
  ['members', [['members.tsx'], ['admin-ui', 'data-table']]],
  ['audit-log', [['audit-log.tsx'], ['admin-ui', 'data-table']]],
  ['block-styles', [['blocks.css', 'blocks.css.d.ts'], []]],
  ['record-fields', [['record-fields.tsx'], ['block-styles']]],
  ['record-composer', [['record-composer.tsx'], ['record-fields']]],
  ['record-inspector', [['record-inspector.tsx'], ['record-composer']]],
  ['drag', [['drag.ts'], []]],
  ['issue-tools', [['issue-tools.tsx'], ['record-inspector', 'drag']]],
  ['sidebar', [['sidebar.tsx'], ['block-styles']]],
  ['command-menu', [['command-menu.tsx'], ['block-styles']]],
  ['issue-list', [['issue-list.tsx'], ['issue-tools']]],
  ['issue-board', [['issue-board.tsx'], ['issue-tools']]],
  ['inbox', [['inbox.tsx'], ['block-styles']]],
  ['view-toolbar', [['view-toolbar.tsx', 'view-query.ts'], ['block-styles']]],
  ['data-table', [['data-table.tsx'], ['view-toolbar', 'drag']]],
  [
    'workspace',
    [
      ['workspace.tsx', 'sample.ts'],
      ['sidebar', 'command-menu', 'issue-list', 'issue-board', 'inbox', 'view-toolbar'],
    ],
  ],
]);
export function item(name, base) {
  const [sources, requires] = graph.get(name);
  return {
    $schema: 'https://ui.shadcn.com/schema/registry-item.json',
    name,
    type: blocks.includes(name) ? 'registry:block' : 'registry:item',
    dependencies: [
      `@darkmatter-ui/react@${compatible}`,
      `lucide-react@${controls.dependencies['lucide-react']}`,
      ...(['issue-tools', 'data-table'].includes(name) ? [`@dnd-kit/core@${manifest.dependencies['@dnd-kit/core']}`] : []),
    ],
    registryDependencies: requires.map((id) => new URL(`${id}.json`, base).href),
    files: sources.map((file) => templates[name] ? {
      path: file === 'darkmatter.md' ? 'packages/react/darkmatter.md' : 'registry/templates/' + file,
      type: 'registry:file',
      target: templates[name][file],
      content: readFileSync(new URL(file === 'darkmatter.md' ? '../packages/react/darkmatter.md' : './templates/' + file, import.meta.url), 'utf8'),
    } : ({
      path: `registry/blocks/${file}`,
      type: 'registry:file',
      target: `@components/darkmatter/${file}`,
      content: readFileSync(new URL(`./blocks/${file}`, import.meta.url), 'utf8'),
    })),
  };
}
export function registry(origin) {
  const base = new URL(`/r/${version}/`, origin);
  return new Map(Array.from(graph.keys(), (name) => [`${base.pathname}${name}.json`, item(name, base)]));
}

export function registryIndex(origin) {
  return {
    $schema: 'https://ui.shadcn.com/schema/registry.json',
    name: '@darkmatter-ui',
    homepage: origin,
    items: [...registry(origin).values()],
  };
}

export function packageMetadata(origin) {
  const {
    name,
    version: release,
    dependencies,
    peerDependencies,
  } = controls;
  return {
    name,
    'dist-tags': { latest: release },
    versions: {
      [release]: {
        name,
        version: release,
        dependencies,
        peerDependencies,
        bin: controls.bin,
        dist: { tarball: new URL(`/r/${version}/controls.tgz`, origin).href },
      },
    },
  };
}
