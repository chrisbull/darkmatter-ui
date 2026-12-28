import assert from 'node:assert/strict';
import { parseAllDocuments } from 'yaml';

// pnpm 12 splits the importer and resolved graph into separate YAML documents.
function lock(project) {
  const documents = parseAllDocuments(project['pnpm-lock.yaml']);
  return Object.assign(
    {},
    ...documents.map((doc) => {
      assert.deepEqual(doc.errors, []);
      return doc.toJS();
    }),
  );
}

function closure(graph, roots) {
  const reachable = new Set();
  function visit(key) {
    if (reachable.has(key)) return;
    reachable.add(key);
    const entry = graph.snapshots[key];
    assert(entry, `Missing resolution: ${key}`);
    for (const [name, version] of Object.entries({ ...entry.dependencies, ...entry.optionalDependencies })) {
      visit(`${name}@${version}`);
    }
  }
  for (const name of roots) visit(`${name}@${graph.importers['.'].dependencies[name].version}`);
  return reachable;
}

export function verifyChanges(before, after, allowed) {
  const manifest = JSON.parse(before['package.json']);
  Object.assign(manifest.dependencies, allowed);
  assert.deepEqual(JSON.parse(after['package.json']), manifest);
  const old = lock(before);
  const current = lock(after);
  const reachable = closure(current, Object.keys(allowed));
  for (const [name, specifier] of Object.entries(allowed)) {
    const previous = old.importers['.'].dependencies[name];
    const installed = current.importers['.'].dependencies[name];
    assert.equal(installed.specifier, specifier);
    old.importers['.'].dependencies[name] = installed;
    if (previous) {
      // The fixture patch changes only the package version, not its dependencies.
      const from = `${name}@${previous.version}`;
      const to = `${name}@${installed.version}`;
      assert.deepEqual(old.snapshots[from], current.snapshots[to]);
      delete old.snapshots[from];
      delete old.packages[from.split('(')[0]];
    }
  }
  for (const key of reachable) {
    const pkg = key.split('(')[0];
    assert(current.packages[pkg], `Missing package: ${pkg}`);
    old.packages[pkg] ??= current.packages[pkg];
    old.snapshots[key] ??= current.snapshots[key];
    // A previously optional transitive dependency can now be required (tslib).
    if (old.snapshots[key].optional && !current.snapshots[key].optional) delete old.snapshots[key].optional;
  }
  assert.deepEqual(current, old, 'Unrelated lockfile change');
  return current.snapshots;
}
