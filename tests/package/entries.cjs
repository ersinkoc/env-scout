const assert = require('node:assert/strict');
const root = require('@oxog/env-scout');
const runtime = require('@oxog/env-scout/runtime');
const device = require('@oxog/env-scout/device');
const utils = require('@oxog/env-scout/utils');

assert.equal(root.isNode, runtime.isNode);
assert.equal(root.isMobile, device.isMobile);
assert.equal(root.getEnvironmentInfo, utils.getEnvironmentInfo);
assert.equal(root.getRuntimeEnvironment(), 'node');
assert.equal(typeof require('@oxog/env-scout/package.json').version, 'string');
console.log('CJS entries ok');
