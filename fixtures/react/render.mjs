import assert from 'node:assert/strict';
import { AppSidebar, SidebarGroup } from '@darkmatter-ui/react';

import { Examples } from './examples.js';
import { writeFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { App } from './app.js';

const html = renderToString(createElement(App));
writeFileSync('index.html', `<!doctype html><html lang="en"><head>
<meta name="viewport" content="width=device-width,initial-scale=1"><title>Plain React</title>
<link rel="stylesheet" href="/browser.css">
<style>
  body { margin:0; background:#e6e6e9; }
  main { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); margin:auto; max-width:880px; }
  .workspace { padding:28px; min-width:0; }
  header,footer,.check,.line,aside { display:flex; align-items:center; gap:8px; }
  header { margin-bottom:18px; }
  header strong { font-size:1rem; letter-spacing:-.02em; }
  header button,footer button:last-child { margin-left:auto; }
  label { display:grid; gap:5px; margin-top:16px; }
  .error { display:block; color:var(--dm-danger); margin-top:4px; font-size:.75rem; }
  .line { margin-block:20px; }
  .review { margin-top:12px; }
  .workspace [role=dialog] { top:50%; width:min(39vw,350px); }
  .workspace .review-North { left:25%; }
  .workspace .review-South { left:75%; }
  [role=dialog] button + button { margin-left:8px; }
  aside { justify-content:center; flex-wrap:wrap; padding:16px; }
  @media(max-width:740px) { main { grid-template-columns:100%; } .workspace { padding:16px; } }
</style></head><body><div id="root">${html}</div><script src="/browser.js"></script></body></html>`);

writeFileSync('examples.html', `<!doctype html><html lang="en"><meta charset="utf-8"><title>Controls</title><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/browser.css"><body style="margin:0"><div id="root">${renderToString(createElement(Examples))}</div><script src="/browser.js"></script></body></html>`);

function sidebar(initial) {
  return renderToString(createElement(AppSidebar, { initial },
    createElement(SidebarGroup, { label: 'Maps' }, 'Routes')));
}
const valid = { width: 288, pinned: true, folded: ['Maps'] };
for (const initial of [null, [], 'text', { ...valid, width: '288' }, { ...valid, width: 191 },
  { ...valid, width: 331 }, { ...valid, pinned: 0 }, { ...valid, folded: [1] },
  { width: 288, folded: ['Maps'] }, { pinned: false }, { width: 288, pinned: false }]) {
  const markup = sidebar(initial);
  assert.match(markup, /width:244px/);
  assert.match(markup, /aria-expanded="true"/);
}
assert.match(sidebar(valid), /width:288px/);
assert.match(sidebar(valid), /aria-expanded="false"/);
assert.match(sidebar({ ...valid, pinned: false }), /data-pinned="false"/);
