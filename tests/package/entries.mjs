// Runs against the installed package (scripts/check-package.mjs).
import assert from 'node:assert/strict';
import * as root from '@oxog/env-scout';
import * as runtime from '@oxog/env-scout/runtime';
import * as browser from '@oxog/env-scout/browser';
import * as device from '@oxog/env-scout/device';
import * as network from '@oxog/env-scout/network';
import * as features from '@oxog/env-scout/features';
import * as utils from '@oxog/env-scout/utils';

// Subpath entries share one copy of each detector with the root entry.
assert.equal(root.isNode, runtime.isNode);
assert.equal(root.getBrowser, browser.getBrowser);
assert.equal(root.isMobile, device.isMobile);
assert.equal(root.isOnline, network.isOnline);
assert.equal(root.hasWebGL, features.hasWebGL);
assert.equal(root.getEnvironmentInfo, utils.getEnvironmentInfo);
assert.equal(root.runtime.isNode, runtime.isNode);

// Host Node.js is detected as Node with the host OS.
const os = { linux: 'linux', darwin: 'macos', win32: 'windows' }[process.platform] ?? 'unknown';
const info = root.getEnvironmentInfo();
assert.equal(info.runtime, 'node');
assert.equal(info.os, os);
assert.equal(root.isEnvironment(['node', os]), os !== 'unknown');
assert.equal(root.isEnvironment(['constructor']), false);
assert.equal(info.device.type, 'desktop');
assert.equal(info.screen.orientation, null);
console.log('ESM entries ok');
