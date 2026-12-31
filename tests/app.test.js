import { expect, test } from 'vitest';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { item } from '../registry/items.mjs';

test('starter installs the package rules and a root layout plus four pages', () => {
  const base = 'http://localhost/r/';
  const starter = item('app-starter', base);
  expect(starter.files[0].content).toEqual(readFileSync('packages/react/darkmatter.md', 'utf8'));
  const files = starter.registryDependencies.flatMap((url) => item(url.slice(base.length, -5), base).files);
  expect(files.map((file) => file.target)).toEqual(
    expect.arrayContaining([
      'app/layout.tsx',
      'app/page.tsx',
      'app/list/page.tsx',
      'app/detail/page.tsx',
      'app/settings/page.tsx',
    ]),
  );
  for (const file of files.filter((file) => file.target.endsWith('page.tsx'))) {
    expect(file.content.match(/<Container>/g)).toHaveLength(1);
  }
});

test('check reports shell copies, nested pages, missing rules and size overrides with locations', () => {
  const cwd = mkdtempSync(join(tmpdir(), 'dm-check-'));
  const write = (name, code) => writeFileSync(join(cwd, name), code);
  const run = () => {
    try {
      return execFileSync(process.execPath, [resolve('packages/react/check.mjs'), 'check'], {
        cwd,
        stdio: 'pipe',
      }).toString();
    } catch (error) {
      return error.stderr.toString();
    }
  };
  try {
    write('layout.tsx', 'function AppShell() {return <div/>}');
    write('page.tsx', '<Container>\n<Container />\n</Container>');
    write('site.css', '.dm-app-sidebar {\n width: 80px;\n}\n.dm-app-header {height:99px} /* dm-ignore */');
    write('sizing.css', ':root { --dm-sidebar-width: 600px; }\n.dm-shell { padding: 10px }');
    write('frame.tsx', 'export const DashboardShell = () => <aside/>;');
    const log = run();
    for (const issue of [
      'layout.tsx:1',
      'page.tsx:2',
      'darkmatter.md:1',
      'site.css:2',
      'site.css:4',
      'sizing.css:1',
      'sizing.css:2',
      'frame.tsx:1',
      'Use AppShell',
    ])
      expect(log).toContain(issue);
    write('darkmatter.md', 'Rules');
    write('frame.tsx', 'const Dashboard = () => <AppShell />;');
    write('sizing.css', ':root { --app-brand: blue; }');
    write('layout.tsx', 'import {AppShell} from "@darkmatter-ui/react";\n<AppShell/>');
    write('page.tsx', '<Container><Card /></Container>\n<Container/>');
    write('site.css', '.dm-app-header {height:80px} /* dm-ignore: print only */');
    expect(run()).toContain('passed');
  } finally {
    rmSync(cwd, { recursive: true });
  }
});
