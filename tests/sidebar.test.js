import { existsSync } from 'node:fs';
import { expect, test, vi } from 'vitest';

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

test('starter navigation picks the closest whole-path match and keeps root exact', async () => {
  vi.doMock('next/navigation', () => ({ usePathname: () => '/settings/profile', useRouter: () => ({}) }));
  vi.doMock('next/link', () => ({ default: 'a' }));
  const { matchDestination, Navigation, PageBar } = await import('../registry/templates/navigation.tsx');
  const header = PageBar();
  const settings = Navigation({}).props.footer.props.children[0].props;
  expect(header.props.title).toBe('Settings');
  expect(header.props.icon.type).toBe(settings.icon.type);
  expect(settings.children.props['aria-current']).toBe('page');

  const items = ['/', '/list', '/list/archive'].map((href) => ({ href }));
  expect(matchDestination('/list/archive/42', items)).toBe(items[2]);
  expect(matchDestination('/list/archive', items)).toBe(items[2]);
  expect(matchDestination('/', items)).toBe(items[0]);
  expect(matchDestination('/listing', items)).toBeUndefined();
});
