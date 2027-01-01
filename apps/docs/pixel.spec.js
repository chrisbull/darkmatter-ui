import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { mkdir, mkdtemp, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { test, expect } from '@playwright/test';
import { groups } from './app/docs/catalog.ts';
import { blocks } from '../../registry/items.mjs';
import { examples, opened } from './pixel-contracts.js';
import { measure } from './pixel-geometry.js';

// On macOS a pre-existing Firefox profile can prevent headless startup. Give only
// this worker's Firefox child a disposable Core Foundation home.
if (process.platform === 'darwin') test.use({
  launchOptions: async ({ browserName }, use, { project }) => {
    if (browserName !== 'firefox') return use({});
    await mkdir(project.outputDir, { recursive: true });
    const home = await mkdtemp(join(project.outputDir, 'firefox-'));
    try {
      await use({ env: { ...process.env, CFFIXED_USER_HOME: home } });
    } finally {
      // macOS creates Downloads and Library with a deny-delete ACL in the new home.
      execFileSync('/bin/chmod', ['-RN', home]);
      await rm(home, { recursive: true, force: true });
    }
  },
});

// Compare the independent package + registry inventories with both the navigation
// and the visual contracts at collection time, even on a focused (-g) run.
const inventory = readFileSync(new URL('../../fixtures/react/inventory.mjs', import.meta.url), 'utf8');
const controls = [...inventory.matchAll(/const (?:foundations|product|shell) = `([^`]+)`/g)]
  .flatMap(([, names]) => names.trim().split(/\s+/))
  .map(name => name.replace(/([a-z])([A-Z])/g, '$1-$2').toLowerCase());
const ids = [...new Set([...controls, ...blocks])].sort();
assert.deepEqual(Object.values(groups).flat().sort(), ['index', ...ids].sort(), 'catalog inventory');
for (const id of ids) {
  assert.ok(examples[id]?.some(selector => /\[|:has-text|:text-is/.test(selector)),
    `Missing visual contract for ${id}`);
}
assert.deepEqual(Object.keys(examples).sort(), ids, 'stale visual contract');
for (const id of [...groups['Menus and overlays'], 'combobox', 'multi-select', 'date-picker',
  'date-range-picker', 'toast', 'command-menu', 'record-composer', 'record-inspector']) {
  assert.ok(opened[id]?.includes(':has'), `Missing open-state visual contract for ${id}`);
}

// Zoom approximation: preserve the physical desktop canvas while reducing the CSS
// viewport and increasing raster scale. This is not the browser's zoom command.
const profiles = [
  { name: 'phone', width: 360, height: 800, scale: 1, touch: true },
  { name: 'desktop', width: 1440, height: 1000, scale: 1, touch: false },
  ...[1.25, 1.5, 2].map(scale => ({
    name: `${scale * 100}pct`, width: Math.round(1440 / scale), height: Math.round(1000 / scale),
    scale, touch: scale === 1.5,
  })),
];

for (const { name, width, height, scale, touch } of profiles) {
  test.describe(name, () => {
    // Reuse the browser contexts, not the document, between examples. Set media
    // before navigation so even system-themed children paint the intended scheme.
    const pages = new Map();
    test.beforeAll(async ({ browser }) => {
      for (const theme of ['light', 'dark']) {
        const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: scale, hasTouch: touch, colorScheme: theme });
        pages.set(theme, page);
        await page.addInitScript(value => localStorage.setItem('docs:theme', value), theme);
      }
    });
    test.afterAll(async () => { for (const page of pages.values()) await page.close(); });
    for (const id of ids) {
      test(id, async ({ browserName }) => {
        for (const [theme, page] of pages) {
          await test.step(theme, async () => {
            const shot = async state => {
              if (process.env.PIXEL_SHOTS) await page.screenshot({
                path: join(process.env.PIXEL_SHOTS, browserName, id, `${theme}-${name}-${state}.png`),
                animations: 'disabled', caret: 'hide',
              });
            };
            await page.mouse.move(0, 0);
            expect((await page.goto(`${process.env.DOCS_URL}/docs/${id}`)).status()).toBe(200);
            // The manual preference is applied by a client effect, after hydration.
            await expect(page.locator('.guide')).toHaveAttribute('data-dm-theme', theme);
            const stage = page.locator(`[data-example="${id}"] .guide-stage`);
            await stage.evaluate(el => el.scrollIntoView({ block: 'center' }));
            const frame = ['workspace', 'sidebar', 'app-shell', 'app-sidebar', 'app-starter'].includes(id);
            const scope = frame ? stage.frameLocator('iframe') : page;
            const root = frame ? scope.locator('body') : stage;
            if (frame) await expect(stage.locator(`iframe[src="/preview/${id}"]`)).toBeVisible();
            for (const selector of examples[id]) {
              const part = root.locator(selector).first();
              await expect(part).toBeVisible();
              expect(await part.evaluate(el => el.checkVisibility({ opacityProperty: true })), selector).toBe(true);
            }
            await root.evaluate(() => document.fonts.ready.then(() => undefined));
            await shot('rest');
            expect(await root.evaluate(measure, { theme }), `${id} ${theme}`).toEqual([]);
            if (id === 'select') {
              const select = root.locator('select');
              for (const dir of ['ltr', 'rtl']) {
                await select.evaluate((el, value) => { el.dir = value; }, dir);
                await expect(select).toHaveCSS('direction', dir);
                // Negative control: move only the arrow into the label. Neither the
                // select's bounds nor its padding changes. Restore before capture.
                if (name === '125pct') {
                  const mutation = await page.addStyleTag({ content:
                    `.guide-stage select { background-position: ${dir === 'ltr' ? 'left' : 'right'} 12px center !important; }`,
                  });
                  try {
                    expect(await root.evaluate(measure, { theme })).toContainEqual(expect.stringContaining('chevron position'));
                  } finally {
                    await mutation.evaluate(el => el.remove());
                  }
                }
                expect(await root.evaluate(measure, { theme }), `select ${dir}`).toEqual([]);
                if (dir === 'rtl') await shot('rtl');
              }
              await select.evaluate(el => el.removeAttribute('dir'));
            }
            await checkStates(page, scope, root, id, theme, touch, shot);
          });
        }
      });
    }
  });
}

async function checkStates(page, scope, root, id, theme, touch, shot) {
  const filter = opened[id]?.startsWith('.dmx-builder-panel');
  const first = root.locator(`:is(button, input, select, textarea, .dm-link, .dm-scroll):not(:disabled):visible`).first();
  const trigger = filter ? root.locator('button[aria-label=Filter]') :
    ['multi-select', 'combobox'].includes(id) ? root.locator('[role=combobox]') : first;
  const opensOnFocus = ['tooltip', 'icon-button', 'hover-card'].includes(id);
  if (await trigger.count()) {
    await page.keyboard.press('Tab');
    if (opensOnFocus) {
      // A pending preview scroll closes a newly focused tooltip in Firefox.
      // Finish positioning the target before testing the first focus event.
      await trigger.evaluate(el => {
        el.scrollIntoView({ block: 'center' });
        return new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
      });
    }
    await trigger.focus();
    await expect(trigger).toBeFocused();
    const ring = await trigger.evaluate(el => {
      const style = getComputedStyle(el.closest('.dm-input-group, .dm-swatches label, .dm-drop-target') ?? el);
      // WebKit snaps 2 CSS px down to 2 device pixels (1.6 CSS px) at 1.25×.
      const minimum = Math.floor(2 * devicePixelRatio) / devicePixelRatio;
      return style.outlineStyle !== 'none' && parseFloat(style.outlineWidth) >= minimum - 0.01 &&
        style.outlineColor !== 'rgba(0, 0, 0, 0)';
    });
    expect(ring, `${id}: missing keyboard focus ring`).toBe(true);
    await shot('focus');
    if (!touch && await trigger.evaluate(el => el.matches('.dm-button:not([aria-pressed=true], [aria-expanded=true], [aria-haspopup], .dm-icon)'))) {
      const color = () => trigger.evaluate(el => getComputedStyle(el).backgroundColor);
      const before = await color();
      await trigger.hover();
      expect(await color(), `${id}: missing hover feedback`).not.toBe(before);
      await shot('hover');
    }
  }
  if (id === 'time-series-chart') {
    const plot = root.getByRole('slider');
    const tip = root.locator('.dm-series-tip');
    await plot.press('End');
    await expect(tip).toContainText('Jun 28: 42');
    await expect(tip).toContainText('Jun 14: 32');
    const bounds = await plot.boundingBox();
    const box = await tip.boundingBox();
    expect(box.x).toBeGreaterThanOrEqual(bounds.x - 1);
    expect(box.x + box.width).toBeLessThanOrEqual(bounds.x + bounds.width + 1);
    for (const dot of await plot.locator('.dm-series-dot').all()) {
      const marker = await dot.boundingBox();
      expect(box.y >= marker.y + marker.height || box.y + box.height <= marker.y, 'tooltip covers final readings').toBe(true);
    }
    await shot('inspect');
    await plot.press('Escape');
    await expect(tip).toHaveCount(0);
    const broken = await page.addStyleTag({ content: '.dm-series-line > svg { width: 50% !important }' });
    expect(await root.evaluate(measure, { theme })).toContainEqual(expect.stringContaining('not aligned with plot'));
    await broken.evaluate(el => el.remove());
    expect(await root.evaluate(measure, { theme })).toEqual([]);
    await root.getByRole('button', { name: 'View table' }).click();
    await expect(root.getByRole('row')).toHaveCount(15);
    expect(await root.evaluate(measure, { theme })).toEqual([]);
  } else if (id === 'metric-card') {
    const distance = root.getByRole('button', { name: /Distance/ });
    await distance.press('Space');
    await distance.press('Enter');
    await expect(distance).toHaveAttribute('aria-pressed', 'true');
    await expect(root.locator('.dm-metric-card[aria-pressed=true]')).toHaveCount(1);
    await expect(root.getByRole('slider', { name: 'Distance' })).toHaveAttribute('aria-valuetext', /76 mi/);
    expect(await root.evaluate(measure, { theme })).toEqual([]);
    await shot('selected');
  } else if (id === 'sortable-header') {
    const miles = root.getByRole('button', { name: 'Miles' });
    await miles.click();
    await expect(root.locator('tbody td:first-child')).toHaveText(['Summit', 'Ridge', 'Bay']);
    await miles.press('Enter');
    await expect(root.locator('tbody td:first-child')).toHaveText(['Bay', 'Ridge', 'Summit']);
    await expect(root.locator('[aria-sort]')).toHaveText('Miles');
    await expect(root.locator('[aria-sort]')).toHaveAttribute('aria-sort', 'descending');
    await expect(miles).toBeFocused();
    await shot('sorted');
  }
  let panel = opened[id];
  if (id === 'sidebar') {
    if (await root.locator('.dm-sidebar-open').isVisible()) panel = '.dm-sidebar-drawer:has(nav.dm-app-sidebar:has-text("Maps"))';
    else await expect(root.locator('nav.dm-app-sidebar')).toContainText('Maps');
  }
  if (panel) {
    if (id === 'context-menu') await trigger.click({ button: 'right' });
    else if (!opensOnFocus) {
      if (touch) await trigger.tap();
      else await trigger.click();
    }
    const surface = scope.locator(panel);
    await expect(surface).toBeVisible();
    // Floating elements have a measured but off-screen initial position.
    await expect(surface).toBeInViewport();
    await shot('open');
    expect(await surface.evaluate(measure, { theme, overlay: true }), `${id} open`).toEqual([]);
    if (await surface.evaluate(el => el.matches('.dm-menu, .dm-tooltip, .dm-popover'))) {
      const a = await trigger.boundingBox();
      const b = await surface.boundingBox();
      const dx = Math.max(a.x - b.x - b.width, b.x - a.x - a.width);
      const dy = Math.max(a.y - b.y - b.height, b.y - a.y - a.height);
      expect(Math.max(dx, dy), `${id} detached from trigger`).toBeLessThanOrEqual(12);
      await expect(trigger).toBeInViewport({ ratio: 0.99 });
    }
  } else if (id === 'button') {
    await trigger.click({ clickCount: 3 });
    const disabled = root.locator('button:disabled');
    await expect(disabled).toContainText('4 of 4');
    expect(await root.evaluate(measure, { theme })).toEqual([]);
    await shot('disabled');
  } else if (['accordion', 'collapsible', 'inline-edit'].includes(id)) {
    await trigger.click();
    if (id === 'inline-edit') await expect(root.locator('input')).toHaveValue('Delta');
    else await expect(root).toContainText(id === 'accordion' ? 'Open year-round' : '51.5° N');
    expect(await root.evaluate(measure, { theme })).toEqual([]);
    await shot('open');
  }
}
