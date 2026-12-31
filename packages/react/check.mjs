#!/usr/bin/env node
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

if (process.argv[2] !== 'check') {
  console.error('Usage: darkmatter-ui check');
  process.exit(2);
}
const code = /\.[jt]sx?$/;
const excluded = new Set(['node_modules', 'dist', 'build', 'coverage', 'out', 'vendor', 'public']);
function* files(dir = '') {
  for (const item of readdirSync(dir || '.', { withFileTypes: true })) {
    if (item.name.startsWith('.') || excluded.has(item.name)) continue;
    const file = join(dir, item.name);
    if (item.isDirectory()) yield* files(file);
    if (item.isFile() && (code.test(file) || /\.(css|scss|less)$/.test(file))) yield file;
  }
}
let errors = 0;
function report(file, line, message) {
  console.error(file + ':' + line + ' ' + message);
  errors++;
}
let layout,
  found = false;
const shell =
  /\.dm-(?:app-(?:shell|body|main|scroll|area|sidebar|header|switcher|banner)|sidebar[\w-]*|header-action|status-(?:bar|chip)|container)\b/;
const own = /\.(?:[\w-]+-)?(?:app-?shell|workspace-shell|sidebar|app-header)\b/i;
const size =
  /\b(?:(?:min-|max-)?(?:width|height|inline-size|block-size)|padding[\w-]*|margin[\w-]*|gap|font(?:-size)?|line-height|border-radius|grid-template-columns|flex-basis|--dm-(?:sidebar|shell|page)-[\w-]+)\s*:/;
for (const file of files()) {
  const source = readFileSync(file, 'utf8');
  const lines = source.split('\n');
  const ignore = (i) => /(?:\/\/|\/\*)\s*dm-ignore:\s*[^\s*/].*?(?:\*\/)?\s*$/.test(lines[i]);
  const issue = (pos, message) => {
    const line = source.slice(0, pos).split('\n').length;
    if (!ignore(line - 1)) report(file, line, message);
  };
  const clean = source.replace(/\/\*[\s\S]*?\*\/|^\s*\/\/[^\n]*/gm, (s) => s.replace(/[^\n]/g, ' '));
  if (code.test(file)) {
    if (/(?:^|[/\\])layout\.[jt]sx?$/i.test(file)) {
      layout ??= file;
      if (/<AppShell\b/.test(clean) || ignore(0)) found = true;
    }
    for (const m of clean.matchAll(
      /\b(?:function|class|const|let|var)\s+(?:\w*AppShell|\w*Sidebar|\w*LayoutShell|AppHeader|Shell)\b|className\s*=\s*["'](?:app-shell|sidebar|app-header)\b/g,
    ))
      issue(m.index, 'Use the package shell and navigation instead of defining a local shell.');
    const stack = [];
    for (const m of clean.matchAll(/<(\/?)([\w.]+)\b((?:[^>"']|"[^"]*"|'[^']*')*)>/g)) {
      const [, end, tag, attrs] = m;
      if (end) {
        const i = stack.findLastIndex((item) => item.tag === tag);
        if (i >= 0) stack.length = i;
        continue;
      }
      const container = tag === 'Container' || /\bdm-container\b/.test(attrs);
      if (container && stack.some((item) => item.container))
        issue(m.index, 'Use one Container per page. Remove this nested container.');
      if (!attrs.trimEnd().endsWith('/')) stack.push({ tag, container });
      if (
        /^(AppShell|AppSidebar|AppHeader|Sidebar\w+|StatusBar|Container)$/.test(tag) &&
        /style\s*=/.test(attrs) &&
        /(?:[Ww]idth|[Hh]eight|padding\w*|margin\w*|gap|fontSize)\s*:/.test(attrs)
      )
        issue(m.index, 'Remove inline shell sizing.');
    }
  } else {
    for (const rule of clean.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
      const [, selector, body] = rule;
      if (own.test(selector) && !selector.includes('.dm-'))
        issue(
          rule.index + selector.search(/\S/),
          'Use AppShell, AppSidebar and AppHeader instead of local shell CSS.',
        );
      if (shell.test(selector) || /--dm-(?:sidebar|shell|page)-/.test(body)) {
        for (const m of body.matchAll(new RegExp(size, 'g'))) {
          if (shell.test(selector) || m[0].startsWith('--dm-'))
            issue(rule.index + selector.length + 1 + m.index, 'Remove the shell size override ' + m[0]);
        }
      }
    }
  }
}
if (!found) report(layout ?? 'app/layout.tsx', 1, 'Use AppShell in a layout.');
if (!existsSync('darkmatter.md')) report('darkmatter.md', 1, 'Install the rules with app-starter.');
if (errors) process.exitCode = 1;
else console.log('Darkmatter UI check passed.');
