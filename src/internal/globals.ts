/**
 * Defensive access to host globals.
 *
 * Detection code runs in browsers, workers, Node, Bun, Deno, edge runtimes,
 * React Native and SSR shims. Any of those may lack a global, expose a partial
 * polyfill, or define a getter that throws (Deno's `location` without
 * `--location`, sandboxed iframes, locked-down navigator objects). Every read
 * of host state goes through these helpers so a detector never throws.
 */

// Loose view of host objects: properties are read defensively at runtime.
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- the one deliberate escape hatch for host objects
export type Loose = any;

/** Reads `globalThis[name]`, returning `undefined` if the global is missing or its getter throws. */
export function getGlobal(name: string): Loose {
  try {
    return (globalThis as Loose)[name];
  } catch {
    return undefined;
  }
}

/** Returns the value only when it is a non-null object (or function). */
export function asObject(value: unknown): Loose {
  return (typeof value === 'object' && value !== null) || typeof value === 'function'
    ? value
    : undefined;
}

/** Runs a detector body; any exception thrown by host objects yields the fallback. */
export function safely<T>(fn: () => T, fallback: T): T {
  try {
    return fn();
  } catch {
    return fallback;
  }
}

export function getWindow(): Loose {
  return asObject(getGlobal('window'));
}

export function getDocument(): Loose {
  return asObject(getGlobal('document'));
}

export function getNavigator(): Loose {
  return asObject(getGlobal('navigator'));
}

export function getProcess(): Loose {
  return asObject(getGlobal('process'));
}

/** Reads `target[key]`, returning `undefined` if the property getter throws. */
export function readProp(target: Loose, key: string): Loose {
  return safely(() => (target == null ? undefined : target[key]), undefined);
}

/** Reads a string property, returning `''` for anything that is not a string. */
export function readString(target: Loose, key: string): string {
  const value = readProp(target, key);
  return typeof value === 'string' ? value : '';
}

/** Reads a finite number property, returning `undefined` otherwise. */
export function readNumber(target: Loose, key: string): number | undefined {
  const value = readProp(target, key);
  return typeof value === 'number' && Number.isFinite(value) ? value : undefined;
}

export function getUserAgent(): string {
  return readString(getNavigator(), 'userAgent');
}

export function getPlatform(): string {
  return readString(getNavigator(), 'platform');
}

/** `window.matchMedia(query).matches`, or `false` when unavailable. */
export function matchesMedia(query: string): boolean {
  return safely(() => {
    const win = getWindow();
    if (!win || typeof win.matchMedia !== 'function') return false;
    return win.matchMedia(query)?.matches === true;
  }, false);
}

/** Has own property, immune to keys such as `constructor` or `__proto__`. */
export function hasOwn(target: object, key: string): boolean {
  return Object.prototype.hasOwnProperty.call(target, key);
}
