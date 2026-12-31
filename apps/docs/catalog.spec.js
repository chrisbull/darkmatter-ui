import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { snippet } from './snippet.mjs';
import { createRequire } from 'node:module';
import { blocks, version } from '../../registry/items.mjs';
const requireJSON = createRequire(import.meta.url);
const manifest = requireJSON('../../app.json');
const cli = requireJSON('../../package.json').devDependencies.shadcn;
const controls = requireJSON('../../packages/react/package.json');
const host = `http://127.0.0.1:${manifest.port}`;
const origin = process.env.DOCS_URL;
const directory = join(import.meta.dirname, 'examples');
const ids = readdirSync(directory).map((file) => file.replace('.tsx', ''));
const url = (id) => origin + '/docs' + (id === 'index' ? '' : '/' + id);
test('quick start shows the tested alias, diff and compatible update commands', async ({
  page,
  request,
}) => {
  await page.goto(url('index'));
  const command = `pnpm dlx shadcn@${cli} add @darkmatter-ui/workspace`;
  const sample = (name) => page.locator(`pre[aria-label="${name}"]`);
  await expect(sample('Install by alias')).toHaveText(command);
  await expect(sample('Review sidebar')).toHaveText(`${command} --diff components/darkmatter/sidebar.tsx`);
  await expect(sample('Update controls')).toHaveText(`pnpm update ${controls.name}`);
  const config = JSON.parse(await sample('components.json').textContent());
  expect(config.registries['@darkmatter-ui']).toBe(`${host}/r/${version}/{name}.json`);
  const index = await (await request.get(origin + '/registry.json')).json();
  const feed = await (await request.get(origin + '/local-npm/@darkmatter-ui%2Freact')).json();
  expect(feed['dist-tags'].latest).toBe(controls.version);
  const archive = new URL(feed.versions[controls.version].dist.tarball);
  expect(archive.href).toBe(`${host}/r/${version}/controls.tgz`);
  expect(await (await request.get(origin + archive.pathname)).body()).toEqual(
    readFileSync(join(import.meta.dirname, 'public', archive.pathname)),
  );
  expect(
    index.items
      .filter((item) => item.type === 'registry:block')
      .map((item) => item.name)
      .sort(),
  ).toEqual([...blocks].sort());
});

const errors = new WeakMap();
test.beforeEach(async ({ page }) => {
  const log = [];
  errors.set(page, log);
  page.on('pageerror', (error) => log.push(error.message));
  page.on('console', (msg) => {
    if (['error', 'warning'].includes(msg.type())) log.push(msg.text());
  });
});
test.afterEach(async ({ page }) => expect(errors.get(page)).toEqual([]));
const shot = async (page, name) => {
  if (process.env.DOCS_SHOTS)
    await page.screenshot({
      path: join(process.env.DOCS_SHOTS, `catalog-${name}.png`),
      animations: 'disabled',
    });
};
const preview = (page) => page.locator('.guide-stage');
for (const [theme, width] of [
  ['dark', 375],
  ['light', 1440],
  ['light', 375],
  ['dark', 1440],
  ['light', 1024],
  ['dark', 1024],
])
  test(`all guides, installs, live examples and geometry at ${width} ${theme}`, async ({
    page,
    request,
  }) => {
    test.setTimeout(180000);
    await page.setViewportSize({ width, height: 820 });
    await page.emulateMedia({ colorScheme: theme });
    await page.goto(url('index'));
    const links = await page
      .locator('.guide-rail a')
      .evaluateAll((links) => links.map((link) => link.href));
    expect(links.sort()).toEqual(ids.map(url).sort());
    const paths = new Set();
    for (const id of ids) {
      expect((await page.goto(url(id))).status()).toBe(200);
      await expect(page.locator('.guide-rail [aria-current=page]')).toHaveCount(1);
      await expect(page.locator(`[data-example="${id}"] .guide-stage > *`).first()).toBeVisible();
      for (const title of ['Props', 'Keyboard', 'Installation', 'Dependencies'])
        await expect(page.getByRole('heading', { name: title, exact: true })).toBeVisible();
      expect(await page.locator('pre[aria-label="Example TSX"]').textContent()).toEqual(
        snippet(readFileSync(join(directory, id + '.tsx'), 'utf8')),
      );
      await expect(page.locator('pre[aria-label=".npmrc"]')).toHaveText(
        `@darkmatter-ui:registry=${host}/local-npm/`,
      );
      await expect(page.locator('pre[aria-label="Install"]')).toHaveText(
        blocks.includes(id)
          ? `pnpm dlx shadcn@${cli} add ${host}/r/${version}/${id}.json`
          : `pnpm add ${controls.name}@${controls.version}`,
      );
      await expect(page.locator('.guide')).toHaveCSS('color-scheme', theme);
      const wide = await page
        .locator('html,body,.guide,main,article,.guide-stage')
        .evaluateAll((nodes) =>
          nodes
            .filter((n) => n.scrollWidth > n.clientWidth + 1)
            .map((n) => [n.className, n.scrollWidth, n.clientWidth]),
        );
      expect.soft(wide, id).toEqual([]);
      for (const href of await page
        .locator('a[href^="/"]')
        .evaluateAll((nodes) => nodes.map((n) => n.getAttribute('href'))))
        if (!href.startsWith('/docs')) paths.add(href);
      if (
        [
          'index',
          'data-table',
          'date-picker',
          'workspace',
          'sidebar',
          'record-composer',
          'workspace-setup',
          'settings',
          'members',
          'audit-log',
        ].includes(id)
      )
        await shot(page, `${id}-${theme}-${width}`);
    }
    for (const path of paths) expect((await request.get(origin + path)).ok(), path).toBeTruthy();
  });
test('filter, navigate, copy, change appearance and return to the workspace', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.setViewportSize({ width: 1024, height: 768 });
  await page.goto(url('index'));
  await expect(page.locator('.guide-rail')).toHaveCSS('width', '244px');
  await expect(page.locator('.guide-top')).toHaveCSS('height', '44px');
  const search = page.getByLabel('Search docs');
  await search.fill('xyzzy');
  await expect(page.getByText(/No results for/)).toBeVisible();
  await page.getByText('Clear', { exact: true }).click();
  await expect(search).toBeFocused();
  await search.fill('button');
  await search.press('Enter');
  await expect(page).toHaveURL(url('button'));
  const reserve = preview(page).getByRole('button');
  await reserve.press('Space');
  await expect(reserve).toContainText('2 of 4');
  await page.getByRole('button', { name: 'Copy Example TSX' }).click();
  await expect(page.getByText('Copied')).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toEqual(
    snippet(readFileSync(join(directory, 'button.tsx'), 'utf8')),
  );
  for (const theme of ['light', 'dark']) {
    await page.getByLabel('Theme', { exact: true }).selectOption(theme);
    await expect(page.locator('.guide')).toHaveCSS('color-scheme', theme);
    await page.locator('main').evaluate((n) => (n.scrollTop = 0));
    await shot(page, `button-${theme}-1024`);
  }
  await page.getByRole('link', { name: 'Back to workspace' }).click();
  await expect(page).toHaveURL(origin + '/');
  await expect(page.locator('.dmx-root').first()).toHaveCSS('color-scheme', 'dark');
});
test('narrow drawer restores focus, Escape clears first, blocked storage still permits overrides', async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw Error('blocked');
      },
    });
  });
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto(url('index'));
  const trigger = page.getByRole('button', { name: 'Browse docs' });
  await trigger.press('Enter');
  const search = page.getByRole('textbox', { name: 'Search docs' });
  await expect(search).toBeFocused();
  await search.fill('picker');
  await shot(page, 'search-375');
  await search.press('Escape');
  await expect(search).toHaveValue('');
  await expect(search).toBeFocused();
  await search.press('Escape');
  await expect(trigger).toBeFocused();
  await trigger.click();
  await search.fill('date picker');
  await search.press('Enter');
  await expect(page).toHaveURL(url('date-picker'));
  await expect(trigger).toBeFocused();
  await page.getByLabel('Theme', { exact: true }).selectOption('dark');
  await expect(page.locator('.guide')).toHaveCSS('color-scheme', 'dark');
});
test('keyboard interactions, retry and standalone records', async ({ page }) => {
  await page.goto(url('dialog'));
  const opener = preview(page).getByText('Review');
  await opener.press('Enter');
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(opener).toBeFocused();
  await page.goto(url('inline-edit'));
  await preview(page).getByRole('button').first().click();
  const field = preview(page).getByRole('textbox');
  await field.fill('');
  await field.press('Enter');
  await expect(page.getByRole('alert').filter({ hasText: 'Save failed' })).toBeVisible();
  await field.fill('Estuary');
  await field.press('Enter');
  await expect(preview(page)).toContainText('Saved: Estuary');
  for (const [id, name] of [
    ['record-composer', 'Compose record'],
    ['record-inspector', 'Inspect record'],
    ['command-menu', 'Find action'],
  ]) {
    await page.goto(url(id));
    const button = preview(page).getByText(name);
    await button.click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(button).toBeFocused();
  }
});
test('no serious or critical accessibility findings', async ({ page }) => {
  test.setTimeout(120000);
  for (const id of ids) {
    await page.goto(url(id));
    const results = await new AxeBuilder({ page }).analyze();
    expect
      .soft(
        results.violations
          .filter((v) => ['critical', 'serious'].includes(v.impact))
          .map((v) => [v.id, v.nodes.map((n) => n.target)]),
        id,
      )
      .toEqual([]);
  }
});

test('bulk retry and command results demonstrate the exported hooks', async ({ page }) => {
  await page.goto(url('selection-bar'));
  await preview(page).getByText('Archive').click();
  await expect(preview(page)).toContainText('1 selected');
  await expect(preview(page).getByText('Retry 1 failed')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(preview(page).getByText('Select again')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(preview(page).getByText('Archive')).toBeFocused();
  await preview(page).getByLabel('Clear selection').press('Enter');
  await expect(preview(page).getByText('Select again')).toBeFocused();
  await page.goto(url('command-menu'));
  await preview(page).getByText('Find action').click();
  await page.getByRole('button', { name: 'View all results' }).click();
  const field = page.getByLabel('Find direction');
  await field.fill('o');
  await expect(preview(page).getByRole('button', { name: 'North' })).toBeVisible();
  await field.press('ArrowDown');
  await field.press('Enter');
  await expect(preview(page).locator('output')).toHaveText('South');
  await page.goto(url('split-pane'));
  const divider = page.getByRole('separator', { name: 'Custom pane width' });
  await divider.press('ArrowRight');
  await expect(divider).toHaveAttribute('aria-valuenow', '168');
});

test('independent preview routes follow the catalog and remain usable', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto(url('sidebar'));
  const frame = page.frameLocator('iframe');
  await frame.getByRole('button', { name: 'Open navigation' }).click();
  await frame.getByRole('button', { name: 'Layers' }).click();
  await expect(frame.locator('output')).toContainText('North · Layers');
  await page.getByLabel('Theme', { exact: true }).selectOption('dark');
  await expect(frame.locator('.dm-theme').first()).toHaveCSS('color-scheme', 'dark');
  await page.goto(url('workspace'));
  await expect(frame.locator('.dmx-root')).toHaveCSS('color-scheme', 'dark');
  await page.getByText('Open full preview').click();
  await expect(page.locator('.dmx-root')).toBeVisible();
  await expect(page.locator('.guide')).toHaveCount(0);
  await page.keyboard.press('Control+k');
  await expect(page.getByRole('dialog')).toBeVisible();
});

test('blocked storage: theme updates both frames without remounting', async ({ page }) => {
  await page.addInitScript(() =>
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw Error('blocked');
      },
    }),
  );
  await page.emulateMedia({ colorScheme: 'light' });
  for (const id of ['sidebar', 'workspace']) {
    await page.goto(url(id));
    const frame = page.frameLocator('iframe');
    const scope = frame.locator('.dm-theme').first();
    await expect(scope).toHaveCSS('color-scheme', 'light');
    await scope.evaluate((node) => (node.dataset.probe = 'mounted'));
    await page.getByLabel('Theme', { exact: true }).selectOption('dark');
    await expect(scope).toHaveCSS('color-scheme', 'dark');
    await expect(scope).toHaveAttribute('data-probe', 'mounted');
    await page.getByLabel('Theme', { exact: true }).selectOption('system');
    await expect(scope).toHaveCSS('color-scheme', 'light');
  }
});
test('inbox reads and archives through the final empty state', async ({ page }) => {
  await page.goto(url('inbox'));
  const button = (name) => preview(page).getByRole('button', { name, exact: true });
  await button('Kai Lee Unread 10:24 Trail approved').press('Enter');
  await button('Mark read').press('Enter');
  await expect(preview(page).getByRole('article')).toBeFocused();
  await expect(button('Kai Lee 10:24 Trail approved')).toBeVisible();
  await button('Archive').press('Enter');
  await expect(button('River Tan Yesterday Map revised')).toBeFocused();
  await page.keyboard.press('Enter');
  await button('Archive').press('Enter');
  await expect(preview(page).getByRole('heading', { name: 'Your inbox is empty' })).toBeFocused();
});
test('typed helper contracts are rendered in the relevant guides', async ({ page }) => {
  for (const [id, names] of Object.entries({
    sidebar: ['useSidebarSize'],
    'split-pane': ['usePaneResize'],
    'command-menu': ['useCommandSearch', 'useCommandSelection'],
    'selection-bar': ['usePageSelection', 'useBulkActions'],
    'view-toolbar': ['useViewState'],
  })) {
    await page.goto(url(id));
    for (const name of names)
      await expect(
        page
          .locator('.guide-reference code')
          .filter({ hasText: new RegExp('^' + name + '(?:<T>)?\\([^:]+:.+\\): \\{.+:') }),
      ).toHaveCount(1);
  }
});

test('optional catalog workflows use local host state', async ({ page }) => {
  const stage = page.locator('.guide-stage');
  const button = (name) => stage.getByRole('button', { name, exact: true });
  await page.goto(url('workspace-setup'));
  await stage.getByLabel('Workspace name').fill('River');
  await stage.getByLabel('URL slug').fill('taken');
  await button('Create workspace').click();
  await expect(stage.getByRole('alert')).toBeVisible();
  await stage.getByLabel('URL slug').fill('river');
  await button('Create workspace').click();
  await button('Open workspace').click();
  await expect(stage.getByText('River is open.')).toBeVisible();
  await page.goto(url('settings'));
  await stage.getByRole('switch').first().click();
  await button('Save').click();
  await button('Labels').click();
  await stage.getByLabel('Label 1').fill('Lake');
  await stage.getByLabel('Color 1').selectOption('blue');
  await button('Save').click();
  await button('Workflow').click();
  await stage.getByLabel('Status new').fill('Intake');
  await stage.getByLabel('Group new').selectOption('active');
  await button('Save').click();
  await button('Labels').click();
  await expect(stage.getByLabel('Label 1')).toHaveValue('Lake');
  await button('Workflow').click();
  await expect(stage.getByLabel('Status new')).toHaveValue('Intake');
  await page.setViewportSize({ width: 375, height: 820 });
  await button('Back').click();
  await stage.getByLabel('Search settings').fill('noti');
  await button('Notifications').click();
  await expect(stage.getByRole('switch').first()).not.toBeChecked();
  await page.goto(url('members'));
  await button('Invite').click();
  await page.getByLabel('Email', { exact: true }).fill('lake@example.org');
  await page.getByLabel('Invitation role').selectOption('editor');
  await page.getByRole('button', { name: 'Send invitation' }).click();
  await stage.getByLabel('Filter by status').selectOption('pending');
  await expect(stage.getByText('lake@example.org')).toBeVisible();
  await stage.getByLabel('Filter by status').selectOption('active');
  await stage.getByLabel('Role for Kai Lee').selectOption('editor');
  await expect(stage.getByLabel('Role for Kai Lee')).toHaveValue('editor');
  await expect(stage.getByLabel('Filter by status')).toHaveValue('active');
  await button('Suspend Kai Lee').click();
  await page.getByRole('dialog').getByText('Cancel').click();
  await expect(button('Suspend Kai Lee')).toBeVisible();
  await page.goto(url('audit-log'));
  await stage.getByLabel('Filter by actor').selectOption('Kai Lee');
  await button('Details for Trail map').click();
  await expect(stage.getByText('Draft', { exact: true })).toBeVisible();
  await stage.getByLabel('Filter by event type').selectOption('Invite');
  await button('Reset filters').click();
  await expect(stage.getByText('Invitation', { exact: true })).toBeVisible();
});

test('admin focus: workflow moves, save, mobile navigation and discard', async ({ page }) => {
  await page.goto(url('settings'));
  const stage = page.locator('.guide-stage');
  const b = (name) => stage.getByRole('button', { name, exact: true });
  await b('Workflow').press('Enter');
  const group = stage.getByLabel('Group new');
  await group.focus();
  await group.selectOption('active');
  await expect(group).toBeFocused();
  await b('Save').press('Enter');
  await expect(stage.getByRole('heading', { name: 'Workflow' })).toBeFocused();
  await page.setViewportSize({ width: 375, height: 820 });
  await b('Back').press('Enter');
  await expect(b('Workflow')).toBeFocused();
  await b('Workflow').press('Enter');
  await expect(b('Back')).toBeFocused();
  await stage.getByLabel('Status new').fill('Test');
  await b('Back').press('Enter');
  await page.getByRole('button', { name: 'Discard', exact: true }).press('Enter');
  await expect(b('Workflow')).toBeFocused();
});
test('admin focus: keep sort on role changes and recover after suspension', async ({ page }) => {
  await page.goto(url('members'));
  const stage = page.locator('.guide-stage');
  const b = (name) => stage.getByRole('button', { name, exact: true });
  await b('Sort Member').press('Enter');
  const role = stage.getByLabel('Role for Kai Lee');
  await role.focus();
  await role.selectOption('editor');
  await expect(role).toBeFocused();
  await expect(stage.getByRole('columnheader').first()).toHaveAttribute('aria-sort', 'ascending');
  await b('Suspend Kai Lee').press('Enter');
  await page.keyboard.press('Escape');
  await expect(b('Suspend Kai Lee')).toBeFocused();
  await b('Suspend Kai Lee').press('Enter');
  await page.getByRole('button', { name: 'Confirm suspension' }).press('Enter');
  await expect(b('Invite')).toBeFocused();
});
test('admin focus: setup success focuses its next action', async ({ page }) => {
  await page.goto(url('workspace-setup'));
  const stage = page.locator('.guide-stage');
  await stage.getByLabel('Workspace name').fill('Pine');
  await stage.getByLabel('URL slug').fill('pine');
  await stage.getByRole('button', { name: 'Create workspace' }).press('Enter');
  await expect(stage.getByRole('button', { name: 'Open workspace' })).toBeFocused();
});
test('expanded audit passes axe and can close when Changes is hidden', async ({ page }) => {
  await page.goto(url('audit-log'));
  const stage = page.locator('.guide-stage');
  const b = (name) => stage.getByRole('button', { name, exact: true });
  await b('Details for Trail map').press('Enter');
  await expect(stage.getByText('Draft', { exact: true })).toBeVisible();
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect.soft(violations.map((v) => v.id)).toEqual([]);
  await expect.soft(b('Hide details for Trail map')).toBeVisible();
  await b('Display').press('Enter');
  await page.getByRole('checkbox', { name: 'Show Changes' }).press('Space');
  await page.keyboard.press('Escape');
  await b('Close changes for Trail map').press('Enter');
  await expect(stage.getByText('Draft', { exact: true })).toHaveCount(0);
  await b('Preview empty log').press('Enter');
  await b('Refresh').press('Enter');
  await expect(stage.getByText('Trail map', { exact: true })).toBeVisible();
});

test('preview layout: wide frames show desktop navigation and preserve state across theme changes', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  for (const id of ['sidebar', 'workspace']) {
    await page.goto(url(id));
    const frame = page.frameLocator('iframe');
    expect.soft((await page.locator('iframe').boundingBox()).width, id).toBeGreaterThan(768);
    expect.soft((await page.locator('iframe').boundingBox()).height, id).toBeGreaterThanOrEqual(400);
    await expect.soft(frame.getByRole('navigation', { name: 'Workspace' })).toBeVisible({ timeout: 1000 });
    if (id === 'sidebar') {
      await frame.getByText('Layers', { exact: true }).click();
      await page.getByLabel('Theme', { exact: true }).selectOption('dark');
      await expect(frame.locator('output')).toContainText('North · Layers');
      await expect(frame.locator('.dm-theme')).toHaveCSS('color-scheme', 'dark');
    }
  }
});
test('preview layout: centered launchers and isolated inbox reader', async ({ page }) => {
  for (const id of ['command-menu', 'record-composer', 'record-inspector']) {
    await page.goto(url(id));
    const stage = preview(page);
    const box = await stage.boundingBox();
    const trigger = await stage.getByRole('button').first().boundingBox();
    expect.soft(Math.abs(box.x + box.width / 2 - trigger.x - trigger.width / 2), id).toBeLessThan(2);
    expect.soft(Math.abs(box.y + box.height / 2 - trigger.y - trigger.height / 2), id).toBeLessThan(23);
  }
  await page.goto(url('inbox'));
  await preview(page)
    .getByRole('button', { name: /Trail approved/ })
    .click();
  await expect.soft(preview(page).getByRole('article')).toHaveCSS('padding', '20px', { timeout: 1000 });
});
test('preview layout: labels, breadcrumbs and swatches have one clear value', async ({ page }) => {
  await page.goto(url('label'));
  const stage = preview(page);
  const label = await stage.getByText('Region').boundingBox();
  const input = await stage.getByLabel('Region').boundingBox();
  expect.soft(input.x).toBeCloseTo(label.x, 0);
  expect.soft(input.width).toBeLessThanOrEqual(360);
  const gap = input.y - label.y - label.height;
  expect.soft(gap).toBeGreaterThanOrEqual(4);
  expect.soft(gap).toBeLessThanOrEqual(8);
  await page.goto(url('color-swatch-picker'));
  expect.soft(await stage.getByText('Iris', { exact: true }).count()).toBe(1);
  await stage.getByRole('radio', { name: 'Lagoon' }).press('Space');
  expect.soft(await stage.getByText('Lagoon', { exact: true }).count()).toBe(1);
  await page.goto(url('breadcrumb'));
  expect.soft(await stage.getByText('Atlas', { exact: true }).count()).toBe(1);
  await expect.soft(stage.locator('[aria-current="page"]')).toHaveText('Coast', { timeout: 1000 });
  const link = stage.getByRole('link', { name: 'Atlas' });
  await link.press('Enter');
  await expect.soft(stage.locator(':target')).toBeVisible({ timeout: 1000 });
});
test('preview layout: whole scroll rows, stacked calendar, aligned preferences and card spacing', async ({
  page,
}) => {
  const stage = preview(page);
  await page.goto(url('scroll-area'));
  const area = stage.getByRole('region', { name: 'Survey stops' });
  const dimensions = await area.evaluate((el) => {
    const style = getComputedStyle(el);
    const row = el.firstElementChild.getBoundingClientRect();
    return {
      border: style.borderTopWidth,
      pad: row.x - el.getBoundingClientRect().x,
      rows: el.clientHeight / row.height,
    };
  });
  expect.soft(dimensions.border).toBe('1px');
  expect.soft(dimensions.pad).toBeGreaterThan(4);
  expect.soft(dimensions.rows).toBeCloseTo(Math.round(dimensions.rows), 3);
  await page.goto(url('calendar'));
  const calendar = await stage.locator('.dm-calendar').boundingBox();
  const day = await stage.locator('output').boundingBox();
  expect.soft(day.y).toBeGreaterThan(calendar.y + calendar.height);
  await page.goto(url('separator'));
  const toggles = await stage.getByRole('switch').all();
  expect.soft((await toggles[0].boundingBox()).x).toBeCloseTo((await toggles[1].boundingBox()).x, 0);
  await page.goto(url('card'));
  const detail = await stage.getByText('12 survey points').boundingBox();
  const watch = await stage.getByRole('button').boundingBox();
  expect.soft(watch.y - detail.y - detail.height).toBeGreaterThanOrEqual(8);
});

for (const [width, hasTouch] of [[1440, false], [375, true], [320, true]]) {
  test.describe(`control spacing at ${width}px`, () => {
    test.use({ hasTouch, colorScheme: width === 375 ? 'dark' : 'light', viewport: { width, height: 840 } });
    test('URL slug caption matches adjacent fields without shrinking input targets', async ({ page }) => {
      await page.goto(url('workspace-setup'));
      const stage = preview(page);
      const caption = stage.getByText('URL slug', { exact: true });
      const name = stage.getByText('Workspace name', { exact: true });
      const slug = stage.getByLabel('URL slug');
      await expect(slug).toBeVisible();
      await shot(page, `anatomy-setup-${width}`);
      const label = await caption.boundingBox();
      const input = await slug.locator('..').boundingBox();
      expect(label.height).toBeCloseTo((await name.boundingBox()).height, 0);
      expect(input.y - label.y - label.height).toBeCloseTo(4, 0);
      expect((await slug.boundingBox()).height).toBeGreaterThanOrEqual(hasTouch ? 44 : 32);
      await caption.click();
      await expect(slug).toBeFocused();
    });
    for (const [id, action, result] of [['alert', 'Retry', 'Map synced'], ['empty', 'Add pin', 'Pin 1 · Harbor']]) {
      test(`${id} keeps an eight-pixel action gap before and after wrapping`, async ({ page }) => {
        await page.goto(url(id));
        const stage = preview(page);
        const button = stage.getByRole('button', { name: action });
        await expect(button).toBeVisible();
        await shot(page, `anatomy-${id}-${width}`);
        const layout = () => button.evaluate(el => {
          const container = el.parentElement;
          const text = document.createRange();
          const first = container.firstChild;
          text.selectNodeContents(first);
          if (first.nodeType === Node.TEXT_NODE) text.setEnd(first, first.textContent.trimEnd().length);
          // Compare line boxes for wrapped text; the glyph range excludes font leading.
          const label = first.nodeType === Node.TEXT_NODE ? text.getBoundingClientRect() : first.getBoundingClientRect();
          const box = el.getBoundingClientRect();
          return { inline: box.left - label.right, block: box.top - label.bottom, overflow: container.scrollWidth - container.clientWidth };
        });
        expect((await layout()).inline).toBeCloseTo(8, 0);
        await button.evaluate(el => { el.parentElement.style.width = '150px'; });
        const wrapped = await layout();
        expect(wrapped.block).toBeCloseTo(8, 0);
        expect(wrapped.overflow).toBe(0);
        await shot(page, `anatomy-${id}-wrapped-${width}`);
        await button.click();
        await expect(stage.getByText(result)).toBeVisible();
      });
    }
  });
}

test('container preview text is inset from the frame', async ({ page }) => {
  await page.goto(url('container'));
  for (const width of [375, 1440]) {
    await page.setViewportSize({ width, height: 820 });
    const frame = await page.locator('.guide-demo').boundingBox();
    const title = await preview(page).getByRole('heading', { name: 'Projects' }).boundingBox();
    expect(title.x - frame.x, `${width}px`).toBeGreaterThanOrEqual(10);
  }
});

for (const width of [320, 1024, 1680]) {
  test(`guide content shares page edges at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 820 });
    test.setTimeout(180000);
    const guides = width === 320 ? ids : ['index', 'button', 'container', 'data-table', 'workspace'];
    for (const id of guides) {
      await page.goto(url(id));
      await expect(page.locator('article.dm-container')).toHaveCount(1);
      await expect(page.locator('.dm-container .dm-container')).toHaveCount(0);
      const geometry = await page.locator('.guide > main').evaluate(main => {
        const gutter = Math.min(60, Math.max(20, innerWidth * 0.04));
        const size = Math.min(1240, main.clientWidth - 2 * gutter);
        const left = main.getBoundingClientRect().left + (main.clientWidth - size) / 2;
        const article = main.querySelector(':scope > article');
        const children = [article, ...article.querySelectorAll(
          ':scope > :is(.guide-group, h1, h2, p, ul, details, .guide-demo, .guide-code, .guide-reference), ' +
          ':scope > .guide-reference > :is(p, ul, h2, details, pre)',
        )];
        return {
          overflow: Math.max(main.scrollWidth - main.clientWidth,
            document.documentElement.scrollWidth - document.documentElement.clientWidth),
          misaligned: [...children].filter(el => {
            const box = el.getBoundingClientRect();
            const expected = el.matches('p, ul, h1, h2, details') ? Math.min(size, 760) : size;
            return Math.abs(box.left - left) > 0.1 || Math.abs(box.width - expected) > 0.1;
          }).map(el => el.tagName + '.' + el.className),
        };
      });
      expect(geometry, id).toEqual({ overflow: 0, misaligned: [] });
    }
  });
}
