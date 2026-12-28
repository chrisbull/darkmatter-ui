import { test, expect } from './browser.mjs';
import { join } from 'node:path';
import AxeBuilder from '@axe-core/playwright';

const button = (parent, name) => parent.getByRole('button', { name, exact: true });
const item = (page, name) => page.getByRole('menuitem', { name, exact: true });
const url = process.env.CONSUMER_URL;

async function start(page, path = '') {
  await page.goto(url + path);
  await expect(page.locator('.dmx-root').first()).toBeFocused();
}
async function label(page) {
  const labels = page.getByRole('button', { name: /^Labels:/ });
  await labels.press('Enter');
  await item(page, 'Create label').click();
  const name = page.getByLabel('Label name');
  await expect(name).toBeFocused();
  await name.press('Escape');
  await expect(labels).toBeFocused();
  await labels.press('Enter');
  await item(page, 'Create label').click();
  await name.fill('Cartography');
  await page.getByLabel('Label scope').selectOption('workspace');
  await page.getByRole('radio', { name: 'Violet' }).press('ArrowRight');
  await button(page, 'Create label').click();
  await expect(labels).toBeFocused();
  await expect(labels).toContainText('Cartography');
}
async function attach(page) {
  await page
    .locator('input[type=file]')
    .setInputFiles({ name: 'map.txt', mimeType: 'text/plain', buffer: Buffer.from('Proof') });
  await expect(button(page, 'Remove map.txt')).toBeVisible();
}

test('records: nested label, description and attachment survive rejected create, another waits for success', async ({
  page,
}) => {
  await start(page, '/host');
  const trigger = button(page.getByRole('main').first(), 'New');
  await trigger.click();
  const title = page.getByLabel('Issue title');
  await expect(title).toBeFocused();
  await title.fill('Atlas');
  await page.getByLabel('Description', { exact: true }).fill('Draft text');
  await button(page, 'Expand editor').click();
  await label(page);
  await attach(page);
  await button(page, 'Compact editor').click();
  await page.getByRole('checkbox', { name: 'Create another' }).click();
  await title.press('Enter');
  await expect(page.getByRole('alert')).toContainText('Try again');
  await expect(title).toHaveValue('Atlas');
  await expect(page.getByLabel('Description', { exact: true })).toHaveValue('Draft text');
  await expect(button(page, 'Remove map.txt')).toBeVisible();
  await expect(page.getByRole('dialog')).toContainText('Cartography');
  await title.press('Enter');
  await expect(title).toHaveValue('');
  await expect(title).toBeFocused();
  await expect(button(page, 'Remove map.txt')).toHaveCount(0);
  await title.press('Escape');
  await expect(trigger).toBeFocused();
  await expect(page.getByLabel('Saves')).toHaveText('2');
  await expect(page.getByLabel('Created')).toHaveText('Atlas:Cartography:workspace:Blue:map.txt');
});

test('records: draft recovery, nested discard, relationship and child flow, board edit targets one row', async ({
  page,
}) => {
  await start(page);
  const trigger = button(page, 'New');
  await trigger.click();
  const title = page.getByLabel('Issue title');
  await title.press('Enter');
  await expect(page.getByRole('alert')).toContainText('Enter a title');
  await title.fill('Trail markers');
  await button(page, 'More options').click();
  await item(page, 'Add relationship').click();
  await expect(page.getByLabel('Relationship type')).not.toHaveCSS('background-image', 'none');
  await expect(page.getByLabel('Relationship type')).toHaveCSS('padding-inline-end', '32px');
  await page.getByLabel('Relationship type').selectOption('blocked-by');
  await page.getByLabel('Linked issue').selectOption('ORB-142');
  await button(page, 'Add link').click();
  await attach(page);
  await button(page, 'Save draft').click();
  await expect(trigger).toBeFocused();
  await trigger.click();
  await expect(title).toHaveValue('Trail markers');
  await expect(button(page, 'Remove map.txt')).toBeVisible();
  await title.fill('First trail');
  await button(page, 'Close editor').click();
  await expect(page.getByRole('dialog', { name: 'Discard changes?' })).toBeVisible();
  await expect(button(page, 'Keep editing')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(button(page, 'Close editor')).toBeFocused();
  await expect(title).toHaveValue('First trail');
  await title.press('Enter');
  const row = page.getByRole('button', { name: /^Open ORB-149/ });
  await row.click();
  const panel = page.getByRole('dialog', { name: 'First trail' });
  await expect(panel).toContainText('Blocked by');
  await expect(panel).toContainText('ORB-142');
  await expect(panel).toContainText('map.txt');
  await button(panel, 'Add child').click();
  await title.fill('Proof this trail');
  await title.press('Enter');
  await expect(button(panel, 'Add child')).toBeFocused();
  await expect(panel).toContainText('Proof this trail');
  await expect(panel.getByRole('progressbar')).toHaveAttribute('max', '1');
  await button(panel, 'Close details').click();
  await expect(row).toBeFocused();
  await button(page, 'Board').click();
  await page.getByLabel('Select ORB-148').click();
  await button(page, 'Actions for ORB-149').click();
  await item(page, 'Edit issue').click();
  await expect(title).toBeFocused();
  await title.fill('Trail revised');
  await button(page, 'Save changes').click();
  await expect(row).toContainText('Trail revised');
  await expect(page.getByLabel('Select ORB-148')).toBeChecked();
  await expect(button(page, 'Actions for ORB-149')).toBeFocused();
  await row.click();
  await button(page, 'Edit issue').click();
  await title.fill('Do not save');
  await button(page, 'Close editor').click();
  await button(page, 'Discard').click();
  await expect(button(page, 'Edit issue')).toBeFocused();
  await expect(page.getByRole('dialog')).toContainText('Trail revised');
});

test('records: controlled edit is one targeted request with no optimistic change or extra status request', async ({
  page,
}) => {
  await start(page, '/host');
  const first = page.getByRole('main').first();
  await first.getByLabel('Select A-2').click();
  await button(first, 'Actions for A-1').click();
  await item(page, 'Edit issue').click();
  await page.getByLabel('Issue title').fill('Change title');
  await button(page, 'Status: Review').click();
  await item(page, 'Published').click();
  await button(page, 'Save changes').click();
  await expect(page.getByLabel('Edits made')).toHaveText('A-1:Change title:published');
  await expect(page.getByLabel('Requests')).toHaveText('');
  await expect(first).toContainText('Proofread');
  await button(first, 'New').click();
  await page.getByLabel('Issue title').fill('Sensitive');
  await button(page, 'Save draft').click();
  await page.getByText('Change access').click();
  await button(first, 'New').click();
  await expect(page.getByLabel('Issue title')).toHaveValue('');
  await page.keyboard.press('Escape');
  await button(first, 'Actions for A-1').click();
  await expect(item(page, 'Edit issue')).toHaveCount(0);
});

for (const width of [375, 1024, 1440])
  for (const colorScheme of ['light', 'dark']) {
    test(`records: geometry and keyboard ${width} ${colorScheme}`, async ({ page }) => {
      await page.setViewportSize({ width, height: width === 375 ? 812 : 900 });
      await page.emulateMedia({ colorScheme });
      await start(page);
      async function capture(name) {
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
        const panel = page.getByRole('dialog');
        expect(await panel.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
        if (process.env.RECORD_SHOTS)
          await page.screenshot({
            path: join(process.env.RECORD_SHOTS, `4b-${name}-${width}-${colorScheme}.png`),
            animations: 'disabled',
          });
        if (width === 1440 && colorScheme === 'dark') {
          const result = await new AxeBuilder({ page }).include('[role=dialog]').analyze();
          expect(
            result.violations.filter((v) => ['critical', 'serious'].includes(v.impact)).map((v) => v.id),
          ).toEqual([]);
        }
      }
      await button(page, 'New').click();
      const title = page.getByLabel('Issue title');
      await title.fill('Align markers on the terrain map');
      await page.getByLabel('Description', { exact: true }).fill('Check the trailhead at two zoom levels.');
      await attach(page);
      const panel = page.getByRole('dialog');
      if (width > 768) await expect(panel).toHaveCSS('width', '560px');
      await capture('composer');
      await button(page, 'Expand editor').click();
      await capture('expanded');
      await expect(title).toHaveValue('Align markers on the terrain map');
      await title.press('Enter');
      const row = page.getByRole('button', { name: /^Open ORB-142/ });
      await row.press('Enter');
      await expect(panel).toContainText('ORB-142');
      await expect(panel).toHaveCSS('width', width === 375 ? '375px' : '400px');
      await capture('inspector');
      await expect(button(panel, 'Close details')).toBeFocused();
      if (width === 375) await button(page, 'Back').click();
      else await page.keyboard.press('Escape');
      await expect(row).toBeFocused();
    });
  }

test('records: install and mount both independent examples outside Workspace', async ({ page }) => {
  await page.goto(`${url}/records`);
  const create = button(page, 'Compose record');
  await create.click();
  await page.getByLabel('Issue title').fill('Preview map');
  await button(page, 'Create').click();
  await expect(create).toBeFocused();
  await expect(page.getByLabel('Last record')).toContainText('Preview map');
  const inspect = button(page, 'Inspect record');
  await inspect.click();
  const panel = page.getByRole('dialog');
  await expect(panel).toContainText('Layer budget');
  await expect(panel).toContainText('Two tiles remaining');
  await button(page, 'Load more').click();
  await expect(panel).toContainText('opened');
  await button(panel, 'Close details').click();
  await expect(inspect).toBeFocused();
});

test('records: keyboard search and property selections survive live resize, draft dismissal and reopening', async ({
  page,
}) => {
  await start(page);
  await button(page, 'New').press('Enter');
  const title = page.getByLabel('Issue title');
  await title.fill('Field guide');
  const picker = page.getByRole('button', { name: /^Labels:/ });
  await picker.press('Enter');
  const query = page.getByLabel('Search labels');
  await expect(query).toBeFocused();
  await page.keyboard.type('canv');
  await query.press('ArrowDown');
  await expect(item(page, 'Canvas')).toBeFocused();
  await page.keyboard.press('Enter');
  await page.keyboard.press('Escape');
  await expect(picker).toBeFocused();
  for (const [field, value] of [
    ['Project', 'Terrain viewer'],
    ['Milestone', 'Preview'],
    ['Priority', 'High'],
    ['Assignee', 'TW'],
  ]) {
    await button(page, `${field}: None`).click();
    await item(page, value).click();
  }
  await page.setViewportSize({ width: 375, height: 720 });
  await button(page, 'Expand editor').click();
  await title.press('Escape');
  await expect(button(page, 'New')).toBeFocused();
  await button(page, 'New').press('Enter');
  await expect(title).toHaveValue('Field guide');
  await expect(picker).toContainText('Canvas');
  await button(page, 'Create').click();
  await page.getByRole('button', { name: /Open ORB-149/ }).click();
  const panel = page.getByRole('dialog');
  for (const text of ['Terrain viewer', 'Preview', 'High', 'TW', 'Canvas'])
    await expect(panel).toContainText(text);
});

test('records: adding a child preserves the filtered board and inspector', async ({ page }) => {
  await start(page);
  await button(page, 'Board').click();
  await button(page, 'Filter').click();
  await page.getByLabel('Filter issues').fill('ORB-142');
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: /Open ORB-142/ }).click();
  const panel = page.getByRole('dialog');
  await button(panel, 'Add child').click();
  await page.getByLabel('Issue title').fill('New child');
  await page.keyboard.press('Enter');
  await expect(panel).toContainText('New child');
  await expect(button(panel, 'Add child')).toBeFocused();
  await button(panel, 'Close details').click();
  await expect(page.getByLabel('Select ORB-148')).toHaveCount(0);
  await expect(button(page, 'Board')).toHaveAttribute('aria-pressed', 'true');
});

const editFirst = async (page, id = 'A-1') => {
  await button(page, `Actions for ${id}`).click();
  await item(page, 'Edit issue').click();
  await expect(page.getByLabel('Issue title')).toBeFocused();
};
const saved = async (page) => {
  const output = page.getByLabel('Saved draft');
  await expect(output).not.toBeEmpty();
  return JSON.parse(await output.textContent());
};

test('correction: saved title does not undo a later board status', async ({ page }) => {
  await start(page);
  await editFirst(page, 'ORB-142');
  await page.getByLabel('Issue title').fill('Revised title');
  await button(page, 'Save draft').click();
  await button(page, 'Board').click();
  await button(page, 'Status for ORB-142: In progress').click();
  await item(page, 'Done').click();
  await editFirst(page, 'ORB-142');
  await button(page, 'Save changes').click();
  await expect(page.getByRole('region', { name: 'Done', exact: true })).toContainText('Revised title');
});
test('correction: live host refresh keeps unedited fields and explicit clears, files and links', async ({
  page,
}) => {
  await start(page, '/record-host');
  await editFirst(page);
  await button(page, 'Priority: High').click();
  await item(page, 'None').click();
  await attach(page);
  await button(page, 'More options').click();
  await item(page, 'Add relationship').click();
  await button(page, 'Add link').click();
  await button(page, 'Save draft').click();
  await editFirst(page);
  await page.getByText('Refresh record').evaluate((el) => el.click());
  await expect(page.getByLabel('Description', { exact: true })).toHaveValue('Revised by host');
  await button(page, 'Save changes').click();
  const draft = await saved(page);
  expect(draft).toMatchObject({
    description: 'Revised by host',
    statusId: 'published',
    attachments: ['map.txt'],
    links: [{ id: 'A-2', type: 'related' }],
  });
  expect(draft.priority).toBeUndefined();
});
for (const from of ['row', 'inspector'])
  test(`correction: unmapped ${from} child receives an available status`, async ({ page }) => {
    await start(page, '/record-host');
    if (from === 'row') {
      await button(page, 'Actions for A-2').click();
      await item(page, 'Add child').click();
    } else {
      await button(page, 'Board').click();
      await page.getByRole('button', { name: /^Open A-2/ }).click();
      await button(page, 'Add child').click();
    }
    await page.getByLabel('Issue title').fill('Child');
    await page.keyboard.press('Enter');
    expect(await saved(page)).toMatchObject({ title: 'Child', parentId: 'A-2', statusId: 'review' });
  });
test('correction: no status means no creation from rows, inspector, groups or workspace', async ({
  page,
}) => {
  await start(page, '/record-host');
  await button(page, 'Remove statuses').click();
  await expect(button(page, 'New')).toHaveCount(0);
  await expect(button(page, 'Add to Unmapped')).toHaveCount(0);
  await button(page, 'Actions for A-2').click();
  await expect(item(page, 'Add child')).toHaveCount(0);
  await item(page, 'Open details').click();
  await expect(page.getByRole('dialog')).toContainText('Format');
  await expect(button(page, 'Add child')).toHaveCount(0);
});
test('correction: restore and live refresh both revalidate unavailable create status', async ({ page }) => {
  await start(page, '/record-host');
  await button(page, 'New').click();
  await page.getByLabel('Issue title').fill('New task');
  await button(page, 'Save draft').click();
  await button(page, 'Retire review').click();
  await button(page, 'New').click();
  await expect(button(page, 'Status: Published')).toBeVisible();
  await button(page, 'Create').click();
  expect(await saved(page)).toMatchObject({ title: 'New task', statusId: 'published' });
});
test('correction: Escape in a child editor returns to Add child without closing the inspector', async ({
  page,
}) => {
  await start(page, '/record-host');
  await page.getByRole('button', { name: /^Open A-1/ }).press('Enter');
  const panel = page.getByRole('dialog');
  await button(panel, 'Add child').press('Enter');
  await page.getByLabel('Issue title').fill('Not yet');
  await page.keyboard.press('Escape');
  await expect(button(panel, 'Add child')).toBeFocused();
  await expect(page.getByLabel('Saved draft')).toBeEmpty();
  await page.keyboard.press('Escape');
  await expect(panel).toHaveCount(0);
});
for (const mode of ['inspector', 'list', 'board'])
  test(`correction: standalone ${mode} handles status failure once and retries failed IDs only`, async ({
    page,
  }) => {
    await start(page, '/record-host');
    await button(page, `Standalone ${mode}`).click();
    if (mode === 'board') {
      await page.getByLabel('Select A-1').click();
      await page.getByLabel('Select A-2').click();
      await button(page, 'Actions for A-1').click();
    } else await button(page, 'Status for A-1: Review').click();
    const status = mode === 'list' ? 'Review' : 'Published';
    await page.getByRole('menuitem', { name: new RegExp(status) }).click();
    const requested = page.getByLabel('Requested IDs');
    const first = mode === 'board' ? 'A-1,A-2:published' : `A-1:${status.toLowerCase()}`;
    await expect(requested).toHaveText(first);
    await button(page, 'Retry 1 failed').click();
    await expect(requested).toHaveText(`${first};${mode === 'board' ? 'A-2:published' : first}`);
    await expect(button(page, 'Retry 1 failed')).toHaveCount(0);
    if (mode === 'board') {
      await expect(page.getByLabel('Select A-1')).not.toBeChecked();
      await expect(page.getByLabel('Select A-2')).not.toBeChecked();
    }
  });

test('correction: live create refresh replaces a retired status without resetting input', async ({
  page,
}) => {
  await start(page, '/record-host');
  await button(page, 'New').click();
  await page.getByLabel('Issue title').fill('Keep title');
  await page.getByText('Retire review').evaluate((el) => el.click());
  await expect(button(page, 'Status: Published')).toBeVisible();
  await button(page, 'Create').click();
  expect(await saved(page)).toMatchObject({ title: 'Keep title', statusId: 'published' });
});
test('correction: workspace still owns exactly one failed row request and one retry', async ({ page }) => {
  await start(page, '/record-host');
  await page.getByRole('button', { name: /^Open A-1/ }).click();
  await button(page.getByRole('dialog'), 'Status for A-1: Review').click();
  await item(page, 'Published').click();
  await expect(page.getByLabel('Requested IDs')).toHaveText('A-1:published');
  await expect(button(page, 'Retry 1 failed')).toHaveCount(1);
  await button(page, 'Close details').click();
  await button(page, 'Retry 1 failed').click();
  await expect(page.getByLabel('Requested IDs')).toHaveText('A-1:published;A-1:published');
  await expect(button(page, 'Retry 1 failed')).toHaveCount(0);
});

for (const mode of ['list', 'board'])
  test(`mixed eligibility: standalone ${mode} counts, submits and retries only unique eligible IDs`, async ({
    page,
  }) => {
    await start(page, '/record-host');
    await button(page, `Standalone ${mode}`).click();
    await button(page, 'Set mixed selection').click();
    const events = page.getByLabel('Selection events');
    const requests = page.getByLabel('Requested IDs');
    await expect(page.getByLabel('Select A-1')).toBeChecked();
    await expect(page.getByLabel('Select A-2')).toBeDisabled();
    await button(page, 'Actions for A-1').click();
    await expect(page.getByRole('menu')).toContainText('Change status · 1 selected');
    await expect(page.getByLabel('Select A-2', { exact: true })).not.toBeChecked();
    await expect(events).toHaveText('[]');
    await item(page, 'Published').click();
    await expect(requests).toHaveText('A-1:published');
    await expect(events).toHaveText('[]');
    await button(page, 'Retry 1 failed').click();
    await expect(requests).toHaveText('A-1:published;A-1:published');
    await expect(events).toHaveText('[[]]');
    await expect(page.getByLabel('Select A-1')).not.toBeChecked();
    await expect(button(page, 'Retry 1 failed')).toHaveCount(0);
  });

for (const edit of [false, true])
  test(`final: saved ${edit ? 'edit' : 'creation'} and file survive transient states only`, async ({
    page,
  }) => {
    await start(page, '/record-host');
    const open = () => (edit ? editFirst(page) : button(page, 'New').click());
    const title = page.getByLabel('Issue title');
    for (const boundary of ['denied', 'Change permission', 'Switch scope']) {
      await open();
      await expect(title).toHaveValue(edit ? 'Proofread' : '');
      await title.fill('Remember me');
      await attach(page);
      await button(page, 'Save draft').click();
      await button(page, 'loading').click();
      await expect(page.getByText('Loading…')).toBeVisible();
      await button(page, 'error').click();
      await button(page, 'Retry').click();
      await open();
      await expect(title).toHaveValue('Remember me');
      await expect(button(page, 'Remove map.txt')).toBeVisible();
      await button(page, 'Save draft').click();
      await button(page, boundary).click();
      if (boundary === 'denied') await button(page, 'Ready').click();
    }
    await open();
    await expect(title).toHaveValue(edit ? 'Proofread' : '');
    await expect(button(page, 'Remove map.txt')).toHaveCount(0);
  });

test('final: read-only row statuses have independent semantic names', async ({ page }) => {
  await start(page, '/record-host');
  await button(page, 'Read only').click();
  await button(page, 'Display').click();
  await page.getByLabel('Group by').selectOption('assignee');
  await page.keyboard.press('Escape');
  for (const label of ['A-1: Review', 'A-2: Unmapped'])
    await expect(page.getByRole('img', { name: `Status for ${label}` })).toBeVisible();
});

for (const mode of ['list', 'board', 'list child', 'board child', 'inspector'])
  for (const pending of [false, true])
    test(`final: ${mode} resets ${pending ? 'pending' : 'unsaved'} creation only across scopes`, async ({
      page,
    }) => {
      await start(page, '/record-host');
      if (pending) await button(page, 'deferred').click();
      await button(page, `Standalone ${mode.split(' ')[0]}`).click();
      const open = async () => {
        if (mode.includes('child')) {
          await button(page, 'Actions for A-1').click();
          await item(page, 'Add child').click();
        } else await button(page, mode === 'inspector' ? 'Add child' : 'Add to Review').click();
      };
      await open();
      const title = page.getByLabel('Issue title');
      await title.fill('Private');
      await page.getByText('Set mixed selection').evaluate((el) => el.click());
      await expect(title).toHaveValue('Private');
      if (pending) {
        await title.press('Enter');
        await expect(title).not.toBeEditable();
      }
      await page.getByText('Switch scope').evaluate((el) => el.click());
      await expect(title).toHaveCount(0);
      await open();
      await expect(title).toHaveValue('');
      await title.fill('New draft');
      await page.evaluate(() => window.dispatchEvent(new Event('finish-create')));
      await expect(title).toHaveValue('New draft');
    });

for (const timing of ['immediate', 'deferred', 'deliberate', 'last immediate', 'last deferred'])
  test(`final: filtered keyboard status move ${timing}`, async ({ page }) => {
    await start(page, '/record-host');
    const last = timing.startsWith('last');
    const immediate = timing.endsWith('immediate');
    await button(page, immediate ? 'immediate' : 'deferred').click();
    await button(page, 'Filter').click();
    const filter = page.getByRole('dialog');
    await button(filter, 'Add condition').click();
    await filter.getByLabel('Field').last().selectOption('status');
    await filter.getByLabel('Value').last().fill('Review');
    if (last) {
      await button(filter, 'Add condition').click();
      await filter.getByLabel('Field').last().selectOption('id');
      await filter.getByLabel('Value').last().fill('A-2');
    }
    await page.keyboard.press('Escape');
    await expect(button(page, 'Filter')).toBeFocused();
    await expect(page.locator('[data-issue]')).toHaveCount(last ? 1 : 3);
    await button(page, 'Status for A-2: Review').press('Enter');
    await item(page, 'Published').press('Enter');
    const other = button(page, 'Display');
    if (!immediate) {
      await expect(page.locator('[data-issue="A-2"]')).toBeFocused();
      if (timing === 'deliberate') await other.focus();
      await page.evaluate(() => window.dispatchEvent(new Event('finish-status')));
    }
    await expect(page.locator('[data-issue]')).toHaveCount(last ? 0 : 2);
    const fallback = last
      ? page.getByRole('heading', { name: 'No matches' })
      : page.locator('[data-issue="A-3"]');
    await expect(timing === 'deliberate' ? other : fallback).toBeFocused();
  });

for (const mode of ['inspector', 'list', 'board'])
  test(`final: ${mode} closes open actions when scope changes`, async ({ page }) => {
    await start(page, '/record-host');
    await button(page, `Standalone ${mode}`).click();
    await button(page, mode === 'list' ? 'Actions for A-1' : 'Status for A-1: Review').click();
    await expect(page.getByRole('menu')).toBeVisible();
    await page.getByText('Switch scope').evaluate((el) => el.click());
    await expect(page.getByRole('menu')).toHaveCount(0);
    await expect(page.getByLabel('Requested IDs')).toBeEmpty();
  });

async function checkEditorInset(field, alignedX) {
  await field.blur();
  const before = await field.boundingBox();
  await field.focus();
  expect(await field.boundingBox()).toEqual(before);
  const metrics = await field.evaluate((el) => {
    const style = getComputedStyle(el);
    // Resolve the scoped focus token to the same color format as the browser outline.
    const token = document.createElement('span');
    token.style.cssText = 'position: absolute; color: var(--dm-focus)';
    el.parentElement.append(token);
    const focus = getComputedStyle(token).color;
    token.remove();
    return {
      inset: style.padding,
      textX: el.getBoundingClientRect().left + parseFloat(style.paddingLeft) + parseFloat(style.borderLeftWidth),
      lineFits: el.clientHeight >= Math.floor(parseFloat(style.lineHeight)) + 16,
      ring: style.outlineColor,
      focus,
      fits: el.parentElement.scrollWidth <= el.parentElement.clientWidth,
    };
  });
  expect(metrics.inset).toBe('8px 10px');
  expect(metrics.textX).toBe(alignedX);
  expect(metrics.lineFits).toBe(true);
  await expect(field).toHaveCSS('outline-width', '2px');
  expect(metrics.ring).toBe(metrics.focus);
  expect(metrics.fits).toBe(true);
}

for (const width of [320, 1440]) {
  test.describe(`editor insets at ${width}px`, () => {
    test.use({ hasTouch: width === 320, viewport: { width, height: 800 } });
    for (const colorScheme of ['light', 'dark']) {
      test(`padding: create and edit stay aligned on focus and expansion in ${colorScheme}`, async ({ page }) => {
        await page.emulateMedia({ colorScheme });
        await start(page);
        for (const edit of [false, true]) {
          if (edit) await editFirst(page, 'ORB-138');
          else await button(page, 'New').click();
          const panel = page.getByRole('dialog');
          for (const expanded of [false, true]) {
            if (expanded) await button(panel, 'Expand editor').click();
            const header = await panel.getByRole('heading').boundingBox();
            const properties = await panel.locator('.dmx-properties').boundingBox();
            expect(header.x).toBe(properties.x);
            await checkEditorInset(panel.getByLabel('Issue title'), header.x);
            await checkEditorInset(panel.getByLabel('Description', { exact: true }), header.x);
          }
          await button(panel, 'Close editor').click();
          await expect(panel).toHaveCount(0);
        }
      });
    }
  });
}

test.describe('320px touch inspector', () => {
  test.use({ hasTouch: true, viewport: { width: 320, height: 800 } });
  for (const colorScheme of ['light', 'dark']) {
    test(`padding: inspector actions stay intact in ${colorScheme}`, async ({ page }) => {
      await page.emulateMedia({ colorScheme });
      await start(page);
      await page.getByRole('button', { name: /^Open ORB-138/ }).click();
      const panel = page.getByRole('dialog');
      const close = await button(panel, 'Close details').boundingBox();
      for (const name of ['Back', 'Edit issue']) {
        const action = button(panel, name);
        const rect = await action.boundingBox();
        expect(rect.height).toBeGreaterThanOrEqual(44);
        expect(rect.y).toBe(close.y);
        const lines = await action.evaluate((el) => {
          const label = [...el.childNodes].find((node) => node.nodeType === Node.TEXT_NODE);
          const range = document.createRange();
          range.selectNodeContents(label);
          return range.getClientRects().length;
        });
        expect(lines).toBe(1);
      }
      expect(await panel.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
    });
  }
});
