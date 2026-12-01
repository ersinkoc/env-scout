import { oxogConfig } from './eslint.base.mjs';

export default [
  // Browser globals: detectors probe window, navigator, document and friends.
  ...oxogConfig({ browser: true, ignores: ['example/**'] }),
  {
    files: ['src/**/*.ts'],
    rules: {
      // Repo policy kept from 1.x: no `any` in library code (the one `Loose` alias is disabled inline).
      '@typescript-eslint/no-explicit-any': 'error',
      // Host objects (window, navigator, process, Bun, Deno, ...) are deliberately typed `Loose`
      // (any): they may be missing, partial polyfills or throwing getters, so every read goes
      // through the defensive helpers in src/internal/globals.ts instead of DOM/Node types.
      // The no-unsafe-* rules flag each of those reads and are wrong for this package.
      '@typescript-eslint/no-unsafe-assignment': 'off',
      '@typescript-eslint/no-unsafe-member-access': 'off',
      '@typescript-eslint/no-unsafe-call': 'off',
      '@typescript-eslint/no-unsafe-argument': 'off',
      '@typescript-eslint/no-unsafe-return': 'off',
    },
  },
];
