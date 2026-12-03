/**
 * The README API tables describe each function's result. A function that can
 * return `null` (outside a browser, or without the underlying API) must say so,
 * since JavaScript callers have no type declarations to tell them.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import * as api from '../../src';
import { simulate } from '../helpers/globals';

const readme = readFileSync(resolve(process.cwd(), 'README.md'), 'utf8');
const rows = new Map(
  [...readme.matchAll(/^\| `(\w+)\(\)` \| (.*) \|$/gm)].map((m) => [m[1]!, m[2]!])
);

describe('README API table', () => {
  it('mentions null for every documented function that returns it', () => {
    const documented = Object.entries(api).filter(
      ([name, fn]) => typeof fn === 'function' && rows.has(name) && fn.length === 0
    );
    expect(documented.length).toBeGreaterThan(40);

    const undocumented = new Set<string>();
    for (const env of [{}, { Intl: undefined }, { navigator: {} }, { window: {} }]) {
      for (const [name, fn] of documented) {
        const value = simulate(env, () => (fn as () => unknown)());
        if (value === null && !rows.get(name)!.includes('null')) undocumented.add(name);
      }
    }
    expect([...undocumented]).toEqual([]);
  });
});
