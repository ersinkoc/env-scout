/**
 * Deterministic runtime simulation for tests.
 *
 * `simulate()` hides every global the detectors look at (so the host Node.js /
 * jsdom never leaks into a result), installs the given stubs, runs the callback
 * synchronously and restores the original property descriptors afterwards.
 */

/** Every global any detector reads. All are hidden unless a stub provides them. */
export const DETECTION_GLOBALS = [
  'window',
  'document',
  'navigator',
  'self',
  'location',
  'screen',
  'process',
  'Bun',
  'Deno',
  'importScripts',
  'DedicatedWorkerGlobalScope',
  'SharedWorkerGlobalScope',
  'ServiceWorkerGlobalScope',
  'EdgeRuntime',
  'Netlify',
  'WebAssembly',
  'matchMedia',
  'innerWidth',
  'innerHeight',
  'devicePixelRatio',
  'ontouchstart',
] as const;

/** Marker for a global whose getter throws on access. */
export const THROWS = Symbol('throws');

export type Stubs = Record<string, unknown>;

function install(name: string, value: unknown): void {
  if (value === THROWS) {
    Object.defineProperty(globalThis, name, {
      configurable: true,
      get() {
        throw new Error(`access to ${name} denied`);
      },
    });
    return;
  }
  Object.defineProperty(globalThis, name, { configurable: true, writable: true, value });
}

export function simulate<T>(stubs: Stubs, fn: () => T): T {
  const names = new Set<string>([...DETECTION_GLOBALS, ...Object.keys(stubs)]);
  const saved = new Map<string, PropertyDescriptor | undefined>();
  for (const name of names) {
    saved.set(name, Object.getOwnPropertyDescriptor(globalThis, name));
  }
  try {
    for (const name of names) {
      install(name, Object.prototype.hasOwnProperty.call(stubs, name) ? stubs[name] : undefined);
    }
    return fn();
  } finally {
    for (const [name, descriptor] of saved) {
      if (descriptor) Object.defineProperty(globalThis, name, descriptor);
      else delete (globalThis as Record<string, unknown>)[name];
    }
  }
}

/** Every detection global replaced by a getter that throws. */
export function allThrowing(): Stubs {
  return Object.fromEntries(DETECTION_GLOBALS.map((name) => [name, THROWS]));
}

export interface BrowserOptions {
  userAgent: string;
  vendor?: string;
  platform?: string;
  maxTouchPoints?: number;
  innerWidth?: number;
  innerHeight?: number;
  documentURI?: string;
  hostname?: string;
  protocol?: string;
  media?: Record<string, boolean>;
  window?: Record<string, unknown>;
  navigator?: Record<string, unknown>;
}

/** A browser document context: `window === self === globalThis`-like, with a navigator. */
export function browserGlobals(options: BrowserOptions): Stubs {
  const navigator = {
    userAgent: options.userAgent,
    vendor: options.vendor ?? '',
    platform: options.platform ?? '',
    maxTouchPoints: options.maxTouchPoints ?? 0,
    language: 'en-US',
    languages: ['en-US'],
    plugins: [{}],
    onLine: true,
    ...options.navigator,
  };
  const location = {
    protocol: options.protocol ?? 'https:',
    hostname: options.hostname ?? 'example.com',
  };
  const document = {
    documentURI: options.documentURI ?? 'https://example.com/',
    referrer: '',
    documentElement: { clientWidth: 0, clientHeight: 0 },
    createElement: () => ({ getContext: () => null }),
  };
  const media = options.media ?? {};
  const window: Record<string, unknown> = {
    document,
    navigator,
    location,
    innerWidth: options.innerWidth ?? 1280,
    innerHeight: options.innerHeight ?? 800,
    devicePixelRatio: 1,
    matchMedia: (query: string) => ({ matches: media[query] === true }),
    ...options.window,
  };
  window.self = window;
  window.top = window;
  return { window, self: window, document, navigator, location };
}

export const UA = {
  chromeWindows:
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
  chromeMac:
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
  chromeAndroidPhone:
    'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36',
  chromeAndroidTablet:
    'Mozilla/5.0 (Linux; Android 13; SM-X700) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
  chromeIos:
    'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/120.0.6099.119 Mobile/15E148 Safari/604.1',
  firefoxIos:
    'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) FxiOS/121.0 Mobile/15E148 Safari/605.1.15',
  firefoxLinux: 'Mozilla/5.0 (X11; Linux x86_64; rv:121.0) Gecko/20100101 Firefox/121.0',
  seaMonkey:
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:91.0) Gecko/20100101 Firefox/91.0 SeaMonkey/2.53.17',
  safariMac:
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.1 Safari/605.1.15',
  safariIphone:
    'Mozilla/5.0 (iPhone; CPU iPhone OS 17_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.1 Mobile/15E148 Safari/604.1',
  safariIpad:
    'Mozilla/5.0 (iPad; CPU OS 17_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.1 Mobile/15E148 Safari/604.1',
  edgeChromium:
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36 Edg/120.0.2210.91',
  edgeLegacy:
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/70.0.3538.102 Safari/537.36 Edge/18.19041',
  opera:
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36 OPR/106.0.0.0',
  electron:
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) my-app/1.0.0 Chrome/120.0.6099.56 Electron/28.0.0 Safari/537.36',
  headlessChrome:
    'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/120.0.0.0 Safari/537.36',
  googlebot: 'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)',
} as const;
