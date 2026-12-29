import { expect, test } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';

const json = path => JSON.parse(readFileSync(path, 'utf8'));
test('pack includes the reviewed external notices, including Feather', () => {
  expect(json('packages/react/package.json').files).toContain('NOTICES.md');
  const notices = readFileSync('packages/react/NOTICES.md', 'utf8');
  for (const [name, version] of Object.entries(json('packages/react/package.json').dependencies)) {
    expect(notices.includes(`${name}@${version}`)).toBe(true);
    expect(notices.includes(readFileSync(`packages/react/node_modules/${name}/LICENSE`, 'utf8'))).toBe(true);
  }
});

test('ships the MIT license with the source, the package and every manifest', async () => {
  const text = readFileSync('LICENSE', 'utf8');
  expect(text).toMatch(/^MIT License\n\nCopyright \(c\) 2026 Chris Bull\n/);
  expect(readFileSync('packages/react/LICENSE', 'utf8')).toBe(text);
  expect(readFileSync('release/packed.txt', 'utf8').split('\n')).toContain('LICENSE');
  for (const dir of ['', 'packages/react/', 'registry/', 'apps/docs/', 'apps/web/', 'fixtures/next/', 'fixtures/react/', 'tools/mcp/']) {
    // The source-only review copy omits the website and catalog tools.
    if (existsSync(`${dir}package.json`)) expect(json(`${dir}package.json`).license, dir).toBe('MIT');
  }
  const files = (await import('../release/source.mjs')).candidate();
  expect(files.has('LICENSE') && files.has('packages/react/LICENSE')).toBe(true);
});

test('local CI verifies emitted files before installing them without requiring Git history', () => {
  const { ci } = json('package.json').scripts;
  expect(ci).toMatch(/test build && node release\/check.mjs && DM_BUILT/);
  expect(ci).not.toContain('history');
  expect(existsSync('release/check.mjs')).toBe(true);
});

test('rejects private content and unsafe paths without echoing evidence', async () => {
  expect(existsSync('release/safety.mjs')).toBe(true);
  const { inspect, safePath } = await import('../release/safety.mjs');
  for (const path of ['../x', 'x/./a', 'x/.env', 'file.env.json', 'x/service-account.json', 'keychain.json', 'file.p8', '/tmp', 'x\\a', 'x/.env.' + 'local', 'a/credentials.json', 'a/key.pem', 'a/.git/config', 'A/secret.txt', 'a/secretKey.json', 'a/clientSecret.json', 'a/apiKey.txt', 'a/private.key.json', 'x\nb']) {
    expect(safePath(path)).toBe(false);
  }
  for (const text of ['demo@' + 'invalid.invalid', 'a'.repeat(40), ['','Users','demo','file'].join('/'),
    'api_' + 'key = "sample-value"', 'a.' + 'local', 'git+ssh:' + '//demo', 'abc' + 'def0' + '12345', 'bad\0data', 'http://demo.' + 'lan', 'ssh:' + '//example.org']) {
    expect(() => inspect(text)).toThrow(/^Content blocked$/);
  }
  inspect('sample@example.org');
});

test('rejects altered or unsafe archive members before extraction', async () => {
  expect(existsSync('release/archive.mjs')).toBe(true);
  const { unpack } = await import('../release/archive.mjs');
  const { gzipSync } = await import('node:zlib');
  const tar = (name, type = '0') => {
    const header = Buffer.alloc(512);
    header.write(name);
    header.write('0000644', 100);
    header.write('00000000001', 124);
    header.write('        ', 148);
    header.write(type, 156);
    header.write('ustar\x0000', 257);
    header.write(header.reduce((a, b) => a + b, 0).toString(8).padStart(7, '0') + '\0', 148);
    return Buffer.concat([header, Buffer.from('x'), Buffer.alloc(511)]);
  };
  const member = tar('package/a');
  const archive = (...parts) => gzipSync(Buffer.concat([...parts, Buffer.alloc(1024)]));
  expect(unpack(archive(member)).get('a').toString()).toBe('x');
  for (const data of [archive(member, member), archive(tar('package/../a')), archive(tar('package/a', '2')),
    archive(tar('package/.env')), archive(member, Buffer.from('x')), gzipSync(member)]) {
    expect(() => unpack(data)).toThrow();
  }
});

test('selection rejects extra files, links and changed emitted bytes', async () => {
  expect(existsSync('release/tree.mjs')).toBe(true);
  const { verifyTree } = await import('../release/tree.mjs');
  const { scratch } = await import('../fixtures/scratch.mjs');
  const { writeFileSync, rmSync, symlinkSync } = await import('node:fs');
  const cwd = scratch();
  try {
    const expected = new Map([['a', Buffer.from('ok')]]);
    writeFileSync(`${cwd}/a`, 'ok');
    verifyTree(cwd, expected);
    writeFileSync(`${cwd}/a`, 'changed');
    expect(() => verifyTree(cwd, expected)).toThrow();
    writeFileSync(`${cwd}/a`, 'ok');
    writeFileSync(`${cwd}/extra`, 'ok');
    expect(() => verifyTree(cwd, expected)).toThrow();
    rmSync(`${cwd}/extra`);
    symlinkSync('a', `${cwd}/other`);
    expect(() => verifyTree(cwd, expected)).toThrow();
  } finally {
    rmSync(cwd, { recursive: true, force: true });
  }
});

test('only the controls package is publishable, and it carries public npm details', () => {
  const pkg = json('packages/react/package.json');
  expect(pkg.private).toBeUndefined();
  expect(pkg.publishConfig).toEqual({ access: 'public' });
  expect(pkg.repository).toEqual({
    type: 'git', url: 'git+https://github.com/chrisbull/darkmatter-ui.git', directory: 'packages/react',
  });
  expect(pkg.description && pkg.homepage && pkg.bugs && pkg.keywords.length).toBeTruthy();
  for (const dir of ['', 'registry/', 'apps/docs/', 'fixtures/next/', 'fixtures/react/']) {
    expect(json(`${dir}package.json`).private, dir).toBe(true);
  }
  // npm shows this README outside the repository, so relative links would break.
  const readme = readFileSync('packages/react/README.md', 'utf8');
  expect(readme).not.toMatch(/\]\((?!https:\/\/|#)/);
  expect(readme).not.toMatch(/^Private/m);
});

test('a release stops on local changes, stale code, a reused version or an unclear npm answer', async () => {
  const { blockers, publishedVersions } = await import('../release/publish.mjs');
  const ready = { branch: 'main', dirty: false, head: 'a', main: 'a', version: '0.1.1', published: ['0.1.0'] };
  expect(blockers(ready)).toEqual([]);
  for (const change of [{ branch: 'topic' }, { branch: '' }, { dirty: true }, { main: 'b' }, { version: '0.1.0' }]) {
    expect(blockers({ ...ready, ...change }), JSON.stringify(change)).toHaveLength(1);
  }
  const answer = (status, body) => async () => ({ status, ok: status === 200, json: async () => body });
  expect(await publishedVersions('@a/b', answer(404))).toEqual([]);
  expect(await publishedVersions('@a/b', answer(200, { versions: { '0.1.0': {} } }))).toEqual(['0.1.0']);
  await expect(publishedVersions('@a/b', answer(503))).rejects.toThrow('503');
  expect(json('package.json').scripts.release).toBe('node release/publish.mjs');
});

test('history-free selection strips bootstrap settings and private files', async () => {
  expect(existsSync('release/source.mjs')).toBe(true);
  const { candidate } = await import('../release/source.mjs');
  const files = candidate();
  expect(files.get('.gitignore')?.toString()).toContain('node_modules/');
  expect(files.get('.gitignore')?.toString()).toContain('.data/');
  expect(JSON.parse(files.get('app.json'))).toEqual({ name: 'Darkmatter UI', port: json('app.json').port });
  for (const path of ['PROVENANCE.md', 'tests/provenance.test.js', 'docs/PLAN.md', 'setup.sh', '.git', 'release/history.mjs']) {
    expect(files.has(path)).toBe(false);
  }
  for (const path of ['README.md', 'SECURITY.md', 'CONTRIBUTING.md', 'CHANGELOG.md', 'docs/release.md', 'pnpm-lock.yaml']) {
    expect(files.has(path)).toBe(true);
  }
});

test('classifies risky history names before any blob access, including renamed copies', async () => {
  expect(existsSync('release/safety.mjs')).toBe(true);
  const { classify } = await import('../release/safety.mjs');
  expect(typeof classify).toBe('function');
  const paths = [
    ['100644', 'a', 'old.ts'], ['100644', 'a', '.env.example'], ['120000', 'b', 'link'],
    ['100644', 'c', 'nested/credentials.json'], ['100644', 'd', 'ok.ts'], ['100644', 'e', 'old/archive.zip'],
  ];
  expect([...classify(paths).readable]).toEqual(['d']);
});

test('emits a standalone source tree without overwriting a destination', async () => {
  const { emit } = await import('../release/export.mjs');
  const { scratch } = await import('../fixtures/scratch.mjs');
  const { rmSync } = await import('node:fs');
  const cwd = scratch();
  const target = `${cwd}/source`;
  try {
    expect(emit(target)).toBeGreaterThan(0);
    expect(existsSync(`${target}/.git`)).toBe(false);
    expect(existsSync(`${target}/apps/docs/public`)).toBe(false);
    expect(() => emit(target)).toThrow();
    expect(json(`${target}/package.json`).private).toBe(true);
  } finally {
    rmSync(cwd, { recursive: true, force: true });
  }
});

test('compares packed bytes to reviewed output, not just filenames', async () => {
  const { verifyPack } = await import('../release/archive.mjs');
  expect(typeof verifyPack).toBe('function');
  const files = new Map([['dist/index.js', Buffer.from('wrong')]]);
  const source = () => Buffer.from('expected');
  expect(() => verifyPack(files, ['dist/index.js'], source)).toThrow();
  files.set('dist/index.js', source());
  verifyPack(files, ['dist/index.js'], source);
  expect(() => verifyPack(files, [], source)).toThrow();
});

test('sensitive camel-case filenames block even previously safe aliases', async () => {
  const { classify } = await import('../release/safety.mjs');
  for (const file of ['privateKey', 'refreshToken', 'idToken', 'clientPrivateKey', 'client_private_key', 'sessionToken']) {
    const paths = [['100644', 'copy', 'safe.ts'], ['100644', 'copy', `sub/${file}.json`]];
    expect(classify(paths).readable.size).toBe(0);
    expect(classify(paths.reverse()).readable.size).toBe(0);
  }
});

test('a source selection cannot silently omit maintained files or add unreviewed ones', async () => {
  const { emit } = await import('../release/export.mjs');
  const { candidate } = await import('../release/source.mjs');
  const { scratch } = await import('../fixtures/scratch.mjs');
  const { rmSync, writeFileSync, symlinkSync } = await import('node:fs');
  const cwd = scratch();
  const root = `${cwd}/source`;
  try {
    emit(root);
    const list = `${root}/release/source.txt`;
    const original = readFileSync(list, 'utf8');
    writeFileSync(list, original.replace('packages/react/src/hints.tsx\n', ''));
    expect(() => candidate(root)).toThrow();
    writeFileSync(list, original);
    expect(candidate(root).has('packages/react/src/hints.tsx')).toBe(true);
    for (const dir of ['packages/react/src', 'apps/docs/examples', 'apps/docs/content/docs', 'registry/blocks', 'docs']) {
      const extra = `${root}/${dir}/unreviewed.ts`;
      writeFileSync(extra, 'sample');
      expect(() => candidate(root)).toThrow();
      rmSync(extra);
    }
    symlinkSync(`${root}/README.md`, `${root}/registry/blocks/new.ts`);
    expect(() => candidate(root)).toThrow();
  } finally {
    rmSync(cwd, { recursive: true, force: true });
  }
});
