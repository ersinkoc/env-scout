/**
 * README examples, verbatim. Every ```typescript block of README.md is
 * reproduced below between `README` markers (imports omitted: they are hoisted
 * to the top of this file and point at the package source) and run. Names the
 * examples take for granted (`analytics`, the `./mobile-app` modules, ...) are
 * declared or stubbed before each block. The drift guard at the bottom fails
 * when the README changes without this file.
 *
 * Every example runs inside `simulate()` (tests/helpers/globals.ts), which hides
 * the host's Node.js/jsdom globals and installs a fake browser (or server
 * runtime), so the results never depend on the machine running the tests.
 */
import { describe, it, expect, vi, afterEach, expectTypeOf } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  isBrowser,
  isDarkMode,
  isLightMode,
  getColorScheme,
  getEnvironmentInfo,
  isEnvironment,
  checkFeatureSupport,
  isMobile,
  isSlowConnection,
  getOS,
  isBot,
} from '../../src';
import type { EnvironmentInfo, BrowserInfo } from '../../src';
import * as root from '../../src';
import * as deviceEntry from '../../src/device';
import * as runtimeEntry from '../../src/runtime';
import * as browserEntry from '../../src/browser';
import * as networkEntry from '../../src/network';
import * as featuresEntry from '../../src/features';
import * as utilsEntry from '../../src/utils';
import { simulate, browserGlobals, UA, type BrowserOptions, type Stubs } from '../helpers/globals';

const loaded = vi.hoisted(() => [] as string[]);
vi.mock('./mobile-app', () => (loaded.push('mobile-app'), { app: 'mobile-app' }));
vi.mock('./desktop-app', () => (loaded.push('desktop-app'), { app: 'desktop-app' }));
vi.mock('./basic-app', () => (loaded.push('basic-app'), { app: 'basic-app' }));

const GOOGLE = 'Google Inc.';
const APPLE = 'Apple Computer, Inc.';

/** A browser whose canvas supports 2D, WebGL and WebGL2, with WebAssembly. */
function capableBrowser(options: BrowserOptions): Stubs {
  const stubs = browserGlobals({
    ...options,
    window: { WebGLRenderingContext: class {}, WebGL2RenderingContext: class {}, ...options.window },
  });
  (stubs.document as Record<string, unknown>).createElement = () => ({ getContext: () => ({}) });
  return { ...stubs, WebAssembly };
}

function captureLogs(): unknown[][] {
  const logs: unknown[][] = [];
  vi.spyOn(console, 'log').mockImplementation((...args: unknown[]) => {
    logs.push(args);
  });
  return logs;
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('README examples', () => {
  it('Quick Start', () => {
    const logs = captureLogs();
    const reached: string[] = [];
    const macBook = browserGlobals({
      userAgent: UA.chromeMac, vendor: GOOGLE,
      platform: 'MacIntel',
      media: { '(prefers-color-scheme: dark)': true },
      window: { devicePixelRatio: 2, ontouchstart: null },
    });
    simulate(macBook, () => {
      // README:begin
      // Simple checks
      if (isBrowser() && isDarkMode()) {
        // Apply dark theme
        reached.push('dark theme');
      }

      // Multiple conditions
      if (isEnvironment(['browser', 'mobile', 'online'])) {
        // Mobile browser with connection
        reached.push('mobile browser');
      }

      // Get complete info
      const env = getEnvironmentInfo();
      console.log(env);
      // {
      //   runtime: 'browser',
      //   browser: { name: 'chrome', version: '120.0' },
      //   os: 'macos',
      //   device: { type: 'desktop', touch: true, retina: true },
      //   ...
      // }
      // README:end
    });
    expect(reached).toEqual(['dark theme']);
    expect(logs).toHaveLength(1);
    expect(logs[0]![0]).toMatchObject({
      runtime: 'browser',
      browser: { name: 'chrome', version: '120.0' },
      os: 'macos',
      device: { type: 'desktop', touch: true, retina: true },
    });

    const phone = browserGlobals({ userAgent: UA.chromeAndroidPhone, vendor: GOOGLE, maxTouchPoints: 5 });
    expect(simulate(phone, () => isEnvironment(['browser', 'mobile', 'online']))).toBe(true);
  });

  it('getEnvironmentInfo()', () => {
    const windowsPc = capableBrowser({
      userAgent: UA.chromeWindows, vendor: GOOGLE,
      platform: 'Win32',
      innerWidth: 1920,
      innerHeight: 1080,
      media: { '(prefers-color-scheme: dark)': true },
      window: { devicePixelRatio: 1.5 },
      navigator: { connection: { type: '4g', effectiveType: '4g' } },
    });
    const info = simulate(windowsPc, () => {
      // README:begin
      const info = getEnvironmentInfo();
      // {
      //   runtime: 'browser',
      //   browser: { name: 'chrome', version: '120.0' },
      //   os: 'windows',
      //   device: { type: 'desktop', touch: false, retina: true },
      //   screen: { width: 1920, height: 1080, orientation: 'landscape' },
      //   network: { online: true, type: '4g', slow: false },
      //   features: { webgl: true, canvas: true, ... },
      //   preferences: { colorScheme: 'dark', reducedMotion: false, ... }
      // }
      // README:end
      return info;
    });
    expect(info).toMatchObject({
      runtime: 'browser',
      browser: { name: 'chrome', version: '120.0' },
      os: 'windows',
      device: { type: 'desktop', touch: false, retina: true },
      screen: { width: 1920, height: 1080, orientation: 'landscape' },
      network: { online: true, type: '4g', slow: false },
      features: { webgl: true, canvas: true },
      preferences: { colorScheme: 'dark', reducedMotion: false },
    });
  });

  it('isEnvironment(conditions)', () => {
    const run = (stubs: Stubs) =>
      simulate(stubs, () => {
        const results: boolean[] = [];
        // README:begin
        // Check if mobile Safari on iOS
        results.push(isEnvironment(['browser', 'mobile', 'safari', 'ios'])); // true/false

        // Check if desktop Chrome on Windows
        results.push(isEnvironment(['desktop', 'chrome', 'windows'])); // true/false

        // Check if online PWA
        results.push(isEnvironment(['pwa', 'online'])); // true/false
        // README:end
        return results;
      });
    expect(run(browserGlobals({ userAgent: UA.safariIphone, vendor: APPLE, platform: 'iPhone', maxTouchPoints: 5 }))).toEqual([
      true,
      false,
      false,
    ]);
    expect(run(browserGlobals({ userAgent: UA.chromeWindows, vendor: GOOGLE, platform: 'Win32' }))).toEqual([false, true, false]);
    const installedApp = browserGlobals({
      userAgent: UA.chromeAndroidPhone, vendor: GOOGLE,
      maxTouchPoints: 5,
      media: { '(display-mode: standalone)': true },
    });
    expect(run(installedApp)).toEqual([false, false, true]);
  });

  it('checkFeatureSupport(features)', () => {
    const support = simulate(capableBrowser({ userAgent: UA.chromeWindows, vendor: GOOGLE }), () => {
      // README:begin
      const support = checkFeatureSupport(['webgl', 'canvas', 'webassembly']);
      // { webgl: true, canvas: true, webassembly: true }
      // README:end
      return support;
    });
    expect(support).toEqual({ webgl: true, canvas: true, webassembly: true });
  });

  it('Usage: Theme Detection and Application', () => {
    // README:begin
    function applyTheme() {
      if (isDarkMode()) {
        document.body.classList.add('dark-theme');
      } else if (isLightMode()) {
        document.body.classList.add('light-theme');
      } else {
        // System has no preference
        document.body.classList.add('default-theme');
      }
    }
    // README:end
    const themeFor = (media: Record<string, boolean>) => {
      const body = window.document.createElement('body');
      const stubs = browserGlobals({ userAgent: UA.chromeMac, vendor: GOOGLE, media });
      (stubs.document as Record<string, unknown>).body = body;
      simulate(stubs, () => {
        applyTheme();
        expect(getColorScheme()).toBe(
          media['(prefers-color-scheme: dark)'] ? 'dark' : media['(prefers-color-scheme: light)'] ? 'light' : 'no-preference'
        );
      });
      return body.className;
    };
    expect(themeFor({ '(prefers-color-scheme: dark)': true })).toBe('dark-theme');
    expect(themeFor({ '(prefers-color-scheme: light)': true })).toBe('light-theme');
    expect(themeFor({})).toBe('default-theme');
  });

  it('Usage: Responsive Feature Loading', async () => {
    // README:begin
    async function loadFeatures() {
      const features = checkFeatureSupport(['webgl', 'webassembly']);

      if (isMobile() || isSlowConnection()) {
        // Load lightweight version
        await import('./mobile-app');
      } else if (features.webgl && features.webassembly) {
        // Load full-featured version
        await import('./desktop-app');
      } else {
        // Load fallback version
        await import('./basic-app');
      }
    }
    // README:end
    // The detectors run synchronously, before the first `await`, inside simulate()
    await simulate(browserGlobals({ userAgent: UA.chromeAndroidPhone, vendor: GOOGLE, maxTouchPoints: 5 }), loadFeatures);
    await simulate(capableBrowser({ userAgent: UA.chromeWindows, vendor: GOOGLE }), loadFeatures);
    await simulate(browserGlobals({ userAgent: UA.chromeWindows, vendor: GOOGLE }), loadFeatures);
    expect(loaded).toEqual(['mobile-app', 'desktop-app', 'basic-app']);
  });

  it('Usage: Platform-Specific Code', () => {
    // README:begin
    function getPlatformSpecificPath() {
      if (isEnvironment(['electron', 'windows'])) {
        return 'C:\\Program Files\\MyApp';
      } else if (isEnvironment(['electron', 'macos'])) {
        return '/Applications/MyApp.app';
      } else if (isEnvironment(['node', 'linux'])) {
        return '/opt/myapp';
      }
      return './';
    }
    // README:end
    const server = (platform: string, versions: Record<string, string>) => ({
      process: { platform, versions: { node: '20.10.0', ...versions }, env: {} },
    });
    expect(simulate(server('win32', { electron: '28.0.0' }), getPlatformSpecificPath)).toBe('C:\\Program Files\\MyApp');
    expect(simulate(server('darwin', { electron: '28.0.0' }), getPlatformSpecificPath)).toBe('/Applications/MyApp.app');
    expect(simulate(server('linux', {}), getPlatformSpecificPath)).toBe('/opt/myapp');
    expect(simulate(server('linux', {}), getOS)).toBe('linux');
    expect(simulate(server('darwin', {}), getPlatformSpecificPath)).toBe('./');
  });

  it('Usage: Analytics and Monitoring', () => {
    const analytics = { track: vi.fn() };
    // README:begin
    function trackUser() {
      if (isBot()) {
        // Don't track bots
        return;
      }

      const env = getEnvironmentInfo();
      analytics.track('page_view', {
        runtime: env.runtime,
        browser: env.browser?.name,
        os: env.os,
        device: env.device.type,
        screen_size: `${env.screen.width}x${env.screen.height}`,
        connection: env.network.type
      });
    }
    // README:end
    simulate(browserGlobals({ userAgent: UA.googlebot }), trackUser);
    expect(analytics.track).not.toHaveBeenCalled();
    const visitor = browserGlobals({
      userAgent: UA.firefoxLinux,
      platform: 'Linux x86_64',
      innerWidth: 1366,
      innerHeight: 768,
      navigator: { connection: { type: 'wifi' } },
    });
    simulate(visitor, trackUser);
    expect(analytics.track).toHaveBeenCalledWith('page_view', {
      runtime: 'browser',
      browser: 'firefox',
      os: 'linux',
      device: 'desktop',
      screen_size: '1366x768',
      connection: 'wifi',
    });
  });

  it('TypeScript Support', () => {
    const logs = captureLogs();
    // README:begin
    function processEnvironment(env: EnvironmentInfo) {
      // Full type safety
      console.log(env.browser?.name); // Type: string | undefined
    }
    // README:end
    expectTypeOf<EnvironmentInfo['browser']>().toEqualTypeOf<BrowserInfo | null>();
    expectTypeOf<NonNullable<EnvironmentInfo['browser']>['name']>().toEqualTypeOf<string>();
    simulate(browserGlobals({ userAgent: UA.safariMac, vendor: APPLE }), () =>
      processEnvironment(getEnvironmentInfo())
    );
    simulate({}, () => processEnvironment(getEnvironmentInfo()));
    expect(logs).toEqual([['safari'], [undefined]]);
  });
});

describe('README: Tree-Shaking', () => {
  it('subpath entries export the same functions as the root entry', () => {
    // import { isMobile, isTablet, isDesktop } from '@oxog/env-scout/device';
    expect(deviceEntry.isMobile).toBe(root.isMobile);
    expect(deviceEntry.isTablet).toBe(root.isTablet);
    expect(deviceEntry.isDesktop).toBe(root.isDesktop);
    // "Subpath entry points: /runtime, /browser, /device, /network, /features and /utils"
    for (const entry of [runtimeEntry, browserEntry, deviceEntry, networkEntry, featuresEntry, utilsEntry]) {
      const names = Object.keys(entry).filter((name) => typeof (entry as Record<string, unknown>)[name] === 'function');
      expect(names.length).toBeGreaterThan(0);
      for (const name of names) {
        expect((root as Record<string, unknown>)[name], name).toBe((entry as Record<string, unknown>)[name]);
      }
    }
  });
});

describe('README drift guard', () => {
  it('every README example is reproduced verbatim in this file', () => {
    const readme = readFileSync(resolve(process.cwd(), 'README.md'), 'utf8');
    const source = readFileSync(resolve(process.cwd(), 'tests/readme/readme-examples.test.ts'), 'utf8');
    const normalize = (text: string) => text.replace(/\s+/g, ' ').trim();
    // Lines this file adds inside a marker to observe a result (`results.push(...)`, `reached.push(...)`)
    const reproduced = [...source.matchAll(/\/\/ README:begin\n([\s\S]*?)\/\/ README:end/g)].map((m) =>
      normalize(
        m[1]!
          .split('\n')
          .filter((line) => !/^\s*reached\.push\(/.test(line))
          .join('\n')
          .replace(/results\.push\((isEnvironment\(\[[^\]]*\]\))\);/g, '$1;')
      )
    );
    const blocks = [...readme.matchAll(/```(?:typescript|ts|tsx|js|javascript)\n([\s\S]*?)```/g)].map((m) => m[1]!);
    // Blocks that are only imports, with the reason they are not reproduced
    const importOnly: Record<string, string> = {
      '// Only imports the isMobile function': 'Tree-Shaking: checked by "README: Tree-Shaking"',
    };
    let checked = 0;
    for (const block of blocks) {
      if (Object.keys(importOnly).some((marker) => block.includes(marker))) continue;
      const code = normalize(
        block
          .split('\n')
          .filter((line) => !line.startsWith('import '))
          .join('\n')
      );
      expect(reproduced, code.slice(0, 60)).toContain(code);
      checked++;
    }
    expect(blocks).toHaveLength(10);
    expect(checked).toBe(9);
    expect(reproduced).toHaveLength(9);
  });
});
