import { test, expect } from './browser.mjs';
import { join } from 'node:path';
import AxeBuilder from '@axe-core/playwright';

const url = process.env.CONSUMER_URL;
const button = (root, name) => root.getByRole('button', { name, exact: true });
const check = (root, name) => root.getByRole('checkbox', { name, exact: true });

async function start(page, path = '') {
  await page.goto(`${url}${path}`);
  await expect(
    path === '/resources' ? page.getByRole('table') : page.locator('.dmx-root').first(),
  ).toBeVisible();
}

for (const hasTouch of [false, true]) {
  test.describe(`zoomed filters with ${hasTouch ? 'touch' : 'mouse'}`, () => {
    // CSS viewport of a 320×568 window at 200% browser zoom.
    test.use({ hasTouch, viewport: { width: 160, height: 284 }, deviceScaleFactor: 2 });
    test('views: Tab exposes the whole nested value and its focus ring', async ({ page }) => {
      await page.goto(`${url}/examples/view-toolbar`);
      // Place the trigger mid-page as in the embedded guide, limiting the available popover height.
      await page.locator('.dmx-resource').evaluate(el => { el.style.marginTop = '140px'; });
      const filter = button(page, 'Filter');
      await filter.press('Enter');
      const dialog = page.getByRole('dialog');
      await expect(dialog.getByLabel('Filter projects')).toBeFocused();
      for (let i = 0; i < 4; i++) await page.keyboard.press('Tab');
      await expect(button(dialog, 'Add group')).toBeFocused();
      await page.keyboard.press('Enter');
      for (let i = 0; i < 6; i++) await page.keyboard.press('Tab');
      const value = dialog.getByLabel('Value');
      await expect(value).toBeFocused();
      await page.keyboard.type('atlas');
      await expect(value).toHaveValue('atlas');
      await expect(value).toHaveCSS('outline-width', '2px');
      const box = await value.boundingBox();
      const panel = await dialog.boundingBox();
      const remove = await button(dialog, 'Remove condition').boundingBox();
      expect.soft(await value.evaluate(el => el.scrollWidth - el.clientWidth)).toBe(0);
      expect.soft(await dialog.evaluate(el => el.scrollWidth - el.clientWidth)).toBe(0);
      // The two-pixel ring is offset another two pixels outside the field.
      expect.soft(box.y - panel.y).toBeGreaterThanOrEqual(4);
      expect.soft(panel.y + panel.height - box.y - box.height).toBeGreaterThanOrEqual(4);
      expect(remove.x).toBeGreaterThanOrEqual(box.x + box.width);
      expect(remove.x + remove.width).toBeLessThanOrEqual(panel.x + panel.width);
      expect(remove.y + remove.height / 2).toBe(box.y + box.height / 2);
      await page.keyboard.press('Tab');
      await expect(button(dialog, 'Remove condition')).toBeFocused();
      await page.keyboard.press('Tab');
      await expect(button(dialog, 'Remove group')).toBeFocused();
      await expect(button(dialog, 'Remove group')).toBeInViewport({ ratio: 1 });
    });
  });
}

test.describe('narrow touch workspace', () => {
  test.use({ hasTouch: true, viewport: { width: 360, height: 720 } });
  test('views: embedded default title fits without shrinking toolbar actions', async ({ page }) => {
    await start(page);
    const root = page.locator('.dmx-root');
    await root.evaluate(el => { el.style.width = '326px'; });
    const title = page.getByRole('heading', { name: 'All issues', exact: true });
    await expect(title).toBeVisible();
    const header = root.locator('.dmx-header');
    await expect(header).toHaveCSS('height', '44px');
    expect(await title.evaluate(el => el.scrollWidth <= el.clientWidth && el.scrollHeight <= el.clientHeight)).toBe(true);
    const actions = await header.getByRole('button').evaluateAll(items =>
      items.map(el => Math.min(el.getBoundingClientRect().width, el.getBoundingClientRect().height)),
    );
    expect(actions).toHaveLength(6);
    expect(Math.min(...actions)).toBeGreaterThanOrEqual(44);
    expect(await header.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
  });
});

for (const width of [320, 480, 768, 1440]) {
  test.describe(`nested filter at ${width}px`, () => {
    test.use({ hasTouch: width !== 1440, viewport: { width, height: 850 } });
    test('views: nested filter selects leave room for labels, arrows and values', async ({ page }) => {
      await start(page);
      await button(page, 'Filter').click();
      const dialog = page.getByRole('dialog');
      await button(dialog, 'Add group').click();
      await button(dialog, 'Add group').last().click();
      await dialog.getByLabel('Field').last().selectOption('assignee');
      await dialog.getByLabel('Operator').last().selectOption('contains');
      await dialog.getByLabel('Value').last().fill('River');
      await expect(dialog.getByLabel('Operator').last()).toHaveValue('contains');
      await expect(dialog.getByLabel('Field').last()).toHaveValue('assignee');
      const clipped = await dialog.evaluate(panel => {
        const context = document.createElement('canvas').getContext('2d');
        const issues = [];
        for (const select of panel.querySelectorAll('select')) {
          const css = getComputedStyle(select);
          context.font = `${css.fontWeight} ${css.fontSize} ${css.fontFamily}`;
          context.letterSpacing = css.letterSpacing;
          const label = select.selectedOptions[0].text;
          const room = select.clientWidth - parseFloat(css.paddingLeft) - parseFloat(css.paddingRight);
          const needed = context.measureText(label).width;
          if (needed > room + 1 || select.getBoundingClientRect().right > innerWidth)
            issues.push({ label, room, needed });
        }
        for (const input of panel.querySelectorAll('input[aria-label="Value"]')) {
          if (input.clientWidth < 90) issues.push({ valueWidth: input.clientWidth });
          const box = input.getBoundingClientRect();
          const remove = input.closest('.dmx-rule')
            .querySelector('[aria-label="Remove condition"]')
            .getBoundingClientRect();
          if (remove.left < box.right || Math.abs(remove.top + remove.height / 2 - box.top - box.height / 2) > 1)
            issues.push('detached condition removal');
        }
        for (const group of panel.querySelectorAll('.dmx-rule > .dmx-builder')) {
          const remove = group.nextElementSibling.getBoundingClientRect();
          const box = group.getBoundingClientRect();
          if (remove.left < box.right || remove.top < box.top || remove.bottom > box.bottom)
            issues.push('detached group removal');
        }
        if (panel.scrollWidth > panel.clientWidth) issues.push('horizontal overflow');
        return issues;
      });
      expect(clipped).toEqual([]);
      await button(dialog, 'Remove group').first().click();
      await expect(button(dialog, 'Remove group')).toHaveCount(1);
    });
  });
}

test('views: preview nested alternatives, save, cancel edits, restore list properties and matching IDs', async ({
  page,
}) => {
  await start(page);
  const ids = () =>
    page.locator('[data-issue]').evaluateAll((rows) => rows.map((row) => row.dataset.issue).sort());
  const original = await ids();
  await button(page, 'Filter').click();
  const dialog = page.getByRole('dialog');
  await button(dialog, 'Add condition').click();
  await expect(dialog.getByLabel('Field').last()).not.toHaveCSS('background-image', 'none');
  await expect(dialog.getByLabel('Field').last()).toHaveCSS('padding-inline-end', '32px');
  await dialog.getByLabel('Field').last().selectOption('labels');
  await dialog.getByLabel('Value').last().fill('Platform');
  await button(dialog, 'Add group').click();
  await dialog.getByLabel('Match').last().selectOption('or');
  await dialog.getByLabel('Field').last().selectOption('priority');
  await dialog.getByLabel('Value').last().fill('High');
  expect(await ids()).toEqual(['ORB-140']);
  await button(dialog, 'Add condition').last().click();
  await dialog.getByLabel('Field').last().selectOption('priority');
  await dialog.getByLabel('Value').last().fill('Low');
  const matching = await ids();
  expect(matching).toContain('ORB-140');
  expect(matching).toContain('ORB-147');
  expect(matching).not.toContain('ORB-142');
  await page.keyboard.press('Escape');
  await button(page, 'Display').click();
  await check(page, 'Show IDs').click();
  await page.getByLabel('Group by').selectOption('priority');
  await page.getByLabel('Sort by').selectOption('title');
  await page.keyboard.press('Escape');
  await check(page, 'Select ORB-147').click();
  await button(page, 'Saved views').click();
  await expect(page.getByLabel('View scope')).toHaveValue('personal');
  await page.getByLabel('View name').fill('Platform triage');
  await button(page, 'Save view').click();
  await button(page, 'Clear filters').click();
  expect(await ids()).toEqual(original);
  await button(page, 'Saved views').click();
  await button(page, 'Cancel changes').click();
  expect(await ids()).toEqual(matching);
  await button(page, 'Display').click();
  await button(page, 'Reset display').click();
  await page.keyboard.press('Escape');
  await button(page, 'Clear filters').click();
  await button(page, 'Saved views').click();
  await button(page, 'Platform triage').click();
  expect(await ids()).toEqual(matching);
  await expect(check(page, 'Select ORB-147')).not.toBeChecked();
  await check(page, 'Select ORB-147').click();
  for (const mode of ['Board', 'List']) {
    await button(page, mode).click();
    expect(await ids()).toEqual(matching);
    await expect(check(page, 'Select ORB-147')).toBeChecked();
  }
  await expect(page.locator('.dmx-list .dmx-id')).toHaveCount(0);
  await button(page, 'Display').click();
  await expect(page.getByLabel('Group by')).toHaveValue('priority');
  await expect(page.getByLabel('Sort by')).toHaveValue('title');
  await page.keyboard.press('Escape');
  await button(page, 'Remove Label is Platform').click();
  await expect(button(page, 'Edit Priority is High')).toBeFocused();
  await button(page, 'Edit Priority is High').click();
  await expect(dialog.getByLabel('Value').first()).toBeFocused();
});

test('views: bar, board menu and palette submit the same selection and retry only failed IDs', async ({
  page,
}) => {
  await start(page, '/host');
  const main = page.getByRole('main').first();
  await button(page, 'Fail one').click();
  await button(main, 'Saved views').click();
  await expect(page.getByRole('option', { name: 'Workspace' })).toHaveCount(0);
  await page.keyboard.press('Escape');
  for (const id of ['A-1', 'A-2']) await check(main, `Select ${id}`).click();
  await button(main, 'Board').click();
  await expect(main.getByText('2 selected', { exact: true })).toBeVisible();
  await page.keyboard.press('Control+k');
  await expect(page.getByRole('dialog')).toContainText('2 selected');
  await page.getByRole('combobox').fill('Move 2 to Published');
  await page.getByRole('combobox').press('Enter');
  await expect(page.getByLabel('Requests')).toHaveText('A-1,A-2 to published');
  await expect(check(main, 'Select A-1')).not.toBeChecked();
  await expect(check(main, 'Select A-2')).toBeChecked();
  await button(main, 'Retry 1 failed').click();
  await expect(page.getByLabel('Requests')).toHaveText('A-1,A-2 to published;A-2 to published');
  await expect(button(main, 'Clear selection')).toHaveCount(0);
  for (const id of ['A-1', 'A-2']) await check(main, `Select ${id}`).click();
  await button(main, 'Actions for A-2').click();
  await page.getByRole('menuitem', { name: 'Review' }).click();
  await expect(page.getByLabel('Requests')).toHaveText(/;A-1,A-2 to review$/);
  for (const id of ['A-1', 'A-2']) await check(main, `Select ${id}`).click();
  await button(main, 'Change status').click();
  await page.getByRole('menuitem', { name: 'Published' }).click();
  await expect(page.getByLabel('Requests')).toHaveText(/;A-1,A-2 to published$/);
});

test('table: local paging, disabled rows, keyboard sort, resize, move and hide columns', async ({ page }) => {
  await start(page, '/resources');
  const table = page.getByRole('table');
  await expect(table.getByRole('row')).toHaveCount(4);
  await expect(page.getByText('1–3 of 5')).toBeVisible();
  await expect(check(page, 'Select b')).toBeDisabled();
  await check(page, 'Select page').press('Space');
  await expect(page.getByText('2 selected')).toBeVisible();
  await button(page, 'Next page').press('Enter');
  await expect(page.getByText('4–5 of 5')).toBeVisible();
  await expect(check(page, 'Select page')).not.toBeChecked();
  await expect(button(page, 'Clear selection')).toHaveCount(0);
  await check(page, 'Select page').click();
  await button(page, 'Sort Name').press('Enter');
  await expect(page.getByText('1–3 of 5')).toBeVisible();
  await expect(table.getByRole('columnheader').filter({ hasText: 'Name' })).toHaveAttribute(
    'aria-sort',
    'ascending',
  );
  await expect(table.getByRole('row').nth(1)).toContainText('Amber');
  await expect(check(page, 'Select page')).not.toBeChecked();
  const handle = page.getByRole('separator', { name: 'Resize Name' });
  const width = Number(await handle.getAttribute('aria-valuenow'));
  await handle.press('ArrowRight');
  await expect(handle).toHaveAttribute('aria-valuenow', String(width + 8));
  await button(page, 'Display').click();
  await button(page, 'Move Name right').press('Enter');
  await expect(table.getByRole('columnheader').nth(1)).toContainText('Team');
  await check(page, 'Show Team').press('Space');
  await expect(table.getByText('Team')).toHaveCount(0);
  await button(page, 'Reset display').click();
  await page.keyboard.press('Escape');
  await expect(handle).toHaveAttribute('aria-valuenow', String(width));
  await button(page, 'Actions for a').click();
  await page.getByRole('menuitem', { name: 'Export' }).click();
  await expect(page.getByLabel('Calls')).toHaveText('export:a');
});

test('table: no server-side re-sort or slicing; invalidate confirmation and stale failures across scopes', async ({
  page,
}) => {
  await start(page, '/resources');
  const toolbar = page.locator('.dmx-resource > header').filter({ has: button(page, 'Filter') });
  await button(page, 'Server').click();
  await expect(toolbar).toHaveCount(1);
  await button(page, 'Sort Name').click();
  await expect(page.getByLabel('Query')).toHaveText('0:name:asc');
  await expect(page.getByRole('row').nth(1)).toContainText('Zinc');
  await button(page, 'Next page').click();
  await expect(page.getByLabel('Query')).toHaveText('1:name:asc');
  await expect(page.getByText('4–5 of 5')).toBeVisible();
  await check(page, 'Select page').click();
  await button(page, 'Suspend 2').click();
  await expect(page.getByRole('dialog')).toContainText('Suspend 2');
  await page.keyboard.press('Escape');
  await expect(page.getByLabel('Calls')).toBeEmpty();
  await button(page, 'Suspend 2').click();
  await button(page, 'Confirm').click();
  await expect(page.getByLabel('Calls')).toHaveText('suspend:d,e');
  await expect(button(page, 'Retry 1 failed')).toBeVisible();
  await button(page, 'Change permissions').click();
  await expect(toolbar).toHaveCount(1);
  await expect(button(page, 'Retry 1 failed')).toHaveCount(0);
  await expect(button(page, 'Actions for d')).toHaveCount(0);
  await button(page, 'Change permissions').click();
  await expect(toolbar).toHaveCount(1);
  await check(page, 'Select page').click();
  await button(page, 'Switch space').click();
  await expect(toolbar).toHaveCount(1);
  await expect(check(page, 'Select page')).not.toBeChecked();
  await check(page, 'Select page').click();
  await button(page, 'Filter').click();
  await page.getByLabel('Filter resources').fill('x');
  await page.keyboard.press('Escape');
  await expect(page.getByLabel('Query')).toHaveText('0:name:asc:x');
  await expect(button(page, 'Clear selection')).toHaveCount(0);
});

test('table: empty, retry, denied and no matches are distinct', async ({ page }) => {
  await start(page, '/resources');
  for (const [state, text] of [
    ['empty', 'No resources yet'],
    ['loading', 'Loading…'],
    ['denied', 'Access denied'],
    ['error', 'Could not load resources'],
  ]) {
    await button(page, state).click();
    await expect(page.getByText(text)).toBeVisible();
    await expect(page.getByRole('table')).toHaveCount(0);
  }
  await button(page, 'Retry').click();
  await button(page, 'Filter').click();
  await page.getByLabel('Filter resources').fill('nothing found');
  await page.keyboard.press('Escape');
  await expect(page.getByText('No matches')).toBeVisible();
  await button(page, 'Reset filters').click();
  await expect(page.getByRole('table')).toBeVisible();
  const violations = (await new AxeBuilder({ page }).include('.dmx-resource').analyze()).violations;
  expect(violations.filter((v) => ['serious', 'critical'].includes(v.impact))).toEqual([]);
});

test('views: table and toolbar reflow in both schemes', async ({ page }) => {
  for (const colorScheme of ['light', 'dark'])
    for (const width of [375, 1024, 1440]) {
      await page.emulateMedia({ colorScheme });
      await page.setViewportSize({ width, height: 850 });
      for (const [path, name] of [
        ['/resources', 'table'],
        ['', 'toolbar'],
      ]) {
        await start(page, path);
        if (path) await check(page, 'Select page').click();
        else await button(page, 'Filter').click();
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
        if (process.env.WORKSPACE_SHOTS)
          await page.screenshot({
            path: join(process.env.WORKSPACE_SHOTS, `4a-${name}-${width}-${colorScheme}.png`),
            animations: 'disabled',
          });
      }
    }
});

test('table: destructive retries confirm only the remaining failed targets', async ({ page }) => {
  await start(page, '/resources');
  await check(page, 'Select page').click();
  await button(page, 'Suspend 2').click();
  await button(page, 'Confirm').click();
  await expect(check(page, 'Select a')).not.toBeChecked();
  await expect(check(page, 'Select c')).toBeChecked();
  await check(page, 'Select a').click();
  await button(page, 'Retry 1 failed').click();
  await expect(page.getByRole('dialog')).toContainText('Suspend 1');
  await button(page, 'Confirm').click();
  await expect(page.getByLabel('Calls')).toHaveText('suspend:a,c;suspend:c');
  await expect(check(page, 'Select a')).toBeChecked();
  await expect(check(page, 'Select c')).not.toBeChecked();
});

test('table: eligibility changes and late async failures cannot revive old targets', async ({ page }) => {
  await start(page, '/resources');
  await button(page, 'Defer').click();
  await check(page, 'Select page').click();
  await button(page, 'Export 2').click();
  await button(page, 'Exclude c').click();
  await page.evaluate(() => window.dispatchEvent(new Event('finish-export')));
  await expect(button(page, 'Retry 1 failed')).toBeVisible();
  await button(page, 'Retry 1 failed').click();
  await expect(page.getByLabel('Calls')).toHaveText('export:a,c;export:a');
  await button(page, 'Switch space').click();
  await page.evaluate(() => window.dispatchEvent(new Event('finish-export')));
  await expect(check(page, 'Select page')).not.toBeChecked();
  await expect(button(page, 'Retry 1 failed')).toHaveCount(0);
});

// A controlled host can change selection independently while the modal owns user input.
const external = (page, control) => page.locator(`#host-${control}`).evaluate((el) => el.click());
test('intent: a same-count swap cancels single-selection bulk confirmation but not a row request', async ({
  page,
}) => {
  await start(page, '/resources');
  await button(page, 'Controlled').click();
  await check(page, 'Select a').click();
  await button(page, 'Suspend 1').click();
  await expect(page.getByRole('dialog')).toContainText('Suspend 1');
  await external(page, 'swap');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.getByLabel('Calls')).toBeEmpty();
  await expect(check(page, 'Select c')).toBeChecked();
  await button(page, 'Actions for a').click();
  await page.getByRole('menuitem', { name: 'Suspend' }).click();
  await external(page, 'clear');
  await button(page, 'Confirm').click();
  await expect(page.getByLabel('Calls')).toHaveText('suspend:a');
});

test('intent: retry confirmation expires when the host drops the failed ID', async ({ page }) => {
  await start(page, '/resources');
  await button(page, 'Controlled').click();
  await check(page, 'Select page').click();
  await button(page, 'Suspend 2').click();
  await button(page, 'Confirm').click();
  await button(page, 'Retry 1 failed').click();
  await expect(page.getByRole('dialog')).toContainText('Suspend 1');
  await external(page, 'clear');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.getByLabel('Calls')).toHaveText('suspend:a,c');
  await expect(button(page, 'Retry 1 failed')).toHaveCount(0);
});

test('intent: a late single-selected bulk rejection cannot restore a cleared selection', async ({ page }) => {
  await start(page, '/resources');
  await button(page, 'Controlled').click();
  await button(page, 'Defer').click();
  await check(page, 'Select a').click();
  await button(page, 'Export 1').click();
  await button(page, 'Host clear').click();
  await expect(page.getByLabel('Host selection')).toBeEmpty();
  await page.evaluate(() => window.dispatchEvent(new Event('reject-export')));
  await expect(check(page, 'Select a')).toBeEnabled();
  await expect(page.getByLabel('Host selection')).toBeEmpty();
  await expect(button(page, 'Retry 1 failed')).toHaveCount(0);
  await expect(page.getByLabel('Calls')).toHaveText('export:a');
});

test('intent: row-only failures are announced and retried without selecting the row', async ({ page }) => {
  await start(page, '/resources');
  await button(page, 'Row only').click();
  await button(page, 'Defer').click();
  await expect(check(page, 'Select page')).toHaveCount(0);
  await button(page, 'Actions for c').click();
  await page.getByRole('menuitem', { name: 'Export' }).click();
  await page.evaluate(() => window.dispatchEvent(new Event('reject-export')));
  await expect(page.locator('.dmx-resource [role=alert]')).toContainText('Export');
  await button(page, 'Retry 1 failed').click();
  await expect(page.getByLabel('Calls')).toHaveText('export:c;export:c');
  await expect(page.locator('.dmx-resource [role=alert]')).toHaveCount(0);
  await expect(button(page, 'Clear selection')).toHaveCount(0);
});

test('intent: controlled table without order still permits keyboard moves and protects the final column', async ({
  page,
}) => {
  await start(page, '/resources');
  await button(page, 'Controlled').click();
  await button(page, 'Display').click();
  await expect(button(page, 'Move Name right')).toBeVisible();
  await check(page, 'Show Team').press('Space');
  await expect(check(page, 'Show Name')).toBeDisabled();
  await check(page, 'Show Team').press('Space');
  await button(page, 'Move Name right').press('Enter');
  await expect(page.getByRole('columnheader').nth(1)).toContainText('Team');
});

test('intent: a filtered-out search result can change status in details, retaining keyboard focus', async ({
  page,
}) => {
  await start(page);
  await button(page, 'Filter').click();
  await page.getByLabel('Filter issues').fill('ORB-148');
  await page.keyboard.press('Escape');
  await expect(check(page, 'Select ORB-142')).toHaveCount(0);
  await check(page, 'Select ORB-148').click();
  await page.keyboard.press('Control+k');
  const combo = page.getByRole('combobox');
  await combo.fill('ORB-142');
  await combo.press('Enter');
  const status = page.getByRole('dialog').getByRole('button', { name: /Status for ORB-142/ });
  await status.press('Enter');
  await page.getByRole('menuitem', { name: 'Done' }).press('Enter');
  await expect(status).toContainText('Done');
  await expect(status).toBeFocused();
  await expect(check(page, 'Select ORB-148')).toBeChecked();
});

test('intent: pending status disables compact, menu and inspector status changes without losing controls', async ({
  page,
}) => {
  await start(page, '/host');
  await button(page, 'Defer status').click();
  const main = page.getByRole('main').first();
  await check(main, 'Select A-1').click();
  await button(main, 'Change status').click();
  await page.getByRole('menuitem', { name: 'Published' }).click();
  const compact = main.getByRole('button', { name: /Status for A-1/ });
  await expect(compact).toBeDisabled();
  await button(main, 'Actions for A-2').click();
  await expect(page.getByRole('menuitem', { name: 'Published' })).toBeDisabled();
  await page.getByRole('menuitem', { name: 'Open details' }).click();
  const inspector = page.getByRole('dialog').getByRole('button', { name: /Status for A-2/ });
  await expect(inspector).toBeDisabled();
  await page.evaluate(() => window.dispatchEvent(new Event('finish-status')));
  await expect(inspector).toBeEnabled();
  await expect(compact).toBeEnabled();
  await expect(page.getByLabel('Requests')).toHaveText('A-1 to published');
});

for (const boundary of ['space', 'permission', 'page', 'query'])
  test(`final: row menu closes on external ${boundary} change with repeated IDs`, async ({ page }) => {
    await start(page, '/resources');
    await button(page, 'Server').click();
    await button(page, 'Actions for a').click();
    await expect(page.getByRole('menuitem', { name: 'Export' })).toBeVisible();
    if (boundary === 'space') await page.getByText('Switch space').evaluate((el) => el.click());
    else await external(page, boundary);
    await expect(page.getByRole('menu')).toHaveCount(0);
    await expect(page.getByLabel('Calls')).toBeEmpty();
    await button(page, 'Actions for a').click();
    await page.getByRole('menuitem', { name: 'Export' }).click();
    await expect(page.getByLabel('Calls')).toHaveText('export:a');
  });

async function moveTo(page, destination) {
  const { x, y, width, height } = await destination.boundingBox();
  await page.mouse.move(x + width / 2, y + height / 2, { steps: 12 });
}

async function drag(page, source, destination, cancel = false) {
  await source.hover();
  await page.mouse.down();
  await moveTo(page, destination);
  if (cancel) await page.keyboard.press('Escape');
  await page.mouse.up();
}

for (const layout of ['List', 'Board']) {
  test(`drag: ${layout} sends one eligible selection to an empty status and retries only failures`, async ({ page }) => {
    await page.setViewportSize({ width: 2200, height: 980 });
    await start(page, '/host');
    const main = page.getByRole('main').first();
    await button(page, 'Fail one').click();
    for (const id of ['A-1', 'A-2']) await check(main, `Select ${id}`).click();
    if (layout === 'Board') await button(main, 'Board').click();
    const source = main.locator('[data-issue="A-2"]');
    const target = main.locator('section[aria-label="Published"]');
    if (layout === 'List') await target.getByRole('button', { name: /Published 0/ }).first().click();
    await drag(page, source, target, true);
    await drag(page, source, button(page, 'Fail one'));
    await expect(page.getByLabel('Requests')).toBeEmpty();
    await drag(page, source, target);
    await expect(page.getByLabel('Requests')).toHaveText('A-1,A-2 to published');
    await button(main, 'Retry 1 failed').click({ delay: 80 });
    await expect(page.getByLabel('Requests')).toHaveText('A-1,A-2 to published;A-2 to published');
  });
}

test('drag: unselected row moves alone; access changes invalidate active and future drags', async ({ page }) => {
  await start(page, '/host');
  const main = page.getByRole('main').first();
  await check(main, 'Select A-1').click();
  const source = main.locator('[data-issue="A-2"]');
  const target = main.locator('section[aria-label="Published"]');
  await drag(page, source, target);
  await expect(page.getByLabel('Requests')).toHaveText('A-2 to published');
  await source.hover();
  await page.mouse.down();
  await moveTo(page, target);
  // The host can revoke access independently of the captured pointer.
  await expect(page.locator('.dmx-drag-cue')).toHaveText('1 issue');
  await page.evaluate(() => window.dispatchEvent(new Event('revoke-access')));
  await expect(main.getByRole('img', { name: 'Status for A-1: Published' })).toBeVisible();
  await page.mouse.up();
  await drag(page, source, target);
  await expect(page.getByLabel('Requests')).toHaveText('A-2 to published');
});

test('drag: moving a column does not sort, clicking still sorts', async ({ page }) => {
  await start(page, '/resources');
  const name = button(page, 'Sort Name');
  await drag(page, name, button(page, 'Sort Team'));
  const first = page.getByRole('columnheader').nth(1);
  await expect(first).toContainText('Team');
  await expect(page.locator('th[aria-sort]')).toHaveCount(0);
  // Let the drag's synthetic click suppression finish before the next press.
  await name.click({ delay: 80 });
  await expect(page.locator('th[aria-sort="ascending"]')).toContainText('Name');
});

test('drag: four Release blockers cross status groups and remain together on Board', async ({ page }) => {
  await start(page);
  await button(page, 'Release blockers').click();
  const ids = ['ORB-145', 'ORB-143', 'ORB-142', 'ORB-138'];
  for (const id of ids) await check(page, `Select ${id}`).click();
  const target = page.locator('section[aria-label="Done"]');
  await page.locator('[data-issue="ORB-145"]').hover();
  await page.mouse.down();
  await moveTo(page, target);
  await expect(page.locator('.dmx-drag-cue')).toHaveText('4 issues');
  await expect(target).toHaveAttribute('data-drop-target', 'true');
  await page.mouse.up();
  await expect(target.locator('[data-issue]')).toHaveCount(4);
  await expect(target.locator('[data-issue="ORB-145"]')).toBeFocused();
  await button(page, 'Board').click({ delay: 80 });
  for (const id of ids) await expect(target.locator(`[data-issue="${id}"]`)).toBeVisible();
  await expect(page.locator('section[aria-label="In progress"] [data-issue="ORB-140"]')).toBeVisible();
});

test('drag: standalone mixed selection ignores disabled, duplicate and missing IDs', async ({ page }) => {
  await start(page, '/record-host');
  await button(page, 'Standalone list').click();
  await button(page, 'Set mixed selection').click();
  const target = page.locator('section[aria-label="Published"]');
  await drag(page, page.locator('[data-issue="A-2"]'), target);
  await expect(page.getByLabel('Requested IDs')).toBeEmpty();
  await drag(page, page.locator('[data-issue="A-1"]'), target);
  await expect(page.getByLabel('Requested IDs')).toHaveText('A-1:published');
  await expect(button(page, 'Retry 1 failed')).toBeVisible();
});

test('drag: replacing the standalone dataset before activation cancels the gesture even with reused IDs', async ({ page }) => {
  await start(page, '/record-host');
  await button(page, 'Standalone list').click();
  await page.locator('[data-issue="A-1"]').hover();
  await page.mouse.down();
  await button(page, 'Switch scope').evaluate((el) => el.click());
  await moveTo(page, page.locator('section[aria-label="Published"]'));
  await page.mouse.up();
  await expect(page.getByLabel('Requested IDs')).toBeEmpty();
});

test('drag: touch hold moves a card but quick movement does not', async ({ page }) => {
  await start(page, '/record-host');
  await button(page, 'Standalone board').click();
  const session = await page.context().newCDPSession(page);
  const touch = async (type, locator) => {
    const touchPoints = [];
    if (locator) {
      const { x, y, width, height } = await locator.boundingBox();
      touchPoints.push({ x: x + width / 2, y: y + height / 2 });
    }
    await session.send('Input.dispatchTouchEvent', { type, touchPoints });
  };
  const source = page.locator('[data-issue="A-1"]');
  const target = page.locator('section[aria-label="Published"]');
  await touch('touchStart', source);
  await touch('touchMove', target);
  await touch('touchEnd');
  await expect(page.getByLabel('Requested IDs')).toBeEmpty();
  await touch('touchStart', source);
  await expect(page.locator('.dmx-drag-cue')).toHaveText('1 issue');
  await touch('touchMove', target);
  await expect(target).toHaveAttribute('data-drop-target', 'true');
  await touch('touchEnd');
  await expect(page.getByLabel('Requested IDs')).toHaveText('A-1:published');
});

test('drag: clipped Board columns cannot receive a drop in the neighboring workspace', async ({ page }) => {
  await page.setViewportSize({ width: 1120, height: 820 });
  await start(page, '/host');
  const main = page.getByRole('main').first();
  await button(main, 'Board').click();
  const source = main.locator('[data-issue="A-1"]');
  const board = main.locator('.dmx-board');
  // Freeze auto-scroll so the second column extends behind the other workspace.
  await board.evaluate((node) => { node.style.overflow = 'clip'; });
  const { x, y, width } = await board.boundingBox();
  const published = await board.locator('section[aria-label="Published"]').boundingBox();
  expect(published.x).toBeLessThan(x + width + 8);
  expect(published.x + published.width).toBeGreaterThan(x + width + 8);
  await source.hover();
  await page.mouse.down();
  await page.mouse.move(x + width + 8, y + 60, { steps: 10 });
  await page.mouse.up();
  await expect(page.getByLabel('Requests')).toBeEmpty();
});

for (const layout of ['List', 'Board']) {
  test(`drag: ${layout} one move outside cannot drop mixed selection into the source group`, async ({ page }) => {
    await page.setViewportSize({ width: 2200, height: 980 });
    await start(page, '/host');
    const main = page.getByRole('main').first();
    for (const id of ['A-1', 'A-2']) await check(main, `Select ${id}`).click();
    if (layout === 'Board') await button(main, 'Board').click();
    await main.locator('[data-issue="A-1"]').hover();
    await page.mouse.down();
    await page.mouse.move(10, 10);
    await expect(page.locator('.dmx-drag-cue')).toHaveText('2 issues');
    await page.mouse.up();
    await expect(page.locator('.dmx-drag-cue')).toHaveCount(0);
    await expect(page.getByLabel('Requests')).toBeEmpty();
  });
}

for (const surface of ['issues', 'table']) {
  test(`drag: ${surface} ignores middle-button gestures`, async ({ page }) => {
    const table = surface === 'table';
    await start(page, table ? '/resources' : '/host');
    const main = page.getByRole('main').first();
    const source = table ? button(page, 'Sort Name') : main.locator('[data-issue="A-1"]');
    const target = table ? button(page, 'Sort Team') : main.locator('section[aria-label="Published"]');
    await source.hover();
    await page.mouse.down({ button: 'middle' });
    await moveTo(page, target);
    await expect(page.locator('[data-dragging]')).toHaveCount(0);
    await page.mouse.up({ button: 'middle' });
    if (table) await expect(page.getByRole('columnheader').nth(1)).toContainText('Name');
    else await expect(page.getByLabel('Requests')).toBeEmpty();
  });
}

test('drag: table checks the actual release point, not a stale hovered column', async ({ page }) => {
  await start(page, '/resources');
  await button(page, 'Sort Name').hover();
  await page.mouse.down();
  await moveTo(page, button(page, 'Sort Team'));
  await expect(page.locator('th[data-drop-target]')).toContainText('Team');
  const session = await page.context().newCDPSession(page);
  await session.send('Input.dispatchMouseEvent', { type: 'mouseReleased', x: 10, y: 10, button: 'left' });
  await expect(page.locator('th[data-drop-target]')).toHaveCount(0);
  await expect(page.getByRole('columnheader').nth(1)).toContainText('Name');
});

test('drag: second finger lifting over a destination cannot redirect the first contact', async ({ page }) => {
  await start(page, '/record-host');
  await button(page, 'Standalone board').click();
  const session = await page.context().newCDPSession(page);
  const point = async (locator, id) => {
    const { x, y, width, height } = await locator.boundingBox();
    return { id, x: x + width / 2, y: y + height / 2 };
  };
  const first = await point(page.locator('[data-issue="A-1"]'), 1);
  const second = await point(page.locator('section[aria-label="Published"]'), 2);
  const touch = (type, touchPoints) => session.send('Input.dispatchTouchEvent', { type, touchPoints });
  await touch('touchStart', [first]);
  await expect(page.locator('.dmx-drag-cue')).toHaveText('1 issue');
  await touch('touchStart', [first, second]);
  // CDP only permits an empty contact list on touchEnd. Dispatch the
  // intermediate lift explicitly, keeping the first contact on the screen.
  await page.locator('[data-issue="A-1"]').evaluate((source, { first, second }) => {
    const contact = ({ id, x, y }) => new Touch({ identifier: id, target: source, clientX: x, clientY: y });
    source.dispatchEvent(new TouchEvent('touchend', {
      bubbles: true, touches: [contact(first)], changedTouches: [contact(second)],
    }));
  }, { first, second });
  await touch('touchEnd', []);
  await expect(page.locator('.dmx-drag-cue')).toHaveCount(0);
  await expect(page.getByLabel('Requested IDs')).toBeEmpty();
});

for (const surface of ['List', 'Board', 'table']) {
  for (const timing of ['native', 'same task', 'cancel before commit']) {
    test(`drag: ${surface} one move and immediate release (${timing})`, async ({ page }) => {
      await page.setViewportSize({ width: 2200, height: 980 });
      const table = surface === 'table';
      await start(page, table ? '/resources' : '/host');
      const main = page.getByRole('main').first();
      if (surface === 'Board') await button(main, 'Board').click();
      const source = table ? button(page, 'Sort Name') : main.locator('[data-issue="A-1"]');
      const target = table ? button(page, 'Sort Team') : main.locator('section[aria-label="Published"]');
      const { x, y, width, height } = await target.boundingBox();
      const end = { clientX: x + width / 2, clientY: y + height / 2 };
      await source.hover();
      await page.mouse.down();
      if (timing === 'native') {
        await page.mouse.move(end.clientX, end.clientY);
        await page.mouse.up();
      } else {
        await page.evaluate(({ coords, cancel }) => {
          const hit = document.elementFromPoint(coords.clientX, coords.clientY);
          for (const type of ['mousemove', 'mouseup']) {
            if (type === 'mouseup' && cancel)
              window.dispatchEvent(new Event('resize'));
            hit.dispatchEvent(new MouseEvent(type, {
              ...coords, bubbles: true, cancelable: true, buttons: type === 'mousemove' ? 1 : 0,
            }));
          }
        }, { coords: end, cancel: timing === 'cancel before commit' });
        await page.mouse.up();
      }
      const cancelled = timing === 'cancel before commit';
      if (table) await expect(page.getByRole('columnheader').nth(1)).toContainText(cancelled ? 'Name' : 'Team');
      else await expect(page.getByLabel('Requests')).toHaveText(cancelled ? '' : 'A-1 to published');
      await expect(page.locator('[data-dragging], .dmx-drag-cue')).toHaveCount(0);
    });
  }
}
