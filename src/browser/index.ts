import {
  asObject,
  getDocument,
  getGlobal,
  getNavigator,
  getPlatform,
  getProcess,
  getUserAgent,
  readNumber,
  readString,
  safely,
} from '../internal/globals';

export interface BrowserInfo {
  name: string;
  version: string;
}

// All patterns below are linear-time (no nested or overlapping quantifiers),
// so arbitrarily long user-agent strings cannot trigger catastrophic backtracking.
const IOS_CHROME = /\bCriOS\//;
const IOS_FIREFOX = /\bFxiOS\//;
const IOS_DEVICE = /iPhone|iPad|iPod/;

function getVendor(): string {
  return readString(getNavigator(), 'vendor');
}

function matchVersion(ua: string, pattern: RegExp): string {
  return pattern.exec(ua)?.[1] ?? '';
}

export function isEdge(): boolean {
  // Chromium Edge ("Edg/"), Android ("EdgA/"), iOS ("EdgiOS/") and legacy EdgeHTML ("Edge/").
  return /\bEdg(?:e|A|iOS)?\//.test(getUserAgent());
}

export function isOpera(): boolean {
  const ua = getUserAgent();
  return /\bOPR\//.test(ua) || /\bOpera\b/.test(ua) || /\bOPiOS\//.test(ua);
}

export function isChrome(): boolean {
  const ua = getUserAgent();
  if (isEdge() || isOpera()) return false;
  // Headless Chrome (Puppeteer/Playwright old headless mode) reports "HeadlessChrome/<version>".
  return (
    IOS_CHROME.test(ua) || (/\b(?:Headless)?Chrome\//.test(ua) && /Google Inc/.test(getVendor()))
  );
}

export function isFirefox(): boolean {
  const ua = getUserAgent();
  return (/\bFirefox\//.test(ua) || IOS_FIREFOX.test(ua)) && !/SeaMonkey/i.test(ua);
}

export function isSafari(): boolean {
  const ua = getUserAgent();
  return (
    /\bSafari\//.test(ua) &&
    /Apple Computer/.test(getVendor()) &&
    !IOS_CHROME.test(ua) &&
    !IOS_FIREFOX.test(ua) &&
    !isChrome() &&
    !isEdge() &&
    !isOpera()
  );
}

/**
 * Browser name and `major.minor` version parsed from the user agent.
 * Returns `null` when there is no `navigator` (e.g. Node.js before v21).
 */
export function getBrowser(): BrowserInfo | null {
  if (getNavigator() === undefined) return null;

  const ua = getUserAgent();
  if (isOpera()) {
    return { name: 'opera', version: matchVersion(ua, /(?:OPR|OPiOS|Opera)[/\s](\d+\.\d+)/) };
  }
  if (isEdge()) {
    return { name: 'edge', version: matchVersion(ua, /\bEdg(?:e|A|iOS)?\/(\d+\.\d+)/) };
  }
  if (isChrome()) {
    return { name: 'chrome', version: matchVersion(ua, /(?:Chrome|CriOS)\/(\d+\.\d+)/) };
  }
  if (isFirefox()) {
    return { name: 'firefox', version: matchVersion(ua, /(?:Firefox|FxiOS)\/(\d+\.\d+)/) };
  }
  if (isSafari()) {
    return { name: 'safari', version: matchVersion(ua, /\bVersion\/(\d+\.\d+)/) };
  }
  return { name: 'unknown', version: '' };
}

export function isHeadlessBrowser(): boolean {
  return safely(() => {
    const nav = getNavigator();
    if (nav === undefined) return false;

    // Explicit headless indicators
    if (/HeadlessChrome/.test(getUserAgent()) || nav.webdriver === true) return true;

    // Missing languages and plugins only count together (reduces false positives).
    const languages = asObject(nav.languages);
    const plugins = asObject(nav.plugins);
    return (
      languages !== undefined &&
      languages.length === 0 &&
      plugins !== undefined &&
      plugins.length === 0
    );
  }, false);
}

type OperatingSystem = 'windows' | 'macos' | 'ios' | 'android' | 'linux' | 'unknown';

function osFromNavigator(): OperatingSystem | null {
  const ua = getUserAgent();
  const platform = getPlatform();
  if (/Win/.test(platform) || /Windows/.test(ua)) return 'windows';
  if (
    IOS_DEVICE.test(ua) ||
    IOS_DEVICE.test(platform) ||
    // iPadOS 13+ reports a desktop Mac user agent; only touch support tells it apart.
    (platform === 'MacIntel' && (readNumber(getNavigator(), 'maxTouchPoints') ?? 0) > 1)
  ) {
    return 'ios';
  }
  if (/Mac/.test(platform)) return 'macos';
  if (/Android/.test(ua)) return 'android';
  if (/Linux/.test(platform) || /Linux/.test(ua)) return 'linux';
  return null;
}

/**
 * Server runtimes (Node.js < 21 has no `navigator`) expose the host OS through
 * `process.platform` (Node, Bun, Electron main) or `Deno.build.os`. Not used in
 * document contexts (browsers, jsdom), where only the navigator is trusted.
 */
function osFromHost(): OperatingSystem | null {
  if (getDocument() !== undefined) return null;
  const platform = safely(() => {
    const deno = asObject(getGlobal('Deno'));
    const denoOs = readString(asObject(deno?.build), 'os');
    if (denoOs !== '') return denoOs;
    const proc = getProcess();
    // Bundler `process` shims report platform "browser" and no `versions.node`.
    if (readString(asObject(proc?.versions), 'node') === '') return '';
    return readString(proc, 'platform');
  }, '');
  switch (platform) {
    case 'win32':
    case 'windows':
      return 'windows';
    case 'darwin':
      return 'macos';
    case 'linux':
      return 'linux';
    case 'android':
      return 'android';
    default:
      return null;
  }
}

export function getOS(): string {
  return osFromNavigator() ?? osFromHost() ?? 'unknown';
}

export function isWindows(): boolean {
  return getOS() === 'windows';
}

export function isMacOs(): boolean {
  return getOS() === 'macos';
}

export function isIos(): boolean {
  return getOS() === 'ios';
}

export function isAndroid(): boolean {
  return getOS() === 'android';
}

export function isLinux(): boolean {
  return getOS() === 'linux';
}
