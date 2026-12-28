import { existsSync, readFileSync } from 'node:fs';
import { expect, test } from 'vitest';

test('ships typed ESM and opt-in CSS without bundling React or requiring a framework', () => {
  const file = new URL('../packages/react/package.json', import.meta.url);
  const pkg = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : {};
  expect(pkg).toMatchObject({
    name: '@darkmatter-ui/react', private: true, type: 'module',
    peerDependencies: { react: '^19.0.0', 'react-dom': '^19.0.0' },
    exports: {
      '.': { import: expect.stringMatching(/\.js$/), types: expect.stringMatching(/\.d\.ts$/) },
      './styles.css': { types: expect.stringMatching(/\.d\.ts$/), default: expect.stringMatching(/\.css$/) },
    },
    sideEffects: ['**/*.css'],
  });
  expect(Object.keys(pkg.dependencies).filter(name => /^(?:react|react-dom|next|tailwindcss|@animate-ui\/.+)$/.test(name))).toEqual([]);
});
