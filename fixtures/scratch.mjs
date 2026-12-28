import { existsSync, mkdirSync, mkdtempSync, realpathSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

// Clearing NODE_PATH alone doesn't stop Node walking up from a runtime import.
export function scratch(
  base = process.env.CLAUDE_JOB_DIR ? join(process.env.CLAUDE_JOB_DIR, 'tmp') : tmpdir(),
) {
  mkdirSync(base, { recursive: true });
  const root = realpathSync(base);
  for (let dir = root; ; dir = dirname(dir)) {
    if (existsSync(join(dir, 'node_modules'))) throw new Error(`Dependency ancestor: ${dir}`);
    if (dirname(dir) === dir) break;
  }
  return mkdtempSync(join(root, 'dm-consumer-'));
}
