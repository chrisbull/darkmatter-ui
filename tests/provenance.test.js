import { existsSync, readFileSync } from 'node:fs';
import { expect, test } from 'vitest';

// Snapshot of the source directory, not a dependency on a sibling checkout.
const adapt = [
  'alert', 'avatar', 'badge', 'breadcrumb', 'button', 'calendar', 'card', 'empty',
  'input', 'kbd', 'label', 'pagination', 'scroll-area', 'separator', 'skeleton',
  'spinner', 'table', 'textarea',
];
const replace = [
  'alert-dialog', 'checkbox', 'collapsible', 'dialog', 'dropdown-menu', 'popover',
  'progress', 'radio-group', 'select', 'sheet', 'switch', 'tabs', 'toggle',
  'toggle-group', 'tooltip',
];

const file = new URL('../PROVENANCE.md', import.meta.url);
const text = existsSync(file) ? readFileSync(file, 'utf8') : '';
const rows = text.split('\n')
  .filter(line => /^\|\s*`?[^|]+\.tsx/.test(line))
  .map(line => line.split('|').slice(1, -1).map(cell => cell.trim().replaceAll('`', '')));

test('maps each source exactly once to its control or the editable sidebar block', () => {
  const expected = [...adapt, ...replace].map(name => {
    const family = name.split('-').map(word => word[0].toUpperCase() + word.slice(1)).join('');
    return [`${name}.tsx`, family];
  });
  expected.push(['sidebar.tsx', 'sidebar']);
  expect(rows.map(([source, target]) => [source, target]).sort()).toEqual(expected.sort());
});

test('flags exactly the 15 direct Animate UI imports for replacement', () => {
  const flagged = rows.filter(([, , action]) => action === 'Replace');
  expect(flagged.map(([source]) => source).sort()).toEqual(replace.map(name => `${name}.tsx`).sort());
});
