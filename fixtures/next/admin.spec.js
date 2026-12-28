import { test, expect } from './browser.mjs';
const route = process.env.CONSUMER_URL + '/admin-host';
const button = (page, name) => page.getByRole('button', { name, exact: true });
const click = (page, name) => button(page, name).click();
async function openAdminHost(page) {
  await page.goto(route);
  await page.waitForFunction(() => typeof window.change === 'function');
}
test('setup retains rejected slug, guards duplicate creates and ignores old completions', async ({
  page,
}) => {
  await page.goto(route);
  await page.getByLabel('Workspace name').fill('Ice');
  const slug = page.getByLabel('URL slug');
  await slug.fill('ice');
  await click(page, 'Create workspace');
  await expect(button(page, 'Create workspace')).toBeDisabled();
  await click(page, 'Reject');
  await expect(slug).toHaveAccessibleDescription(/unavailable/);
  await expect(slug).toHaveValue('ice');
  await click(page, 'Create workspace');
  await click(page, 'Switch identity');
  await click(page, 'Resolve');
  await expect(slug).toHaveValue('');
  await expect(page.locator('output')).toHaveText('2');
});
test('settings guards navigation and cancellation and forgets a revoked draft', async ({ page }) => {
  await page.goto(route);
  const toggle = page.getByRole('switch');
  await toggle.click();
  await expect(page.locator('body')).toHaveAttribute('data-dirty', 'true');
  await click(page, 'Labels');
  await click(page, 'Keep editing');
  await expect(toggle).toBeChecked();
  await click(page, 'Cancel');
  await click(page, 'Keep editing');
  await click(page, 'Save');
  await click(page, 'Reject');
  await expect(page.getByText('Changes not saved. Try again.')).toBeVisible();
  await expect(toggle).toBeChecked();
  await click(page, 'Save');
  await click(page, 'Read only');
  await click(page, 'Reject');
  await expect(toggle).not.toBeChecked();
  await expect(toggle).toBeDisabled();
  await expect(page.locator('body')).toHaveAttribute('data-dirty', 'false');
  await expect(page.locator('.dm-theme [role=alert]')).toHaveCount(0);
  await expect(page.locator('output')).toHaveText('2');
});
for (const action of ['Invite', 'Role', 'Suspend'])
  test(`${action}: rejected action can retry, revocation clears intent`, async ({ page }) => {
    await page.goto(route);
    const run = async () => {
      if (action === 'Invite') {
        if (!(await page.getByRole('dialog').count())) {
          await click(page, 'Invite');
          await page.getByLabel('Email').fill('test@example.org');
          await page.getByLabel('Invitation role').selectOption('b');
        }
        await click(page, 'Send invitation');
      }
      if (action === 'Role') await page.getByLabel('Role for Pine').selectOption('b');
      if (action === 'Suspend') {
        if (!(await page.getByRole('dialog').count())) await click(page, 'Suspend Pine');
        await click(page, 'Confirm suspension');
      }
    };
    await run();
    await page.evaluate(() => window.rejectRequest());
    await expect(page.locator('.dm-theme [role=alert]')).toBeVisible();
    await run();
    await page.evaluate(() => window.revoke());
    await click(page, 'Reject');
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(page.locator('.dm-theme [role=alert]')).toHaveCount(0);
    await expect(button(page, 'Invite')).toBeDisabled();
    await expect(page.getByLabel('Role for Pine')).toHaveCount(0);
    await expect(button(page, 'Suspend Pine')).toHaveCount(0);
    await expect(page.locator('output')).toHaveText('2');
  });
test('suspension is scoped to person, role, workspace and permission; unavailable screens hide rows', async ({
  page,
}) => {
  await page.goto(route);
  await click(page, 'Suspend Pine');
  await page.getByRole('dialog').getByText('Cancel').click();
  for (const change of ['role', 'identity', 'denied']) {
    await click(page, 'Suspend Pine');
    await page.evaluate((key) => window.change(key), change);
    await expect(page.getByRole('dialog')).toHaveCount(0);
  }
  for (const state of ['denied', 'loading', 'error']) {
    await page.evaluate((key) => window.change(key), state);
    await expect(page.getByText('Pine', { exact: true })).toHaveCount(0);
    await expect(page.getByText('Revised')).toHaveCount(0);
  }
  await expect(page.locator('output')).toHaveText('0');
});
test.describe('local dates', () => {
  test.use({ timezoneId: 'America/Los_Angeles' });
  test('inclusive midnight across DST, only explicit redacted fields', async ({ page }) => {
    await page.goto(route);
    await click(page, 'Event dates');
    await click(page, 'Transition day');
    await expect(page.getByText('Earlier')).toHaveCount(0);
    await expect(page.getByText('Later')).toHaveCount(0);
    await expect(page.getByText('Final')).toBeVisible();
    await click(page, 'Details for Revised');
    await expect(page.getByText('[hidden]', { exact: true })).toBeVisible();
    await expect(page.locator('body')).not.toContainText('PRIVATE');
  });
});

test('continue and retry handle rejection and access changes without leaking overlays', async ({ page }) => {
  await page.goto(route);
  await page.getByLabel('Workspace name').fill('Ice');
  await page.getByLabel('URL slug').fill('ice');
  await click(page, 'Create workspace');
  await click(page, 'Resolve');
  await click(page, 'Open workspace');
  await click(page, 'Reject');
  await expect(page.getByText('Could not open workspace. Try again.')).toBeVisible();
  await click(page, 'Open workspace');
  await click(page, 'Read only');
  await click(page, 'Reject');
  await expect(button(page, 'Create workspace')).toBeDisabled();
  await expect(button(page, 'Save')).toBeDisabled();
  await page
    .locator('form')
    .first()
    .evaluate((form) => form.requestSubmit());
  await expect(page.locator('output')).toHaveText('3');
  await click(page, 'Event dates');
  await page.evaluate(() => window.change('error'));
  await expect(button(page, 'Transition day')).toHaveCount(0);
  const retry = button(page, 'Retry').first();
  await retry.click();
  await expect(retry).toBeDisabled();
  await click(page, 'Reject');
  await expect(retry).toBeEnabled();
  await retry.click();
  await page.evaluate(() => window.change('denied'));
  await click(page, 'Reject');
  await expect(button(page, 'Retry')).toHaveCount(0);
  await expect(page.locator('output')).toHaveText('5');
});

test('capability changes without changing roles remove all mutation entry points', async ({ page }) => {
  await page.goto(route);
  await click(page, 'Suspend Pine');
  await page.evaluate(() => window.change('restrict'));
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(button(page, 'Invite')).toBeDisabled();
  await expect(button(page, 'Suspend Pine')).toHaveCount(0);
  await expect(page.getByLabel('Role for Pine')).toHaveCount(0);
  await page.keyboard.press('Enter');
  await expect(page.locator('output')).toHaveText('0');
  await page.evaluate(() => window.change('empty'));
  await expect(page.getByText('No members yet')).toBeVisible();
  await expect(page.getByText('No audit events yet')).toBeVisible();
});
test.describe('east of UTC', () => {
  test.use({ timezoneId: 'Asia/Tokyo' });
  test('local day has different endpoints in Tokyo', async ({ page }) => {
    await page.goto(route);
    await click(page, 'Event dates');
    await click(page, 'Transition day');
    await expect(page.getByText('Earlier')).toBeVisible();
    await expect(page.getByText('Final')).toHaveCount(0);
  });
});

test('refresh: rebase a label draft onto latest host fields after a deferred rejection', async ({ page }) => {
  await page.goto(route);
  await click(page, 'Labels');
  const label = page.getByLabel('Label 1');
  await label.fill('Birch');
  await click(page, 'Save');
  await page.evaluate(() => window.change('refresh'));
  await page.evaluate(() => window.rejectRequest());
  await expect(label).toHaveValue('Birch');
  await expect(page.getByText('Changes not saved. Try again.')).toBeVisible();
  await expect(button(page, 'Save')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('output')).toHaveText('2');
  const value = await page.evaluate(() => JSON.parse(document.body.dataset.saved));
  expect(value.notifications[0].enabled).toBe(true);
  expect(value.labels[0].label).toBe('Birch');
  await click(page, 'Resolve');
  await expect(button(page, 'Resolve')).toBeFocused();
});
test('refresh: keep a pending invitation and its lock across unrelated row updates', async ({ page }) => {
  await page.goto(route);
  await click(page, 'Invite');
  await page.getByLabel('Email').fill('birch@example.org');
  await page.getByLabel('Invitation role').selectOption('b');
  await click(page, 'Send invitation');
  await page.evaluate(() => window.change('refresh'));
  await page.evaluate(() => window.change('roles'));
  await expect(button(page, 'Send invitation')).toBeDisabled();
  await page
    .getByRole('dialog')
    .locator('form')
    .evaluate((form) => form.requestSubmit());
  await expect(page.locator('output')).toHaveText('1');
  await page.evaluate(() => window.rejectRequest());
  await expect(page.getByText('Request failed. Try again.')).toBeVisible();
  await expect(button(page, 'Send invitation')).toBeEnabled();
  await expect(button(page, 'Send invitation')).toBeFocused();
  await expect(page.getByLabel('Email')).toHaveValue('birch@example.org');
  await page.keyboard.press('Enter');
  await expect(page.locator('output')).toHaveText('2');
  await page.evaluate(() => window.resolveRequest());
  await expect(button(page, 'Invite')).toBeFocused();
});
test('refresh: empty audit offers a real host action', async ({ page }) => {
  await openAdminHost(page);
  await page.evaluate(() => window.change('empty'));
  await expect(page.getByText('No audit events yet', { exact: false })).toBeVisible();
  await button(page, 'Refresh events').press('Enter');
  await expect(page.getByText('Revised')).toBeVisible();
});

test('refresh: member page and saved view survive a controlled role update', async ({ page }) => {
  await openAdminHost(page);
  await page.evaluate(() => window.change('many'));
  const members = page.getByRole('region', { name: 'Members' });
  await expect(members.getByText('1–25 of 26')).toBeVisible();
  await button(members, 'Sort Member').click();
  await button(members, 'Saved views').click();
  await page.getByLabel('View name').fill('My directory');
  await click(page, 'Save view');
  await button(members, 'Next page').click();
  await expect(members.getByText('26–26 of 26')).toBeVisible();
  const role = members.getByLabel('Role for Pine');
  await role.focus();
  await role.selectOption('b');
  await expect(role).toBeDisabled();
  await page.evaluate(() => window.change('role'));
  await expect(role).toHaveValue('b');
  await page.evaluate(() => window.resolveRequest());
  await expect(role).toBeFocused();
  await expect(members.getByText('26–26 of 26')).toBeVisible();
  await button(members, 'Saved views').click();
  await expect(button(page, 'My directory')).toBeVisible();
});

for (const kind of ['color', 'group'])
  test(`options: removed ${kind} stays reachable and blocks stale saves`, async ({ page }) => {
    const color = kind === 'color';
    await page.goto(route);
    await click(page, color ? 'Labels' : 'Workflow');
    const input = page.getByLabel(color ? 'Label 1' : 'Status draft');
    const picker = page.getByLabel(color ? 'Color 1' : 'Group draft');
    await input.fill('Edited');
    await picker.selectOption(color ? 'red' : 'b');
    await page.evaluate(() => window.change('remove-options'));
    await expect(picker).toBeVisible();
    await expect(picker).toHaveAttribute('aria-invalid', 'true');
    await expect(picker.locator('option:checked')).toBeDisabled();
    await expect(picker.locator('option:checked')).toContainText(/unavailable/i);
    await expect(page.getByText(`Choose an available ${kind}.`)).toBeVisible();
    await expect(button(page, 'Save')).toBeDisabled();
    await button(page, 'Save').evaluate((b) => b.click());
    await expect(page.locator('output')).toHaveText('0');
    await expect(button(page, 'Cancel')).toBeEnabled();
    const valid = color ? 'moss' : 'a';
    await picker.selectOption(valid);
    await expect(input).toHaveValue('Edited');
    await click(page, 'Save');
    const saved = await page.evaluate(() => JSON.parse(document.body.dataset.saved));
    expect((color ? saved.labels : saved.statuses)[0]).toMatchObject({ label: 'Edited', [kind]: valid });
    await click(page, 'Resolve');
  });
for (const timing of ['immediate', 'deferred', 'external'])
  test(`filtered focus: ${timing} role update`, async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 820 });
    await openAdminHost(page);
    if (timing === 'immediate') await page.evaluate(() => window.change('immediate'));
    await page.getByLabel('Filter by role').selectOption('a');
    const role = page.getByLabel('Role for Pine');
    await role.focus();
    await role.selectOption('b');
    if (timing !== 'immediate') await page.evaluate(() => window.change('role'));
    await expect(role).toHaveCount(0);
    if (timing !== 'immediate') {
      await expect(button(page, 'Invite')).toBeDisabled();
      if (timing === 'external') await button(page, 'Resolve').focus();
      await page.evaluate(() => window.resolveRequest());
    }
    await expect(button(page, 'Invite')).toBeEnabled();
    await expect(button(page, timing === 'external' ? 'Resolve' : 'Invite')).toBeFocused();
  });

for (const width of [1280, 375])
  test(`final: correct two unavailable settings together at ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 820 });
    await openAdminHost(page);
    await page.evaluate(() => window.change('invalid'));
    await click(page, 'Labels');
    await page.getByLabel('Color 1').selectOption('moss');
    await expect(button(page, 'Save')).toBeDisabled();
    if (width === 375) {
      await click(page, 'Back');
      await click(page, 'Continue with edits');
      await expect(button(page, 'Labels')).toBeFocused();
    }
    await click(page, 'Workflow');
    const prompt = page.getByRole('dialog');
    await expect(button(prompt, 'Continue with edits')).toBeVisible();
    if (process.env.FINAL_SHOTS)
      await prompt.screenshot({ path: `${process.env.FINAL_SHOTS}/settings-${width}.png` });
    await click(prompt, 'Continue with edits');
    await expect(
      width === 375 ? button(page, 'Back') : page.getByRole('heading', { name: 'Workflow' }),
    ).toBeFocused();
    await page.getByLabel('Group draft').selectOption('a');
    await click(page, 'Cancel');
    await expect(button(page, 'Continue with edits')).toHaveCount(0);
    await click(page, 'Keep editing');
    await click(page, 'Save');
    await expect(page.locator('output')).toHaveText('1');
    const saved = await page.evaluate(() => JSON.parse(document.body.dataset.saved));
    expect(saved.labels[0].color).toBe('moss');
    expect(saved.statuses[0].group).toBe('a');
    await click(page, 'Resolve');
    await expect(page.locator('body')).toHaveAttribute('data-dirty', 'false');
  });
