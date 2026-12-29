import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { version as blocks } from '../registry/items.mjs';

const registry = 'https://registry.npmjs.org/';

// Everything that must hold before a public, close to permanent release.
export function blockers({ branch, dirty, head, main, version, published }) {
  return [
    branch !== 'main' && `Switch to main (now on ${branch || 'no branch'}).`,
    dirty && 'Commit or remove local changes.',
    head !== main && 'Pull or push so that main matches GitHub.',
    published.includes(version) && `${version} is already on npm. Raise the version in packages/react/package.json.`,
  ].filter(Boolean);
}

// A new package is a 404. Any other failure must stop the release, not pass as "unpublished".
export async function publishedVersions(name, get = fetch) {
  const response = await get(registry + name.replace('/', '%2f'));
  if (response.status === 404) return [];
  if (!response.ok) throw Error(`npm answered ${response.status}; try again later.`);
  return Object.keys((await response.json()).versions);
}

const root = fileURLToPath(new URL('..', import.meta.url));

function git(...args) {
  const { status, stdout, stderr } = spawnSync('git', args, { cwd: root, encoding: 'utf8' });
  if (status !== 0) throw Error(`git ${args[0]} failed: ${stderr.trim()}`);
  return stdout.trim();
}

function run(command, ...args) {
  // Keep the terminal attached: npm may print an approval link or ask for a security key.
  const { status, error } = spawnSync(command, args, { cwd: root, stdio: 'inherit' });
  if (error || status !== 0) throw Error(`${command} ${args[0]} failed; stopped here.`);
}

async function release(dry) {
  const { name, version } = JSON.parse(readFileSync(`${root}packages/react/package.json`, 'utf8'));
  async function check() {
    git('fetch', '--quiet', 'origin', 'main');
    const problems = blockers({
      branch: git('branch', '--show-current'),
      dirty: git('status', '--porcelain') !== '',
      head: git('rev-parse', 'HEAD'),
      main: git('rev-parse', 'FETCH_HEAD'),
      version,
      published: await publishedVersions(name),
    });
    if (!problems.length) return;
    if (!dry) throw Error(`Not ready to publish:\n- ${problems.join('\n- ')}`);
    console.warn(`A real release would stop here:\n- ${problems.join('\n- ')}`);
  }
  await check();
  if (!dry) run('npm', 'whoami', '--registry', registry);
  run('pnpm', 'run', 'ci');
  // The checks take minutes, so confirm nothing moved before publishing the archive they verified.
  await check();
  const archive = `./apps/docs/public/r/${blocks}/controls.tgz`;
  run('npm', 'publish', archive, '--access', 'public', '--registry', registry, ...(dry ? ['--dry-run'] : []));
  console.log(dry ? `Dry run finished. ${name}@${version} was not published.` : `Published ${name}@${version}.`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  if (args.some(arg => arg !== '--dry-run')) {
    console.error('Usage: pnpm release [--dry-run]');
    process.exitCode = 1;
  } else {
    release(args.length > 0).catch(({ message }) => {
      console.error(message);
      process.exitCode = 1;
    });
  }
}
