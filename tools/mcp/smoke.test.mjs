import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { snippet } from '../../apps/docs/snippet.mjs';
import { blocks, templates, version } from '../../registry/items.mjs';
import app from '../../app.json' with { type: 'json' };
import root from '../../package.json' with { type: 'json' };
import controls from '../../packages/react/package.json' with { type: 'json' };

const source = path => readFileSync(new URL(`../../${path}`, import.meta.url), 'utf8');

test('project launcher uses a provisioned runtime without Node on PATH, or falls back to PATH', async t => {
  const config = JSON.parse(source('.mcp.json')).mcpServers['darkmatter-ui'];
  assert.deepEqual(config, { type: 'stdio', command: './run.sh', args: ['mcp'] });
  const local = existsSync(new URL('../../.data/runtime/bin/node', import.meta.url));
  const client = new Client({ name: 'launcher-test', version: '1' });
  t.after(() => client.close());
  await client.connect(new StdioClientTransport({
    command: config.command,
    args: config.args,
    cwd: fileURLToPath(new URL('../../', import.meta.url)),
    env: { PATH: local ? '/usr/bin:/bin' : `${dirname(process.execPath)}:/usr/bin:/bin` },
  }));
  assert.equal((await client.listTools()).tools.length, 3);
});

test('catalog over stdio from outside the project root', async t => {
  const client = new Client({ name: 'catalog-test', version: '1' });
  t.after(() => client.close());
  await client.connect(new StdioClientTransport({
    command: process.execPath,
    args: [fileURLToPath(new URL('./server.mjs', import.meta.url))],
    cwd: import.meta.dirname,
  }));
  const { tools } = await client.listTools();
  assert.deepEqual(tools.map(tool => tool.name).sort(), ['get_component', 'get_installation', 'search_components']);
  assert.ok(tools.every(tool => tool.annotations.readOnlyHint && !tool.annotations.openWorldHint));
  const call = (name, args) => client.callTool({ name, arguments: args });
  async function text(name, args) {
    const result = await call(name, args);
    assert.ok(!result.isError, result.content[0].text);
    assert.ok(result.content[0].text.length <= 24000);
    return result.content[0].text;
  }
  const search = async args => JSON.parse(await text('search_components', args));
  const all = await search({});
  assert.equal(new Set(all.map(item => item.id)).size, 125);
  assert.equal(all.filter(item => item.kind === 'control').length, 105);
  assert.deepEqual(all.filter(item => item.kind === 'block').map(item => item.id).sort(), [...blocks].sort());
  assert.ok((await search({ query: ' Issue Board ' })).some(item => item.id === 'issue-board'));
  for (const id of ['metric-card', 'sortable-header', 'time-series-chart']) {
    assert.ok((await search({ query: id })).some(item => item.id === id && item.kind === 'control'));
  }
  assert.deepEqual(await search({ query: 'absent-slug' }), []);
  for (const { id, kind } of all) {
    const detail = await text('get_component', { id });
    assert.ok(detail.includes(source(`apps/docs/content/docs/${id}.mdx`).trim()), id);
    assert.ok(detail.includes(snippet(source(`apps/docs/examples/${id}.tsx`)).trim()), id);
    assert.ok(!detail.includes('../../../registry/blocks/'));
    if (Object.hasOwn(templates, id)) {
      assert.match(detail, /installed files/);
      assert.doesNotMatch(detail, /Paste into app|custom components directory/);
    } else if (kind === 'block') {
      assert.match(detail, /Adjust \.\.\/components\/darkmatter if you use a custom components directory/);
      assert.ok(detail.includes('../widgets/darkmatter'), id);
    } else {
      assert.doesNotMatch(detail, /custom components directory|\.\.\/widgets\/darkmatter/);
    }
    const install = await text('get_installation', { id });
    const origin = `http://127.0.0.1:${app.port}`;
    assert.ok(install.includes(`@darkmatter-ui:registry=${origin}/local-npm/`));
    assert.ok(install.includes(`import '${controls.name}/styles.css';`));
    assert.ok(install.includes(kind === 'block'
      ? `pnpm dlx shadcn@${root.devDependencies.shadcn} add ${origin}/r/${version}/${id}.json`
      : `pnpm add ${controls.name}@${controls.version}`));
  }
  for (const name of ['get_component', 'get_installation']) {
    for (const id of ['index', 'block-styles', 'constructor', '../package.json', 'unknown', 'BUTTON', '']) {
      assert.equal((await call(name, { id })).isError, true);
    }
  }
  assert.equal((await call('search_components', { query: 'a'.repeat(201) })).isError, true);
});
