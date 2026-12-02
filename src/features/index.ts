import {
  asObject,
  getDocument,
  getGlobal,
  getNavigator,
  getUserAgent,
  getWindow,
  hasOwn,
  type Loose,
  matchesMedia,
  readProp,
  readString,
  safely,
} from '../internal/globals';

/**
 * Page location: `window.location` in documents, `self.location` in workers.
 * Deno throws on `globalThis.location` without `--location`; that reads as "none".
 */
function getLocation(): Loose {
  return asObject(readProp(getWindow(), 'location')) ?? asObject(getGlobal('location'));
}

export function isHTTPS(): boolean {
  return readString(getLocation(), 'protocol') === 'https:';
}

type CanvasProbe = 'webgl' | 'webgl2' | 'canvas';

/**
 * Canvas/WebGL capability does not change during a page's lifetime, but every
 * probe allocates a rendering context; browsers cap live WebGL contexts (~16)
 * and evict the oldest one, which can be the application's own. Results are
 * therefore cached per `Document`, and probe WebGL contexts are released.
 */
const probeCache = new WeakMap<object, Partial<Record<CanvasProbe, boolean>>>();

function releaseWebGLContext(context: Loose): void {
  safely(() => context?.getExtension?.('WEBGL_lose_context')?.loseContext?.(), undefined);
}

function runProbe(doc: Loose, kind: CanvasProbe): boolean {
  return safely(() => {
    const win = getWindow();
    if (kind === 'webgl' && !win?.WebGLRenderingContext) return false;
    if (kind === 'webgl2' && !win?.WebGL2RenderingContext) return false;

    const canvas = doc.createElement('canvas');
    if (typeof canvas?.getContext !== 'function') return false;

    if (kind === 'canvas') return !!canvas.getContext('2d');

    const context =
      kind === 'webgl2'
        ? canvas.getContext('webgl2')
        : canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
    releaseWebGLContext(context);
    return !!context;
  }, false);
}

function probeCanvas(kind: CanvasProbe): boolean {
  const doc = getDocument();
  if (
    getWindow() === undefined ||
    doc === undefined ||
    typeof readProp(doc, 'createElement') !== 'function'
  )
    return false;

  let entry = probeCache.get(doc);
  if (entry === undefined) {
    entry = {};
    probeCache.set(doc, entry);
  }
  const cached = entry[kind];
  if (cached !== undefined) return cached;
  const result = runProbe(doc, kind);
  entry[kind] = result;
  return result;
}

export function hasWebGL(): boolean {
  return probeCanvas('webgl');
}

export function hasWebGL2(): boolean {
  return probeCanvas('webgl2');
}

export function hasCanvas(): boolean {
  return probeCanvas('canvas');
}

export function hasWebAssembly(): boolean {
  return safely(() => {
    const wasm = asObject(getGlobal('WebAssembly'));
    return wasm !== undefined && typeof wasm.instantiate === 'function';
  }, false);
}

export function hasServiceWorkerSupport(): boolean {
  return safely(() => {
    const nav = getNavigator();
    return nav !== undefined && 'serviceWorker' in nav;
  }, false);
}

export function hasNotificationSupport(): boolean {
  return safely(() => {
    const win = getWindow();
    return win !== undefined && 'Notification' in win;
  }, false);
}

export function hasGeolocationSupport(): boolean {
  return safely(() => {
    const nav = getNavigator();
    return nav !== undefined && 'geolocation' in nav;
  }, false);
}

const BOT_PATTERNS = [
  'googlebot',
  'bingbot',
  'slurp',
  'duckduckbot',
  'baiduspider',
  'yandexbot',
  'facebookexternalhit',
  'twitterbot',
  'linkedinbot',
  'whatsapp',
  'applebot',
  'semrushbot',
  'ahrefsbot',
  'mj12bot',
  'dotbot',
  'rogerbot',
  'seznambot',
  'turnitinbot',
  'slackbot',
  'telegrambot',
  'ia_archiver',
  'adsbot',
  'pingdom',
  'lighthouse',
];

export function isBot(): boolean {
  const userAgent = getUserAgent().toLowerCase();
  return userAgent !== '' && BOT_PATTERNS.some((bot) => userAgent.includes(bot));
}

export function isStandalone(): boolean {
  return (
    matchesMedia('(display-mode: standalone)') ||
    safely(() => {
      const win = getWindow();
      return win !== undefined && asObject(win.navigator)?.standalone === true;
    }, false)
  );
}

export function isPWA(): boolean {
  return isStandalone() || readString(getDocument(), 'referrer').startsWith('android-app://');
}

export function isIframe(): boolean {
  const win = getWindow();
  if (win === undefined) return false;

  try {
    return win.self !== win.top;
  } catch {
    // Reading `top` across origins throws: that only happens inside a frame.
    return true;
  }
}

const IPV4 = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/;

function isLocalIPv4(hostname: string): boolean {
  const match = IPV4.exec(hostname);
  if (!match) return false;
  const [a, b, c, d] = match.slice(1).map(Number) as [number, number, number, number];
  if ([a, b, c, d].some((octet) => octet > 255)) return false;
  return (
    a === 127 || // loopback
    a === 10 || // private 10.0.0.0/8
    (a === 172 && b >= 16 && b <= 31) || // private 172.16.0.0/12
    (a === 192 && b === 168) || // private 192.168.0.0/16
    (a === 0 && b === 0 && c === 0 && d === 0)
  );
}

/**
 * Page served from this machine or a private network: `localhost`,
 * `*.localhost`, loopback / private IPv4 addresses and `[::1]`.
 */
export function isLocalhost(): boolean {
  const hostname = readString(getLocation(), 'hostname').toLowerCase();
  if (hostname === '') return false;
  return (
    hostname === 'localhost' ||
    hostname.endsWith('.localhost') ||
    hostname === '[::1]' ||
    hostname === '::1' ||
    isLocalIPv4(hostname)
  );
}

/**
 * `process.env.NODE_ENV`, written as a plain member expression so bundlers
 * (Vite, webpack, esbuild, Rollup) can replace it at build time. When there is
 * no `process` at runtime the access throws and yields `undefined`.
 */
function getNodeEnv(): string | undefined {
  try {
    const value = process.env.NODE_ENV;
    return typeof value === 'string' ? value : undefined;
  } catch {
    return undefined;
  }
}

export function isProduction(): boolean {
  const env = getNodeEnv();
  return env === 'production' || env === 'prod';
}

export function isDevelopment(): boolean {
  const env = getNodeEnv();
  // An explicit production NODE_ENV wins over a localhost hostname.
  if (env === 'production' || env === 'prod') return false;
  return env === 'development' || env === 'dev' || isLocalhost();
}

const FEATURE_CHECKS: Record<string, () => boolean> = {
  webgl: hasWebGL,
  webgl2: hasWebGL2,
  canvas: hasCanvas,
  webassembly: hasWebAssembly,
  serviceworker: hasServiceWorkerSupport,
  notification: hasNotificationSupport,
  geolocation: hasGeolocationSupport,
};

/** Checks several features at once; unknown names map to `false`. */
export function checkFeatureSupport(features: string[]): Record<string, boolean> {
  const support: Record<string, boolean> = {};

  for (const feature of features) {
    const key = String(feature).toLowerCase();
    const supported = hasOwn(FEATURE_CHECKS, key) ? FEATURE_CHECKS[key]!() : false;
    // defineProperty keeps keys such as "__proto__" as plain data.
    Object.defineProperty(support, feature, {
      value: supported,
      enumerable: true,
      writable: true,
      configurable: true,
    });
  }

  return support;
}
