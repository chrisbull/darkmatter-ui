import { fileURLToPath } from 'node:url';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { parse } from 'yaml';
import { z } from 'zod';
import { groups } from '../../apps/docs/app/docs/catalog.ts';
import { snippet, templateUsage } from '../../apps/docs/snippet.mjs';
import { blocks, templates, version } from '../../registry/items.mjs';
import { checkedText } from '../../release/tree.mjs';
import app from '../../app.json' with { type: 'json' };
import root from '../../package.json' with { type: 'json' };
import controls from '../../packages/react/package.json' with { type: 'json' };

// Resolve only catalog-owned names at startup. Requests never reach the filesystem.
const checkout = fileURLToPath(new URL('../../', import.meta.url));
const read = path => checkedText(checkout, `apps/docs/${path}`).toString();
const catalog = new Map();
for (const [group, ids] of Object.entries(groups)) {
  for (const id of ids) {
    if (id === 'index') continue;
    if (!/^[a-z0-9-]+$/.test(id) || catalog.has(id)) throw Error('Invalid catalog ID');
    const guide = read(`content/docs/${id}.mdx`);
    const { title, description } = parse(guide.split('---', 3)[1]);
    const kind = blocks.includes(id) ? 'block' : 'control';
    const summary = { id, title, kind, group, description };
    const example = snippet(read(`examples/${id}.tsx`));
    catalog.set(id, { summary, guide, example });
  }
}

const layout = 'Every page has one Container. AppShell sizes it. Version 0.2.0 is a local release candidate. Start a new signed-in app with app-starter.';
const origin = `http://127.0.0.1:${app.port}`;
function installation({ id, kind }) {
  const block = kind === 'block';
  const command = block
    ? `pnpm dlx shadcn@${root.devDependencies.shadcn} add ${origin}/r/${version}/${id}.json`
    : `pnpm add ${controls.name}@${controls.version}`;
  return [
    'Use React 19 and TypeScript. Keep pnpm dev running in the kit checkout on this machine.',
    layout,
    block ? 'Initialize shadcn in a Next.js 16 App Router project with Tailwind 4 and components.json.' : '',
    `Add to the consuming project’s .npmrc:\n@darkmatter-ui:registry=${origin}/local-npm/`,
    `Run in the consuming project:\n${command}`,
    `Import once in your layout or entry file:\nimport '${controls.name}/styles.css';`,
  ].filter(Boolean).join('\n\n');
}

const server = new McpServer({ name: 'darkmatter-ui', version });
const annotations = { readOnlyHint: true, openWorldHint: false, destructiveHint: false, idempotentHint: true };
const byId = z.strictObject({ id: z.string().min(1).max(100) });
function reply(text, isError = false) {
  if (text.length > 24000) return reply('Result too large. Narrow your search.', true);
  return { content: [{ type: 'text', text }], isError };
}

server.registerTool('search_components', {
  description: 'Find controls and editable blocks by name, group or description. Omit query to list all IDs.',
  annotations,
  inputSchema: z.strictObject({ query: z.string().max(200).optional() }),
}, ({ query = '' }) => {
  const normalize = value => value.toLowerCase().replaceAll('-', ' ').trim();
  const needle = normalize(query);
  const matches = [...catalog.values()].map(item => item.summary)
    .filter(summary => Object.values(summary).some(value => normalize(value).includes(needle)));
  return reply(JSON.stringify(matches));
});

function lookup(name, description, render) {
  server.registerTool(name, { description, annotations, inputSchema: byId }, ({ id }) => {
    const item = catalog.get(id);
    return item ? reply(render(item)) : reply('Unknown component ID. Use search_components.', true);
  });
}
lookup('get_component', 'Read a guide and live preview source by exact catalog ID.',
  ({ summary, guide, example }) => {
    const template = templateUsage(summary.id, templates);
    const usage = template || (summary.kind === 'block'
      ? 'Paste into app/page.tsx. Adjust ../components/darkmatter if you use a custom components directory. For widgets, use ../widgets/darkmatter.'
      : 'Paste into app/page.tsx after loading the styles.');
    return `${guide}\n## ${template ? 'Preview' : 'app/page.tsx'}\n\n${layout}\n\n${usage}\n\n\`\`\`tsx\n${example}\n\`\`\``;
  });
lookup('get_installation', 'Show local installation instructions by exact catalog ID. Runs nothing.',
  ({ summary }) => installation(summary));

await server.connect(new StdioServerTransport());
