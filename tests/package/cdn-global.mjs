// The README's <script src=".../dist/index.global.js"> usage exposes window.EnvScout.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import vm from 'node:vm';

const require = createRequire(import.meta.url);
const pkgDir = dirname(require.resolve('@oxog/env-scout/package.json'));
const pkg = JSON.parse(readFileSync(join(pkgDir, 'package.json'), 'utf8'));
assert.equal(pkg.unpkg, './dist/index.global.js');
const source = readFileSync(join(pkgDir, pkg.unpkg), 'utf8');

// A classic-script global scope: the global object is `window`.
const window = vm.createContext({
  navigator: {
    userAgent:
      'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.1 Safari/605.1.15',
    vendor: 'Apple Computer, Inc.',
    platform: 'MacIntel',
    maxTouchPoints: 0,
    onLine: true,
  },
  document: { documentURI: 'https://example.com/', referrer: '' },
  location: { protocol: 'https:', hostname: 'example.com' },
  innerWidth: 1440,
  innerHeight: 900,
});
vm.runInContext('var window = globalThis; var self = globalThis;', window);
vm.runInContext(source, window);

const { EnvScout } = window;
assert.equal(typeof EnvScout?.getEnvironmentInfo, 'function');
assert.equal(EnvScout.getRuntimeEnvironment(), 'browser');
assert.deepEqual({ ...EnvScout.getBrowser() }, { name: 'safari', version: '17.1' }); // spread: object comes from another realm
assert.equal(EnvScout.getOS(), 'macos');
assert.equal(EnvScout.isHTTPS(), true);
console.log('CDN global ok');
