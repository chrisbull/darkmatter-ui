import { test, expect } from 'vitest';
import { readFileSync } from 'node:fs';

const json = path => JSON.parse(readFileSync(path, 'utf8'));
test('Turbo runs the root unit suite and strict lint across the checkout', () => {
  const { scripts } = json('package.json');
  expect(json('turbo.json').tasks).toMatchObject({ '//#lint': {}, '@private/blocks#test': {} });
  expect(scripts.test).toContain('vitest run');
  expect(scripts.lint).toMatch(/oxlint .*--deny-warnings \.$/);
  expect(json('registry/package.json').scripts.test).toContain('vitest run');
});

test('local CI overrides inherited focused browser selection', () => {
  const { ci } = json('package.json').scripts;
  expect(ci).toContain('DM_SUITES=react,next,docs pnpm exec playwright test');
});
