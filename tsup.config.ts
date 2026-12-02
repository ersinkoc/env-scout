import { defineConfig } from 'tsup';

const entry = {
  index: 'src/index.ts',
  runtime: 'src/runtime/index.ts',
  browser: 'src/browser/index.ts',
  device: 'src/device/index.ts',
  network: 'src/network/index.ts',
  features: 'src/features/index.ts',
  utils: 'src/utils/index.ts',
};

export default defineConfig([
  {
    entry,
    // "type": "module": ESM is .js, CommonJS .cjs
    format: ['esm', 'cjs'],
    dts: true,
    // Subpath entries share one copy of the detectors (and the canvas probe cache).
    splitting: true,
    sourcemap: true,
    clean: false, // `npm run build` empties dist first (two configs build in parallel)
    minify: true,
    treeshake: true,
    keepNames: true,
    target: 'es2020',
  },
  {
    // <script src=".../dist/index.global.js"> exposes `window.EnvScout` (README "CDN" usage,
    // and the website loads it from jsDelivr). Same file name as in 1.x.
    entry: { index: 'src/index.ts' },
    format: ['iife'],
    globalName: 'EnvScout',
    sourcemap: true,
    minify: true,
    keepNames: true,
    target: 'es2020',
    outExtension: () => ({ js: '.global.js' }),
  },
]);
