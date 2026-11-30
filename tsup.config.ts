import { defineConfig } from 'tsup';

const entry = {
  index: 'src/index.ts',
  runtime: 'src/runtime/index.ts',
  browser: 'src/browser/index.ts',
  device: 'src/device/index.ts',
  network: 'src/network/index.ts',
  features: 'src/features/index.ts',
  utils: 'src/utils/index.ts'
};

export default defineConfig([
  {
    entry,
    format: ['cjs', 'esm'],
    dts: true,
    // Subpath entries share one copy of the detectors (and the canvas probe cache).
    splitting: true,
    sourcemap: true,
    clean: false,
    minify: true,
    treeshake: true,
    target: 'es2020',
    outExtension({ format }) {
      return {
        js: format === 'cjs' ? '.js' : '.mjs'
      };
    }
  },
  {
    // <script src=".../dist/index.global.js"> exposes `window.EnvScout` (README "CDN" usage).
    entry: { index: 'src/index.ts' },
    format: ['iife'],
    globalName: 'EnvScout',
    sourcemap: true,
    minify: true,
    target: 'es2020'
  }
]);
