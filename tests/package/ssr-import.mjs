// Importing the package must not touch host globals (SSR, edge, locked-down sandboxes),
// and detectors must not throw even when every global getter throws.
import assert from 'node:assert/strict';

const names = [
  'window',
  'document',
  'navigator',
  'self',
  'location',
  'screen',
  'importScripts',
  'Bun',
  'Deno',
  'EdgeRuntime',
];
const touched = [];
for (const name of names) {
  Object.defineProperty(globalThis, name, {
    configurable: true,
    get() {
      touched.push(name);
      throw new Error(`access to ${name} denied`);
    },
  });
}

const entries = ['', '/runtime', '/browser', '/device', '/network', '/features', '/utils'];
const modules = [];
for (const entry of entries) modules.push(await import(`@oxog/env-scout${entry}`));
assert.deepEqual(touched, [], 'globals read at import time');

const root = modules[0];
for (const [name, fn] of Object.entries(root)) {
  if (typeof fn !== 'function') continue;
  const arg =
    name === 'isEnvironment'
      ? ['browser', 'node']
      : name === 'checkFeatureSupport'
        ? ['webgl']
        : undefined;
  assert.doesNotThrow(() => fn(arg), name);
}
assert.equal(root.getRuntimeEnvironment(), 'node');
console.log('SSR import ok');
