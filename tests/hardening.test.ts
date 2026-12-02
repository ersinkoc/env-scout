// @vitest-environment node
// Regression tests for defects found in @oxog/env-scout 1.0.1. Each block names
// the user-visible failure it guards against.
import { describe, it, expect } from 'vitest';
import * as envScout from '../src';
import * as browser from '../src/browser';
import * as device from '../src/device';
import * as features from '../src/features';
import * as network from '../src/network';
import * as runtime from '../src/runtime';
import * as utils from '../src/utils';
import { THROWS, UA, allThrowing, browserGlobals, simulate } from './helpers/globals';

type Fn = (...args: unknown[]) => unknown;

const ARGS: Record<string, unknown[]> = {
  isEnvironment: [['browser', 'mobile', 'chrome', 'online', 'webgl', 'development']],
  checkFeatureSupport: [
    ['webgl', 'webgl2', 'canvas', 'webassembly', 'serviceworker', 'notification', 'geolocation'],
  ],
};

const publicFunctions = Object.entries(envScout as Record<string, unknown>).filter(
  (entry): entry is [string, Fn] => typeof entry[1] === 'function'
);

describe('detectors never throw on hostile or partial hosts', () => {
  it('exports a function for every documented detector', () => {
    expect(publicFunctions.length).toBeGreaterThan(60);
  });

  it.each([
    ['every global getter throws', allThrowing()],
    ['window shim without navigator/document (SSR)', { window: { innerWidth: 1024 } }],
    ['navigator without userAgent/platform', { window: {}, navigator: {} }],
    ['navigator getter throws, window present', { window: {}, navigator: THROWS, document: {} }],
    [
      'navigator.userAgent getter throws',
      {
        navigator: Object.defineProperty({}, 'userAgent', {
          get: () => {
            throw new Error('denied');
          },
        }),
      },
    ],
    [
      'window whose properties all throw',
      {
        window: new Proxy(
          {},
          {
            get: () => {
              throw new Error('denied');
            },
            has: () => {
              throw new Error('denied');
            },
          }
        ),
      },
    ],
    [
      'primitive globals (bundler shims)',
      { window: 1, navigator: 'x', document: true, process: 'process', screen: 0 },
    ],
    [
      'Deno without --location (location getter throws)',
      { Deno: { version: { deno: '1.40.0' }, build: { os: 'linux' } }, location: THROWS },
    ],
  ])('%s', (_label, stubs) => {
    simulate(stubs, () => {
      for (const [name, fn] of publicFunctions) {
        expect(() => fn(...(ARGS[name] ?? [])), name).not.toThrow();
      }
    });
  });

  it('boolean detectors return real booleans (never undefined) without matchMedia/plugins', () => {
    simulate({ window: {}, navigator: { userAgent: 'Mozilla/5.0', languages: [] } }, () => {
      for (const fn of [
        device.isDarkMode,
        device.isLightMode,
        device.prefersReducedMotion,
        device.isTouchDevice,
        device.isRetina,
        features.isStandalone,
        features.isPWA,
        browser.isHeadlessBrowser,
      ]) {
        expect(typeof fn(), fn.name).toBe('boolean');
      }
    });
  });

  it('isBot handles a navigator without userAgent (1.0.1 threw TypeError)', () => {
    simulate({ navigator: {} }, () => expect(features.isBot()).toBe(false));
    simulate({ navigator: { userAgent: UA.googlebot } }, () => expect(features.isBot()).toBe(true));
  });

  it('isMobile/isTouchDevice handle a window shim without navigator (1.0.1 threw TypeError)', () => {
    simulate({ window: { innerWidth: 375 } }, () => {
      expect(device.isMobile()).toBe(false);
      expect(device.getDeviceType()).toBe('desktop');
    });
  });

  it('isStandalone/isPWA handle a window without navigator or document (1.0.1 threw TypeError)', () => {
    simulate({ window: {} }, () => {
      expect(features.isStandalone()).toBe(false);
      expect(features.isPWA()).toBe(false);
    });
  });

  it('a throwing navigator getter is treated as "no navigator" (1.0.1 propagated the error)', () => {
    simulate({ navigator: THROWS }, () => {
      expect(browser.getBrowser()).toBeNull();
      expect(network.isOnline()).toBe(true);
      expect(runtime.getRuntimeEnvironment()).toBe('unknown');
    });
  });
});

describe('isEnvironment / checkFeatureSupport ignore inherited keys', () => {
  it('Object.prototype names are unknown conditions, not detectors', () => {
    simulate({}, () => {
      for (const key of ['constructor', 'toString', 'hasOwnProperty', '__proto__', 'valueOf']) {
        expect(utils.isEnvironment([key]), key).toBe(false);
      }
    });
  });

  it('checkFeatureSupport returns false for inherited names and keeps them as own keys', () => {
    simulate({}, () => {
      const support = features.checkFeatureSupport(['constructor', '__proto__', 'toString']);
      expect(Object.keys(support)).toEqual(['constructor', '__proto__', 'toString']);
      expect(Object.values(support)).toEqual([false, false, false]);
      expect(Object.getPrototypeOf(support)).toBe(Object.prototype);
    });
  });

  it('supports the worker and edge runtime conditions', () => {
    simulate({ EdgeRuntime: 'edge-runtime' }, () => {
      expect(utils.isEnvironment(['edge-runtime'])).toBe(true);
      expect(utils.isEnvironment(['dedicated-worker'])).toBe(false);
      expect(utils.isEnvironment(['shared-worker'])).toBe(false);
    });
  });
});

describe('Cordova detection', () => {
  it('a desktop Chrome page opened from file:// is a browser, not Cordova (1.0.1 said cordova)', () => {
    simulate(
      browserGlobals({
        userAgent: UA.chromeWindows,
        vendor: 'Google Inc.',
        documentURI: 'file:///C:/site/index.html',
      }),
      () => {
        expect(runtime.isCordova()).toBe(false);
        expect(runtime.getRuntimeEnvironment()).toBe('browser');
      }
    );
  });
});

describe('device classification', () => {
  it('Android tablets (no "Mobile" token) are tablets, not phones (1.0.1 said mobile)', () => {
    simulate(
      browserGlobals({
        userAgent: UA.chromeAndroidTablet,
        platform: 'Linux armv8l',
        maxTouchPoints: 5,
      }),
      () => {
        expect(device.isMobile()).toBe(false);
        expect(device.isTablet()).toBe(true);
        expect(device.getDeviceType()).toBe('tablet');
      }
    );
  });

  it('Android phones are mobile', () => {
    simulate(
      browserGlobals({ userAgent: UA.chromeAndroidPhone, maxTouchPoints: 5, innerWidth: 412 }),
      () => {
        expect(device.getDeviceType()).toBe('mobile');
      }
    );
  });

  it('a narrow iPad window is still a tablet', () => {
    simulate(
      browserGlobals({ userAgent: UA.safariIpad, maxTouchPoints: 5, innerWidth: 744 }),
      () => {
        expect(device.getDeviceType()).toBe('tablet');
      }
    );
  });

  it('iPadOS 13+ (desktop Safari UA + touch) is an iOS tablet', () => {
    simulate(
      browserGlobals({
        userAgent: UA.safariMac,
        vendor: 'Apple Computer, Inc.',
        platform: 'MacIntel',
        maxTouchPoints: 5,
      }),
      () => {
        expect(device.getDeviceType()).toBe('tablet');
        expect(browser.getOS()).toBe('ios');
        expect(browser.isMacOs()).toBe(false);
      }
    );
  });

  it('screen.orientation.type wins over the window aspect ratio', () => {
    const wide = { innerWidth: 1024, innerHeight: 768 };
    simulate({ window: wide, screen: { orientation: { type: 'portrait-primary' } } }, () => {
      expect(device.getOrientation()).toBe('portrait');
    });
    simulate(
      {
        window: { innerWidth: 768, innerHeight: 1024 },
        screen: { orientation: { type: 'landscape-secondary' } },
      },
      () => {
        expect(device.getOrientation()).toBe('landscape');
      }
    );
    simulate({ window: wide, screen: {} }, () => {
      expect(device.getOrientation()).toBe('landscape');
    });
  });
});

describe('isLocalhost', () => {
  const at = (hostname: string) =>
    simulate({ window: { location: { hostname } } }, () => features.isLocalhost());

  it('does not treat public hostnames that start with "10." or "192.168." as local (1.0.1 did)', () => {
    expect(at('10.example.com')).toBe(false);
    expect(at('192.168.example.com')).toBe(false);
    expect(at('10.0.0.300')).toBe(false);
  });

  it('accepts loopback, *.localhost and private IPv4 ranges', () => {
    for (const host of [
      'localhost',
      'app.localhost',
      '127.0.0.1',
      '127.1.2.3',
      '[::1]',
      '10.1.2.3',
      '172.16.0.1',
      '172.31.255.255',
      '192.168.1.10',
      '0.0.0.0',
    ]) {
      expect(at(host), host).toBe(true);
    }
    for (const host of ['172.32.0.1', '8.8.8.8', 'example.com', '']) {
      expect(at(host), host).toBe(false);
    }
  });

  it('isDevelopment no longer fires for a public "10.*" hostname', () => {
    simulate({ window: { location: { hostname: '10.example.com' } } }, () => {
      expect(features.isDevelopment()).toBe(false);
    });
  });

  it('reads self.location in workers', () => {
    simulate(
      {
        self: {},
        importScripts: () => undefined,
        location: { protocol: 'https:', hostname: 'localhost' },
      },
      () => {
        expect(features.isLocalhost()).toBe(true);
        expect(features.isHTTPS()).toBe(true);
      }
    );
  });
});

describe('user-agent parsing', () => {
  const parse = (userAgent: string, vendor = '', platform = '') =>
    simulate(browserGlobals({ userAgent, vendor, platform }), () => browser.getBrowser());

  it.each([
    [UA.chromeWindows, 'Google Inc.', 'chrome', '120.0'],
    [UA.chromeIos, 'Apple Computer, Inc.', 'chrome', '120.0'],
    [UA.firefoxIos, 'Apple Computer, Inc.', 'firefox', '121.0'],
    [UA.firefoxLinux, '', 'firefox', '121.0'],
    [UA.safariMac, 'Apple Computer, Inc.', 'safari', '17.1'],
    [UA.edgeChromium, 'Google Inc.', 'edge', '120.0'],
    [UA.edgeLegacy, '', 'edge', '18.19041'],
    [UA.opera, 'Google Inc.', 'opera', '106.0'],
    [UA.seaMonkey, '', 'unknown', ''],
  ])('%s', (userAgent, vendor, name, version) => {
    expect(parse(userAgent, vendor)).toEqual({ name, version });
  });

  it('Chrome/Firefox on iOS are not Safari (1.0.1 said safari)', () => {
    simulate(
      browserGlobals({
        userAgent: UA.chromeIos,
        vendor: 'Apple Computer, Inc.',
        platform: 'iPhone',
      }),
      () => {
        expect(browser.isSafari()).toBe(false);
        expect(browser.isChrome()).toBe(true);
      }
    );
  });

  it('SeaMonkey is not Firefox (1.0.1 matched the misspelled "Seamonkey")', () => {
    simulate(browserGlobals({ userAgent: UA.seaMonkey }), () =>
      expect(browser.isFirefox()).toBe(false)
    );
  });

  it('parses 1 MB user-agent strings in linear time (no ReDoS)', () => {
    const hostile = [
      'Chrome/'.repeat(150_000),
      'Mozilla/5.0 ('.repeat(80_000),
      `${'1.'.repeat(500_000)}x`,
      `OPR ${'1'.repeat(1_000_000)}`,
      `Version/${'9'.repeat(1_000_000)}`,
    ];
    for (const userAgent of hostile) {
      simulate(browserGlobals({ userAgent, vendor: 'Google Inc.', platform: 'Win32' }), () => {
        const start = performance.now();
        utils.getEnvironmentInfo();
        features.isBot();
        utils.isEnvironment(['chrome', 'mobile', 'tablet', 'bot', 'macos']);
        expect(performance.now() - start).toBeLessThan(500);
      });
    }
  });
});

describe('operating system on server runtimes', () => {
  it.each([
    ['linux', 'linux'],
    ['darwin', 'macos'],
    ['win32', 'windows'],
    ['android', 'android'],
    ['freebsd', 'unknown'],
  ])('Node.js without navigator (v18/v20) on %s -> %s', (platform, os) => {
    simulate({ process: { versions: { node: '20.0.0' }, platform } }, () => {
      expect(browser.getOS()).toBe(os);
    });
  });

  it('makes the README example isEnvironment(["node", "linux"]) work on Node 18/20', () => {
    simulate({ process: { versions: { node: '18.19.0' }, platform: 'linux', env: {} } }, () => {
      expect(utils.isEnvironment(['node', 'linux'])).toBe(true);
    });
  });

  it('uses Deno.build.os on Deno', () => {
    simulate({ Deno: { version: { deno: '2.0.0' }, build: { os: 'darwin' } } }, () => {
      expect(browser.getOS()).toBe('macos');
    });
    simulate({ Deno: { version: { deno: '2.0.0' }, build: { os: 'windows' } } }, () => {
      expect(browser.getOS()).toBe('windows');
    });
  });

  it('ignores a bundler process shim (platform "browser")', () => {
    simulate({ process: { browser: true, platform: 'browser', versions: {} } }, () => {
      expect(browser.getOS()).toBe('unknown');
    });
  });

  it('prefers the browser navigator over the host process', () => {
    simulate(
      {
        ...browserGlobals({ userAgent: UA.safariMac, platform: 'MacIntel' }),
        process: { versions: { node: '20.0.0' }, platform: 'linux' },
      },
      () => {
        expect(browser.getOS()).toBe('macos');
      }
    );
  });
});

describe('feature probes have no lasting side effects', () => {
  function countingDocument() {
    const stats = { created: 0, contexts: 0, released: 0 };
    const document = {
      createElement: (tag: string) => {
        stats.created++;
        expect(tag).toBe('canvas');
        return {
          getContext: () => {
            stats.contexts++;
            return {
              getExtension: (name: string) =>
                name === 'WEBGL_lose_context' ? { loseContext: () => stats.released++ } : null,
            };
          },
        };
      },
    };
    return { stats, document };
  }

  it('probes WebGL/canvas once per document and releases WebGL contexts (1.0.1 leaked 3 contexts per call)', () => {
    const { stats, document } = countingDocument();
    const stubs: Record<string, unknown> = {
      ...browserGlobals({ userAgent: UA.chromeWindows, vendor: 'Google Inc.' }),
      document,
    };
    (stubs.window as Record<string, unknown>).document = document;
    (stubs.window as Record<string, unknown>).WebGLRenderingContext =
      function WebGLRenderingContext() {};
    (stubs.window as Record<string, unknown>).WebGL2RenderingContext =
      function WebGL2RenderingContext() {};

    simulate(stubs, () => {
      for (let i = 0; i < 25; i++) {
        const info = utils.getEnvironmentInfo();
        expect(info.features.webgl).toBe(true);
        expect(info.features.webgl2).toBe(true);
        expect(info.features.canvas).toBe(true);
      }
    });
    expect(stats.contexts).toBe(3);
    // Both WebGL probe contexts were released; the 2D one is not a GPU context.
    expect(stats.released).toBe(2);
  });

  it('re-probes for a different document (fresh page, iframe, test environment)', () => {
    const a = countingDocument();
    const b = countingDocument();
    for (const { document } of [a, b]) {
      simulate({ window: { document }, document }, () => expect(features.hasCanvas()).toBe(true));
    }
    expect(a.stats.contexts + b.stats.contexts).toBe(2);
  });

  it('reports false when WebGL constructors exist but no context can be created', () => {
    const document = { createElement: () => ({ getContext: () => null }) };
    simulate(
      {
        window: { document, WebGLRenderingContext: Object, WebGL2RenderingContext: Object },
        document,
      },
      () => {
        expect(features.hasWebGL()).toBe(false);
        expect(features.hasWebGL2()).toBe(false);
        expect(features.hasCanvas()).toBe(false);
      }
    );
  });

  it('getEnvironmentInfo performs no network, storage or permission calls', () => {
    const touched: string[] = [];
    const trap = (name: string) =>
      new Proxy(() => undefined, {
        apply: () => {
          touched.push(name);
          return undefined;
        },
        get: (_target, key) => {
          touched.push(`${name}.${String(key)}`);
          return undefined;
        },
      });
    const stubs = browserGlobals({ userAgent: UA.chromeWindows, vendor: 'Google Inc.' });
    Object.assign(stubs.window as object, {
      fetch: trap('fetch'),
      localStorage: trap('localStorage'),
      sessionStorage: trap('sessionStorage'),
      indexedDB: trap('indexedDB'),
      XMLHttpRequest: trap('XMLHttpRequest'),
    });
    Object.assign(stubs.navigator as object, {
      sendBeacon: trap('sendBeacon'),
      permissions: trap('permissions'),
      geolocation: trap('geolocation'),
      serviceWorker: trap('serviceWorker'),
    });
    simulate(stubs, () => {
      utils.getEnvironmentInfo();
      utils.isEnvironment(['browser', 'pwa', 'online', 'https', 'iframe', 'bot']);
    });
    expect(touched).toEqual([]);
  });
});

describe('NODE_ENV detection', () => {
  it('reads process.env.NODE_ENV at call time', () => {
    for (const [value, production, development] of [
      ['production', true, false],
      ['prod', true, false],
      ['development', false, true],
      ['dev', false, true],
      ['test', false, false],
    ] as const) {
      simulate({ process: { env: { NODE_ENV: value } } }, () => {
        expect(features.isProduction(), value).toBe(production);
        expect(features.isDevelopment(), value).toBe(development);
      });
    }
    simulate({}, () => {
      expect(features.isProduction()).toBe(false);
      expect(features.isDevelopment()).toBe(false);
    });
  });

  it('production wins over a localhost hostname', () => {
    simulate(
      {
        process: { env: { NODE_ENV: 'production' } },
        window: { location: { hostname: 'localhost' } },
      },
      () => {
        expect(features.isDevelopment()).toBe(false);
      }
    );
  });

  it('honours a bundler-defined process.env.NODE_ENV in a browser bundle (1.0.1 returned false)', async () => {
    const { build } = await import('esbuild');
    const { runInNewContext } = await import('node:vm');
    const { fileURLToPath } = await import('node:url');
    const result = await build({
      stdin: {
        contents:
          "import { isProduction, isDevelopment } from './src/index'; globalThis.out = [isProduction(), isDevelopment()];",
        resolveDir: fileURLToPath(new URL('..', import.meta.url)),
        loader: 'ts',
      },
      bundle: true,
      write: false,
      format: 'iife',
      platform: 'browser',
      logLevel: 'silent',
      define: { 'process.env.NODE_ENV': '"production"' },
    });
    const context: { out?: boolean[] } = {};
    runInNewContext(result.outputFiles[0]!.text, context);
    expect(context.out).toEqual([true, false]);
  });
});

describe('SSR safety', () => {
  // Import-time safety (no global access while modules evaluate) is checked against
  // the installed package in tests/package/ssr-import.mjs.
  it('server render: getEnvironmentInfo() on Node.js without DOM', () => {
    simulate({ process: { versions: { node: '20.0.0' }, platform: 'linux', env: {} } }, () => {
      const info = utils.getEnvironmentInfo();
      expect(info.runtime).toBe('node');
      expect(info.browser).toBeNull();
      expect(info.os).toBe('linux');
      expect(info.device).toEqual({ type: 'desktop', touch: false, retina: false });
      expect(info.screen).toEqual({ width: 0, height: 0, orientation: null });
      expect(info.network).toEqual({ online: true, type: null, slow: false });
      expect(info.preferences.colorScheme).toBe('no-preference');
    });
  });
});

describe('headless Chrome', () => {
  it('is reported as Chrome with its version', () => {
    simulate(browserGlobals({ userAgent: UA.headlessChrome, vendor: 'Google Inc.' }), () => {
      expect(browser.isChrome()).toBe(true);
      expect(browser.isHeadlessBrowser()).toBe(true);
      expect(browser.getBrowser()).toEqual({ name: 'chrome', version: '120.0' });
    });
    simulate(
      browserGlobals({
        userAgent: 'Mozilla/5.0 FooChrome/1.0 Safari/537.36',
        vendor: 'Google Inc.',
      }),
      () => {
        expect(browser.isChrome()).toBe(false);
      }
    );
  });
});
