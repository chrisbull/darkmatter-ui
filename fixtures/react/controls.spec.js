import { test, expect } from '@playwright/test';
import { AxeBuilder } from '@axe-core/playwright';
import { resolve } from 'node:path';

const scope = (page, name) => page.getByRole('region', { name });
const button = (parent, name) => parent.getByRole('button', { name });
const errors = [];

test.beforeEach(async ({ page }, info) => {
  errors.length = 0;
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', msg => { if (['warning', 'error'].includes(msg.type())) errors.push(msg.text()); });
  await page.route('https://fixture.test/**', route => {
    const path = new URL(route.request().url()).pathname.slice(1) || 'index.html';
    return ['examples.html', 'index.html', 'browser.js', 'browser.css'].includes(path)
      ? route.fulfill({ path: resolve(process.env.REACT_FIXTURE, path) }) : route.abort();
  });
  await page.goto('https://fixture.test/' + (info.tags.includes('@inventory') ? 'examples.html' : ''));
  await expect(page.locator('body')).toHaveAttribute('data-ready', 'true');
});
test.afterEach(() => expect(errors).toEqual([]));

test('two dialog portals inherit independent overrides; only the local shortcut runs', async ({ page }) => {
  const north = scope(page, 'North');
  const south = scope(page, 'South');
  await page.locator('#outside').press('Control+/');
  await north.getByLabel('Display name').press('Control+/');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await button(north, 'Review').press('Control+/');
  await expect(page.getByRole('dialog')).toHaveCount(1);
  await expect(page.getByRole('dialog', { name: 'North review' })).toBeVisible();
  await button(south, 'Review').press('Control+/');
  await expect(page.getByRole('dialog')).toHaveCount(2);
  for (const [root, background, radius] of [[north, 'rgb(255, 255, 255)', '5px'], [south, 'rgb(28, 28, 28)', '7px']]) {
    const panel = root.getByRole('dialog');
    await expect(panel).toHaveCSS('background-color', background);
    await expect(button(panel, 'Done')).toHaveCSS('border-radius', radius);
    await expect(root.locator('[data-dm-portals] [role=dialog]')).toHaveCount(1);
  }
  await button(south, 'Details').click();
  await expect(page.getByRole('dialog', { name: 'Delivery' })).toHaveCSS('background-color', 'rgb(28, 28, 28)');
  await page.keyboard.press('Escape');
  await expect(button(south, 'Details')).toBeFocused();
  await expect(page.getByRole('dialog')).toHaveCount(2);
  await page.keyboard.press('Escape');
  await expect(button(south, 'Review')).toBeFocused();
  await expect(north.getByRole('dialog')).toBeVisible();
  await button(north, 'Done').click();
  await expect(button(north, 'Review')).toBeFocused();
});

test('Escape in an earlier workspace does not dismiss the other open workspace', async ({ page }) => {
  const north = scope(page, 'North');
  const south = scope(page, 'South');
  await button(north, 'Review').press('Control+/');
  await expect(button(north, 'Details')).toBeFocused();
  await button(south, 'Review').press('Control+/');
  await expect(button(south, 'Details')).toBeFocused();
  await expect(page.getByRole('dialog')).toHaveCount(2);
  await button(north, 'Done').press('Escape');
  await expect(south.getByRole('dialog')).toBeVisible();
  await expect(north.getByRole('dialog')).toHaveCount(0);
  await expect(button(north, 'Review')).toBeFocused();
});

test('a sibling search input receives uncancelled Escape without dismissing a workspace', async ({ page }) => {
  const north = scope(page, 'North');
  await button(north, 'Review').click();
  await expect(button(north, 'Details')).toBeFocused();
  const search = page.getByRole('searchbox', { name: 'Host search' });
  await search.fill('local query');
  await search.press('Escape');
  await expect(page.locator('aside')).toHaveAttribute('data-escape', 'received');
  await expect(search).toHaveValue('');
  await expect(search).toBeFocused();
  await expect(north.getByRole('dialog')).toBeVisible();
});

test('uncontrolled nonmodal panels keep ARIA associations, composition and outside focus', async ({ page }) => {
  const trigger = button(page, 'Open note');
  const panel = page.getByRole('dialog', { name: 'Personal note' });
  await trigger.press('Enter');
  await expect(panel).toHaveAccessibleDescription('Only you can read this note. It stays local.');
  const helpIds = await panel.locator('p').evaluateAll(nodes => nodes.map(node => node.id));
  expect(helpIds.every(Boolean)).toBe(true);
  expect(new Set(helpIds).size).toBe(2);
  await expect(panel).toHaveAttribute('aria-describedby', helpIds.join(' '));
  await expect(trigger).toHaveAttribute('aria-controls', await panel.getAttribute('id'));
  await expect(trigger).toHaveAttribute('aria-expanded', 'true');
  const note = panel.getByRole('textbox');
  await expect(note).toBeFocused();
  await note.dispatchEvent('keydown', { key: 'Escape', isComposing: true, bubbles: true, cancelable: true });
  await expect(panel).toBeVisible();
  await note.press('Escape');
  await expect(trigger).toBeFocused();
  await expect(trigger).toHaveAttribute('aria-expanded', 'false');
  await trigger.click();
  await expect(note).toBeFocused();
  const search = page.getByRole('searchbox', { name: 'Host search' });
  await search.click();
  await expect(panel).toHaveCount(0);
  await expect(search).toBeFocused();
  await trigger.click();
  await button(panel, 'Dismiss note').click();
  await expect(trigger).toBeFocused();
});

test('nonmodal triggers point only at mounted panels and reconnect after reopening', async ({ page }) => {
  const trigger = button(page, 'Check identity');
  await expect(trigger).not.toHaveAttribute('aria-controls');
  for (let count = 0; count < 2; count++) {
    await trigger.press('Enter');
    const panel = page.getByRole('dialog', { name: 'Instructions' });
    await expect(panel).toHaveAttribute('id', 'note-panel');
    await expect(trigger).toHaveAttribute('aria-controls', 'note-panel');
    for (const node of [trigger, panel, panel.getByRole('heading')]) await expect(node).toHaveAttribute('data-ref', 'present');
    await expect(button(panel, 'Toggle details')).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(trigger).toBeFocused();
    await expect(trigger).not.toHaveAttribute('aria-controls');
    await expect(page.locator('#note-panel')).toHaveCount(0);
  }
});

test('actual title and help links exist on first focus and follow mounted reading order', async ({ page }) => {
  const trigger = button(page, 'Check identity');
  await trigger.evaluate(button => {
    document.addEventListener('focusin', function capture(event) {
      const panel = event.target.closest('[role=dialog]');
      if (!panel) return;
      document.removeEventListener('focusin', capture, true);
      const text = attr => panel.getAttribute(attr)?.split(' ').map(id => document.getElementById(id)?.textContent).join(' ');
      panel.dataset.firstFocus = [button.getAttribute('aria-controls'), text('aria-labelledby'), text('aria-describedby')].join('|');
    }, true);
  });
  await trigger.press('Enter');
  const panel = page.locator('#note-panel');
  await expect(panel).toHaveAttribute('data-first-focus', 'note-panel|Instructions|First step. Second step. Final step.');
  await expect(panel).toHaveAccessibleName('Instructions');
  await expect(panel).toHaveAccessibleDescription('First step. Second step. Final step.');
  await expect(panel).toHaveAttribute('aria-labelledby', 'note-title');
  const last = await panel.getByText('Final step.').getAttribute('id');
  expect(last).toBeTruthy();
  await expect(panel).toHaveAttribute('aria-describedby', `first-help second-help ${last}`);
  await button(panel, 'Reverse steps').click();
  await expect(panel).toHaveAttribute('aria-describedby', `${last} second-help first-help`);
  await expect(panel).toHaveAccessibleDescription('Final step. Second step. First step.');
  await button(panel, 'Toggle details').click();
  await expect(panel).not.toHaveAttribute('aria-labelledby');
  await expect(panel).not.toHaveAttribute('aria-describedby');
  await button(panel, 'Toggle details').click();
  await expect(panel).toHaveAccessibleName('Instructions');
  await expect(panel).toHaveAccessibleDescription('Final step. Second step. First step.');
  await button(panel, 'Toggle overrides').click();
  await expect(panel).toHaveAccessibleName('Alternate name');
  await expect(panel).toHaveAccessibleDescription('Alternate help');
  await expect(trigger).toHaveAttribute('aria-controls', 'note-panel external-help');
  await button(panel, 'Toggle overrides').click();
  await expect(panel).toHaveAccessibleName('Instructions');
  await expect(trigger).toHaveAttribute('aria-controls', 'note-panel');
});

test('nested slotted content and title IDs stay isolated and respect supplied ARIA', async ({ page }) => {
  await button(page, 'Check identity').press('Enter');
  const outer = page.locator('#note-panel');
  const trigger = button(outer, 'Open nested');
  await trigger.press('Enter');
  const inner = page.locator('#nested-panel, #updated-panel');
  await expect(trigger).toHaveAttribute('aria-controls', 'nested-panel');
  await expect(inner).toHaveAttribute('aria-labelledby', 'nested-title');
  await expect(inner).toHaveAccessibleName('Nested instructions');
  await expect(inner).toHaveAccessibleDescription('Nested help.');
  await expect(outer).toHaveAccessibleName('Instructions');
  await expect(outer).toHaveAccessibleDescription('First step. Second step. Final step.');
  await button(inner, 'Change IDs').press('Enter');
  await expect(trigger).toHaveAttribute('aria-controls', 'updated-panel');
  await expect(inner).toHaveAttribute('aria-labelledby', 'updated-title');
  await expect(inner).toHaveAttribute('aria-describedby', 'updated-help');
  await expect(inner).toHaveAccessibleName('Nested instructions');
  await button(inner, 'Switch label').press('Enter');
  await expect(inner).toHaveAccessibleName('Direct name');
  await expect(inner).not.toHaveAttribute('aria-labelledby');
  await expect(inner).not.toHaveAttribute('aria-describedby');
  await page.keyboard.press('Escape');
  await expect(trigger).toBeFocused();
  await expect(trigger).not.toHaveAttribute('aria-controls');
  await expect(outer).toBeVisible();
});

test('a shortcut returns focus to its tab, while a normal open returns to Review', async ({ page }) => {
  const north = scope(page, 'North');
  const tab = north.getByRole('tab', { name: 'Profile' });
  await tab.press('Control+/');
  await expect(button(north, 'Details')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(tab).toBeFocused();
  await button(north, 'Review').click();
  await button(north, 'Done').click();
  await expect(button(north, 'Review')).toBeFocused();
});

test('standalone ghost buttons and inactive tabs have AA contrast on a white host in dark system mode', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce', colorScheme: 'dark' });
  const host = scope(page, 'Plain host');
  await expect(host).toHaveCSS('background-color', 'rgb(255, 255, 255)');
  for (const target of [button(host, 'Standalone ghost'), host.getByRole('tab', { name: 'Two' })]) {
    const contrast = await target.evaluate(node => {
      function luminance(color) {
        const rgb = color.match(/\d+/g).slice(0, 3).map(value => Number(value) / 255)
          .map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4);
        return rgb[0] * .2126 + rgb[1] * .7152 + rgb[2] * .0722;
      }
      let surface = node;
      while (getComputedStyle(surface).backgroundColor === 'rgba(0, 0, 0, 0)') surface = surface.parentElement;
      const text = luminance(getComputedStyle(node).color);
      const bg = luminance(getComputedStyle(surface).backgroundColor);
      return (Math.max(text, bg) + .05) / (Math.min(text, bg) + .05);
    });
    expect.soft(contrast).toBeGreaterThanOrEqual(4.5);
  }
});

for (const name of ['North', 'South']) {
  test(`${name}: compact form, mixed checkbox, icon label, keyboard tabs and menu`, async ({ page }) => {
    const root = scope(page, name);
    await expect(root.getByText(name[0], { exact: true })).toBeVisible();
    await expect(root.getByText('Active')).toBeVisible();
    await expect(root.locator('kbd')).toHaveText('Ctrl /');
    await expect(button(root, 'Save')).toBeDisabled();
    const input = root.getByLabel('Display name');
    await expect(input).toHaveCSS('font-size', '13px');
    await expect(root.getByLabel('Alias')).toHaveAccessibleDescription('This alias is taken.');
    await expect(root.getByLabel('Alias')).toHaveAttribute('aria-invalid', 'true');
    await button(root, 'Edit name').focus();
    await expect(page.getByRole('tooltip')).toHaveText('Edit name');
    await page.keyboard.press('Enter');
    await expect(input).toBeFocused();
    await expect(page.getByRole('tooltip')).toHaveCount(0);
    await expect(input).toHaveCSS('outline-width', '2px');
    const box = root.getByRole('checkbox', { name: 'Send weekly updates' });
    await expect(box).toHaveAttribute('aria-checked', 'mixed');
    await box.press('Space');
    await expect(box).toBeChecked();
    await box.press('Space');
    await expect(box).not.toBeChecked();
    await root.getByRole('tab', { name: 'Profile' }).press('ArrowRight');
    await expect(root.getByRole('tab', { name: 'History' })).toBeFocused();
    await expect(root.getByRole('tabpanel')).toHaveText('No changes yet.');
    await button(root, 'Help').focus();
    await expect(page.getByRole('tooltip')).toHaveText('Ask an administrator');
    await page.keyboard.press('Escape');
    await expect(page.getByRole('tooltip')).toHaveCount(0);
    const trigger = button(root, 'Actions');
    await trigger.press('ArrowDown');
    const panel = name === 'North' ? 'rgb(255, 255, 255)' : 'rgb(28, 28, 28)';
    await expect(page.getByRole('menu')).toHaveCSS('background-color', panel);
    const pin = page.getByRole('menuitem', { name: 'Pin workspace' });
    await expect(pin).toBeFocused();
    await expect(pin).toHaveCSS('height', '32px');
    await page.keyboard.press('Enter');
    await expect(trigger).toBeFocused();
    await trigger.press('Enter');
    await expect(page.getByRole('menuitem', { name: 'Unpin workspace' })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(trigger).toBeFocused();
    await button(root, 'Review').press('Enter');
    await button(root, 'Details').press('Enter');
    await expect(page.getByRole('dialog', { name: 'Delivery' })).toHaveCSS('background-color', panel);
    await button(root, 'Close details').click();
    await expect(button(root, 'Details')).toBeFocused();
  });
}

test('server markup has the right system colors and dimensions before hydration', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  const input = scope(page, 'North').getByLabel('Display name');
  const hydrated = await input.boundingBox();
  await page.route('**/browser.js', route => route.fulfill({ contentType: 'application/javascript', body: '' }));
  await page.reload();
  await expect(page.locator('body')).not.toHaveAttribute('data-ready', 'true');
  await expect(page.getByText('System')).toHaveCSS('color', 'rgb(241, 241, 242)');
  await expect(scope(page, 'North')).toHaveCSS('color', 'rgb(46, 46, 48)');
  expect(await input.boundingBox()).toEqual(hydrated);
});

test('system responds live, including nested roots and standalone modal; host HTML stays untouched', async ({ page }) => {
  const open = page.getByRole('button', { name: 'Standalone', exact: true });
  await page.emulateMedia({ colorScheme: 'light' });
  await expect(page.getByText('System')).toHaveCSS('color', 'rgb(46, 46, 48)');
  await expect(page.locator('#outside')).not.toHaveCSS('font-size', '13px');
  await open.press('Enter');
  const dialog = page.getByRole('dialog', { name: 'Standalone modal' });
  await expect(dialog).toHaveCSS('background-color', 'rgb(255, 255, 255)');
  await expect(button(dialog, 'Cancel')).toBeFocused();
  await page.emulateMedia({ colorScheme: 'dark' });
  await expect(dialog).toHaveCSS('background-color', 'rgb(28, 28, 28)');
  await page.keyboard.press('Escape');
  await expect(open).toBeFocused();
  await expect(page.getByText('System')).toHaveCSS('color', 'rgb(241, 241, 242)');
  await expect(scope(page, 'North')).toHaveCSS('color', 'rgb(46, 46, 48)');
});

test('both forms and open dialogs have no serious or critical axe findings', async ({ page }) => {
  const check = async () => {
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations.filter(v => ['serious', 'critical'].includes(v.impact))
      .flatMap(v => v.nodes.map(node => [v.id, node.target, node.failureSummary]))).toEqual([]);
  };
  await check();
  await button(scope(page, 'North'), 'Review').click();
  await button(scope(page, 'South'), 'Review').click();
  await expect(page.getByRole('dialog')).toHaveCount(2);
  await check();
});

test('reduced motion, narrow reflow and dense reference view', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(page.locator('.line > span').first()).toHaveCSS('animation-name', 'none');
  await page.setViewportSize({ width: 375, height: 812 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(375);
  await page.setViewportSize({ width: 880, height: 660 });
  await scope(page, 'North').getByLabel('Display name').focus();
  if (process.env.CONTROLS_SCREENSHOT) {
    await page.locator('main').screenshot({ path: process.env.CONTROLS_SCREENSHOT, animations: 'disabled' });
  }
});

test('record controls: choose by keyboard, validate files, show host retry and load activity', async ({page}) => {
  const controls = scope(page, 'Record controls');
  await controls.getByRole('radio', {name:'Blue'}).press('ArrowRight');
  const rose = controls.getByRole('radio', {name:'Rose'});
  await expect(rose).toBeChecked();
  await expect(rose).toBeFocused();
  const file = (name, value) => ({name, mimeType:'text/plain', buffer:Buffer.from(value)});
  await controls.getByLabel('Proofs', {exact:true}).setInputFiles([file('a.pdf','a'),file('b.txt','too large'),file('c.txt','ok')]);
  await expect(controls.getByRole('alert').first()).toContainText('a.pdf');
  await expect(controls.getByRole('alert').first()).toContainText('b.txt');
  await expect(controls).toContainText('Offline');
  await button(controls, 'Retry c.txt').click();
  await expect(controls.getByRole('progressbar')).toHaveJSProperty('value', 65);
  await button(controls, 'Remove c.txt').click();
  await expect(controls.getByRole('progressbar')).toHaveCount(0);
  await button(controls, 'Load more').click();
  await expect(controls.getByRole('listitem')).toHaveCount(2);
  await expect(controls.getByRole('listitem').first()).toContainText('Two drafts');
});

for (const name of ['Light', 'Dark', 'Standalone']) {
  test(`@inventory form and content semantics in ${name}`, async ({ page }) => {
    const host = scope(page, name);
    await expect(host.getByRole('heading', { name: 'Preferences', level: 2 })).toBeVisible();
    await expect(host.getByRole('group', { name: 'Actions' })).toBeVisible();
    await button(host, 'Pin').press('Space');
    await expect(button(host, 'Pin')).toHaveAttribute('aria-pressed', 'true');
    await button(host, 'List').press('ArrowRight');
    await expect(button(host, 'Board')).toBeFocused();
    await button(host, 'Board').press('Enter');
    await expect(button(host, 'List')).toHaveAttribute('aria-pressed', 'false');
    const note = host.getByLabel('Note');
    await host.getByText('Note', { exact: true }).click();
    await expect(note).toBeFocused();
    await expect(note).toHaveAccessibleDescription('Short summary Required');
    await expect(note).toHaveAttribute('aria-invalid', 'true');
    await note.fill('Hello');
    await expect(note).toHaveAccessibleDescription('Short summary');
    await host.getByText('USD').click();
    const amount = host.getByRole('spinbutton');
    await expect(amount).toBeFocused();
    await amount.press('ArrowUp');
    await expect(amount).toHaveValue('4');
    await amount.press('ArrowUp');
    await expect(amount).toHaveValue('4');
    await amount.fill('');
    await expect(amount).toHaveValue('');
    const code = host.getByLabel('Code');
    await expect(code).toHaveAttribute('autocomplete', 'one-time-code');
    await code.focus();
    await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.evaluate(() => navigator.clipboard.writeText('012345'));
    await code.press('ControlOrMeta+v');
    await expect(code).toHaveValue('012345');
    await host.getByRole('radio', { name: 'Weekly' }).press('ArrowRight');
    await expect(host.getByRole('radio', { name: 'Daily' })).toBeChecked();
    await host.getByLabel('Team').selectOption('blue');
    await expect(host.getByLabel('Team')).toHaveValue('blue');
    await host.getByRole('switch').press('Space');
    await expect(host.getByRole('switch')).toBeChecked();
    await host.getByRole('slider').press('ArrowRight');
    await expect(host.getByRole('slider')).toHaveValue('15');
    await expect(host.getByRole('navigation', { name: 'Breadcrumb' }).getByRole('link')).toHaveAttribute(
      'href',
      '#home',
    );
    await button(host, 'Next page').press('Enter');
    await expect(button(host, 'Next page')).toBeDisabled();
    await expect(host.getByRole('separator')).toBeVisible();
    await expect(host.getByRole('table', { name: 'Totals' }).getByRole('cell')).toHaveText('12');
    await expect(host.getByRole('region', { name: 'Totals pane' })).toHaveAttribute('tabindex', '0');
    await expect(host.getByRole('progressbar')).toHaveJSProperty('value', 60);
    await expect(host.getByRole('alert')).toHaveText('Offline');
    await expect(host.getByRole('status', { name: 'Loading' })).toBeVisible();
    await expect(host.getByText('No changes')).toBeVisible();
    await expect(host.locator('div.dm-container.sample-page')).toHaveText('Page content');
    await expect(host.getByText('Preview')).toHaveCSS('aspect-ratio', '2 / 1');
    await button(host, 'About').press('Enter');
    await expect(host.getByText('Local only')).toBeVisible();
    await button(host, 'One').click();
    await button(host, 'Two').click();
    await expect(button(host, 'One')).toHaveAttribute('aria-expanded', 'false');
    await expect(button(host, 'Two')).toHaveAttribute('aria-expanded', 'true');
  });
}

for (const name of ['Light', 'Dark', 'Standalone']) {
  test(`@inventory search, create, retry and editing in ${name}`, async ({ page }) => {
    const host = scope(page, name);
    const combo = host.getByRole('combobox', { name: 'Owner' });
    await combo.fill('zz');
    await expect(host.getByText('No matches')).toBeVisible();
    await combo.fill('al');
    await combo.press('ArrowDown');
    await combo.press('Enter');
    await expect(combo).toHaveValue('Alex');
    await button(host, 'Clear Owner').click();
    await expect(combo).toHaveValue('');
    const tags = host.getByRole('combobox', { name: 'Labels' });
    await tags.fill('Alex');
    await tags.press('Enter');
    await tags.fill('Alex');
    await tags.press('Enter');
    await expect(button(host, 'Remove Alex')).toHaveCount(1);
    await tags.fill('Mint');
    await tags.press('Enter');
    await expect(host.getByText('Creation failed')).toBeVisible();
    await tags.press('Enter');
    await expect(button(host, 'Remove Mint')).toBeVisible();
    await expect(tags).toBeFocused();
    await tags.press('Backspace');
    await expect(host.getByText('1 selected')).toBeVisible();
    await button(host, 'Remove Alex').press('Enter');
    await expect(tags).toBeFocused();
    await button(host, 'Edit title').press('Enter');
    const edit = host.getByRole('textbox', { name: 'title', exact: true });
    await edit.fill('Draft');
    await edit.evaluate((el) =>
      el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', isComposing: true, bubbles: true })),
    );
    await expect(edit).toBeFocused();
    await edit.press('Enter');
    await expect(host.getByText('Save failed')).toBeVisible();
    await expect(edit).toHaveValue('Draft');
    await edit.press('Enter');
    await expect(button(host, 'Edit title')).toHaveText('Draft');
    await button(host, 'Edit title').click();
    await edit.fill('Other');
    await edit.press('Escape');
    await expect(button(host, 'Edit title')).toBeFocused();
    await expect(button(host, 'Edit title')).toHaveText('Draft');
    const icons = host.getByRole('searchbox', { name: 'Find icon' });
    await icons.fill('Star');
    await icons.press('ArrowDown');
    await page.keyboard.press('Enter');
    await expect(button(host, 'Star')).toHaveAttribute('aria-pressed', 'true');
    await button(host, 'Clear icon').click();
    await expect(icons).toBeFocused();
    await expect(host.getByRole('radio', { name: 'Violet' })).toBeVisible();
  });
}

for (const timezoneId of ['America/Los_Angeles', 'Pacific/Auckland']) {
  test.describe(timezoneId, () => {
    test.use({ timezoneId });
    for (const name of ['Light', 'Dark', 'Standalone'])
      test(`@inventory local dates in ${name}`, async ({ page }) => {
        const host = scope(page, name);
        const due = button(host, 'Due date');
        await due.press('Enter');
        const panel = page.getByRole('dialog', { name: 'Due date' });
        await expect(panel.getByRole('button', { name: '2026-03-07' })).toBeFocused();
        await expect(panel.getByRole('button', { name: '2026-03-08' })).toBeDisabled();
        await page.keyboard.press('ArrowRight');
        await page.keyboard.press('Enter');
        await expect(due).toHaveText('Mar 9, 2026');
        await expect(due).toBeFocused();
        await due.click();
        await panel.getByText('Clear').click();
        await expect(due).toHaveText('Due date');
        await due.press('Enter');
        await expect(panel.locator('.dm-days button:focus')).toHaveCount(1);
        await page.keyboard.press('Escape');
        const range = button(host, 'Window');
        await range.click();
        const dialog = page.getByRole('dialog', { name: 'Window' });
        await dialog.getByText('Weekend').click();
        await expect(range).toHaveText('Mar 7, 2026 – Mar 8, 2026');
        await range.click();
        await dialog.getByRole('button', { name: '2026-03-08' }).click();
        await page.keyboard.press('ArrowLeft');
        await page.keyboard.press('Enter');
        await expect(dialog.getByRole('alert')).toBeVisible();
        await page.keyboard.press('ArrowRight');
        await page.keyboard.press('Enter');
        await expect(range).toHaveText('Mar 8, 2026 – Mar 8, 2026');
        await range.click();
        await dialog.getByText('Clear').click();
        await expect(range).toHaveText('Window');
      });
  });
}

for (const name of ['Light', 'Dark', 'Standalone'])
  test(`@inventory panels, hints and toast in ${name}`, async ({ page }) => {
    const host = scope(page, name);
    const context = button(host, 'Actions for draft');
    await context.press('Shift+F10');
    await expect(page.getByRole('menuitem', { name: 'Rename' })).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(host.getByText('Renamed')).toBeVisible();
    await context.click({ button: 'right' });
    await expect(page.getByRole('menu')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(context).toBeFocused();
    const hint = button(host, 'Project info');
    await hint.focus();
    await expect(page.getByText('Visible to editors')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByText('Visible to editors')).toHaveCount(0);
    await hint.hover();
    await expect(page.getByText('Visible to editors')).toBeVisible();
    await page.mouse.move(0, 0);
    const sheet = button(host, 'Details');
    await sheet.press('Enter');
    const panel = page.getByRole('dialog', { name: 'Details' });
    await expect(panel).toBeVisible();
    if (name !== 'Standalone') await expect(panel).toHaveCSS('color-scheme', name.toLowerCase());
    await button(panel, 'More').click();
    const drawer = page.getByRole('dialog', { name: 'More' });
    await expect(drawer).toBeVisible();
    await button(drawer, 'Delete').click();
    const alert = page.getByRole('alertdialog', { name: 'Delete' });
    await expect(button(alert, 'Cancel')).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(button(drawer, 'Delete')).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(button(panel, 'More')).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(sheet).toBeFocused();
    const notify = button(host, 'Notify me');
    await notify.press('Enter');
    await expect(notify).toBeFocused();
    const dismiss = button(host, 'Dismiss notification');
    await dismiss.focus();
    await page.waitForTimeout(1100);
    await expect(dismiss).toBeVisible();
    await dismiss.press('Enter');
    await expect(dismiss).toHaveCount(0);
    await notify.click();
    await expect(dismiss).toBeVisible();
    await expect(dismiss).toHaveCount(0);
  });

test('@inventory dashboard controls hydrate with independent state and a stable shared scale', async ({ page }) => {
  const host = scope(page, 'Dashboard day');
  const plot = host.getByRole('slider', { name: 'Change' });
  const tip = host.locator('.dm-series-tip');
  const compare = button(host, 'Previous');
  await expect(button(host, 'Forecast')).toBeDisabled();
  await expect(button(host, 'Rank')).toBeDisabled();
  await expect(button(host, 'Week')).toHaveAttribute('aria-pressed', 'true');
  await button(host, 'Region').press('Enter');
  await expect(host.locator('[aria-sort]')).toHaveAttribute('aria-sort', 'ascending');
  await button(host, 'Region').press('Space');
  await expect(host.locator('[aria-sort]')).toHaveAttribute('aria-sort', 'descending');
  await expect(scope(page, 'Dashboard night').locator('[aria-sort]')).toHaveCount(0);

  await plot.press('End');
  await expect(plot).toHaveAttribute('aria-valuetext', 'Change, Wed: 0 km; Previous, Mar 4: Unavailable');
  await plot.press('ArrowLeft');
  await expect(tip).toContainText('Tue: Unavailable');
  await plot.press('Home');
  await expect(tip).toContainText('Mon: -2 km');
  await plot.press('ArrowRight');
  await expect(plot).toHaveAttribute('aria-valuenow', '2');
  await plot.press('Escape');
  await expect(tip).toHaveCount(0);
  await plot.hover({ position: { x: 1, y: 20 } });
  await expect(tip).toContainText('Mar 2: 100 km');
  await compare.click();
  await expect(compare).toHaveAttribute('aria-pressed', 'false');
  await expect(host.locator('.dm-series-line[data-comparison]')).toHaveCount(0);
  await expect(host.locator('.dm-series-scale')).toContainText('100 km');
  await button(host, 'View table').click();
  const table = host.getByRole('table', { name: 'Change' });
  await expect(table.getByRole('columnheader')).toHaveCount(2);
  await compare.click();
  await expect(table.getByRole('columnheader')).toHaveCount(3);
  await expect(table.getByRole('row').nth(2).getByRole('cell')).toHaveText(['Unavailable', 'Mar 3 20 km']);
  await button(host, 'View chart').click();
  await plot.press('End');
  // A parent can replace data without taking focus from the chart.
  await button(host, 'Monday').evaluate(el => el.click());
  await expect(plot).toHaveAttribute('aria-valuenow', '1');
  await expect(tip).toContainText('Mon: -2 km');
  await expect(button(host, 'Monday')).toHaveAttribute('aria-pressed', 'true');
  await expect(host.locator('path[d*="NaN"],path[d*="Infinity"]')).toHaveCount(0);
  await button(host, 'Clear readings').evaluate(el => el.click());
  await expect(host.getByText('No readings')).toBeVisible();
  await expect(plot).toHaveCount(0);
  await button(host, 'Restore readings').evaluate(el => el.click());
  await expect(plot).toBeVisible();
  await expect(tip).toHaveCount(0);
  await page.setViewportSize({ width: 320, height: 950 });
  await plot.press('Home');
  await expect(tip).toBeVisible();
  const before = await plot.boundingBox();
  await tip.evaluate(el => { el.style.fontSize = '2rem'; });
  await expect.poll(async () => tip.evaluate(el => {
    const periods = el.closest('figure').querySelector('.dm-series-periods');
    return el.getBoundingClientRect().top >= periods.getBoundingClientRect().bottom;
  })).toBe(true);
  expect((await plot.boundingBox()).height).toBe(before.height);
  expect(await host.evaluate(el => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
});

test('@inventory packed styles reflow and keep focus visible', async ({ page }) => {
  const light = scope(page, 'Light');
  const dark = scope(page, 'Dark');
  await expect(light).toHaveCSS('color-scheme', 'light');
  await expect(dark).toHaveCSS('color-scheme', 'dark');
  await button(light, 'Details').press('Tab');
  await expect(button(light, 'Notify me')).toHaveCSS('outline-style', 'solid');
  for (const width of [1200, 375]) {
    await page.setViewportSize({ width, height: 940 });
    await expect
      .poll(() => page.evaluate(() => document.documentElement.scrollWidth))
      .toBeLessThanOrEqual(width);
    if (process.env.INVENTORY_SCREENSHOTS)
      await page.screenshot({
        path: resolve(process.env.INVENTORY_SCREENSHOTS, `4ci-${width}.png`),
        animations: 'disabled',
      });
  }
});

test('@inventory accessible examples and keyboard picker entry', async ({ page }) => {
  const host = scope(page, 'Dark');
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(
    violations
      .filter((v) => ['critical', 'serious'].includes(v.impact))
      .map((v) => [v.id, v.nodes[0].target]),
  ).toEqual([]);
  const tags = host.getByRole('combobox', { name: 'Labels' });
  await tags.fill('Alex');
  await tags.evaluate((el) =>
    el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', isComposing: true, bubbles: true })),
  );
  await expect(button(host, 'Remove Alex')).toHaveCount(0);
  await tags.press('Enter');
  await tags.press('Escape');
  await expect(host.getByText('1 selected')).toBeVisible();
  const calendar = host.getByRole('group', { name: 'Review' });
  await calendar.getByRole('button', { name: '2026-03-07' }).press('ArrowLeft');
  await page.keyboard.press('Enter');
  await expect(calendar.getByRole('button', { name: '2026-03-06' })).toHaveAttribute('aria-pressed', 'true');
  await button(host, 'Notify me').click();
  const toast = button(host, 'Dismiss notification');
  await toast.hover();
  await page.waitForTimeout(1100);
  await expect(toast).toBeVisible();
  await page.mouse.move(0, 0);
  await expect(toast).toHaveCount(0);
});

test('@inventory prevent repeated creates and saves while pending', async ({ page }) => {
  const host = scope(page, 'Dark');
  const tags = host.getByRole('combobox', { name: 'Labels' });
  await tags.fill('Mint');
  await tags.press('Enter');
  await expect(host.getByText('Creation failed')).toBeVisible();
  await tags.press('Enter');
  await expect(tags).toHaveJSProperty('readOnly', true);
  await tags.press('Enter');
  await expect(button(host, 'Remove Mint')).toHaveCount(1);
  await expect(host.getByText('2 create attempts')).toBeVisible();
  await tags.press('Escape');
  await button(host, 'Edit title').click();
  const edit = host.getByRole('textbox', { name: 'title', exact: true });
  await edit.fill('Attempt');
  await edit.press('Enter');
  await expect(host.getByText('Save failed')).toBeVisible();
  await edit.press('Enter');
  await expect(button(host, 'Save')).toBeDisabled();
  await edit.press('Enter');
  await expect(button(host, 'Edit title')).toHaveText('Attempt');
  await expect(host.getByText('2 save attempts')).toBeVisible();
});

for (const name of ['Inspect', 'Details', 'More'])
  test(`@inventory correction child Escape in ${name}`, async ({ page }) => {
    const host = scope(page, 'Dark');
    const panel = page.getByRole('dialog', { name });
    for (const child of ['Reviewer', 'draft']) {
      if (name !== 'More' || child === 'Reviewer')
        await button(host, name === 'More' ? 'Details' : name).click();
      if (name === 'More') await button(page.getByRole('dialog', { name: 'Details' }), 'More').click();
      if (child === 'draft') await button(panel, 'Edit draft').click();
      const input = panel.getByRole(child === 'draft' ? 'textbox' : 'combobox', { name: child, exact: true });
      await input.fill('Attempt');
      await input.dispatchEvent('keydown', {
        key: 'Escape',
        isComposing: true,
        bubbles: true,
        cancelable: true,
      });
      await expect(input).toBeFocused();
      await input.press('Escape');
      await expect(panel).toBeVisible();
      if (child === 'Reviewer') await expect(input).toHaveAttribute('aria-expanded', 'false');
      else await expect(button(panel, 'Edit draft')).toHaveText('Initial');
      await page.keyboard.press('Escape');
      await expect(panel).toHaveCount(0);
    }
  });
for (const action of ['Add blue', 'Lock choices', 'Unmount choices'])
  test(`@inventory correction pending ${action}`, async ({ page }) => {
    const host = scope(page, 'Updates');
    const field = host.getByRole('combobox', { name: 'Colors', exact: true });
    await field.fill('Mint');
    await field.press('Enter');
    await button(host, action).press('Enter');
    await button(host, 'Finish creation').press('Enter');
    await expect(button(host, 'Finish creation')).toBeDisabled();
    await expect(host.getByLabel('Change result')).toHaveText(
      action === 'Add blue' ? 'changed: a/b/m' : 'Nothing emitted',
    );
  });
test('@inventory correction changing results never invoke create by accident', async ({ page }) => {
  const host = scope(page, 'Updates');
  const field = host.getByRole('combobox', { name: 'Colors', exact: true });
  await field.fill('Bl');
  await field.press('ArrowDown');
  await field.press('F2');
  await field.press('Enter');
  await expect(button(host, 'Remove Blue')).toBeVisible();
  await expect(button(host, 'Finish creation')).toBeDisabled();
});
test('@inventory correction later option leaves remaining result usable', async ({ page }) => {
  const host = scope(page, 'Updates');
  const field = host.getByRole('combobox', { name: 'Colors', exact: true });
  await field.press('ArrowDown');
  await field.press('ArrowDown');
  await field.press('Enter');
  await expect(button(host, 'Remove Blush')).toBeVisible();
  await field.press('Enter');
  await expect(button(host, 'Remove Blue')).toBeVisible();
});
test('@inventory correction keyboard Save preserves retry focus and returns to the trigger', async ({ page }) => {
  const host = scope(page, 'Dark');
  const trigger = button(host, 'Edit title');
  await trigger.press('Enter');
  const field = host.getByRole('textbox', { name: 'title', exact: true });
  const save = host.getByRole('button', { name: 'Save', exact: true });
  await field.fill('Revised');
  await field.press('Tab');
  await expect(save).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(field).toHaveAccessibleDescription('Save failed');
  await expect(field).toHaveValue('Revised');
  await expect(save).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(save).toBeDisabled();
  await page.keyboard.press('Enter');
  await expect(trigger).toHaveText('Revised');
  await expect(trigger).toBeFocused();
  await expect(host.getByText('2 save attempts')).toBeVisible();
});
test('@inventory correction pending edit respects moved focus', async ({ page }) => {
  const host = scope(page, 'Dark');
  await button(host, 'Edit title').click();
  const field = host.getByRole('textbox', { name: 'title', exact: true });
  await field.fill('New');
  await field.press('Enter');
  await expect(host.getByText('Save failed')).toBeVisible();
  await field.press('Enter');
  await field.press('Tab');
  const search = host.getByLabel('Find icon');
  await expect(search).toBeFocused();
  await expect(button(host, 'Edit title')).toHaveText('New');
  await expect(search).toBeFocused();
});
test('@inventory correction icon IME arrows do not leave search', async ({ page }) => {
  const search = scope(page, 'Dark').getByLabel('Find icon');
  await search.focus();
  for (const detail of [{ isComposing: true }, { keyCode: 229 }]) {
    await search.dispatchEvent('keydown', { key: 'ArrowDown', bubbles: true, ...detail });
    await expect(search).toBeFocused();
  }
});
test('@inventory correction focus holds hover card across pointer exit', async ({ page }) => {
  await page.clock.install();
  const host = scope(page, 'Dark');
  const info = button(host, 'Project info');
  await info.focus();
  await info.hover();
  await page.mouse.move(0, 0);
  await page.clock.runFor(500);
  await expect(page.getByText('Visible to editors')).toBeVisible();
  await info.press('Tab');
  await page.clock.runFor(500);
  await expect(page.getByText('Visible to editors')).toHaveCount(0);
});

test('@inventory correction removed last result requires explicit Create navigation', async ({ page }) => {
  const host = scope(page, 'Updates');
  const field = host.getByRole('combobox', { name: 'Colors' });
  await field.fill('Bl');
  await field.press('F4');
  await field.press('Enter');
  await expect(button(host, 'Finish creation')).toBeDisabled();
  await field.press('ArrowDown');
  await field.press('Enter');
  await expect(button(host, 'Finish creation')).toBeEnabled();
});

test('@inventory handoff: Tab away preserves a hovered card until Escape', async ({ page }) => {
  const info = button(scope(page, 'Dark'), 'Project info');
  await info.focus();
  await info.hover();
  const details = page.getByText('Visible to editors');
  await expect(details).toBeVisible();
  await page.keyboard.press('Tab');
  await expect(info).not.toBeFocused();
  await page.waitForTimeout(300);
  await expect(details).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(details).toBeHidden();
});

test('@inventory handoff: Escape over card content clears hover before reopening from the keyboard', async ({ page }) => {
  const info = button(scope(page, 'Dark'), 'Project info');
  const details = page.getByText('Visible to editors');
  await info.hover();
  await details.hover();
  await page.keyboard.press('Escape');
  await expect(details).toBeHidden();
  await page.mouse.move(0, 0);
  await info.focus();
  await expect(details).toBeVisible();
  await page.keyboard.press('Tab');
  await expect(info).not.toBeFocused();
  await expect(details).toBeHidden();
});

test('@inventory handoff: Escape then click without leaving preserves trigger hover across Tab', async ({ page }) => {
  const info = button(scope(page, 'Dark'), 'Project info');
  const details = page.getByText('Visible to editors');
  await info.hover();
  await expect(details).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(details).toBeHidden();
  await page.mouse.down();
  await page.mouse.up();
  await expect(info).toBeFocused();
  await expect(details).toBeVisible();
  await page.keyboard.press('Tab');
  await expect(button(scope(page, 'Dark'), 'Inspect')).toBeFocused();
  await page.waitForTimeout(300);
  expect(await info.evaluate(el => el.matches(':hover'))).toBe(true);
  await expect(details).toBeVisible();
  await page.mouse.move(0, 0);
  await expect(details).toBeHidden();
});

// Check rendered pixels: Chromium does not expose progress pseudo-element
// colors through getComputedStyle, even when the native fill is still green.
async function checkProgress(bar) {
  const size = await bar.boundingBox();
  expect(size.height).toBeGreaterThanOrEqual(6);
  expect(size.height).toBeLessThanOrEqual(8);
  const image = await bar.screenshot();
  const colors = await bar.evaluate(async (el, png) => {
    const bitmap = await createImageBitmap(await (await fetch(`data:image/png;base64,${png}`)).blob());
    const canvas = document.createElement('canvas');
    canvas.width = bitmap.width;
    canvas.height = bitmap.height;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(bitmap, 0, 0);
    const pixel = (x, y) => [...ctx.getImageData(x, y, 1, 1).data];
    const fill = pixel(bitmap.width / 4, bitmap.height / 2);
    const track = pixel(bitmap.width * .85, bitmap.height / 2);
    const corner = pixel(0, 0);
    const token = name => {
      const original = el.style.color;
      el.style.color = `var(--dm-${name})`;
      ctx.fillStyle = getComputedStyle(el).color;
      el.style.color = original;
      ctx.fillRect(0, 0, 1, 1);
      return pixel(0, 0);
    };
    return { fill, track, corner, accent: token('accent'), stroke: token('stroke') };
  }, image.toString('base64'));
  expect(colors.fill).toEqual(colors.accent);
  expect(colors.track).toEqual(colors.stroke);
  expect(colors.corner).not.toEqual(colors.fill);
}

test('polish: dropzone uses the shared determinate progress treatment', async ({ page }) => {
  const host = scope(page, 'Record controls');
  await host.getByLabel('Proofs',{ exact: true }).setInputFiles({ name: 'c.txt', mimeType: 'text/plain', buffer: Buffer.from('ok') });
  await button(host, 'Retry c.txt').click();
  await checkProgress(host.getByRole('progressbar',{ name: 'c.txt' }));
});

test('@inventory polish: themed progress survives a reset and preserves native fallbacks',async ({ page }) => {
  for (const name of ['Light','Dark','Standalone']) {
    const bar = scope(page, name).getByRole('progressbar');
    await checkProgress(bar);
    await page.addStyleTag({content:'progress { appearance: auto; border-radius: 0; height: 1em; }'});
    await checkProgress(bar);
    await bar.evaluate(el => el.removeAttribute('value'));
    expect(await bar.evaluate(el => el.position)).toBe(-1);
    await expect(bar).not.toHaveCSS('appearance','none');
  }
  await page.emulateMedia({ forcedColors: 'active' });
  const bar = scope(page, 'Light').getByRole('progressbar');
  await bar.evaluate(el => el.value=60);
  await expect(bar).not.toHaveCSS('appearance','none');
});

test('@inventory polish: disclosure text clears the focus ring and aligns with the label',async ({ page }) => {
  const host = scope(page, 'Light');
  for (const label of ['About','One']) {
    const trigger = button(host, label);
    await trigger.press('Enter');
    const body = page.locator(`[id="${await trigger.getAttribute('aria-controls')}"]`);
    await expect(body).toBeVisible();
    const geometry = await body.evaluate(el => {
      const text = node => {
        const range = document.createRange();
        range.selectNodeContents(node.firstChild);
        return range.getBoundingClientRect();
      };
      const box = el.getBoundingClientRect(), copy = text(el);
      return [Math.abs(text(el.previousElementSibling).left - copy.left), copy.top - box.top, box.bottom - copy.bottom];
    });
    expect(geometry[0]).toBeLessThan(1);
    expect(Math.min(...geometry.slice(1))).toBeGreaterThanOrEqual(8);
    await trigger.press('Enter');
    await expect(body).toBeHidden();
  }
});

test('@inventory polish: live picker counts are spaced and singular or plural',async ({ page }) => {
  for (const [name, owner, expected] of [['Light','Owner','1 result'],['Updates','Colors','1 selected · 2 results']]) {
    const field = scope(page, name).getByRole('combobox',{ name: owner });
    await field.press('ArrowDown');
    const status = field.locator('../..').getByRole('status');
    await expect(status).toHaveText(expected);
    await expect(status).toHaveCSS('font-variant-numeric','tabular-nums');
    const box = await field.boundingBox();
    const hint = await status.boundingBox();
    const list = await scope(page, name).getByRole('listbox').boundingBox();
    expect(hint.y - box.y - box.height).toBeGreaterThanOrEqual(6);
    expect(list.y - hint.y - hint.height).toBeGreaterThanOrEqual(4);
    if (owner === 'Colors') {
      await field.press('Enter');
      await expect(status).toHaveText('2 selected · 1 result');
    }
    await field.press('Escape');
  }
});

test('@inventory polish: reset-safe links and stationary enabled-only pressed feedback',async ({ page }) => {
  const host = scope(page, 'Dark');
  const link = host.getByRole('link',{ name: 'Home' });
  await expect(link).toHaveCSS('text-decoration-line','underline');
  await page.addStyleTag({content:'a { text-decoration: none }'});
  await expect(link).toHaveCSS('text-decoration-line','underline');
  for (const [target, enabled] of [[button(host, 'Pin'),true],[button(host, 'Previous page'),false]]) {
    await target.hover();
    const box = await target.boundingBox();
    const shadow = () => target.evaluate(el => getComputedStyle(el).boxShadow);
    const before = await shadow();
    await page.mouse.down();
    expect((await shadow()) !== before).toBe(enabled);
    expect(await target.boundingBox()).toEqual(box);
    await page.mouse.up();
  }
});

test.describe('touch switch', () => {
  test.use({ hasTouch: true, isMobile: true });
  for (const width of [320, 375]) {
    test(`@inventory horizontal switch track and thumb at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 780 });
      // Exclude the browser’s transient touch highlight from the pixel sample.
      await page.addStyleTag({ content: 'input { -webkit-tap-highlight-color: transparent }' });
      if (width === 375) {
        await page.addStyleTag({ content: `
          *, ::before, ::after { box-sizing: border-box; border: 0 solid; margin: 0; padding: 0; }
          input { background-color: transparent; border-radius: 0; }
        ` });
      }
      const control = scope(page, 'Light').getByRole('switch', { name: 'Notify' });
      for (const checked of [false, true]) {
        await expect(control).toBeChecked({ checked });
        const box = await control.boundingBox();
        expect(box.height).toBeGreaterThanOrEqual(44);
        expect(box.width).toBeGreaterThanOrEqual(44);
        const image = await control.screenshot();
        const pixels = await page.evaluate(async png => {
          const bitmap = await createImageBitmap(await (await fetch(`data:image/png;base64,${png}`)).blob());
          const canvas = document.createElement('canvas');
          canvas.width = bitmap.width;
          canvas.height = bitmap.height;
          const ctx = canvas.getContext('2d', { willReadFrequently: true });
          ctx.drawImage(bitmap, 0, 0);
          const pixel = (x, y) => [...ctx.getImageData(bitmap.width / 2 + x, bitmap.height / 2 + y, 1, 1).data];
          return {
            top: pixel(0, -14), bottom: pixel(0, 14), corner: pixel(-15, -8),
            left: pixel(-7, 0), right: pixel(7, 0), end: pixel(-15, 0),
          };
        }, image.toString('base64'));
        const panel = [255, 255, 255, 255];
        const track = checked ? [86, 84, 203, 255] : [139, 139, 144, 255];
        expect(pixels).toEqual({
          top: panel, bottom: panel, corner: panel, end: track,
          left: checked ? track : panel, right: checked ? panel : track,
        });
        await control.tap({ position: { x: box.width / 2, y: 3 } });
      }
      await expect(control).not.toBeChecked();
    });
  }
});

test('@inventory forced colors keep switch states visually distinct', async ({ page }) => {
  await page.emulateMedia({ forcedColors: 'active' });
  await page.addStyleTag({ content: 'input { appearance: none; background-color: transparent; border: 0 }' });
  const control = scope(page, 'Light').getByRole('switch', { name: 'Notify' });
  await control.focus();
  const off = await control.screenshot();
  await control.press('Space');
  await expect(control).toBeChecked();
  const on = await control.screenshot();
  expect(on.equals(off)).toBe(false);
  await control.press('Space');
  await expect(control).not.toBeChecked();
  expect((await control.screenshot()).equals(off)).toBe(true);
});

test.describe('scaled touch switch', () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 375, height: 780 } });
  test('@inventory hit area contains the entire track at larger root sizes', async ({ page }) => {
    const control = scope(page, 'Light').getByRole('switch', { name: 'Notify' });
    for (const size of [32, 48]) {
      await page.evaluate(px => { document.documentElement.style.fontSize = `${px}px`; }, size);
      const box = await control.boundingBox();
      expect(box.width).toBeGreaterThanOrEqual(Math.max(44, 2 * size));
      expect(box.height).toBeGreaterThanOrEqual(Math.max(44, 1.125 * size));
      await control.tap({ position: { x: box.width / 2 + size - 2, y: box.height / 2 } });
      await expect(control).toBeChecked();
      await control.tap({ position: { x: box.width / 2 - size + 2, y: box.height / 2 } });
      await expect(control).not.toBeChecked();
    }
  });
});

// Locate the actual painted arrow, excluding the field border and the option text.
async function selectArrow(control, rtl) {
  const image = await control.screenshot();
  return control.evaluate(async (el, { png, rtl }) => {
    const bitmap = await createImageBitmap(await (await fetch(`data:image/png;base64,${png}`)).blob());
    const { width, height } = bitmap;
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(bitmap, 0, 0);
    const pixels = ctx.getImageData(0, 0, width, height).data;
    const red = (x, y) => pixels[(y * width + x) * 4];
    const background = red(Math.floor(width / 2), 3);
    const distances = [], rows = [];
    for (let y = 5; y < height - 5; y++) {
      for (let d = 2; d < 28; d++) {
        if (Math.abs(red(rtl ? d : width - 1 - d, y) - background) > 36) {
          distances.push(d);
          rows.push(y);
        }
      }
    }
    return {
      inset: Math.min(...distances),
      width: Math.max(...distances) - Math.min(...distances) + 1,
      height: Math.max(...rows) - Math.min(...rows) + 1,
      centerOffset: Math.abs(Math.min(...rows) + Math.max(...rows) + 1 - height) / 2,
      padding: parseFloat(getComputedStyle(el).paddingInlineEnd),
    };
  }, { png: image.toString('base64'), rtl });
}

for (const theme of ['Light', 'Dark']) {
  test(`@inventory native select arrow is inset and centered in ${theme}`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 740 });
    const select = scope(page, theme).getByRole('combobox', { name: 'Team' });
    for (const rtl of [false, true]) {
      await select.evaluate((el, dir) => { el.parentElement.dir = dir; }, rtl ? 'rtl' : 'ltr');
      const arrow = await selectArrow(select, rtl);
      expect(arrow.inset).toBeGreaterThanOrEqual(10);
      expect(arrow.inset).toBeLessThanOrEqual(12);
      expect(arrow.width).toBeGreaterThanOrEqual(9);
      expect(arrow.width).toBeLessThanOrEqual(11);
      expect(arrow.height).toBeGreaterThanOrEqual(4);
      expect(arrow.height).toBeLessThanOrEqual(7);
      expect(arrow.centerOffset).toBeLessThanOrEqual(1);
      expect(arrow.padding).toBeGreaterThanOrEqual(28);
    }
    await select.press('b');
    await expect(select).toHaveValue('blue');
    await expect(select).toBeFocused();
    await select.evaluate(el => { el.disabled = true; });
    await expect(select).toBeDisabled();
    await select.evaluate(el => { el.disabled = false; el.multiple = true; });
    const list = scope(page, theme).getByRole('listbox', { name: 'Team' });
    await expect(list).toHaveCSS('background-image', 'none');
    await list.evaluate(el => { el.multiple = false; el.size = 3; });
    await expect(list).toHaveCSS('background-image', 'none');
    await list.evaluate(el => { el.size = 1; });
    await expect(select).not.toHaveCSS('background-image', 'none');
    await page.emulateMedia({ forcedColors: 'active' });
    await expect(select).toHaveCSS('background-image', 'none');
    await expect(select).not.toHaveCSS('appearance', 'none');
  });
}

// Capture only the rendered control, not a DOM reconstruction. A one-pixel
// tolerance allows for fractional layout coordinates at the screenshot edge.
async function raster(locator, padding = 0) {
  const box = padding ? await locator.boundingBox() : null;
  const png = padding ? await locator.page().screenshot({
    animations: 'disabled',
    clip: { x: box.x - padding, y: box.y - padding, width: box.width + 2 * padding, height: box.height + 2 * padding },
  }) : await locator.screenshot({ animations: 'disabled' });
  const { width, height, pixels } = await locator.evaluate(async (_, image) => {
    const bitmap = await createImageBitmap(await (await fetch(`data:image/png;base64,${image}`)).blob());
    const { width, height } = bitmap;
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext('2d');
    context.drawImage(bitmap, 0, 0);
    const rgba = context.getImageData(0, 0, width, height).data;
    const pixels = [];
    for (let offset = 0; offset < rgba.length; offset += 4) pixels.push(rgba[offset]);
    return { width, height, pixels };
  }, png.toString('base64'));
  const red = (x, y) => pixels[Math.floor(y) * width + Math.floor(x)];
  function bounds(match) {
    let left = width, right = -1, top = height, bottom = -1;
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        if (!match(red(x, y), x, y)) continue;
        left = Math.min(left, x); right = Math.max(right, x);
        top = Math.min(top, y); bottom = Math.max(bottom, y);
      }
    }
    expect(right, 'expected painted pixels').toBeGreaterThanOrEqual(0);
    return {
      x: (left + right + 1) / 2, y: (top + bottom + 1) / 2,
      width: right - left + 1, height: bottom - top + 1,
    };
  }
  return { red, bounds, width, height };
}

const centerY = box => box.y + box.height / 2;
const centerX = box => box.x + box.width / 2;
const near = (actual, expected, tolerance = 1) =>
  expect(Math.abs(actual - expected), `${actual} should be within ${tolerance}px of ${expected}`).toBeLessThanOrEqual(tolerance);

for (const touch of [false, true]) {
  test.describe(`anatomy ${touch ? 'coarse' : 'fine'}`, () => {
    test.use({ hasTouch: touch, reducedMotion: 'reduce', viewport: { width: touch ? 375 : 1200, height: 880 } });
    for (const theme of ['Light', 'Dark']) {
      const dark = theme === 'Dark';
      const panel = dark ? 28 : 255;
      const accent = dark ? 166 : 86;
      const ink = red => Math.abs(red - accent) < 10;
      const onAccent = red => dark ? red < 60 : red > 205;
      const centered = (mark, image) => {
        near(mark.x, image.width / 2);
        near(mark.y, image.height / 2);
      };
      test(`${theme} checkbox tick and mixed mark`, async ({ page }) => {
        const host = scope(page, dark ? 'South' : 'North');
        const checkbox = host.getByRole('checkbox', { name: 'Send weekly updates' });
        await checkbox.scrollIntoViewIfNeeded();
        const size = await checkbox.boundingBox();
        const mixed = await raster(checkbox);
        const dash = mixed.bounds((red, x, y) => onAccent(red) && x > 2 && x < mixed.width - 3 && y > 2 && y < mixed.height - 3);
        centered(dash, mixed);
        near(dash.width, 8, 2);
        expect(dash.height).toBeLessThanOrEqual(3);
        await checkbox.press('Space');
        await expect(checkbox).toBeChecked();
        const image = await raster(checkbox);
        const tick = image.bounds((red, x, y) => onAccent(red) && x > 2 && x < image.width - 3 && y > 2 && y < image.height - 3);
        centered(tick, image);
        near(tick.width, 10, 2);
        near(tick.height, 7, 2);
        const svg = await checkbox.locator('svg:visible').boundingBox();
        near(centerX(svg), centerX(size), .5);
        near(centerY(svg), centerY(size), .5);
        await checkbox.press('Space');
        expect(await checkbox.boundingBox()).toEqual(size);
      });

      test(`@inventory ${theme} native marker alignment and track lengths`, async ({ page }) => {
        const host = scope(page, theme);
        const radio = host.getByRole('radio', { name: 'Weekly' });
        const circle = await raster(radio);
        const dot = circle.bounds((red, x, y) => ink(red) && x >= 2 && x < circle.width - 2 && y >= 2 && y < circle.height - 2);
        centered(dot, circle);
        near(dot.width, 7, 2);
        near(dot.height, 7, 2);
        const toggle = host.getByRole('switch');
        for (const checked of [false, true]) {
          const image = await raster(toggle);
          const track = image.bounds(red => Math.abs(red - panel) > 30);
          centered(track, image);
          near(track.width, 32);
          near(track.height, 18);
          // Sample through the thumb axes, excluding the panel visible outside the pill corners.
          const expectedX = track.x + (checked ? 7 : -7);
          const thumb = image.bounds((red, x, y) =>
            Math.abs(x + .5 - track.x) <= 14 && Math.abs(y + .5 - track.y) <= 8 &&
            (Math.abs(x + .5 - expectedX) <= 2 || Math.abs(y + .5 - track.y) <= 2) &&
            (checked ? onAccent(red) : Math.abs(red - panel) < 15));
          near(thumb.x, expectedX);
          near(thumb.y, track.y);
          near(thumb.width, 14);
          near(thumb.height, 14);
          await toggle.press('Space');
        }
        const slider = host.getByRole('slider');
        for (const percent of [0, 50, 100]) {
          await slider.press(percent ? 'End' : 'Home');
          if (percent === 50) for (let n = 0; n < 10; n++) await slider.press('ArrowLeft');
          await expect(slider).toHaveValue(`${percent}`);
          const image = await raster(slider);
          // The accent band outside the 8px rail belongs to the thumb alone.
          const thumb = image.bounds((red, x, y) => ink(red) && Math.abs(y + .5 - image.height / 2) > 4.5);
          near(thumb.x, 8 + (image.width - 16) * percent / 100, 1.5);
          near(thumb.y, image.height / 2);
          near(thumb.height, 14, 2);
          const rail = image.bounds((red, x) => Math.abs(x - image.width * (percent ? .25 : .75)) < 1 && Math.abs(red - panel) > 12);
          near(rail.y, thumb.y);
          near(rail.height, 8, 2);
        }
        const progress = host.getByRole('progressbar', { name: 'Sync' });
        const image = await raster(progress);
        const fill = image.bounds(ink);
        near(fill.width, image.width * .6, 1.5);
        near(fill.y, image.height / 2);
        near(fill.height, 7);
        const spinner = host.getByRole('status', { name: 'Loading' });
        near(centerY(await spinner.boundingBox()), centerY(await progress.boundingBox()), .5);
      });

      test(`@inventory ${theme} labels and input focus clear the field edges`, async ({ page }) => {
        const host = scope(page, theme);
        const card = host.getByRole('heading', { name: 'Preferences' }).locator('..');
        if (process.env.ANATOMY_SHOTS) await card.screenshot({ path: resolve(process.env.ANATOMY_SHOTS, `${theme}-${touch}.png`) });
        const field = host.getByLabel('Note', { exact: true });
        const label = await host.getByText('Note', { exact: true }).boundingBox();
        const box = await field.boundingBox();
        const help = await host.getByText('Short summary').boundingBox();
        near(label.x, box.x);
        near(label.height, 19.5);
        near(box.y - label.y - label.height, 4);
        near(help.y - box.y - box.height, 4);
        for (const item of [host.getByRole('radio', { name: 'Weekly' }), host.getByRole('switch'), host.getByRole('slider')]) {
          const control = await item.boundingBox();
          near(control.x, box.x, .5);
          if (await item.evaluate(el => el.parentElement.tagName === 'LABEL')) {
            const row = await item.locator('..').boundingBox();
            near(centerY(row), centerY(control), .5);
            if (touch) expect(row.height).toBeGreaterThanOrEqual(44);
          }
        }
        const group = host.getByRole('group', { name: 'Search maps' });
        const input = group.getByLabel('Map name');
        const clear = button(group, 'Clear maps');
        await group.scrollIntoViewIfNeeded();
        const area = await group.boundingBox();
        const leading = await group.locator('svg').first().boundingBox();
        const trailing = await clear.boundingBox();
        const glyph = await clear.locator('svg').boundingBox();
        const text = await input.boundingBox();
        near(leading.x - area.x, 9);
        near(text.x - leading.x - leading.width, 8);
        near(trailing.x - text.x - text.width, 8);
        near(area.x + area.width - trailing.x - trailing.width, 9);
        near(centerX(glyph), centerX(trailing));
        for (const part of [leading, text, trailing, glyph]) near(centerY(part), centerY(area));
        await input.focus();
        await expect(group).toHaveCSS('outline-width', '2px');
        const frame = await raster(group, 5);
        const x = 5, y = 5;
        for (const [dx, dy] of [[-3, area.height / 2], [area.width + 2, area.height / 2], [area.width / 2, -3], [area.width / 2, area.height + 2]]) {
          expect(ink(frame.red(x + dx, y + dy)), `focus at ${dx}, ${dy}`).toBe(true);
        }
        for (const mark of [leading, glyph]) {
          const cx = x + centerX(mark) - area.x;
          const cy = y + centerY(mark) - area.y;
          const paint = frame.bounds((red, px, py) =>
            Math.abs(px - cx) < 8 && Math.abs(py - cy) < 8 && Math.abs(red - panel) > 55);
          near(paint.x, cx);
          near(paint.y, cy);
        }
        await input.press('Tab');
        await expect(clear).toBeFocused();
        await clear.press('Enter');
        await expect(input).toHaveValue('');
        await expect(clear).toBeDisabled();
        expect(await group.boundingBox()).toEqual(area);
      });

      test(`@inventory ${theme} filter chip retains its remove target with long and short labels`, async ({ page }) => {
        const host = scope(page, theme);
        const edit = button(host, 'Edit Area is');
        const remove = button(host, 'Remove Area is');
        const target = touch ? 44 : 28;
        await edit.scrollIntoViewIfNeeded();
        for (const long of [true, false]) {
          const hit = await remove.boundingBox();
          expect(hit.width).toBeGreaterThanOrEqual(target);
          expect(hit.height).toBeGreaterThanOrEqual(target);
          const glyph = await remove.locator('svg').boundingBox();
          near(centerX(glyph), centerX(hit), .5);
          near(centerY(glyph), centerY(hit), .5);
          const label = edit.locator('> span');
          expect(await label.evaluate(el => el.scrollWidth > el.clientWidth)).toBe(long);
          expect((await label.boundingBox()).width).toBeGreaterThan(40);
          const chip = await edit.locator('..').boundingBox();
          const card = await edit.locator('../..').boundingBox();
          expect(chip.x + chip.width).toBeLessThanOrEqual(card.x + card.width);
          if (long) await edit.press('Enter');
        }
        await remove.press('Enter');
        await expect(remove).toHaveCount(0);
      });

      test(`@inventory ${theme} button, badge and busy state remain aligned`, async ({ page }) => {
        const host = scope(page, theme);
        const row = host.getByRole('group', { name: 'Map updates' });
        const action = button(row, 'Add map');
        const disabled = button(row, 'Import');
        const badge = row.getByText('Ready');
        const geometry = () => row.locator('button, .dm-badge').evaluateAll(els => els.map(el => {
          const { x, y, width, height } = el.getBoundingClientRect();
          return { x, y, width, height };
        }));
        await row.scrollIntoViewIfNeeded();
        const initial = await geometry();
        const text = await action.getByText('Add map').boundingBox();
        const icon = await action.locator('svg').boundingBox();
        near(icon.x - initial[0].x, 11);
        near(text.x - icon.x - icon.width, 6);
        near(initial[0].x + initial[0].width - text.x - text.width, 11);
        near(centerY(icon), centerY(text), .5);
        near(centerY(text), centerY(initial[1]), .5);
        near(centerY(initial[2]), centerY(initial[0]), .5);
        near((await badge.boundingBox()).height, 20);
        const badgeImage = await raster(badge);
        const badgeInk = badgeImage.bounds((red, x, y) => x > 2 && x < badgeImage.width - 2 &&
          y > 1 && y < badgeImage.height - 2 && Math.abs(red - panel) > 65);
        near(badgeInk.x, badgeImage.width / 2, 1.5);
        near(badgeInk.y, badgeImage.height / 2, 1.5);
        const buttonPixels = await raster(action);
        const imprint = buttonPixels.bounds((red, x, y) => x > 22 && x < buttonPixels.width - 4 && y > 3 && y < buttonPixels.height - 3 && Math.abs(red - panel) > 95);
        near(imprint.y, buttonPixels.height / 2, 1.5);
        await expect(disabled).toBeDisabled();
        await action.hover();
        expect(await geometry()).toEqual(initial);
        await page.mouse.down();
        expect(await geometry()).toEqual(initial);
        await page.mouse.up();
        const busy = action.getByRole('status', { name: 'Adding' });
        await expect(busy).toBeVisible();
        expect(await geometry()).toEqual(initial);
        expect(await busy.boundingBox()).toEqual(icon);
        const ring = await raster(busy);
        near(ring.width, 16);
        near(ring.height, 16);
        expect(ink(ring.red(8, 1))).toBe(true);
        const toggle = button(host, 'Pin');
        await toggle.scrollIntoViewIfNeeded();
        const original = await toggle.boundingBox();
        await toggle.press('Space');
        await expect(toggle).toHaveAttribute('aria-pressed', 'true');
        expect(await toggle.boundingBox()).toEqual(original);
      });
    }
  });
}

// Read the button's painted foreground/background (including color-mix hover colors).
async function actionPalette(control) {
  return control.evaluate(el => {
    const css = getComputedStyle(el);
    const ctx = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
    function rgb(color) {
      ctx.fillStyle = color;
      ctx.fillRect(0, 0, 1, 1);
      return Array.from(ctx.getImageData(0, 0, 1, 1).data.slice(0, 3));
    }
    function luminance(color) {
      const [r, g, b] = color.map(channel => channel / 255).map(n => n <= .04045 ? n / 12.92 : ((n + .055) / 1.055) ** 2.4);
      return r * .2126 + g * .7152 + b * .0722;
    }
    const fill = rgb(css.backgroundColor), text = rgb(css.color);
    const [low, high] = [luminance(fill), luminance(text)].sort((a, b) => a - b);
    return { fill, text, contrast: (high + .05) / (low + .05) };
  });
}

test('palette: primary actions have independent fill and readable hover text in both themes', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const [name, color] of [['North', [86, 84, 203]], ['South', [97, 94, 214]]]) {
    const host = scope(page, name);
    await button(host, 'Review').press('Enter');
    const done = button(host, 'Done');
    await expect(done).toBeVisible();
    await page.mouse.move(0, 0);
    const base = await actionPalette(done);
    expect.soft(base.fill).toEqual(color);
    expect.soft(base.text).toEqual([255, 255, 255]);
    expect.soft(base.contrast).toBeGreaterThanOrEqual(4.5);
    await done.hover();
    const hover = await actionPalette(done);
    test.info().annotations.push({ type: `contrast-${name}`, description: JSON.stringify({ base, hover }) });
    expect.soft(hover.fill).not.toEqual(base.fill);
    expect.soft(hover.text).toEqual([255, 255, 255]);
    expect.soft(hover.contrast).toBeGreaterThanOrEqual(4.5);
    await done.click();
  }
});
