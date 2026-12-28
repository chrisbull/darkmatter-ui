import { lstatSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { inspect, read, safePath } from './safety.mjs';

export function requireSafe(condition) {
  if (!condition) throw Error('Inventory mismatch');
}

export function verifyTree(root, expected) {
  const remaining = new Set(expected.keys());
  function visit(prefix) {
    const dir = join(root, prefix);
    requireSafe(lstatSync(dir).isDirectory());
    const entries = readdirSync(dir, { withFileTypes: true });
    requireSafe(entries.length > 0);
    for (const entry of entries) {
      const path = prefix + entry.name;
      requireSafe(safePath(path));
      if (entry.isDirectory()) visit(path + '/');
      else {
        requireSafe(entry.isFile() && remaining.delete(path));
        requireSafe(read(root, path).equals(expected.get(path)));
      }
    }
  }
  visit('');
  requireSafe(!remaining.size);
}

export function checkedText(root, path) {
  inspect(path);
  const data = read(root, path);
  inspect(data);
  return data;
}
