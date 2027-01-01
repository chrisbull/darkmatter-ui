import { defineConfig } from 'vitest/config';

export default defineConfig({
  envDir: false,
  test: { include: ['tests/**/*.test.js'], maxWorkers: 2 },
});
