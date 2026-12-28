import { existsSync } from 'node:fs';
import { expect, test } from 'vitest';

test('drag preview clamps independently of collapse; invalid persisted sizes reset', async () => {
  expect(existsSync('packages/react/src/sidebar.ts')).toBe(true);
  const { clampWidth, readSidebar, sidebarBounds } = await import('../packages/react/src/sidebar.ts');
  expect(sidebarBounds).toEqual({ min: 192, max: 330, initial: 244, collapse: 48 });
  expect([47, 48, 192, 256.6, 500].map((n) => clampWidth(n, sidebarBounds))).toEqual([
    192, 192, 192, 257, 330,
  ]);
  for (const raw of [
    'null',
    '{',
    '{"width":222.5}',
    '{"width":331}',
    '{"width":0}',
    '{"folded":[false]}',
  ]) {
    expect(readSidebar(raw)).toEqual({ width: 244, pinned: true, folded: [] });
  }
  expect(readSidebar('{"width":256,"pinned":false,"folded":["A"],"other":1}')).toEqual({
    width: 256,
    pinned: false,
    folded: ['A'],
  });
});
