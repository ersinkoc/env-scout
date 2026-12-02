import {
  asObject,
  getDocument,
  getGlobal,
  getNavigator,
  getProcess,
  getWindow,
  readProp,
  readString,
  safely,
} from '../internal/globals';

function processVersion(name: string): string {
  return safely(() => readString(asObject(getProcess()?.versions), name), '');
}

function navigatorUserAgent(): string {
  // Prefer `window.navigator`: SSR shims and test setups often stub `window` only.
  const nav = asObject(readProp(getWindow(), 'navigator')) ?? getNavigator();
  return readString(nav, 'userAgent');
}

export function isBrowser(): boolean {
  return safely(() => {
    const win = getWindow();
    return win !== undefined && asObject(win.document) !== undefined && !isJsDom();
  }, false);
}

export function isNode(): boolean {
  return processVersion('node') !== '' && !isBun() && !isDeno();
}

export function isBun(): boolean {
  return safely(() => {
    const bun = asObject(getGlobal('Bun'));
    return bun !== undefined && bun.version != null;
  }, false);
}

export function isDeno(): boolean {
  return safely(() => {
    const deno = asObject(getGlobal('Deno'));
    return deno !== undefined && deno.version != null;
  }, false);
}

/**
 * Electron main or renderer process. Renderers with `contextIsolation` (the
 * default) have no `process`, so the `Electron/` user-agent token is checked too.
 */
export function isElectron(): boolean {
  return processVersion('electron') !== '' || /\bElectron\//.test(navigatorUserAgent());
}

export function isJsDom(): boolean {
  return getWindow() !== undefined && navigatorUserAgent().includes('jsdom');
}

export function isReactNative(): boolean {
  return safely(() => {
    const win = getWindow();
    if (win === undefined) return false;
    if (win.ReactNativeWebView != null) return true;
    return readString(asObject(win.navigator) ?? getNavigator(), 'product') === 'ReactNative';
  }, false);
}

export function isCapacitor(): boolean {
  return safely(() => getWindow()?.Capacitor != null, false);
}

/**
 * Cordova / PhoneGap app. Requires the `cordova` (or `phonegap`) global that
 * cordova.js installs; a non-http(s) page URL alone (file://, about:blank,
 * Electron, browser extensions) is not a Cordova signal.
 */
export function isCordova(): boolean {
  return safely(() => {
    const win = getWindow();
    if (win === undefined) return false;
    return win.cordova != null || win.phonegap != null || win.PhoneGap != null;
  }, false);
}

export function isTauri(): boolean {
  return safely(() => {
    const win = getWindow();
    return win !== undefined && (win.__TAURI__ != null || win.__TAURI_INTERNALS__ != null);
  }, false);
}

export function isWebWorker(): boolean {
  return (
    getGlobal('self') !== undefined &&
    typeof getGlobal('importScripts') === 'function' &&
    !readString(getNavigator(), 'userAgent').includes('jsdom')
  );
}

function selfIsInstanceOf(scopeName: string): boolean {
  return safely(() => {
    const scope = getGlobal(scopeName);
    const self = getGlobal('self');
    return typeof scope === 'function' && self != null && self instanceof scope;
  }, false);
}

export function isDedicatedWorker(): boolean {
  return isWebWorker() && selfIsInstanceOf('DedicatedWorkerGlobalScope');
}

export function isSharedWorker(): boolean {
  return isWebWorker() && selfIsInstanceOf('SharedWorkerGlobalScope');
}

export function isServiceWorker(): boolean {
  return isWebWorker() && selfIsInstanceOf('ServiceWorkerGlobalScope');
}

/**
 * Server-side edge runtimes: Vercel / Next.js Edge Runtime (`EdgeRuntime`
 * global), Cloudflare Workers (`navigator.userAgent === 'Cloudflare-Workers'`)
 * and Netlify Edge Functions (`Netlify` global).
 */
export function isEdgeRuntime(): boolean {
  if (typeof getGlobal('EdgeRuntime') === 'string') return true;
  if (readString(getNavigator(), 'userAgent') === 'Cloudflare-Workers') return true;
  return asObject(getGlobal('Netlify')) !== undefined && getDocument() === undefined;
}

export function getRuntimeEnvironment(): string {
  if (isServiceWorker()) return 'service-worker';
  if (isDedicatedWorker()) return 'dedicated-worker';
  if (isSharedWorker()) return 'shared-worker';
  if (isWebWorker()) return 'web-worker';
  if (isEdgeRuntime()) return 'edge-runtime';
  if (isTauri()) return 'tauri';
  if (isCapacitor()) return 'capacitor';
  if (isCordova()) return 'cordova';
  if (isReactNative()) return 'react-native';
  if (isElectron()) return 'electron';
  if (isJsDom()) return 'jsdom';
  if (isBun()) return 'bun';
  if (isDeno()) return 'deno';
  if (isNode()) return 'node';
  if (isBrowser()) return 'browser';
  return 'unknown';
}
