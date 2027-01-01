import { expect, test } from 'vitest';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, writeFileSync, readFileSync, rmSync } from 'node:fs';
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

test('layouts reach rendered components through local, alias and workspace imports only', () => {
  const cwd = mkdtempSync(join(tmpdir(), 'dm-layout-'));
  const write = (file, text) => writeFileSync(join(cwd, file), text);
  const check = () =>
    execFileSync(process.execPath, [resolve('packages/react/check.mjs'), 'check'], {
      cwd,
      stdio: 'pipe',
    }).toString();
  try {
    mkdirSync(join(cwd, 'apps/site/app'), { recursive: true });
    mkdirSync(join(cwd, 'packages/ui/src'), { recursive: true });
    write('darkmatter.md', 'Rules');
    write(
      'packages/ui/package.json',
      JSON.stringify({ name: '@workspace/ui', exports: { './*': './src/*.tsx' } }),
    );
    write('packages/ui/src/frame.tsx', 'export const Frame = () => <AppShell/>;');
    write(
      'apps/site/tsconfig.json',
      `{
      // Shared UI
      "compilerOptions": { "paths": { "@/*": ["./*"], }, },
    }`,
    );
    write('apps/site/app/layout.tsx', "import View from './view'; export default () => <View />");
    write('apps/site/app/view.tsx', 'export default () => <AppShell />');
    expect(check()).toContain('passed');
    write('apps/site/app/view.tsx', 'const View = () => <AppShell />; export default View;');
    expect(check()).toContain('passed');
    write('apps/site/app/view.tsx', 'export default () => <main />; function Unused() { return <AppShell /> }');
    expect(check).toThrow(/Use AppShell in a layout/);
    write('apps/site/app/view.tsx', 'function Inner() { return <AppShell /> } export default () => <Inner />');
    expect(check()).toContain('passed');
    write('apps/site/app/view.tsx', 'const ClientShell = () => <AppShell />; export { ClientShell as default };');
    expect(check()).toContain('passed');
    write('apps/site/app/view.tsx', "import {Panel} from '@/panel'; export default () => <Panel />");
    write(
      'apps/site/panel.tsx',
      "import {Frame as Surface} from '@workspace/ui/frame'; export const Panel = () => <Surface/>",
    );
    expect(check()).toContain('passed');
    write('pnpm-workspace.yaml', 'packages: [apps/*, packages/*]');
    write('apps/site/darkmatter.md', 'Rules');
    const nested = () =>
      execFileSync(process.execPath, [resolve('packages/react/check.mjs'), 'check'], {
        cwd: join(cwd, 'apps/site'),
        stdio: 'pipe',
      }).toString();
    expect(nested()).toContain('passed');
    write(
      'packages/ui/src/frame.tsx',
      'export const Frame = () => <main/>; export const Unused = () => <AppShell/>;',
    );
    expect(check).toThrow(/Use AppShell in a layout/);
    write('packages/ui/src/frame.tsx', 'export const Frame = () => <AppShell/>;');
    write(
      'apps/site/panel.tsx',
      "import {Frame} from '@workspace/ui/frame'; export const Panel = () => <main/>",
    );
    expect(check).toThrow(/Use AppShell in a layout/);
    write('apps/site/panel.tsx', "import View from './app/view'; export const Panel = () => <View/>");
    expect(check).toThrow(/Use AppShell in a layout/);
    write('apps/site/app/layout.tsx', 'export default () => <main/>');
    expect(check).toThrow(/Use AppShell in a layout/);
  } finally {
    rmSync(cwd, { recursive: true });
  }
});
