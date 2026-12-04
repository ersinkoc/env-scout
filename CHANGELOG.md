# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [1.3.2] - 2026-12-04

### Documentation

- README API tables: `getScreenSize()`, `getOrientation()`, `getSystemLanguage()`, `getTimezone()`, `getConnectionType()` and `getConnectionInfo()` were documented as always returning a value, but return `null` outside a browser (no `window`/`navigator`) or without the underlying API, as their type declarations already said. Each row now states when it is `null`; `tests/readme/readme-api-table.test.ts` checks every documented function for this.

## [1.3.1] - 2026-12-02

### Documentation

- README examples are now tested (`tests/readme/`): every code block runs against simulated browsers and server runtimes, its output is checked, and a drift guard fails when the README changes without the test. The `getEnvironmentInfo()` example showed `browser.version` as `'120'`; it is `'120.0'` (`major.minor`, as the API table says).

## [1.3.0] - 2026-12-02

### Fixed
- Device type for user agents without a phone/tablet token (desktop-mode browsing,
  unknown WebViews) came from the viewport width alone (`<= 768` mobile, `769-1024`
  tablet) for any touch device. A phone turned to landscape became a tablet, a tablet
  in landscape (wider than 1024) became a desktop, and a touchscreen laptop became
  mobile or tablet when its window was narrowed. The shorter viewport side is used now
  (`< 600` mobile, `600-1024` tablet), and only when the primary pointer is coarse;
  touchscreen laptops stay desktops. The breakpoints are documented in the README.

## [1.2.1] - 2026-12-02

### Fixed
- Headless Chrome (`HeadlessChrome/<version>` user agent, e.g. Puppeteer or
  Playwright in the old headless mode) was reported as an unknown browser:
  `isChrome()` returned `false` and `getBrowser()` returned
  `{ name: 'unknown', version: '' }`. It is now detected as Chrome with its version;
  `isHeadlessBrowser()` is unchanged.

## [1.2.0] - 2026-12-02

### Changed
- The package is now `"type": "module"`. ESM files are `dist/*.js` (types
  `dist/*.d.ts`) and CommonJS files `dist/*.cjs` (types `dist/*.d.cts`); they were
  `dist/*.mjs`/`*.d.mts` and `dist/*.js`/`*.d.ts`. `import` and `require()` of
  `@oxog/env-scout` and every subpath (`/runtime`, `/browser`, `/device`,
  `/network`, `/features`, `/utils`) resolve through `exports` as before and
  expose the same exports and results.
- `main` is now `./dist/index.cjs`, `module` `./dist/index.js` and `types`
  `./dist/index.d.cts`. Deep imports of the old file names (e.g.
  `@oxog/env-scout/dist/index.mjs`) were never allowed by `exports` and are gone.
- The subpaths now have types under TypeScript's `moduleResolution: "node"`
  too (`typesVersions`).
- Exported functions keep their names (`isMobile.name === 'isMobile'`); the
  minified 1.1.0 build renamed them to one or two letters. The browser global
  build `dist/index.global.js` (`window.EnvScout`, used by the CDN snippet and the
  website) keeps its path; it is about 2 KB larger because of the kept names.
- `engines.node` is `>=18` (was `>=18.0.0`, same range).

### Internal
- Tooling: adopted oxog-standard (managed CI and Trusted Publishing release
  workflow, ESLint 10 with typescript-eslint recommended-type-checked, packed
  archive checks with publint and Are The Types Wrong). The no-unsafe-* rules are
  off for `src`: host objects are deliberately untyped and read through the
  defensive helpers in `src/internal/globals.ts`.
- The CommonJS examples were renamed to `.cjs`.

## [1.1.0] - 2026-11-30

### Fixed
- Detectors no longer throw when a global is missing, is a partial shim, or has a getter that throws. In 1.0.1 `isMobile()`, `isTouchDevice()`, `isStandalone()` and `isPWA()` threw `TypeError` when `window` existed without `navigator` (common SSR/test shims), `isBot()` threw when `navigator.userAgent` was absent, and any throwing `navigator`/`window`/`location` getter (sandboxes, Deno without `--location`) propagated out of every detector. All public functions now return their "not detected" value instead.
- `isDarkMode()`, `isLightMode()`, `prefersReducedMotion()`, `isTouchDevice()`, `isRetina()`, `isStandalone()`, `isPWA()` and `isHeadlessBrowser()` returned `undefined` instead of `false` when `matchMedia`/`plugins` were unavailable (e.g. jsdom). They now always return a boolean.
- `isCordova()` / `getRuntimeEnvironment()` reported any page whose URL was not http(s) as Cordova: a desktop browser opening a local `file://` page, `about:blank` frames, browser extensions and Electron renderers all returned `'cordova'`. Cordova is now detected from the `window.cordova` / `window.PhoneGap` globals only.
- Electron renderers with `contextIsolation` (the default, no `process` global) are detected through the `Electron/` user-agent token.
- `isEnvironment()` and `checkFeatureSupport()` looked names up on plain objects, so `isEnvironment(['constructor'])` returned `true`, `checkFeatureSupport(['constructor'])` returned `{ constructor: {} }` and `checkFeatureSupport(['__proto__'])` threw. Inherited names are now unknown conditions (`false`).
- Android tablets (user agent without `Mobile`) were reported as `mobile`; they are now `tablet`. iPads in narrow windows and iPadOS 13+ in desktop mode are tablets too.
- `getBrowser()`: Chrome and Firefox on iOS (`CriOS`, `FxiOS`) were reported as Safari; legacy EdgeHTML returned an empty version; SeaMonkey was reported as Firefox (the check looked for a misspelled "Seamonkey").
- `isLocalhost()` (and therefore `isDevelopment()`) returned `true` for public hostnames starting with `10.` or `192.168.` (e.g. `10.example.com`). It now matches `localhost`, `*.localhost`, loopback and private IPv4 addresses (including the previously missing `172.16.0.0/12`), and `[::1]`.
- `isProduction()` / `isDevelopment()` ignored the `process.env.NODE_ENV` value that bundlers (Vite, webpack, esbuild, Rollup) inline into browser builds, so `isProduction()` was always `false` in a production browser bundle.
- `getOS()` (and `isLinux()`/`isMacOs()`/`isWindows()`) returned `'unknown'` on Node.js 18/20, Bun and Deno without a `navigator`, so the README example `isEnvironment(['node', 'linux'])` never matched. Server runtimes without a DOM now use `process.platform` / `Deno.build.os`.
- `hasWebGL()`, `hasWebGL2()` and `hasCanvas()` created a new rendering context on every call (three per `getEnvironmentInfo()` call). Browsers cap live WebGL contexts and evict the oldest one, which could be the application's own. Results are now cached per `document` and probe WebGL contexts are released with `WEBGL_lose_context`.
- The published type declarations augmented the global `Window` interface with `cordova?: any`, `Capacitor?: any`, `Deno?: any`, `Bun?: any`, etc., which conflicts with `@types/cordova` and similar packages (TS2687/TS2717 when `skipLibCheck` is off). The package no longer declares globals.
- The README's CDN snippet (`window.EnvScout`) did not work: `dist/index.js` is CommonJS. A browser build is now published as `dist/index.global.js` (also the `unpkg`/`jsdelivr` entry).
- The README's `@oxog/env-scout/device` import failed with `ERR_PACKAGE_PATH_NOT_EXPORTED`.

### Added
- Subpath entry points `@oxog/env-scout/runtime`, `/browser`, `/device`, `/network`, `/features`, `/utils` (sharing code with the root entry).
- `isEdgeRuntime()` and the `'edge-runtime'` result of `getRuntimeEnvironment()` for Vercel/Next.js Edge Runtime, Cloudflare Workers and Netlify Edge Functions; `isEnvironment()` accepts `edge-runtime`, `dedicated-worker` and `shared-worker`.
- `isTauri()` also recognises Tauri v2 (`__TAURI_INTERNALS__`); `isHTTPS()` and `isLocalhost()` work in workers (`self.location`).
- Browser build `dist/index.global.js` exposing `window.EnvScout`.

### Changed
- `exports` now has separate ESM (`.d.mts`) and CommonJS (`.d.ts`) type declarations and exposes `./package.json`.
- Behaviour you may notice: `getRuntimeEnvironment()` returns `'browser'` (not `'cordova'`) for non-http(s) pages without the Cordova global, `'electron'` for isolated Electron renderers, and `'edge-runtime'` on edge platforms that previously reported `'node'` or `'unknown'`; Android tablets are `'tablet'`; `getOS()` reports the host OS on server runtimes.
- README: removed the claim that results are "cached automatically for 60 seconds" (nothing was cached). Dynamic values are read on every call; only canvas/WebGL capability probes are cached.
- Tooling: ESLint for `src` and `tests`, typed tests, enforced coverage thresholds, deterministic runtime simulations in tests, a packed-package check (`npm run test:package`), CI on Node 18-24, and a manual npm publish workflow replacing the local `publish.sh` script.

## [1.0.1] - 2025-12-15

### Fixed
- Enhanced type safety by adding optional chaining for `process.versions` in `isNode()` and `isElectron()` functions
- Simplified optional chaining patterns in `isBun()` and `isDeno()` functions for better code consistency
- Added null checks for `self` parameter in `isSharedWorker()` and `isServiceWorker()` functions
- Replaced deprecated `document.URL` with modern `document.documentURI` in `isCordova()` function
- Improved error handling for edge cases across all runtime detection functions

### Security
- No security vulnerabilities introduced
- All fixes maintain backward compatibility

### Testing
- Added comprehensive test suite for all bug fixes
- 7 new test suites with 20+ individual test cases
- 100% verification success rate for all fixes

## [1.0.0] - 2025-07-15

### Added
- Initial release of @oxog/env-scout
- Runtime environment detection (Browser, Node.js, Bun, Deno, Electron, Workers, etc.)
- Browser detection (Chrome, Firefox, Safari, Edge, Opera)
- Operating system detection (Windows, macOS, Linux, iOS, Android)
- Device detection (Mobile, Tablet, Desktop, Touch, Retina)
- Screen and display utilities
- User preferences detection (Dark/Light mode, Language, Timezone)
- Network and connection detection
- Feature detection (WebGL, Canvas, WebAssembly, etc.)
- Comprehensive TypeScript support
- Zero dependencies
- Tree-shakeable architecture
- Automatic result caching for performance

[1.3.2]: https://github.com/ersinkoc/env-scout/releases/tag/v1.3.2
[1.3.1]: https://github.com/ersinkoc/env-scout/releases/tag/v1.3.1
[1.3.0]: https://github.com/ersinkoc/env-scout/releases/tag/v1.3.0
[1.2.1]: https://github.com/ersinkoc/env-scout/releases/tag/v1.2.1
[1.2.0]: https://github.com/ersinkoc/env-scout/releases/tag/v1.2.0
[1.1.0]: https://github.com/ersinkoc/env-scout/releases/tag/v1.1.0
[1.0.1]: https://github.com/ersinkoc/env-scout/releases/tag/v1.0.1
[1.0.0]: https://github.com/ersinkoc/env-scout/releases/tag/v1.0.0
