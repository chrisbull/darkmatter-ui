import { execFileSync } from 'node:child_process';
import { prepareReact } from './react/verify.mjs';
import { withNext } from './next/verify.mjs';
import { withDocs } from '../apps/docs/verify.mjs';

// Keep each server inside its existing try/finally until Playwright releases it.
async function start(serve, key) {
  const ready = Promise.withResolvers();
  const stop = Promise.withResolvers();
  const done = serve((origin) => {
    process.env[key] = origin;
    ready.resolve();
    return stop.promise;
  });
  await Promise.race([ready.promise, done]);
  return () => {
    stop.resolve();
    return done;
  };
}

export default async function setup(config) {
  const suites = new Set(config.projects.map(({ name }) => name.startsWith('pixels-') ? 'docs' : name));
  const cleanup = new AsyncDisposableStack();
  try {
    if (process.env.DM_BUILT !== '1') {
      const target = suites.has('docs') ? '@private/docs' : suites.has('next') ? '@private/blocks' : '@darkmatter-ui/react';
      execFileSync('pnpm', ['turbo', 'run', 'build', `--filter=${target}`], { stdio: 'inherit' });
    }
    if (suites.has('react')) cleanup.defer(prepareReact());
    if (suites.has('next')) cleanup.defer(await start(withNext, 'CONSUMER_URL'));
    if (suites.has('docs')) cleanup.defer(await start(withDocs, 'DOCS_URL'));
    return () => cleanup.disposeAsync();
  } catch (error) {
    await cleanup.disposeAsync();
    throw error;
  }
}
