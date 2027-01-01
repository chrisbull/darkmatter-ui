import { expect, test } from '@playwright/test';
import { mkdir, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { measure } from './pixel-geometry.js';
import { examples, opened } from './pixel-contracts.js';

// Chromium exposes real tab zoom only to extensions. Use a temporary profile and
// an empty, permissionless service worker, never a locally installed browser.
test('native zoom: dashboard, select and open filter panel at 100%, 125%, 150%, 200%', async ({ playwright }, info) => {
  test.setTimeout(90000);
  const { chromium } = playwright;
  const temp = info.outputPath('native-zoom');
  const extension = join(temp, 'extension');
  const cleanup = new AsyncDisposableStack();
  try {
    await mkdir(extension, { recursive: true });
    cleanup.defer(() => rm(temp, { recursive: true, force: true }));
    await writeFile(join(extension, 'manifest.json'), JSON.stringify({
      manifest_version: 3, name: 'Tab zoom test', version: '1.0', background: { service_worker: 'zoom.js' },
    }));
    await writeFile(join(extension, 'zoom.js'), 'chrome.runtime.onInstalled.addListener(() => {});');
    const context = await chromium.launchPersistentContext(join(temp, 'profile'), {
      channel: 'chromium', viewport: null, reducedMotion: 'reduce', colorScheme: 'light',
      args: ['--window-size=1440,1000', `--disable-extensions-except=${extension}`, `--load-extension=${extension}`],
    });
    cleanup.defer(() => context.close());
    const [page] = context.pages();
    await page.goto(`${process.env.DOCS_URL}/docs/select`);
    const worker = context.serviceWorkers()[0] ?? await context.waitForEvent('serviceworker', { timeout: 10000 });
    const [width, dpr] = await page.evaluate(() => [innerWidth, devicePixelRatio]);
    // page.screenshot clips the physical surface to the zoomed CSS viewport.
    const capture = process.env.PIXEL_SHOTS && await context.newCDPSession(page);
    for (const zoom of [1, 1.25, 1.5, 2]) {
      const actual = await worker.evaluate(async factor => {
        const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
        await chrome.tabs.setZoom(tab.id, factor);
        return chrome.tabs.getZoom(tab.id);
      }, zoom);
      expect(actual).toBeCloseTo(zoom);
      for (const id of ['select', 'view-toolbar', 'metric-card', 'sortable-header', 'time-series-chart']) {
        await page.goto(`${process.env.DOCS_URL}/docs/${id}`);
        await page.waitForFunction(([w, d, z]) =>
          Math.abs(innerWidth * z - w) < 3 && Math.abs(devicePixelRatio - d * z) < 0.02, [width, dpr, zoom]);
        const stage = page.locator(`[data-example="${id}"] .guide-stage`);
        await stage.evaluate(el => el.scrollIntoView({ block: 'center' }));
        for (const selector of examples[id]) await expect(stage.locator(selector).first()).toBeVisible();
        const overlay = id === 'view-toolbar';
        if (overlay) await stage.getByRole('button', { name: 'Filter', exact: true }).click();
        const surface = overlay ? page.locator(opened[id]) : stage;
        await expect(surface).toBeInViewport();
        expect(await surface.evaluate(measure, { theme: 'light', overlay }), `${id} at ${zoom}`).toEqual([]);
        if (capture) {
          const dir = join(process.env.PIXEL_SHOTS, 'chromium', id);
          const { data } = await capture.send('Page.captureScreenshot');
          const png = Buffer.from(data, 'base64');
          expect(png.readUInt32BE(16), 'uncropped PNG width').toBeGreaterThanOrEqual(width * dpr - 1);
          await mkdir(dir, { recursive: true });
          await writeFile(join(dir, `light-native-${zoom * 100}pct-${overlay ? 'open' : 'rest'}.png`), png);
        }
        if (['metric-card', 'sortable-header', 'time-series-chart'].includes(id)) {
          await page.emulateMedia({ colorScheme: 'dark' });
          await expect(stage.locator('.dm-ui').first()).toHaveCSS('color-scheme', 'dark');
          if (id === 'time-series-chart') {
            await stage.getByRole('slider').press('End');
            await expect(stage.locator('.dm-series-tip')).toBeInViewport({ ratio: 1 });
          }
          expect(await stage.evaluate(measure, { theme: 'dark' }), `${id} dark at ${zoom}`).toEqual([]);
          if (capture) {
            const { data } = await capture.send('Page.captureScreenshot');
            await writeFile(join(process.env.PIXEL_SHOTS, 'chromium', id, `dark-native-${zoom * 100}pct.png`), Buffer.from(data, 'base64'));
          }
          await page.emulateMedia({ colorScheme: 'light' });
        }
      }
    }
  } finally {
    await cleanup.disposeAsync();
  }
});
