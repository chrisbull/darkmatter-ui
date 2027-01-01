import { existsSync, lstatSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

// Untrusted paths are never passed back in diagnostics, even for decoding errors.
export function safePath(path) {
  // The catalog's exact KeyValueRow sources describe a label/value pair.
  if (path === 'apps/docs/content/docs/key-value-row.mdx' || path === 'apps/docs/examples/key-value-row.tsx') return true;
  if (path === '.gitignore') return true;
  return path.split('/').every(part => /^[a-z0-9_[\]-][a-z0-9_.[\]-]*$/i.test(part) &&
    !part.endsWith('.') && !/secret|credential|password|(?:api|private)[-_]?key|token/i.test(part) &&
    !/(^|[._-])(env|secrets?|credentials?|passwords?|tokens?|id_rsa|id_ed25519|private[-_]key|key|keychain|service[-_]?account|keystore|pem|p8|p12|pfx|jks|kdbx|npmrc|netrc|ssh|auth)([._-]|$)/i.test(part));
}

export function read(root, path) {
  if (!safePath(path)) throw Error('Path blocked');
  let current = root;
  const parts = path.split('/');
  for (const [i, part] of parts.entries()) {
    current = join(current, part);
    const stat = lstatSync(current);
    if (i + 1 < parts.length ? !stat.isDirectory() : !stat.isFile() || stat.nlink !== 1) throw Error('Link blocked');
  }
  return readFileSync(current);
}

// Private workspaces provide additional local rules. An exported workspace
// intentionally has neither the audit command nor its policy module.
const localPolicy = new URL('./private.mjs', import.meta.url);
const local = existsSync(localPolicy) || existsSync(new URL('./history.mjs', import.meta.url));
if (local && !lstatSync(localPolicy).isFile()) throw Error('Local policy unavailable');
const blocked = [
  ...(local ? (await import('./private.mjs')).patterns : []),
  /\ufffd|\b[a-f0-9]{40,64}\b|\b(?=[a-f0-9]*[a-f])[a-f0-9]{9,39}\b|(?:commit|revision|sha)\s+[`"']?[a-f0-9]{7,8}\b/i,
  /\.(?:local|lan)\b|ssh:\/\//i,
  /(?:[\\/](?:Users|Volumes|home|private\/var|tmp|var\/folders)[\\/]|~\/|\b[a-z]:\\|file:\/\/)/i,
  /(?:https?:\/\/|\b)(?:10\.\d+|192\.168|172\.(?:1[6-9]|2\d|3[01])|100\.(?:6[4-9]|[7-9]\d|1[01]\d|12[0-7]))\.\d+\.\d+\b/,
  /[\w.+-]+@(?!example\.(?:org|com|net)\b(?!\.))[\w.-]+\.[a-z]{2,}\b/i,
  /-----BE[G]IN [^\n]*PRIVATE KEY|(?:github_pat_|gh[pousr]_|npm_|sk-[a-z]+-|AKIA)[\w-]{16,}|\bBearer\s+[\w.-]{8,}|:\/\/[^\s/]+:[^\s/]+@/i,
  /(?:password|secret|api[_-]?key|access[_-]?token|auth[_-]?token|_authToken)["']?\s*[:=]\s*["']?[\w.-]{6,}/i,
];

export function inspect(value) {
  if (value.toString().includes(String.fromCharCode(0)) || blocked.some(pattern => pattern.test(value.toString()))) throw Error('Content blocked');
}

// Classify the complete path set first: a safe alias must never authorize
// reading an object also recorded under a sensitive filename.
export function classify(entries) {
  const readable = new Set();
  const blocked = new Set();
  for (const [mode, id, path] of entries) {
    if (!/^100(?:644|755)$/.test(mode) || !safePath(path) ||
        !/\.(?:[cm]?js|tsx?|css|mdx?|txt|json|yaml|sh)$|^\.gitignore$/.test(path)) blocked.add(id);
    else readable.add(id);
  }
  for (const id of blocked) readable.delete(id);
  return { readable, blocked };
}
