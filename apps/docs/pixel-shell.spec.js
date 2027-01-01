import { test, expect } from '@playwright/test';
import { join } from 'node:path';

for (const width of [360, 1440, 2056, 720])
  for (const theme of ['light', 'dark']) {
    test(`shell geometry and navigation ${width} ${theme}`, async ({ page }) => {
      const mobile = width < 768;
      await page.setViewportSize({ width, height: 900 });
      await page.emulateMedia({ colorScheme: theme });
      await page.goto(process.env.DOCS_URL + '/preview/app-shell');
      const $ = (selector) => page.locator(selector).filter({ visible: true }).first();
      const shot = async (state) => {
        if (process.env.PIXEL_SHOTS)
          await page.screenshot({
            path: join(process.env.PIXEL_SHOTS, 'shell', theme + '-' + width + '-' + state + '.png'),
          });
      };
      const css = async (selector, values) => {
        for (const [name, value] of Object.entries(values))
          await expect($(selector)).toHaveCSS(name, value, { timeout: 2000 });
      };
      await css('.dm-app-shell', {
        padding: mobile ? '5px 5px 36px' : '8px 8px 36px 0px',
        'font-size': '13px',
        'line-height': '19.5px',
      });
      await css('main#content', { 'border-radius': '11px', 'border-width': '1px', overflow: 'clip' });
      await css('.dm-app-header', { height: '44px', 'padding-left': mobile ? '8px' : '20px', 'padding-right': mobile ? '8px' : '20px' });
      await css('.dm-app-header > svg', { width: '16px' });
      await css('.dm-header-action', { height: mobile ? '44px' : '28px', 'font-size': '12px' });
      await css('.dm-status-bar', { height: '36px' });
      await css('.dm-page-title', { 'font-size': '20px', 'line-height': '28px', 'font-weight': '600' });
      await css('.dm-stat-value', { 'font-size': '24px', 'line-height': '32px', 'font-weight': '600' });
      await css('.dm-stat-label', { 'font-size': '12px' });
      await css('.dm-stat-hint', { 'font-size': '12px' });
      await css('.dm-section-card h2', { 'font-size': '14px', 'line-height': '20px', 'font-weight': '600' });
      await css('.dm-meter-track', { height: '4px' });
      const room = await $('.dm-app-scroll').evaluate((el) => el.clientWidth);
      const box = await $('.dm-container').boundingBox();
      const gutter = await $('.dm-container').evaluate(el => parseFloat(getComputedStyle(el).paddingLeft));
      expect(gutter).toBeCloseTo(Math.min(28, Math.max(16, room * 0.03)), 1);
      expect(box.width).toBeCloseTo(Math.min(room, 1216 + 0.65 * Math.max(0, room - 1200), 1840), 1);
      await css('.dm-container', {
        'padding-top': mobile ? '12px' : '16px',
        'padding-bottom': mobile ? '56px' : '60px',
      });
      if (!mobile) await css('.dm-overview-rail', { width: width === 2056 ? '360px' : '320px' });
      await shot('rest');
      if (mobile) await page.getByLabel('Open navigation').click();
      else {
        await css('.dm-app-sidebar', { width: '244px' });
        await css('.dm-sidebar-groups', { gap: '17px' });
        await css('.dm-sidebar-items', { gap: '1px' });
        await css('.dm-sidebar-label button', { height: '28px', 'font-size': '12px', 'line-height': '15px' });
        await css('.dm-sidebar-item', {
          height: '28px',
          'padding-left': '8px',
          'border-radius': '8px',
          gap: '6px',
          'font-weight': '500',
          'font-size': '13px',
          'line-height': '16px',
        });
        await css('.dm-sidebar-item svg', { width: '14px', 'stroke-width': '2.15px' });
        await css('.dm-theme-toggle', { width: '28px', height: '28px' });
      }
      await css('.dm-app-mark', { width: '20px' });
      await expect($('.dm-sidebar-item .dm-badge')).toHaveText('99+');
      if (mobile) await css('.dm-sidebar-item', { height: '44px' });
      await $('.dm-app-switcher').click();
      await expect(page.getByRole('menu')).toBeVisible();
      await shot('options');
      await page.keyboard.press('Escape');
      await $('.dm-sidebar-label button').click();
      await expect($('.dm-sidebar-label button')).toHaveAttribute('aria-expanded', 'false');
      if (mobile) {
        await shot('drawer');
        await page.keyboard.press('Escape');
        await expect(page.getByLabel('Open navigation')).toBeFocused();
      } else {
        await page.keyboard.press('Control+b');
        await expect(page.locator('.dm-app-sidebar')).toBeHidden();
        await $('.dm-sidebar-edge').hover();
        await expect($('.dm-app-sidebar')).toBeVisible();
        await css('.dm-sidebar-shade', { 'background-color': 'rgba(0, 0, 0, 0.4)' });
        await shot('preview');
        await page.keyboard.press('Escape');
        await page.keyboard.press('[');
        await expect($('.dm-app-sidebar')).toBeVisible();
      }
    });
  }

test('skip, select, persist, resize and follow the device', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto(process.env.DOCS_URL + '/preview/app-shell');
  await page.keyboard.press('Tab');
  await expect(page.getByText('Skip to content')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('#content')).toBeFocused();
  await page.getByRole('button', { name: /Surveys/ }).click();
  await expect(page.getByRole('heading', { name: 'Surveys' })).toBeVisible();
  await page.getByLabel('Switch to dark mode').click();
  await expect(page.locator('.dm-app-shell')).toHaveCSS('color-scheme', 'dark');
  await page.getByRole('button', { name: 'Appearance' }).click();
  await page.getByLabel('System').check();
  await expect(page.locator('.dm-app-shell')).toHaveCSS('color-scheme', 'light');
  await page.emulateMedia({ colorScheme: 'dark' });
  await expect(page.locator('.dm-app-shell')).toHaveCSS('color-scheme', 'dark');
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Saved views' }).click();
  const divider = page.getByRole('separator', { name: 'Resize sidebar' });
  await divider.press('Home');
  await expect(page.locator('.dm-app-sidebar')).toHaveCSS('width', '192px');
  await divider.press('End');
  await expect(page.locator('.dm-app-sidebar')).toHaveCSS('width', '330px');
  await divider.click();
  await expect(page.locator('.dm-app-sidebar')).toBeHidden();
  await page.reload();
  await page.getByLabel('Show sidebar').click();
  await expect(page.locator('.dm-app-sidebar')).toHaveCSS('width', '330px');
  await expect(page.getByRole('button', { name: 'Saved views' })).toHaveAttribute('aria-expanded', 'false');
});

test('crop from the keyboard and keep the image covering the viewport', async ({ page }) => {
  await page.goto(process.env.DOCS_URL + '/docs/photo-cropper');
  const box = page.locator('.dm-crop-frame');
  await expect(box).toHaveCSS('width', '260px');
  await page.getByLabel('Zoom', { exact: true }).press('End');
  await box.press('ArrowRight');
  await page.getByRole('button', { name: 'Save photo' }).click();
  await expect(page.locator('.guide-stage output')).toHaveText('Crop 244, 120 · 120 × 120');
  await box.press('ArrowLeft');
  await expect(box.locator('img')).toHaveCSS('width', '1300px');
});

test('calendar shows recurring events and supports keyboard rescheduling', async ({ page }) => {
  await page.goto(process.env.DOCS_URL + '/docs/event-calendar');
  await page.getByRole('button', { name: 'Next', exact: true }).click();
  await expect(page.locator('.dm-calendar-event')).toContainText('Trail survey');
  await page.getByLabel('Calendar view').selectOption('week');
  await expect(page.locator('.dm-calendar-timeline')).toHaveCount(7);
  await page.getByLabel('Start Trail survey').fill('13:30');
  await page.getByLabel('End Trail survey').fill('14:30');
  await expect(page.locator('.guide-stage output')).toContainText('13:30–14:30');
});

for (const theme of ['light', 'dark']) {
  test('quiet status links and standalone chips in ' + theme, async ({ page }) => {
    await page.emulateMedia({ colorScheme: theme });
    await page.goto(process.env.DOCS_URL + '/docs/status-bar');
    const bar = page.locator('.guide-stage .dm-status-bar');
    const chip = bar.locator('.dm-status-chip').first();
    await expect(chip).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
    await expect(chip).toHaveCSS('padding', '0px 4px');
    await expect(chip).toHaveCSS('color', await bar.evaluate(el => getComputedStyle(el).color));
    const link = bar.getByRole('link', { name: 'Sync failed' });
    const danger = await bar.evaluate(el => {
      const sample = document.createElement('span');
      sample.style.color = 'var(--dm-danger)';
      el.append(sample);
      const color = getComputedStyle(sample).color;
      sample.remove();
      return color;
    });
    await expect(link).toHaveCSS('color', danger);
    await expect(link).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
    await link.hover();
    await expect(link).toHaveCSS('text-decoration-line', 'underline');
    await page.keyboard.press('Tab');
    await link.focus();
    await expect(link).toHaveCSS('outline-style', 'solid');
    await page.goto(process.env.DOCS_URL + '/docs/status-chip');
    await expect(page.locator('.guide-stage .dm-status-chip')).not.toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  });

  test('account row fills the footer above settings in ' + theme, async ({page}) => {
    await page.emulateMedia({colorScheme: theme});
    await page.goto(process.env.DOCS_URL + '/docs/sidebar-footer');
    const footer = page.locator('.guide-stage .dm-sidebar-footer');
    const account = await footer.getByRole('link', {name:'Account'}).boundingBox();
    const settings = await footer.getByRole('link', {name:'Settings'}).boundingBox();
    expect(account.width).toBe((await footer.boundingBox()).width);
    expect(account.y + account.height).toBeLessThan(settings.y);
  });

  for (const preview of ['app-shell', 'app-starter', 'app-sidebar']) {
    test('pinned settings and theme share a row in ' + preview + ' ' + theme, async ({ page }) => {
      await page.emulateMedia({ colorScheme: theme });
      await page.setViewportSize({ width: 1440, height: 850 });
      await page.goto(process.env.DOCS_URL + '/preview/' + preview);
      const nav = page.locator('.dm-app-sidebar:visible');
      const footer = nav.locator('.dm-sidebar-footer');
      const settings = footer.locator('.dm-sidebar-item').filter({hasText: 'Settings'});
      await expect(settings).toBeVisible();
      await expect(nav.locator('.dm-sidebar-groups')).not.toContainText('Settings');
      for (const width of [192, 244, 330, 360]) {
        const mobile = width === 360;
        if (mobile) {
          await page.setViewportSize({ width, height: 800 });
          await page.getByLabel('Open navigation').click();
        } else {
          await page.getByRole('separator').press(width === 192 ? 'Home' : width === 244 ? 'Enter' : 'End');
          await expect(nav).toHaveCSS('width', width + 'px');
        }
        const row = await footer.boundingBox();
        const item = await settings.boundingBox();
        const toggle = await footer.locator('.dm-theme-toggle').boundingBox();
        expect(item.y + item.height/2).toBe(toggle.y + toggle.height/2);
        expect(item.x).toBe(row.x);
        expect(item.x + item.width + 2).toBe(toggle.x);
        expect(toggle.x + toggle.width).toBe(row.x + row.width);
        expect(toggle.width).toBe(mobile ? 44 : 28);
        if (process.env.PIXEL_SHOTS) await page.screenshot({
          path: join(process.env.PIXEL_SHOTS, 'footer', preview + '-' + theme + '-' + width + '.png')
        });
      }
    });
  }
}
