// Redraws the README graphic from the running docs app. See the README's "Redraw the README graphic".
// Every panel is a screenshot of a real component. Only the headline, grid and lens are drawn here.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium } from '@playwright/test';
import manifest from '../../app.json' with { type: 'json' };

const origin = `http://127.0.0.1:${manifest.port}`;
const out = new URL('../../.github/', import.meta.url);
// The website's headline font (OFL), fetched for the capture and not kept in the repo.
const font = '@fontsource-variable/schibsted-grotesk@6.0.1';
const fontFile = 'package/files/schibsted-grotesk-latin-wght-normal.woff2';

// The word under the lens always names the theme inside it.
const headline = { light: 'Every screen, in light and in dark.', dark: 'Every screen, in dark and in light.' };
// Two layouts: a wide one, and a taller one with larger type for phones.
const layouts = {
  wide: {
    width: 1280,
    height: 820,
    headline: 'left:56px;top:92px;width:1000px;font-size:100px',
    bar: 'left:56px;right:56px;top:36px;font-size:17px',
    window: { size: [1168, 760], at: [56, 344] },
    palette: [28, 578],
    dates: [592, 470],
    inspector: [854, 408],
    lens: { x: 478, y: 412, r: 262 },
  },
  phone: {
    width: 640,
    height: 860,
    headline: 'left:32px;top:92px;width:600px;font-size:78px',
    bar: 'left:32px;right:32px;top:30px;font-size:21px',
    window: { size: [1000, 760], at: [32, 368] },
    palette: [48, 600],
    lens: { x: 424, y: 352, r: 206 },
  },
};

async function pieces(browser, scheme) {
  async function open(path, width, height) {
    const context = await browser.newContext({
      viewport: { width, height },
      colorScheme: scheme,
      reducedMotion: 'reduce',
      deviceScaleFactor: 2,
    });
    const page = await context.newPage();
    await page.goto(origin + path, { waitUntil: 'networkidle' });
    page.setDefaultTimeout(10_000);
    // Server HTML shows before React can answer a click or a shortcut.
    await page.waitForFunction(() =>
      Object.keys(document.querySelector('button') ?? {}).some((key) => key.startsWith('__reactProps')),
    );
    return page;
  }
  const url = async (target) => `data:image/png;base64,${(await target.screenshot()).toString('base64')}`;
  async function board(width, height) {
    const page = await open('/', width, height);
    await page.getByText('Board', { exact: true }).click();
    await page.getByText('Map keyboard shortcuts for the canvas').waitFor();
    await page.mouse.move(0, 0);
    return url(page);
  }
  async function palette() {
    const page = await open('/', 1240, 900);
    await page.keyboard.press('ControlOrMeta+k');
    await page.getByPlaceholder('Find issues, pages or actions').fill('export');
    await page.getByRole('dialog').getByText('Stream large image exports in chunks').waitFor();
    return url(page.getByRole('dialog'));
  }
  async function inspector() {
    const page = await open('/', 1240, 800);
    await page.getByText('Keep comments anchored when a layer moves').click();
    await page.getByRole('dialog').getByText('Relationships').waitFor();
    return url(page.getByRole('dialog'));
  }
  async function dates() {
    const page = await open('/docs/date-range-picker', 1240, 900);
    await page.getByRole('button', { name: /Mar 7/ }).click();
    return url(page.locator('.dm-date-panel'));
  }
  const [wide, phone, menu, record, range] = await Promise.all([
    board(...layouts.wide.window.size),
    board(...layouts.phone.window.size),
    palette(),
    inspector(),
    dates(),
  ]);
  return { board: { wide, phone }, palette: menu, inspector: record, dates: range };
}

const colors = {
  light: { page: '#f9f9fa', text: '#2e2e30', soft: '#646469', stroke: '#d8d8d9' },
  dark: { page: '#121213', text: '#f1f1f2', soft: '#a5a5ab', stroke: '#2f2f30' },
};

function layer(scheme, name, art, title) {
  const c = colors[scheme];
  const at = layouts[name];
  const image = (src, [x, y], width, radius, ring = '') =>
    `<img src="${src}" style="left:${x}px;top:${y}px;width:${width}px;border-radius:${radius}px;box-shadow:${ring}0 18px 50px #0003">`;
  return `<div class="layer ${scheme}" style="background:${c.page};color:${c.text}">
    <canvas width="${at.width * 2}" height="${at.height * 2}"></canvas>
    <div class="bar" style="${at.bar}"><i style="--ink:${c.text};--cut:${c.page}"></i><b>Darkmatter UI</b>
      <span style="color:${c.soft}">React · 60 controls · 14 blocks</span></div>
    <div class="headline" style="${at.headline}">${title}</div>
    ${image(art.board[name], at.window.at, at.window.size[0], 12, `0 0 0 1px ${c.stroke},`)}
    ${image(art.palette, at.palette, 560, 10)}
    ${at.inspector ? image(art.inspector, at.inspector, 400, 10) : ''}
    ${at.dates ? image(art.dates, at.dates, 250, 10) : ''}
    
  </div>`;
}

// The website's hero grid: lines bend towards the lens. Kept in step with apps/web/lib/lens.ts.
function drawGrid({ x, y, r }, width, height) {
  const canvas = document.querySelector('canvas');
  const cx = canvas.getContext('2d');
  cx.scale(2, 2);
  const bend = (px, py) => {
    const dx = px - x;
    const dy = py - y;
    const d = Math.hypot(dx, dy) || 1;
    if (d < r) return null;
    const pull = Math.min(r * 0.62 * Math.exp(-(d - r) / (r * 1.15)), d - r);
    return [px - (dx / d) * pull, py - (dy / d) * pull];
  };
  cx.strokeStyle = 'rgba(118,116,224,.26)';
  for (const horizontal of [false, true]) {
    for (let a = -224; a < (horizontal ? height : width) + 256; a += 64) {
      let on = false;
      cx.beginPath();
      for (let b = -256; b <= (horizontal ? width : height) + 256; b += 3) {
        const q = horizontal ? bend(b, a) : bend(a, b);
        if (q) cx[on ? 'lineTo' : 'moveTo'](...q);
        on = Boolean(q);
      }
      cx.stroke();
    }
  }
}

const temp = mkdtempSync(join(tmpdir(), 'readme-graphic-'));
// CHROMIUM_PATH points at a browser that is already installed.
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
try {
  const tarball = execFileSync('npm', ['pack', font, '--silent'], { cwd: temp }).toString().trim();
  execFileSync('tar', ['xzf', tarball, fontFile], { cwd: temp });
  const woff = readFileSync(join(temp, fontFile)).toString('base64');
  const [light, dark] = await Promise.all([pieces(browser, 'light'), pieces(browser, 'dark')]);
  const art = { light, dark };
  for (const [name, at] of Object.entries(layouts)) {
    for (const scheme of ['light', 'dark']) {
      const other = scheme === 'light' ? 'dark' : 'light';
      const page = await browser.newPage({
        viewport: { width: at.width, height: at.height },
        deviceScaleFactor: 2,
      });
      await page.setContent(`<style>
        @font-face { font-family: Headline; src: url(data:font/woff2;base64,${woff}); font-weight: 400 900; }
        body { margin: 0; background: transparent; }
        .frame { position: relative; width: ${at.width}px; height: ${at.height}px; overflow: hidden; border-radius: 16px; }
        .layer, canvas { position: absolute; inset: 0; width: 100%; height: 100%; }
        .lens { position: absolute; inset: 0; clip-path: circle(${at.lens.r}px at ${at.lens.x}px ${at.lens.y}px); }
        .ring { position: absolute; left: ${at.lens.x - at.lens.r}px; top: ${at.lens.y - at.lens.r}px; width: ${at.lens.r * 2}px; height: ${at.lens.r * 2}px; box-sizing: border-box; border: 2px solid #7674e0; border-radius: 50%; }
        .edge { position: absolute; inset: 0; border-radius: 16px; box-shadow: inset 0 0 0 1px ${colors[scheme].stroke}; }
        img, .headline, .bar { position: absolute; display: block; }
        .headline { font-family: Headline; font-weight: 560; line-height: .98; letter-spacing: -.055em; }
        .bar { display: flex; align-items: center; gap: .5em; font-family: Headline; letter-spacing: -.02em; }
        .bar b { font-weight: 640; }
        .bar span { margin-left: auto; }
        .bar i { width: 1.25em; height: 1.25em; border-radius: 50%; background: radial-gradient(circle at 77% 37.5%, var(--cut) 31%, var(--ink) 32%); }
      </style><div class="frame">${layer(scheme, name, art[scheme], headline[scheme])}
        <div class="lens">${layer(other, name, art[other], headline[scheme])}</div>
        <div class="ring"></div><div class="edge"></div></div>`);
      await page.evaluate(() => Promise.all([document.fonts.ready, ...[...document.images].map((i) => i.decode())]));
      await page.evaluate(`(${drawGrid})(${JSON.stringify(at.lens)}, ${at.width}, ${at.height})`);
      await page.screenshot({
        path: new URL(`readme-${name}-${scheme}.png`, out).pathname,
        omitBackground: true,
      });
      await page.close();
    }
  }
} finally {
  await browser.close();
  rmSync(temp, { recursive: true, force: true });
}
