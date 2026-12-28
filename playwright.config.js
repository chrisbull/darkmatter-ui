import { defineConfig } from '@playwright/test';

export default defineConfig({
  workers: 2,
  globalSetup: './fixtures/setup.mjs',
  outputDir: '.data/browser-results',
  testMatch: '**/*.spec.js',
  projects: [
    { name: 'react', testDir: './fixtures/react' },
    { name: 'next', testDir: './fixtures/next' },
    { name: 'docs', testDir: './apps/docs', testIgnore: ['**/.next/**', '**/pixel*.spec.js'] },
    ...['chromium', 'firefox', 'webkit'].map((browserName) => ({
      name: `pixels-${browserName}`,
      testDir: './apps/docs',
      testMatch: browserName === 'chromium' ? 'pixel*.spec.js' : 'pixel.spec.js',
      use: { browserName, reducedMotion: 'reduce', actionTimeout: 5000 },
    })),
  ].filter(({ name }) =>
    !process.env.DM_SUITES || process.env.DM_SUITES.split(',').includes(name.startsWith('pixels-') ? 'docs' : name),
  ),
});
