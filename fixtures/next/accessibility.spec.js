import { test, expect } from './browser.mjs';
import AxeBuilder from '@axe-core/playwright';
import { join } from 'node:path';
import { writeFileSync } from 'node:fs';

const url = process.env.CONSUMER_URL;
const button = (page, name) => page.getByRole('button', { name, exact: true });
const tags = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

async function audit(page, state) {
  const { violations } = await new AxeBuilder({ page }).withTags(tags).analyze();
  expect.soft(violations.flatMap(v => v.nodes.map(n => [v.id, n.target, n.failureSummary])), state).toEqual([]);
}

for (const width of [375, 1024, 1440]) {
  for (const colorScheme of ['light', 'dark']) {
    test(`installed matrix ${width} ${colorScheme}`, async ({ page }) => {
      test.setTimeout(60000);
      const metrics = {};
      const shots = process.env.MATRIX_SHOTS;
      await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' });
      await page.setViewportSize({ width, height: width === 375 ? 812 : 900 });
      const dialog = page.getByRole('dialog');
      async function capture(state, target) {
        await expect(target).toBeVisible();
        await page.evaluate(() => document.fonts.ready);
        await expect(page.locator('.dm-theme').first()).toHaveCSS('color-scheme', colorScheme);
        expect.soft(await page.evaluate(() => document.documentElement.scrollWidth), state).toBe(width);
        const box = await target.boundingBox();
        metrics[state] = box;
        expect.soft(box.x, state).toBeGreaterThanOrEqual(0);
        expect.soft(box.x + box.width, state).toBeLessThanOrEqual(width + 0.5);
        if (shots) await page.screenshot({
          path: join(shots, `${width}-${colorScheme}-${state}.png`), animations: 'disabled', caret: 'hide',
        });
        await audit(page, state);
      }
      await page.goto(url);
      const root = page.locator('.dmx-root');
      await expect(root).toBeFocused();
      await expect(root).toHaveCSS('font-size', '13px');
      await expect(page.locator('.dmx-header')).toHaveCSS('height', '44px');
      if (width > 768) {
        await expect(page.getByRole('navigation')).toHaveCSS('width', '244px');
        await expect(page.locator('.dm-sidebar-item').first()).toHaveCSS('height', '28px');
      }
      await capture('workspace', root);
      await page.keyboard.press('Control+k');
      const search = page.getByRole('combobox');
      await expect(search).toBeFocused();
      await search.fill('ORB-142');
      await expect(page.getByRole('option').first()).toContainText('ORB-142');
      await expect(dialog).toHaveAccessibleName('Commands');
      const tree = await dialog.ariaSnapshot();
      expect(tree).toContain('combobox "Search commands and issues"');
      expect(tree).toContain('listbox "Results"');
      await capture('palette', dialog);
      await page.keyboard.press('Enter');
      await expect(button(page, 'Close details')).toBeFocused();
      await expect(dialog).toHaveCSS('width', width === 375 ? '375px' : '400px');
      await capture('details', dialog);
      await page.keyboard.press('Escape');
      await button(page, 'Filter').press('Enter');
      await expect(button(dialog, 'Add condition')).toBeVisible();
      await capture('toolbar', dialog);
      await page.keyboard.press('Escape');
      await button(page, 'New').press('Enter');
      await page.getByLabel('Issue title').fill('Map the trail');
      await capture('composer', dialog);
      await page.goto(url + '/resources');
      await page.getByRole('checkbox', { name: 'Select page' }).press('Space');
      await expect(page.getByText('2 selected')).toBeVisible();
      await capture('table', page.locator('.dmx-resource'));
      await page.goto(url + '/examples/settings');
      await button(page, 'Notifications').press('Enter');
      await expect(page.getByRole('switch').first()).toBeVisible();
      await capture('settings', page.locator('.dmx-settings'));
      if (shots) writeFileSync(join(shots, `${width}-${colorScheme}.json`), JSON.stringify(metrics));
    });
  }
}

test('installed matrix: live portal, reduced motion, forced colors and 200% reflow', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 960 });
  await page.emulateMedia({ colorScheme: 'light', reducedMotion: 'no-preference' });
  await page.goto(url);
  await expect(page.locator('.dmx-root')).toBeFocused();
  await button(page, 'Preferences').press('Enter');
  const menu = page.getByRole('menu');
  const item = menu.getByRole('menuitem').first();
  await expect(item).toHaveCSS('height', '32px');
  await expect(item).toHaveCSS('transition-duration', '0.12s, 0.12s, 0.12s');
  const before = await menu.evaluate(el => getComputedStyle(el).backgroundColor);
  await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce' });
  await expect(item).toHaveCSS('transition-duration', '0s');
  await expect(menu).not.toHaveCSS('background-color', before);
  await expect(menu).toHaveCSS('animation-name', 'none');
  await page.keyboard.press('Escape');
  await page.emulateMedia({ forcedColors: 'active' });
  await page.setViewportSize({ width: 640, height: 480 });
  await button(page, 'Open navigation').press('Enter');
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  const opener = button(page, 'Open navigation');
  await expect(opener).toBeFocused();
  await expect(opener).toHaveCSS('outline-style', 'solid');
  await page.keyboard.press('Control+k');
  await expect(page.getByRole('combobox')).toBeFocused();
  for (const width of [640, 320]) {
    await page.setViewportSize({ width, height: 480 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    await expect(button(page, 'View all results')).toBeInViewport();
  }
});

// Check the painted ring, not just the element box. Table cells and their
// scrolling panel can independently clip an otherwise visible control.
async function checkFocus(control) {
  await expect(control).toBeFocused();
  await expect(control).toHaveCSS('outline-width', '2px');
  const clipped = await control.evaluate(el => {
    const css = getComputedStyle(el);
    const outset = Math.max(0, parseFloat(css.outlineWidth) + parseFloat(css.outlineOffset));
    const r = el.getBoundingClientRect();
    const edges = [];
    for (let parent = el.parentElement; parent; parent = parent.parentElement) {
      const style = getComputedStyle(parent);
      const box = parent.getBoundingClientRect();
      const left = box.left + parent.clientLeft;
      const top = box.top + parent.clientTop;
      if (style.overflowX !== 'visible' && (r.left - outset < left - 0.5 || r.right + outset > left + parent.clientWidth + 0.5))
        edges.push(`${parent.className || parent.tagName}: horizontal`);
      if (style.overflowY !== 'visible' && (r.top - outset < top - 0.5 || r.bottom + outset > top + parent.clientHeight + 0.5))
        edges.push(`${parent.className || parent.tagName}: vertical`);
    }
    return edges;
  });
  expect.soft(clipped, String(control)).toEqual([]);
}

for (const [width, colorScheme] of [[320, 'dark'], [1280, 'light']]) {
  test.describe(`installed pixels ${width} ${colorScheme}`, () => {
    const hasTouch = width === 320;
    test.use({ hasTouch, viewport: { width, height: 820 }, colorScheme, reducedMotion: 'reduce' });

    test('keyboard rings fit nested table cells and scrollports', async ({ page }) => {
      await page.goto(url + '/resources');
      const table = page.getByRole('table');
      await table.getByRole('separator', { name: 'Resize Name' }).press('Tab');
      await checkFocus(button(table, 'Sort Team'));
      const action = button(table, 'Actions for a');
      await table.getByRole('checkbox', { name: 'Select a', exact: true }).press('Tab');
      await checkFocus(action);
      const anchor = await action.boundingBox();
      await page.keyboard.press('Enter');
      await expect(page.getByRole('menu')).toBeVisible();
      await page.keyboard.press('Escape');
      await checkFocus(action);
      expect(await action.boundingBox()).toEqual(anchor);

      await page.goto(url + '/admin-host');
      await page.waitForFunction(() => typeof window.change === 'function');
      const members = page.getByRole('region', { name: 'Members' });
      await members.getByRole('separator', { name: 'Resize Actions' }).press('Tab');
      await checkFocus(members.getByLabel('Role for Pine'));
      await page.keyboard.press('Tab');
      await checkFocus(button(members, 'Suspend Pine'));
    });

    test('Tab and Shift+Tab reveal rows between the sticky header and scroll edge', async ({ page }) => {
      // Leave room for one whole row and part of the next below the sticky header.
      await page.setViewportSize({ width, height: hasTouch ? 180 : 145 });
      await page.goto(url + '/examples/data-table');
      const panel = page.getByRole('region', { name: 'Scroll projects' });
      const last = panel.getByRole('checkbox', { name: 'Select 04' });
      const previous = button(panel, 'Actions for 03');
      await last.focus();
      await panel.evaluate(el => { el.scrollTop = el.scrollHeight; });
      expect(await panel.evaluate(el => el.scrollTop)).toBeGreaterThan(0);

      for (const [key, target] of [['Shift+Tab', previous], ['Tab', last]]) {
        // Start the forward pass with row 03 at the top and row 04 partly clipped.
        if (key === 'Tab') await panel.evaluate(el => { el.scrollTop = 2 * el.querySelector('tbody tr').offsetHeight; });
        await page.keyboard.press(key);
        await checkFocus(target);
        // Ancestor bounds alone cannot detect the header painted over a row.
        const hits = await target.evaluate(el => {
          const r = el.getBoundingClientRect();
          const x = r.left + r.width / 2;
          return [r.top + 1, r.top + r.height / 2, r.bottom - 1].map(y =>
            el.contains(document.elementFromPoint(x, y)),
          );
        });
        expect.soft(hits, key).toEqual([true, true, true]);
      }
    });

    test('list and board preserve hit targets through hover, selection and menu dismissal', async ({ page }) => {
      await page.goto(url);
      await expect(page.locator('.dmx-root')).toBeFocused();
      for (const layout of ['List', 'Board']) {
        await button(page, layout).click();
        const issue = page.locator('[data-issue]').first();
        const row = issue.locator('..');
        const select = row.getByRole('checkbox');
        const action = row.locator('.dmx-actions');
        const boxes = () => Promise.all([issue, select, action].map(el => el.boundingBox()));
        const before = await boxes();
        if (hasTouch) await select.tap();
        else {
          await issue.hover();
          expect(await boxes()).toEqual(before);
          await select.click();
          await page.mouse.move(0, 0);
        }
        await expect(select).toBeChecked();
        await expect(action).toHaveCSS('opacity', '1');
        expect(await boxes()).toEqual(before);
        await action.press('Enter');
        await expect(page.getByRole('menu')).toBeVisible();
        await page.keyboard.press('Escape');
        await checkFocus(action);
        expect(await boxes()).toEqual(before);
        await select.press('Space');
        await expect(select).not.toBeChecked();
      }
    });

    test('long toolbar entries wrap without pushing the editor or clear action offscreen', async ({ page }) => {
      await page.goto(url);
      await expect(page.locator('.dmx-root')).toBeFocused();
      const name = 'ReleaseCandidate'.repeat(12);
      const views = button(page, 'Saved views');
      await views.press('Enter');
      await page.getByLabel('View name').fill(name);
      await button(page, 'Save view').click();
      await views.press('Enter');
      const saved = button(page, name);
      await expect(saved).toBeVisible();
      const panel = page.getByRole('dialog');
      expect(await panel.evaluate(el => el.scrollWidth - el.clientWidth)).toBe(0);
      expect(await saved.evaluate(el => el.scrollHeight - el.clientHeight)).toBe(0);
      const entry = await saved.boundingBox();
      const editor = await page.getByLabel('View name').boundingBox();
      expect(entry.y + entry.height).toBeLessThan(editor.y);
      await page.keyboard.press('Escape');
      await expect(panel).toHaveCount(0);
      await expect(views).toBeFocused();
      await button(page, 'Filter').press('Enter');
      await page.getByLabel('Filter issues').fill(name);
      await page.keyboard.press('Escape');
      const chip = page.locator('.dm-filter-chip');
      await expect(chip).toContainText(name);
      const remove = chip.getByRole('button').last();
      await expect(remove).toBeInViewport({ ratio: 1 });
      const label = chip.locator('button > span').first();
      await expect(label).toHaveCSS('text-overflow', 'ellipsis');
      const text = await label.boundingBox();
      expect(text.x + text.width).toBeLessThanOrEqual((await remove.boundingBox()).x);
      await remove.click();
      await expect(chip).toHaveCount(0);
    });

    test('command search keeps its anchor through failure and a long retry result', async ({ page }) => {
      await page.goto(url + '/host');
      await button(page.getByRole('main').first(), 'List').press('Control+k');
      const input = page.getByRole('combobox');
      await expect(input).toBeFocused();
      const query = 'Unbroken'.repeat(22);
      await input.fill(query);
      const status = page.locator('.dmx-search-state');
      await expect(status).toHaveText('Searching…');
      const anchor = await input.boundingBox();
      await expect(page.locator('body')).toHaveAttribute('data-request', query);
      await page.evaluate(q => window.dispatchEvent(new Event(`fail:${q}`)), query);
      await expect(status).toContainText('Search failed.');
      expect(await input.boundingBox()).toEqual(anchor);
      await button(status, 'Retry').click();
      await expect(status).toHaveText('Searching…');
      // The retry uses the same query; wait for the first request's cleanup too.
      await expect(page.locator('body')).toHaveAttribute('data-aborted', query);
      await expect(page.locator('body')).toHaveAttribute('data-request', query);
      await page.evaluate(q => window.dispatchEvent(new Event(`finish:${q}`)), query);
      const result = page.getByRole('option', { name: /Remote Unbroken/ });
      await expect(result).toBeVisible();
      expect(await input.boundingBox()).toEqual(anchor);
      const label = result.locator('span');
      await expect(label).toHaveCSS('text-overflow', 'ellipsis');
      expect(await label.evaluate(el => el.scrollWidth > el.clientWidth)).toBe(true);
      const hint = result.locator('small');
      await expect(hint).toBeInViewport({ ratio: 1 });
      const text = await label.boundingBox();
      expect(text.x + text.width).toBeLessThan((await hint.boundingBox()).x);
    });

    test('empty, pending and failed states stay centered with room for retry', async ({ page }) => {
      await page.goto(url + '/resources');
      const resource = page.locator('.dmx-resource');
      for (const [state, message] of [['empty', 'No resources yet'], ['loading', 'Loading…'], ['error', 'Could not load resources']]) {
        await button(page, state).click();
        const status = resource.getByRole('status');
        await expect(status).toContainText(message);
        const box = await status.boundingBox();
        const frame = await resource.boundingBox();
        expect(Math.abs(box.x + box.width / 2 - frame.x - frame.width / 2)).toBeLessThan(1);
        expect(box.y + box.height).toBeLessThanOrEqual(frame.y + frame.height);
        expect(await status.evaluate(el => el.scrollWidth - el.clientWidth)).toBe(0);
      }
      await button(page, 'Retry').click();
      await expect(resource.getByRole('table')).toBeVisible();

      await page.goto(url + '/admin-host');
      await page.waitForFunction(() => typeof window.change === 'function');
      await page.evaluate(() => window.change('error'));
      const retries = button(page, 'Retry');
      await expect(retries).toHaveCount(4);
      const boxes = () => retries.evaluateAll(items => items.map(el => el.getBoundingClientRect().toJSON()));
      const before = await boxes();
      for (const box of before) {
        expect(box.x).toBeGreaterThan(4);
        expect(box.x + box.width).toBeLessThan(width - 4);
      }
      await retries.first().press('Enter');
      await expect(retries.first()).toBeDisabled();
      expect(await boxes()).toEqual(before);
      await page.evaluate(() => window.rejectRequest());
      await expect(retries.first()).toBeEnabled();
      await checkFocus(retries.first());
      expect(await boxes()).toEqual(before);
    });
  });
}

test.describe('touch', () => {
  test.use({ hasTouch: true, viewport: { width: 375, height: 760 } });
  test('installed matrix: touch navigation and target spacing', async ({ page }) => {
    await page.goto(url);
    await expect(page.locator('.dmx-root')).toBeFocused();
    const opener = button(page, 'Open navigation');
    await opener.tap();
    const inbox = page.getByRole('button', { name: /Inbox/ });
    const box = await inbox.boundingBox();
    expect(box.height).toBeGreaterThanOrEqual(44);
    await audit(page, 'drawer');
    await inbox.tap();
    await page.getByRole('button', { name: /Review the release checklist/ }).tap();
    await button(page, 'Back to messages').tap();
    await expect(page.getByRole('article')).toBeHidden();
  });
});
