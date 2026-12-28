import { mkdirSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve, sep } from 'node:path';
import { candidate } from './source.mjs';
import { requireSafe, verifyTree } from './tree.mjs';

export function emit(target) {
  const files = candidate();
  const root = resolve(target);
  const cwd = realpathSync('.');
  requireSafe(realpathSync(dirname(root)) === dirname(root) && root !== cwd && !root.startsWith(cwd + sep));
  mkdirSync(root, { mode: 0o700 });
  try {
    for (const [path, data] of files) {
      const output = join(root, path);
      mkdirSync(dirname(output), { recursive: true });
      writeFileSync(output, data, { flag: 'wx' });
    }
    verifyTree(root, files);
    return files.size;
  } catch (error) {
    rmSync(root, { recursive: true, force: true });
    throw error;
  }
}

if (import.meta.main) {
  try {
    requireSafe(process.argv.length === 3);
    console.log(`Verified ${emit(process.argv[2])} private source files; no history copied.`);
  } catch {
    console.error('Source selection failed; use a new physical destination and review the inventory.');
    process.exitCode = 1;
  }
}
