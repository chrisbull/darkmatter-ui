import { test, expect } from './browser.mjs';
import AxeBuilder from '@axe-core/playwright';
import { join } from 'node:path';

const url = process.env.CONSUMER_URL;
const shot = async (page, name) => {
  if (process.env.WORKSPACE_SHOTS)
    await page.screenshot({ path: join(process.env.WORKSPACE_SHOTS, `${name}.png`), animations: 'disabled' });
};
test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(url || 'about:blank');
  await expect(page.getByRole('heading', { name: 'All issues' })).toBeVisible();
  await expect(page.locator('.dmx-root')).toBeFocused();
});

test('keyboard: resize, collapse, find, update, verify the board, read inbox and return', async ({ page }) => {
  const key = (k) => page.keyboard.press(k);
  const button = (name) => page.getByRole('button', { name, exact: true });
  const divider = page.getByRole('separator', { name: 'Resize sidebar' });
  const tabTo = async (target) => {
    for (let i = 0; i < 100; i++) {
      if (await target.evaluate((el) => el === document.activeElement)) return;
      await key('Tab');
    }
    await expect(target).toBeFocused();
  };
  await expect(page.locator('.dm-app-scroll .dm-container')).toHaveCount(1);
  await shot(page, 'list');
  await expect(page.getByRole('navigation')).toHaveCSS('width', '244px');
  await tabTo(divider);
  await key('ArrowLeft');
  await expect(divider).toHaveAttribute('aria-valuenow', '236');
  await key('[');
  await expect(page.getByRole('navigation')).toBeHidden();
  await key('[');
  await expect(divider).toHaveAttribute('aria-valuenow', '236');
  await expect(divider).toBeFocused();
  await key('Control+k');
  const input = page.getByRole('combobox');
  await expect(input).toBeFocused();
  await page.keyboard.type('ORB-142');
  const hint = page.getByText('Esc', { exact: true });
  const lines = await hint.evaluate((el) => el.clientHeight / parseFloat(getComputedStyle(el).lineHeight));
  expect(lines).toBeLessThan(1.5);
  await shot(page, 'palette');
  await key('Enter');
  const panel = page.getByRole('dialog');
  await expect(panel).toContainText('ORB-142');
  await shot(page, 'details');
  await tabTo(panel.getByRole('button', { name: /Status/ }));
  await key('Enter');
  await expect(page.getByRole('menuitem').first()).toBeFocused();
  await key('End');
  await expect(page.getByRole('menuitem').last()).toBeFocused();
  await key('Enter');
  await expect(panel.getByRole('button', { name: /Status/ })).toContainText('Done');
  await expect(panel.getByRole('button', { name: /Status/ })).toBeFocused();
  await key('Escape');
  await expect(panel).toBeHidden();
  await tabTo(button('Board'));
  await key('Enter');
  await expect(page.getByRole('region', { name: 'Done', exact: true })).toContainText('ORB-142');
  await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce' });
  await shot(page, 'board-dark');
  await key('Control+k');
  await expect(input).toBeFocused();
  await page.keyboard.type('Inbox');
  await key('Enter');
  await tabTo(button('Mira Kim Unread 10:24 Review the release checklist'));
  await key('ArrowDown');
  await key('ArrowUp');
  await key('Enter');
  await expect(page.getByRole('article')).toContainText('release checklist');
  await expect(page.getByRole('article')).toBeFocused();
  await key('Control+k');
  await expect(input).toBeFocused();
  await page.keyboard.type('All issues');
  await key('Enter');
  await expect(page.getByRole('region', { name: 'Done', exact: true })).toContainText('ORB-142');
});

test('rollback, clamp and restore without silently persisting a preview', async ({ page }) => {
  const divider = page.getByRole('separator', { name: 'Resize sidebar' });
  async function drag(x) {
    const box = await divider.boundingBox();
    await page.mouse.move(box.x + box.width / 2, 100);
    await page.mouse.down();
    await page.mouse.move(x, 100);
  }
  await drag(310);
  await page.keyboard.press('Escape');
  await page.mouse.up();
  await expect(divider).toHaveAttribute('aria-valuenow', '244');
  await drag(210);
  await divider.evaluate((el) =>
    el.dispatchEvent(new PointerEvent('pointercancel', { pointerId: 1, bubbles: true })),
  );
  await page.mouse.up();
  await expect(divider).toHaveAttribute('aria-valuenow', '244');
  await drag(60);
  await page.mouse.up();
  await expect(divider).toHaveAttribute('aria-valuenow', '192');
  await drag(450);
  await page.mouse.up();
  await expect(divider).toHaveAttribute('aria-valuenow', '330');
  await drag(30);
  await page.mouse.up();
  await expect(page.getByRole('navigation')).toBeHidden();
  await page.mouse.move(1, 120);
  await expect(page.getByRole('navigation')).toBeVisible();
  await page.mouse.move(190, 150);
  await page.keyboard.press('Escape');
  await expect(page.getByRole('navigation')).toBeHidden();
  await page.getByRole('button', { name: 'Show sidebar' }).click();
  await expect(divider).toHaveAttribute('aria-valuenow', '330');
  await page.reload();
  await expect(divider).toHaveAttribute('aria-valuenow', '244');
});

test('narrow: contained board, return from details and one-pane inbox', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 760 });
  await shot(page, 'narrow');
  const button = (name) => page.getByRole('button', { name, exact: true });
  await button('Board').click();
  await page.getByRole('button', { name: /^Open ORB-142/ }).click();
  await shot(page, 'narrow-details');
  await button('Close details').click();
  await expect(page.getByRole('button', { name: /^Open ORB-142/ })).toBeFocused();
  await button('Open navigation').click();
  await page.getByRole('button', { name: /Inbox/ }).click();
  await button('Mira Kim Unread 10:24 Review the release checklist').click();
  await button('Back to messages').click();
  await expect(button('Mira Kim Unread 10:24 Review the release checklist')).toBeFocused();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(375);
});

test('shared selection, inline child, filter reset and display controls', async ({ page }) => {
  const button = (name) => page.getByRole('button', { name, exact: true });
  await page.getByRole('checkbox', { name: 'Select ORB-142' }).click();
  await button('Board').click();
  await expect(page.getByText('1 selected', { exact: true })).toBeVisible();
  await page.keyboard.press('Control+k');
  await expect(page.getByRole('dialog')).toContainText('1 selected');
  await page.keyboard.press('Escape');
  await button('Clear selection').click();
  await button('List').click();
  await button('Actions for ORB-142').click();
  await page.getByRole('menuitem', { name: 'Add child' }).click();
  await page.getByLabel('Issue title').fill('Check focus order');
  await page.keyboard.press('Enter');
  await expect(page.getByText('Check focus order')).toBeVisible();
  await button('Filter').click();
  await page.getByLabel('Filter issues').fill('never-found');
  await page.keyboard.press('Escape');
  await button('Reset filters').click();
  await button('Display').click();
  await page.getByRole('checkbox', { name: 'Show IDs' }).click();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('main').locator('.dmx-id')).toHaveCount(0);
});

test('list has no serious accessibility violations', async ({ page }) => {
  const report = await new AxeBuilder({ page }).analyze();
  expect(
    report.violations
      .filter((v) => ['serious', 'critical'].includes(v.impact))
      .map((v) => [v.id, v.nodes[0].html]),
  ).toEqual([]);
});

test('controlled host: stale requests, abort, retry, focus, disabled shortcuts and two themes', async ({
  page,
}) => {
  await page.goto(`${url}/host`);
  const first = page.getByRole('main').first();
  const second = page.getByRole('main').last();
  await second.getByRole('button', { name: 'Board', exact: true }).focus();
  await page.keyboard.press('Control+k');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  const invoker = first.getByRole('button', { name: 'List', exact: true });
  await invoker.focus();
  await page.keyboard.press('Meta+k');
  const input = page.getByRole('combobox');
  await expect(input).toBeFocused();
  await expect(page.getByRole('dialog')).toHaveCSS('color-scheme', 'dark');
  const fire = async (event) => {
    await expect(page.locator('body')).toHaveAttribute('data-request', event.split(':')[1]);
    await page.evaluate((e) => window.dispatchEvent(new Event(e)), event);
  };
  await input.fill('old');
  await expect(page.getByText('Searching…')).toBeVisible();
  await input.fill('new');
  await expect(page.locator('body')).toHaveAttribute('data-aborted', 'old');
  await fire('finish:new');
  await expect(page.getByText('Remote new')).toBeVisible();
  await page.evaluate(() => window.dispatchEvent(new Event('finish:old')));
  await expect(page.getByText('Remote old')).toHaveCount(0);
  await input.fill('retry');
  await fire('fail:retry');
  await page.getByRole('button', { name: 'Retry' }).click();
  await expect(page.getByText('Searching…')).toBeVisible();
  await fire('finish:retry');
  await expect(page.getByText('Remote retry')).toBeVisible();
  await input.fill('last');
  await expect(page.locator('body')).toHaveAttribute('data-request', 'last');
  await page.keyboard.press('Escape');
  await expect(invoker).toBeFocused();
  await page.evaluate(() => window.dispatchEvent(new Event('finish:last')));
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.keyboard.press('Control+k');
  await expect(page.getByText('Remote last')).toHaveCount(0);
  await input.press('ArrowUp');
  await input.press('Enter');
  await expect(page.getByRole('dialog')).toContainText('Format');
});

test('opt-in storage persists only committed layout and handles blocked storage', async ({ page }) => {
  await page.goto(`${url}/host`);
  const divider = page.getByRole('separator', { name: 'Resize sidebar' }).first();
  await divider.press('ArrowRight');
  await page.reload();
  await expect(divider).toHaveAttribute('aria-valuenow', '252');
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('trial:alpha')))).toEqual({
    width: 252,
    pinned: true,
    folded: [],
  });
  await page.addInitScript(() =>
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw new Error('Blocked');
      },
    }),
  );
  await page.reload();
  await expect(divider).toHaveAttribute('aria-valuenow', '244');
  await divider.press('ArrowRight');
  await expect(divider).toHaveAttribute('aria-valuenow', '252');
});

test('custom host: unmapped, empty column, selection scope, retry and one request', async ({ page }) => {
  await page.goto(`${url}/host`);
  const main = page.getByRole('main').first();
  const select = main.getByRole('checkbox', { name: 'Select A-1' });
  await main.getByRole('button', { name: 'Board' }).click();
  await expect(main.getByRole('region', { name: 'Unmapped' })).toContainText('Format');
  const row = main.getByRole('button', { name: /Open A-1/ });
  await row.press('ArrowRight');
  await expect(main.getByRole('group', { name: 'Empty column: Published' })).toBeFocused();
  await select.click();
  await page.getByText('Switch account').click();
  await expect(select).not.toBeChecked();
  await select.click();
  await page.getByText('Change access').click();
  await expect(select).not.toBeChecked();
  await expect(main.getByRole('button', { name: /Status for A-1/ })).toHaveCount(0);
  await page.getByText('Change access').click();
  await select.click();
  await page.keyboard.press('Control+k');
  const input = page.getByRole('combobox');
  await input.fill('Move 1 to Published');
  await input.press('Enter');
  await expect(page.getByLabel('Requests')).toHaveText('A-1 to published');
  await expect(main.getByRole('region', { name: 'Published' })).toContainText('Proofread');
  await main.getByRole('button', { name: 'New' }).click();
  await page.getByLabel('Issue title').fill('Retry draft');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('alert')).toContainText('Try again');
  await expect(page.getByLabel('Issue title')).toHaveValue('Retry draft');
  await page.getByRole('button', { name: 'Create', exact: true }).click();
  await expect(page.getByLabel('Saves')).toHaveText('2');
});

test('moving an issue keeps keyboard navigation alive; full search filters by type', async ({ page }) => {
  const row = page.getByRole('button', { name: /^Open ORB-142/ });
  await row.press('ArrowDown');
  await expect(page.getByRole('button', { name: /^Open ORB-141/ })).toBeFocused();
  await page.getByRole('button', { name: /^Status for ORB-142/ }).click();
  await page.getByRole('menuitem', { name: 'Done' }).click();
  await expect(row).toBeFocused();
  await page.keyboard.press('Control+k');
  const input = page.getByRole('combobox');
  await input.fill('ORB-');
  await page.getByRole('button', { name: 'View all results' }).click();
  await page.getByRole('button', { name: 'Page', exact: true }).click();
  await expect(page.getByText('No matches')).toBeVisible();
  await page.getByRole('button', { name: 'Issue', exact: true }).click();
  await expect(page.getByRole('option')).toHaveCount(15);
});

test('narrow drawer opens search, respects typing and restores focus', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 720 });
  const open = page.getByRole('button', { name: 'Open navigation' });
  await open.click();
  await page.getByRole('button', { name: 'Search', exact: true }).click();
  const input = page.getByRole('combobox');
  await expect(input).toBeFocused();
  await input.press('[');
  await expect(input).toHaveValue('[');
  await input.press('Escape');
  await expect(open).toBeFocused();
});

test('folding, visibility and create actions are usable from the shell', async ({ page }) => {
  const button = (name) => page.getByRole('button', { name, exact: true });
  await button('Product engineering').click();
  await expect(button('All issues')).toBeHidden();
  await button('Product engineering').click();
  await button('More').click();
  await page.getByRole('checkbox', { name: 'Platform' }).click();
  await page.keyboard.press('Escape');
  await expect(button('Platform')).toBeHidden();
  await button('Board').click();
  await button('Add to Todo').click();
  await page.getByLabel('Issue title').fill('Check narrow layouts');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('region', { name: 'Todo' })).toContainText('Check narrow layouts');
  await button('New').click();
  await page.getByLabel('Issue title').fill('Draft notes');
  await page.keyboard.press('Control+k');
  await expect(page.getByRole('combobox')).toHaveCount(0);
  await page.keyboard.press('Enter');
  await expect(page.getByText('Draft notes')).toBeVisible();
});

test('old selections stay invalid until a delayed host acknowledges the empty selection', async ({ page }) => {
  await page.goto(`${url}/host`);
  const button = (name) => page.getByRole('button', { name, exact: true });
  const checkbox = page.getByRole('checkbox', { name: 'Select A-1' });
  await button('Delay reset').click();
  await checkbox.click();
  await button('Switch account').click();
  for (let i = 0; i < 3; i++) {
    await button(`Refresh ${i}`).click();
    await expect(checkbox).not.toBeChecked();
    await expect(button('Change status')).toHaveCount(0);
  }
  await checkbox.press('Control+k');
  await expect(page.getByRole('combobox')).toBeFocused();
  await expect(page.getByRole('option', { name: /Move 1/ })).toHaveCount(0);
  await page.keyboard.press('Escape');
  await button('Acknowledge reset').click();
  await checkbox.click();
  await expect(checkbox).toBeChecked();
  await expect(button('Change status')).toBeVisible();
});

test('pending palette action cannot cross the switch that closed the menu', async ({ page }) => {
  await page.goto(`${url}/host`);
  await page.getByText('Switch on Enter').click();
  await page.getByRole('checkbox', { name: 'Select A-1' }).click();
  await page.keyboard.press('Control+k');
  const input = page.getByRole('combobox');
  await input.fill('Move 1 to Published');
  await expect(page.getByRole('option')).toContainText('Move 1 to Published');
  await input.press('Enter');
  await expect(page.getByLabel('Account')).toHaveText('beta');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.getByRole('button', { name: 'Refresh 0' }).click();
  await expect(page.getByLabel('Requests')).toBeEmpty();
  await expect(page.getByRole('region', { name: 'Review', exact: true })).toContainText('Proofread');
});

test('the new account and permissions start with fresh list, board and reader state', async ({ page }) => {
  await page.getByRole('button', { name: 'Add to Backlog' }).click();
  const title = page.getByLabel('Issue title');
  await title.fill('Private to Orbit');
  await page.getByRole('button', { name: /Switch workspace/ }).click();
  await page.getByRole('menuitem', { name: 'Relay Studio' }).click();
  await expect(title).toHaveCount(0);
  await page.goto(`${url}/host`);
  const first = page.getByRole('main').first();
  await first.getByRole('button', { name: 'Board', exact: true }).click();
  await first.getByRole('button', { name: 'Add to Review' }).click();
  await title.fill('First role only');
  await page.getByText('Change access').click();
  await expect(title).toHaveCount(0);
  await page.getByText('Read messages').click();
  await page.getByRole('button', { name: 'Editorial review' }).click();
  await expect(page.getByRole('article')).toBeFocused();
  await page.getByText('Switch account').click();
  await expect(page.getByRole('article')).toHaveCount(0);
});

const settle = (page, outcome) => page.evaluate((detail) => {
  window.dispatchEvent(new CustomEvent('settle-save', { detail }));
}, outcome);

test('a deferred modal save resists Escape, outside clicks and resubmission; failure keeps the draft', async ({ page }) => {
  await page.goto(`${url}/host`);
  await page.getByText('Defer saves').click();
  const trigger = page.getByRole('main').first().getByRole('button', { name: 'New', exact: true });
  await trigger.click();
  const title = page.getByLabel('Issue title');
  await title.fill('Publish once');
  await title.press('Enter');
  await page.keyboard.press('Escape');
  await expect(title).toHaveValue('Publish once');
  await page.mouse.click(25, 280);
  await expect(title).toHaveValue('Publish once');
  await page.keyboard.press('Enter');
  await expect(page.getByLabel('Saves')).toHaveText('1');
  await settle(page, 'failure');
  await expect(page.getByRole('alert')).toContainText('Try again');
  await expect(title).toHaveValue('Publish once');
  await title.press('Enter');
  await expect(page.getByLabel('Saves')).toHaveText('2');
  await settle(page, 'success');
  await expect(trigger).toBeFocused();
  await trigger.click();
  await title.fill('Cancel before submitting');
  await title.press('Escape');
  await expect(trigger).toBeFocused();
  await expect(page.getByLabel('Saves')).toHaveText('2');
});

test('an old deferred success cannot close a new draft after an external account change', async ({ page }) => {
  await page.goto(`${url}/host`);
  await page.getByText('Defer saves').click();
  const trigger = page.getByRole('main').first().getByRole('button', { name: 'New', exact: true });
  await trigger.click();
  const title = page.getByLabel('Issue title');
  await title.fill('From account A');
  await title.press('Enter');
  await expect(page.getByLabel('Saves')).toHaveText('1');
  await page.getByText('Switch account').evaluate((el) => el.click());
  await expect(trigger).toBeVisible();
  await trigger.click();
  await title.fill('For account B');
  await settle(page, 'success');
  await page.getByText('Refresh 0').evaluate((el) => el.click());
  await expect(page.getByText('Refresh 1')).toHaveCount(1);
  await expect(title).toHaveValue('For account B');
  await expect(title).toBeFocused();
});

test('pending inline creation cannot be toggled off and can be cancelled after rejection', async ({ page }) => {
  await page.goto(`${url}/host`);
  await page.getByText('Defer saves').click();
  const add = page.getByRole('button', { name: 'Add to Review', exact: true });
  await add.click();
  const title = page.getByLabel('Issue title');
  await title.fill('Keep this');
  await title.press('Enter');
  await add.evaluate((el) => el.click());
  await expect(title).toHaveValue('Keep this');
  await settle(page, 'failure');
  await expect(page.getByRole('main').first().getByRole('alert')).toContainText('Try again');
  await title.press('Escape');
  await expect(add).toBeFocused();
  await expect(page.getByLabel('Saves')).toHaveText('1');
});

test('both halves of the first palette are above an adjacent workspace', async ({ page }) => {
  await page.goto(`${url}/host`);
  await page.getByRole('main').first().getByRole('button', { name: 'List', exact: true }).press('Control+k');
  const input = page.getByRole('combobox');
  await expect(input).toBeFocused();
  const hit = await input.evaluate((el) => {
    const rect = el.getBoundingClientRect();
    return [rect.left + 15, rect.right - 15].map(x => document.elementFromPoint(x, rect.top + 10) === el);
  });
  expect(hit).toEqual([true, true]);
  // Radix may block pointer events on the sibling even when it paints above
  // the dialog. Check actual pixels on both sides of the workspace boundary.
  const bounds = await input.boundingBox();
  const strip = await page.screenshot({
    clip: { x: Math.round(bounds.x + 12), y: Math.round(bounds.y + 6), width: Math.floor(bounds.width - 24), height: 1 },
  });
  const colors = await page.evaluate(async png => {
    const image = await createImageBitmap(await (await fetch(`data:image/png;base64,${png}`)).blob());
    const ctx = new OffscreenCanvas(image.width, 1).getContext('2d', { willReadFrequently: true });
    ctx.drawImage(image, 0, 0);
    return [0, image.width - 1].map(x => [...ctx.getImageData(x, 0, 1, 1).data]);
  }, strip.toString('base64'));
  expect(colors[1]).toEqual(colors[0]);
  await input.fill('Proofread');
  const option = page.getByRole('option', { name: /Proofread/ });
  const rect = await option.boundingBox();
  await page.mouse.click(rect.x + rect.width - 15, rect.y + rect.height / 2);
  await expect(page.getByRole('dialog')).toContainText('Proofread');
});

for (const width of [1440, 375]) {
  test(`installed inbox respects immediate focus at ${width}px`, async ({ page }) => {
    const button = (name) => page.getByRole('button', { name, exact: true });
    await page.setViewportSize({ width, height: 760 });
    await page.keyboard.press('Control+k');
    await expect(page.getByRole('combobox')).toBeFocused();
    await page.keyboard.type('Inbox');
    await page.keyboard.press('Enter');
    const reader = page.getByRole('article');
    const read = button('Mira Kim 10:24 Review the release checklist');
    const last = button('Rae Ali Yesterday Preview latency is down');

    // Move focus in the first microtask after the pane switches, before the next
    // paint. Never use locator.press on the intended target: it would refocus it.
    async function enterAndMoveFocus(opening) {
      await page.evaluate((opening) => {
        const observer = new MutationObserver(() => {
          const article = document.querySelector('article');
          if (!!article !== opening) return;
          observer.disconnect();
          const buttons = (article ?? document).querySelectorAll('button');
          const text = opening ? 'Mark read' : 'Preview latency is down';
          Array.from(buttons).find((el) => el.textContent.includes(text)).focus();
        });
        observer.observe(document.body, { childList: true, subtree: true });
      }, opening);
      await page.keyboard.press('Enter');
      await page.evaluate(
        () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))),
      );
    }

    await button('Mira Kim Unread 10:24 Review the release checklist').focus();
    await enterAndMoveFocus(true);
    await page.keyboard.press('Enter');
    await expect(button('Mark read')).toHaveCount(0);
    await expect(reader).toBeFocused();
    if (width >= 768) {
      await read.press('Enter'); // reopen the already selected row
      await expect(reader).toBeFocused();
    }
    await page.keyboard.press('Escape');
    await expect(read).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(reader).toBeFocused();
    await button('Back to messages').focus();
    await enterAndMoveFocus(false);
    await expect(last).toBeFocused();
    await read.press('Enter');
    await expect(reader).toBeFocused();
    await button('Archive').focus();
    await enterAndMoveFocus(false);
    await expect(last).toBeFocused();
    await expect(read).toHaveCount(0);
  });
}

for (const action of ['wait', 'move focus', 'move focus then blur', 'reopen']) {
  test(`controlled inbox: delayed final archive when I ${action}`, async ({ page }) => {
    await page.goto(`${url}/host`);
    const button = (name) => page.getByRole('button', { name, exact: true });
    const row = button('Editorial review');
    const other = button('Switch account');
    const empty = page.getByRole('heading', { name: 'Your inbox is empty' });
    await button('Read messages').click();
    await row.press('Enter');
    await button('Archive').press('Enter');
    await expect(page.getByRole('article')).toHaveCount(0);
    await expect(row).toBeVisible();
    // A host refresh need not be the acknowledgement. Don't move focus for it.
    await button('Refresh 0').evaluate((el) => el.click());
    await expect(button('Refresh 1')).toBeVisible();
    if (action.startsWith('move')) {
      await other.focus();
      if (action.endsWith('blur')) await other.evaluate((el) => el.blur());
    } else if (action === 'reopen') {
      await row.press('Enter');
      await expect(page.getByRole('article')).toBeFocused();
    }
    await button('Confirm archive').evaluate((el) => el.click());
    await expect(empty).toBeVisible();
    if (action === 'wait') {
      await expect(empty).toBeFocused();
      // Later unrelated changes, including mounting an empty Inbox, must not replay the request.
      await button('Toggle mail').evaluate((el) => el.click());
      await expect(row).toBeVisible();
      await button('Toggle mail').evaluate((el) => el.click());
      await expect(empty).toBeVisible();
      await expect(empty).not.toBeFocused();
      await button('Read messages').click();
      await button('Read messages').click();
      await expect(empty).toBeVisible();
      await expect(button('Read messages')).toBeFocused();
    } else {
      await expect(empty).not.toBeFocused();
      if (action === 'move focus') await expect(other).toBeFocused();
    }
  });
}

test('installed inbox announces metadata, marks read and restores archive focus', async ({ page }) => {
  const button = (name) => page.getByRole('button', { name, exact: true });
  await page.getByRole('button', { name: /Inbox/ }).click();
  const unread = button('Mira Kim Unread 10:24 Review the release checklist');
  await expect(unread).toBeVisible();
  await expect(button('Rae Ali Yesterday Preview latency is down')).toBeVisible();
  const results = await new AxeBuilder({ page }).analyze();
  expect(results.violations.filter((v) => ['critical', 'serious'].includes(v.impact))).toEqual([]);
  await unread.press('Enter');
  await button('Mark read').press('Enter');
  await expect(page.getByRole('article')).toBeFocused();
  await expect(button('Mira Kim 10:24 Review the release checklist')).toBeVisible();
  for (const next of [
    'Theo West Unread 09:10 New contour samples',
    'Rae Ali Yesterday Preview latency is down',
  ]) {
    await button('Archive').press('Enter');
    await expect(button(next)).toBeFocused();
    await page.keyboard.press('Enter');
  }
  await button('Archive').press('Enter');
  await expect(page.getByRole('heading', { name: 'Your inbox is empty' })).toBeFocused();
});
test('all ten installed standalone pages supply scoped tokens', async ({ page }) => {
  for (const id of [
    'workspace',
    'sidebar',
    'issue-list',
    'issue-board',
    'inbox',
    'command-menu',
    'record-inspector',
    'record-composer',
    'data-table',
    'view-toolbar',
  ]) {
    await page.goto(`${url}/examples/${id}`);
    const scope = page.locator('.dm-theme').first();
    await expect(scope, id).toBeVisible();
    for (const theme of ['light', 'dark']) {
      await page.emulateMedia({ colorScheme: theme });
      await expect(scope).toHaveCSS('color-scheme', theme);
      expect(
        await scope.evaluate((el) =>
          ['--dm-surface', '--dm-text', '--dm-focus'].every((key) =>
            getComputedStyle(el).getPropertyValue(key).trim(),
          ),
        ),
        id,
      ).toBe(true);
    }
  }
});

for (const source of ['Search', 'issue', 'workspace']) {
  test(`handoff: Back from full search restores ${source}`, async ({ page }) => {
    const trigger = source === 'workspace'
      ? page.locator('.dmx-root')
      : page.getByRole('button', { name: source === 'Search' ? /^Search$/ : /^Open ORB-142/ });
    await trigger.press('Control+k');
    await page.getByRole('combobox').fill('ORB-');
    await page.getByRole('button', { name: 'View all results' }).press('Enter');
    await page.getByRole('button', { name: 'Back', exact: true }).press('Enter');
    const restored = source === 'workspace' ? page.locator('[data-issue]').first() : trigger;
    await expect(restored).toBeFocused();
    await expect(restored).toBeInViewport();
  });
}

test('handoff: Back skips a search trigger hidden by a narrower viewport', async ({ page }) => {
  await page.getByRole('button', { name: 'Search', exact: true }).press('Enter');
  await page.getByRole('button', { name: 'View all results' }).press('Enter');
  await page.setViewportSize({ width: 375, height: 760 });
  await page.getByRole('button', { name: 'Back', exact: true }).press('Enter');
  await expect(page.locator('[data-issue]').first()).toBeFocused();
});

test('handoff: a closed drawer hint cannot consume the message reader Escape', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 760 });
  const opener = page.getByRole('button', { name: 'Open navigation' });
  await opener.click();
  await page.getByRole('button', { name: /Inbox/ }).click();
  const first = page.getByRole('button', { name: /Review the release checklist/ });
  await first.press('Enter');
  await page.getByRole('button', { name: 'Mark read' }).press('Enter');
  await expect(page.getByRole('article')).toBeFocused();
  await page.mouse.move(350, 700);
  await expect(opener).not.toBeFocused();
  await expect(page.getByRole('tooltip', { name: 'Open navigation' })).toBeHidden();
  await page.keyboard.press('Escape');
  await expect(first).toBeFocused();
});

for (const query of ['ORB-141', 'ORB-142'])
  test(`final: expand again for ${query} and return to original issue`, async ({ page }) => {
    const row = page.getByRole('button', { name: /^Open ORB-140/ });
    await row.press('Control+k');
    const expand = async (value) => {
      await page.getByRole('dialog').getByRole('combobox').fill(value);
      await page.getByRole('button', { name: 'View all results' }).press('Enter');
      await expect(page.getByRole('dialog')).toHaveCount(0);
    };
    await expand('ORB-142');
    const input = page.getByRole('combobox');
    await input.fill('ORB-');
    await input.press('ArrowDown');
    await page.getByRole('button', { name: 'Page', exact: true }).click();
    await page.getByRole('button', { name: 'Search', exact: true }).click();
    await expand(query);
    await expect(input).toHaveValue(query);
    await expect(input).toBeFocused();
    await expect(page.getByRole('option', { selected: true })).toContainText(query);
    await page.getByRole('button', { name: 'Back', exact: true }).press('Enter');
    await expect(row).toBeFocused();
  });

for (const [width, colorScheme] of [[1440, 'dark'], [320, 'light']]) {
  test(`padding: empty Inbox follows the message inset at ${width}px in ${colorScheme}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme });
    await page.setViewportSize({ width, height: 800 });
    if (width === 320) await page.getByRole('button', { name: 'Open navigation' }).click();
    await page.getByRole('button', { name: /Inbox/ }).click();
    const header = await page.getByRole('heading', { name: 'Inbox', exact: true }).boundingBox();
    const mail = page.locator('.dmx-mail');
    const first = await mail.locator('strong').first().boundingBox();
    for (let i = 0; i < 3; i++) {
      await mail.getByRole('button').first().click();
      await page.getByRole('button', { name: 'Archive', exact: true }).click();
    }
    const empty = await page.getByRole('heading', { name: 'Your inbox is empty' }).boundingBox();
    const box = await mail.boundingBox();
    expect(empty.x - box.x).toBe(20);
    expect(empty.y - box.y).toBe(20);
    expect(empty.x).toBe(first.x);
    if (width === 1440) {
      // The header belongs to the panel. Inbox rows start inside the page gutter.
      const panel = await page.locator('.dm-app-scroll').boundingBox();
      expect(header.x - panel.x).toBe(20);
      expect(box.x - panel.x).toBe(28);
      expect(empty.x - box.x).toBe(header.x - panel.x);
    }
    expect(empty.x + empty.width).toBeLessThanOrEqual(box.x + box.width - 20);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
  });
}

test('palette: workspace and Inbox distinguish shell, canvas, panels and navigation', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const root = page.locator('.dmx-root');
  const nav = page.getByRole('navigation');
  const main = page.locator('.dmx-panel');
  const inbox = nav.getByRole('button', { name: /Inbox/ });
  const current = nav.locator('[aria-current="page"]');
  for (const theme of ['light', 'dark']) {
    await page.emulateMedia({ colorScheme: theme });
    const dark = theme === 'dark';
    const shell = dark ? 'rgb(9, 9, 10)' : 'rgb(249, 249, 250)';
    const canvas = dark ? 'rgb(18, 18, 19)' : 'rgb(249, 249, 250)';
    const raised = dark ? 'rgb(28, 28, 28)' : 'rgb(255, 255, 255)';
    const selected = dark ? 'rgb(35, 35, 37)' : 'rgb(225, 225, 226)';
    const active = dark ? 'rgb(255, 255, 255)' : 'rgb(27, 27, 27)';
    await expect(root).toHaveCSS('color-scheme', theme);
    await page.mouse.move(0, 0);
    const background = locator => locator.evaluate(el => getComputedStyle(el).backgroundColor);
    expect.soft(await background(root)).toBe(shell);
    expect.soft(await background(nav)).toBe(shell);
    expect.soft(await background(main)).toBe(canvas);
    expect.soft(await main.evaluate(el => getComputedStyle(el).borderTopColor)).toBe(dark ? 'rgb(33, 34, 36)' : 'rgb(226, 226, 226)');
    expect.soft(await background(current)).toBe(selected);
    await expect(current).toHaveCSS('font-weight', '500');
    await expect(current.locator('svg')).toHaveCSS('color', active);
    await shot(page, `palette-workspace-${theme}`);
    await inbox.hover();
    expect.soft(await background(inbox)).toBe(dark ? 'rgb(25, 25, 27)' : 'rgb(235, 235, 236)');
    await page.getByRole('button', { name: 'Filter', exact: true }).click();
    const menu = page.getByRole('dialog');
    await expect(menu).toHaveCSS('background-color', raised);
    expect.soft(await menu.evaluate(el => getComputedStyle(el).borderTopColor)).toBe(dark ? 'rgb(47, 47, 48)' : 'rgb(216, 216, 217)');
    await page.keyboard.press('Escape');
    await inbox.click();
    const first = page.locator('.dmx-mail button').first();
    if (dark) expect.soft(await background(main.locator('.dm-split'))).toBe(canvas);
    await first.hover();
    if (dark) expect.soft(await background(first)).toBe(selected);
    await first.click();
    await page.mouse.move(0, 0);
    await expect(first).toHaveAttribute('aria-current', 'true');
    await expect(page.getByRole('article')).toBeVisible();
    expect.soft(await background(main)).toBe(canvas);
    if (dark) expect.soft(await background(first)).toBe(selected);
    await expect(first).toHaveCSS('box-shadow', /inset/);
    expect.soft(await background(page.getByRole('button', { name: 'Mark read', exact: true }))).toBe(raised);
    await shot(page, `palette-inbox-${theme}`);
    await nav.getByRole('button', { name: /All issues/ }).click();
  }
});
