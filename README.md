# @oxog/env-scout

A comprehensive, lightweight, and zero-dependency environment detection library for JavaScript/TypeScript applications. Detect runtime environments, browsers, operating systems, devices, and features with ease.

[![npm version](https://img.shields.io/npm/v/@oxog/env-scout.svg)](https://www.npmjs.com/package/@oxog/env-scout)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![TypeScript](https://img.shields.io/badge/TypeScript-Ready-blue.svg)](https://www.typescriptlang.org/)
![CodeRabbit Pull Request Reviews](https://img.shields.io/coderabbit/prs/github/ersinkoc/env-scout?utm_source=oss&utm_medium=github&utm_campaign=ersinkoc%2Fenv-scout&labelColor=171717&color=FF570A&link=https%3A%2F%2Fcoderabbit.ai&label=CodeRabbit+Reviews)

## Features

- **Zero Dependencies** - No external dependencies, keeping your bundle size minimal
- **TypeScript Support** - Full TypeScript support with comprehensive type definitions
- **Tree-Shakeable** - Import only what you need
- **Never Throws** - Missing globals, partial polyfills and throwing getters are treated as "not detected"
- **SSR Safe** - Nothing touches `window`/`navigator`/`document` at import time
- **Comprehensive Detection** - Detect runtime, browser, OS, device, network, and features
- **Cross-Platform** - Works in browsers, workers, Node.js, Bun, Deno, Electron, React Native and edge runtimes

## Installation

```bash
# npm
npm install @oxog/env-scout

# yarn
yarn add @oxog/env-scout

# pnpm
pnpm add @oxog/env-scout

# bun
bun add @oxog/env-scout
```

## Quick Start

```typescript
import { isBrowser, isDarkMode, getEnvironmentInfo, isEnvironment } from '@oxog/env-scout';

// Simple checks
if (isBrowser() && isDarkMode()) {
  // Apply dark theme
}

// Multiple conditions
if (isEnvironment(['browser', 'mobile', 'online'])) {
  // Mobile browser with connection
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
```

## API Documentation

### Runtime Environment Detection

| Function | Description |
|----------|-------------|
| `isBrowser()` | Running in web browser |
| `isNode()` | Running in Node.js |
| `isBun()` | Running in Bun runtime |
| `isDeno()` | Running in Deno runtime |
| `isElectron()` | Running in Electron |
| `isJsDom()` | Running in jsdom |
| `isReactNative()` | Running in React Native |
| `isCapacitor()` | Running in Capacitor |
| `isCordova()` | Running in Cordova / PhoneGap (`window.cordova` present) |
| `isTauri()` | Running in Tauri |
| `isWebWorker()` | Any web worker |
| `isDedicatedWorker()` | Dedicated worker |
| `isSharedWorker()` | Shared worker |
| `isServiceWorker()` | Service worker |
| `isEdgeRuntime()` | Server-side edge runtime (Vercel/Next.js Edge, Cloudflare Workers, Netlify Edge) |
| `getRuntimeEnvironment()` | One of `'service-worker'`, `'dedicated-worker'`, `'shared-worker'`, `'web-worker'`, `'edge-runtime'`, `'tauri'`, `'capacitor'`, `'cordova'`, `'react-native'`, `'electron'`, `'jsdom'`, `'bun'`, `'deno'`, `'node'`, `'browser'`, `'unknown'` |

### Browser Detection

| Function | Description |
|----------|-------------|
| `isChrome()` | Google Chrome browser |
| `isFirefox()` | Mozilla Firefox browser |
| `isSafari()` | Apple Safari browser |
| `isEdge()` | Microsoft Edge browser |
| `isOpera()` | Opera browser |
| `getBrowser()` | Returns `{ name, version }` (`version` is `major.minor`, e.g. `'120.0'`), or `null` when there is no `navigator` |
| `isHeadlessBrowser()` | Detect headless browsers |

### Operating System Detection

| Function | Description |
|----------|-------------|
| `isMacOs()` | macOS operating system |
| `isWindows()` | Windows operating system |
| `isLinux()` | Linux operating system |
| `isIos()` | iOS operating system |
| `isAndroid()` | Android operating system |
| `getOS()` | `'windows' \| 'macos' \| 'ios' \| 'android' \| 'linux' \| 'unknown'` |

In browsers the OS comes from `navigator`; on server runtimes without a DOM (Node.js, Bun, Deno, Electron main) it comes from `process.platform` / `Deno.build.os`.

### Device Detection

| Function | Description |
|----------|-------------|
| `isMobile()` | Phone (Android tablets and iPads count as tablets) |
| `isTablet()` | Tablet device (iPad, iPadOS desktop mode, Android without `Mobile`) |
| `isDesktop()` | Desktop device |
| `isTouchDevice()` | Has touch support |
| `isRetina()` | High DPI display |
| `getDeviceType()` | Returns device type string |

How phones, tablets and desktops are told apart:

1. The user agent decides when it names the device: iPad, Android without `Mobile`
   and iPadOS desktop mode (`MacIntel` with touch points) are tablets; iPhone, iPod,
   Android with `Mobile` and other phone tokens are phones. Foldables follow their
   browser: Chrome drops `Mobile` on an unfolded screen, so it is a tablet.
2. Otherwise (desktop-mode browsing, unknown WebViews) only devices whose primary
   pointer is a finger (`(pointer: coarse)`, or any touch support when `matchMedia` is
   missing) are classified by the **shorter** side of the viewport, so rotating the
   device does not change its type:

   | Shorter viewport side | Type |
   |---|---|
   | < 600 px | `mobile` |
   | 600 - 1024 px | `tablet` |
   | > 1024 px | `desktop` |

3. Everything else is `desktop`, including touchscreen laptops (their primary pointer is
   the trackpad or mouse) at any window size.

### Screen & Display

| Function | Description |
|----------|-------------|
| `getScreenSize()` | Returns `{ width: number, height: number }`, or `null` when there is no `window` |
| `getOrientation()` | Returns `'portrait' \| 'landscape'`, or `null` when there is no `window` |
| `isSmallScreen()` | Screen width < 576px |
| `isMediumScreen()` | Screen width 576px - 1200px |
| `isLargeScreen()` | Screen width >= 1200px |

### User Preferences

| Function | Description |
|----------|-------------|
| `isDarkMode()` | Prefers dark color scheme |
| `isLightMode()` | Prefers light color scheme |
| `prefersReducedMotion()` | Prefers reduced motion |
| `getColorScheme()` | Returns `'dark' \| 'light' \| 'no-preference'` |
| `getSystemLanguage()` | Returns the language tag (e.g. `'en-US'`), or `null` when `navigator` has none |
| `getTimezone()` | Returns the IANA time zone (e.g. `'Europe/Berlin'`), or `null` when `Intl` cannot tell |

### Network & Connection

| Function | Description |
|----------|-------------|
| `isOnline()` | Has network connection |
| `isOffline()` | No network connection |
| `getConnectionType()` | Returns connection type (wifi, cellular, etc.), or `null` without the Network Information API |
| `isSlowConnection()` | Slow network connection |
| `getConnectionInfo()` | Complete connection details, or `null` without the Network Information API |

### Feature Detection

| Function | Description |
|----------|-------------|
| `isHTTPS()` | Secure HTTPS connection |
| `hasWebGL()` | WebGL support |
| `hasWebGL2()` | WebGL2 support |
| `hasCanvas()` | Canvas support |
| `hasWebAssembly()` | WebAssembly support |
| `hasServiceWorkerSupport()` | Service Worker support |
| `hasNotificationSupport()` | Notification API support |
| `hasGeolocationSupport()` | Geolocation API support |

### Special Detection

| Function | Description |
|----------|-------------|
| `isBot()` | Search engine bot |
| `isPWA()` | Progressive Web App |
| `isStandalone()` | PWA standalone mode |
| `isIframe()` | Running in iframe |
| `isLocalhost()` | `localhost`, `*.localhost`, loopback, `[::1]` or a private IPv4 address |
| `isDevelopment()` | `NODE_ENV` is `development`/`dev`, or the page is on localhost (and `NODE_ENV` is not production) |
| `isProduction()` | `NODE_ENV` is `production`/`prod` (works with bundlers that inline `process.env.NODE_ENV`) |

### Utility Functions

#### `getEnvironmentInfo()`

Returns complete environment information:

```typescript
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
```

#### `isEnvironment(conditions: string[])`

Check multiple conditions at once (AND logic). Unknown condition names are `false`.

Conditions: `browser`, `node`, `bun`, `deno`, `electron`, `jsdom`, `react-native`, `capacitor`, `cordova`, `tauri`, `web-worker`, `dedicated-worker`, `shared-worker`, `service-worker`, `edge-runtime`, `chrome`, `firefox`, `safari`, `edge`, `opera`, `headless`, `macos`, `windows`, `linux`, `ios`, `android`, `mobile`, `tablet`, `desktop`, `touch`, `retina`, `small-screen`, `medium-screen`, `large-screen`, `dark-mode`, `light-mode`, `online`, `offline`, `slow-connection`, `https`, `webgl`, `webgl2`, `canvas`, `webassembly`, `pwa`, `standalone`, `iframe`, `localhost`, `development`, `production`, `bot`.

```typescript
// Check if mobile Safari on iOS
isEnvironment(['browser', 'mobile', 'safari', 'ios']); // true/false

// Check if desktop Chrome on Windows
isEnvironment(['desktop', 'chrome', 'windows']); // true/false

// Check if online PWA
isEnvironment(['pwa', 'online']); // true/false
```

#### `checkFeatureSupport(features: string[])`

Batch check multiple features:

```typescript
const support = checkFeatureSupport(['webgl', 'canvas', 'webassembly']);
// { webgl: true, canvas: true, webassembly: true }
```

## Usage Examples

### Theme Detection and Application

```typescript
import { isDarkMode, isLightMode, getColorScheme } from '@oxog/env-scout';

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
```

### Responsive Feature Loading

```typescript
import { isMobile, isSlowConnection, checkFeatureSupport } from '@oxog/env-scout';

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
```

### Platform-Specific Code

```typescript
import { isEnvironment, getOS } from '@oxog/env-scout';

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
```

### Analytics and Monitoring

```typescript
import { getEnvironmentInfo, isBot } from '@oxog/env-scout';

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
```

## Browser Usage via CDN

You can also use env-scout directly in the browser:

```html
<script src="https://unpkg.com/@oxog/env-scout@1/dist/index.global.js"></script>
<script>
  const { isBrowser, getEnvironmentInfo } = window.EnvScout;
  
  if (isBrowser()) {
    console.log(getEnvironmentInfo());
  }
</script>
```

## Tree-Shaking

The library is designed to be tree-shakeable. When you import specific functions, only the code for those functions will be included in your bundle:

```typescript
// Only imports the isMobile function
import { isMobile } from '@oxog/env-scout';

// Only imports device-related functions
import { isMobile, isTablet, isDesktop } from '@oxog/env-scout/device';
```

Subpath entry points: `@oxog/env-scout/runtime`, `/browser`, `/device`, `/network`, `/features` and `/utils`. They share code with the root entry, so `import { isMobile } from '@oxog/env-scout'` and `from '@oxog/env-scout/device'` are the same function.

## Performance Considerations

- Detectors read the environment on every call, so values that change at runtime (online status, color scheme, viewport size, orientation) are always current. Cache them yourself if you call them in a hot loop.
- WebGL, WebGL2 and 2D canvas support are probed once per `document` and cached; probe WebGL contexts are released immediately, so repeated `getEnvironmentInfo()` calls do not use up the browser's WebGL context limit.
- Detection has no side effects: no network requests, storage access or permission prompts.
- User-agent parsing uses linear-time regular expressions only (safe on arbitrarily long user-agent strings).
- No external dependencies

## TypeScript Support

The library is written in TypeScript and provides comprehensive type definitions:

```typescript
import type { EnvironmentInfo, BrowserInfo } from '@oxog/env-scout';

function processEnvironment(env: EnvironmentInfo) {
  // Full type safety
  console.log(env.browser?.name); // Type: string | undefined
}
```

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request. For major changes, please open an issue first to discuss what you would like to change.

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add some amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## License

This project is licensed under the MIT License - see the LICENSE file for details.

## Author

**Ersin Koç**

## Links

- [GitHub Repository](https://github.com/ersinkoc/env-scout)
- [NPM Package](https://www.npmjs.com/package/@oxog/env-scout)
- [Bug Reports](https://github.com/ersinkoc/env-scout/issues)

## Website

We now have a beautiful, modern website for EnvScout! 🎉

**Live Website**: [https://env-scout.oxog.dev](https://env-scout.oxog.dev)

### Website Features

- **Modern Design**: Built with Tailwind CSS
- **Fully Responsive**: Works on all devices
- **Interactive**: Powered by Alpine.js
- **Live Environment Detection**: Real-time demo
- **Complete Documentation**: API reference and examples
- **GitHub Integration**: Direct links to repository and issues

### Sections

1. **Hero Section** - Eye-catching introduction with live environment detection
2. **Features** - Showcase of library capabilities
3. **API Reference** - Complete function documentation
4. **Code Examples** - Real-world usage examples
5. **Statistics** - Version and dependency info
6. **Call-to-Action** - Quick installation guide

### Local Development

To run the website locally:

```bash
cd website
python -m http.server 8000
# or
npx serve
```

Then open `http://localhost:8000` in your browser.

### Deployment

The website is automatically deployed to GitHub Pages from the `main` branch.

**Domain**: env-scout.oxog.dev

---

**Made with ❤️ by Ersin Koç**
