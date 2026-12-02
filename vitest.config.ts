import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    globals: true,
    environment: 'jsdom',
    include: ['tests/**/*.test.ts'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json-summary', 'html'],
      include: ['src/**/*.ts'],
      exclude: ['scripts/**', 'tests/**', 'dist/**'],
      thresholds: {
        lines: 98,
        functions: 100,
        branches: 94,
        statements: 98,
      },
    },
  },
});
