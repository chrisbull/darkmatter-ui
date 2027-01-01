import { expect, test } from 'vitest';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { blocks } from '../registry/items.mjs';

const inventory = readFileSync('fixtures/react/inventory.mjs', 'utf8');
const controls = [...inventory.matchAll(/const (?:foundations|product|shell) = `([^`]+)`/g)].flatMap((m) =>
  m[1].trim().split(/\s+/),
);
const slug = (name) => name.replace(/([a-z])([A-Z])/g, '$1-$2').toLowerCase();

test('one guide per installed family and editable block plus quick start', () => {
  expect(controls).toHaveLength(106);
  const expected = ['index', ...new Set([...controls.map(slug), ...blocks])];
  expect(readdirSync('apps/docs/content/docs').sort()).toEqual(expected.map((id) => `${id}.mdx`).sort());
  for (const id of expected) {
    const page = readFileSync(`apps/docs/content/docs/${id}.mdx`, 'utf8');
    expect(page).toMatch(/description: .{20}/);
    expect(page).toContain('## Keyboard');
    expect(page).toContain('## Props');
    expect(page).toContain('`');
  }
});

test('the catalog index and preview map cover the guide set exactly once', async () => {
  const { groups } = await import('../apps/docs/app/docs/catalog');
  expect(Object.values(groups).flat().sort()).toEqual(['index', ...new Set([...controls.map(slug), ...blocks])].sort());
  const examples = readFileSync('apps/docs/app/docs/previews.ts', 'utf8');
  for (const key of Object.values(groups).flat()) expect(examples).toContain(`../../examples/${key}'`);
  expect(readFileSync('apps/docs/app/docs/[[...slug]]/page.tsx', 'utf8')).toContain('source.getPage');
});

test('helper exports are demonstrated without counting them as extra families', () => {
  const examples = readdirSync('apps/docs/examples')
    .map((file) => readFileSync(`apps/docs/examples/${file}`, 'utf8'))
    .join('\n');
  const helpers = inventory.match(/const helpers = `([^`]+)`/)[1].split(/\s+/);
  for (const name of helpers) expect(examples, name).toContain(name);
});

test('each hook has typed parameters and a return shape in a guide', () => {
  const docs = readdirSync('apps/docs/content/docs')
    .map((file) => readFileSync(`apps/docs/content/docs/${file}`, 'utf8'))
    .join('\n');
  for (const name of inventory
    .match(/const helpers = `([^`]+)`/)[1]
    .split(/\s+/)
    .filter((n) => n.startsWith('use'))) {
    expect(
      docs.split('\n').some((line) => line.includes('`' + name) && /\([^:]+:.+\): \{.+:/.test(line)),
      name,
    ).toBe(true);
  }
});

test('copied pages take no props, include a theme and use one container outside shells', async () => {
  const { snippet } = await import('../apps/docs/snippet.mjs');
  for (const file of readdirSync('apps/docs/examples')) {
    const code = snippet(readFileSync('apps/docs/examples/' + file, 'utf8'));
    const shell = ['workspace.tsx', 'sidebar.tsx'].includes(file);
    expect(code.match(/<Container>/g) ?? [], file).toHaveLength(shell ? 0 : 1);
    expect(code, file).toMatch(/<ThemeProvider[ >]/);
    expect(code, file).toMatch(/export default function \w+\(\)/);
  }
});

// The source-only review copy excludes apps/web.
test.skipIf(!existsSync('apps/web'))('website and package share the page geometry', () => {
  for (const path of [
    'packages/react/src/styles.css',
    'apps/web/app/base.css',
    'apps/docs/content/docs/container.mdx',
  ]) {
    const css = readFileSync(path, 'utf8').replace(/\s/g, '');
    expect(css.match(/--dm-page-width:[^;}]+/g), path).toEqual(['--dm-page-width:1240px']);
    expect(css.match(/--dm-page-gutter:[^;}]+/g), path).toEqual(['--dm-page-gutter:clamp(20px,4vw,60px)']);
    expect(css, path).toContain(
      '.dm-container{box-sizing:border-box;width:min(var(--dm-page-width),100%-2*var(--dm-page-gutter));margin-inline:auto;}',
    );
  }
});
