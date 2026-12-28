import { scratch } from '../scratch.mjs';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { copyFileSync, readFileSync, realpathSync, rmSync } from 'node:fs';
import { join, resolve, sep } from 'node:path';

const fixture = import.meta.dirname;
const root = resolve(fixture, '../..');
export function prepareReact() {
  const cwd = scratch();
  const env = { ...process.env };
  delete env.NODE_PATH;
  const run = (command, args, dir = cwd) => execFileSync(command, args, { cwd: dir, env, stdio: 'inherit' });
  try {
    for (const file of ['package.json', 'app.tsx', 'main.tsx', 'render.mjs', 'inventory.mjs', 'examples.tsx']) {
      copyFileSync(join(fixture, file), join(cwd, file));
    }
    run('pnpm', ['pack', '--out', join(cwd, 'controls.tgz')], join(root, 'packages/react'));
    run('pnpm', ['install', '--ignore-workspace', '--ignore-scripts', '--no-lockfile']);
    const modules = join(cwd, 'node_modules');
    const bin = name => join(modules, '.bin', name);
    assert(realpathSync(join(modules, '@darkmatter-ui/react')).startsWith(modules + sep));
    const dist = join(modules, '@darkmatter-ui/react/dist');
    for (const file of ['theme', 'icon-button', 'avatar', 'checkbox', 'tooltip', 'dialog', 'dropdown-menu', 'popover', 'tabs', 'forms', 'disclosure', 'choices', 'dates', 'inline-edit', 'panels', 'hints']) {
      assert.match(readFileSync(join(dist, `${file}.js`), 'utf8'), /^['"]use client['"];/);
    }
    run('node', ['inventory.mjs']);
    run(bin('tsc'), ['--strict', '--jsx', 'react-jsx', '--module', 'nodenext', '--target', 'es2022', 'app.tsx', 'main.tsx']);
    run('node', ['render.mjs']);
    run(bin('esbuild'), ['main.js', '--bundle', '--outfile=browser.js', '--metafile=inputs.json']);
    for (const file of Object.keys(JSON.parse(readFileSync(join(cwd, 'inputs.json'))).inputs)) {
      assert(realpathSync(join(cwd, file)).startsWith(cwd + sep), `Dependency escaped clean install: ${file}`);
      assert(!/node_modules\/(next|tailwindcss|@animate-ui)\//.test(file), file);
    }
    process.env.REACT_FIXTURE = cwd;
    return () => rmSync(cwd, { recursive: true, force: true });
  } catch (error) {
    rmSync(cwd, { recursive: true, force: true });
    throw error;
  }
}
