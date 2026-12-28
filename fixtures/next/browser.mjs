import { test as base, expect } from '@playwright/test';
import { diagnostics } from './diagnostics.mjs';

export { expect };
export const test = base.extend({
  page: async ({ page }, use) => {
    const messages = diagnostics(page);
    await use(page);
    expect(messages).toEqual([]);
  },
});
